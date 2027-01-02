use anyhow::{anyhow, Result};
use lopdf::{dictionary, Document, Object, ObjectId};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap};
use std::path::{Path, PathBuf};

use super::{load_pdf_document, resolve_pdf_image_target_dir, PdfPageImageResult};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PdfPageOperation {
    /// 1-based original page number in the source PDF.
    pub page_number: u32,
    /// Relative rotation to apply in degrees (multiples of 90, e.g. 0, 90, 180, 270, -90).
    pub rotation_delta: i32,
    /// Optional external source PDF path; `None` uses the primary `input_path`.
    #[serde(default)]
    pub source_path: Option<String>,
}

struct LoadedSource {
    doc: Document,
    pages: BTreeMap<u32, ObjectId>,
    id_map: HashMap<ObjectId, ObjectId>,
}

fn normalize_rotation(deg: i32) -> i32 {
    let m = deg.rem_euclid(360);
    // Snap to valid PDF /Rotate multiples of 90
    ((m + 45) / 90 * 90) % 360
}

fn get_inherited_attr(doc: &Document, page_id: ObjectId, key: &[u8]) -> Option<Object> {
    let mut current_id = Some(page_id);
    let mut depth = 0;
    while let Some(id) = current_id {
        if depth > 32 {
            break;
        }
        depth += 1;
        let dict = doc.get_dictionary(id).ok()?;
        if let Ok(val) = dict.get(key) {
            return Some(val.clone());
        }
        current_id = dict.get(b"Parent").ok().and_then(|p| p.as_reference().ok());
    }
    None
}

fn remap_refs(obj: &mut Object, id_map: &HashMap<ObjectId, ObjectId>) {
    match obj {
        Object::Reference(ref mut id) => {
            if let Some(&new_id) = id_map.get(id) {
                *id = new_id;
            }
        }
        Object::Array(arr) => {
            for item in arr.iter_mut() {
                remap_refs(item, id_map);
            }
        }
        Object::Dictionary(dict) => {
            for (_, val) in dict.iter_mut() {
                remap_refs(val, id_map);
            }
        }
        Object::Stream(stream) => {
            for (_, val) in stream.dict.iter_mut() {
                remap_refs(val, id_map);
            }
        }
        _ => {}
    }
}

fn collect_refs(obj: &Object, out: &mut Vec<ObjectId>) {
    match obj {
        Object::Reference(id) => out.push(*id),
        Object::Array(arr) => {
            for item in arr {
                collect_refs(item, out);
            }
        }
        Object::Dictionary(dict) => {
            for (_, val) in dict.iter() {
                collect_refs(val, out);
            }
        }
        Object::Stream(stream) => {
            for (_, val) in stream.dict.iter() {
                collect_refs(val, out);
            }
        }
        _ => {}
    }
}

/// Deep-clones an object graph from `src` into `dst` (avoiding copying `Parent`),
/// caching already-cloned indirect IDs in `id_map`.
fn clone_object_graph(
    src: &Document,
    dst: &mut Document,
    orig_id: ObjectId,
    id_map: &mut HashMap<ObjectId, ObjectId>,
) -> Option<ObjectId> {
    if let Some(&mapped) = id_map.get(&orig_id) {
        return Some(mapped);
    }
    let obj = src.get_object(orig_id).ok()?.clone();
    let placeholder_id = dst.add_object(Object::Null);
    id_map.insert(orig_id, placeholder_id);

    let mut refs = Vec::new();
    match &obj {
        Object::Dictionary(d) => {
            for (k, v) in d.iter() {
                if k != b"Parent" {
                    collect_refs(v, &mut refs);
                }
            }
        }
        _ => collect_refs(&obj, &mut refs),
    }

    for r in refs {
        clone_object_graph(src, dst, r, id_map);
    }

    let mut cloned = obj;
    if let Object::Dictionary(ref mut d) = cloned {
        for (k, v) in d.iter_mut() {
            if k != b"Parent" {
                remap_refs(v, id_map);
            }
        }
    } else {
        remap_refs(&mut cloned, id_map);
    }

    dst.objects.insert(placeholder_id, cloned);
    Some(placeholder_id)
}

fn load_source_document(path: &Path) -> Result<LoadedSource> {
    let mut doc = load_pdf_document(path)?;
    if doc.is_encrypted() {
        doc.decrypt("").map_err(|_| {
            anyhow!(
                "Ce document PDF est protégé par mot de passe : {}",
                path.file_name().and_then(|n| n.to_str()).unwrap_or("PDF")
            )
        })?;
    }
    let pages: BTreeMap<u32, ObjectId> = doc.get_pages();
    if pages.is_empty() {
        return Err(anyhow!(
            "Ce document PDF ne contient aucune page : {}",
            path.file_name().and_then(|n| n.to_str()).unwrap_or("PDF")
        ));
    }
    Ok(LoadedSource {
        doc,
        pages,
        id_map: HashMap::new(),
    })
}

/// Builds a new PDF containing the requested pages in the requested order with
/// each page's rotation adjusted by `rotation_delta` (degrees). Supports
/// reordering, deleting (omission), duplicating, rotating, and inserting pages
/// from external PDFs 100% locally.
pub fn organize_pdf_pages(
    input_path: &Path,
    operations: &[PdfPageOperation],
    destination: &super::super::file_manager::DestinationConfig,
) -> Result<PdfPageImageResult> {
    if operations.is_empty() {
        return Err(anyhow!(
            "Vous devez conserver au moins une page dans le document PDF"
        ));
    }

    let primary_key =
        std::fs::canonicalize(input_path).unwrap_or_else(|_| input_path.to_path_buf());
    let mut sources: HashMap<PathBuf, LoadedSource> = HashMap::new();
    let mut out_doc = Document::with_version("1.5");
    let pages_id = out_doc.new_object_id();
    let mut kids: Vec<Object> = Vec::with_capacity(operations.len());

    for op in operations {
        let src_path = match op.source_path.as_deref() {
            Some(p) if !p.is_empty() => PathBuf::from(p),
            _ => input_path.to_path_buf(),
        };
        let src_key = if op.source_path.as_deref().is_none_or(str::is_empty) {
            primary_key.clone()
        } else {
            std::fs::canonicalize(&src_path).unwrap_or_else(|_| src_path.clone())
        };

        if !sources.contains_key(&src_key) {
            sources.insert(src_key.clone(), load_source_document(&src_path)?);
        }
        let source = sources
            .get_mut(&src_key)
            .ok_or_else(|| anyhow!("Impossible de charger le document source"))?;

        let orig_page_id = *source.pages.get(&op.page_number).ok_or_else(|| {
            anyhow!(
                "Numéro de page invalide : {} (le document contient {} page(s))",
                op.page_number,
                source.pages.len()
            )
        })?;

        let mut page_dict = source.doc.get_dictionary(orig_page_id)?.clone();

        // Preserve inherited attributes from parent /Pages nodes before detaching from source tree
        for key in [
            b"MediaBox".as_slice(),
            b"CropBox".as_slice(),
            b"Resources".as_slice(),
            b"Rotate".as_slice(),
        ] {
            if page_dict.get(key).is_err() {
                if let Some(inherited) = get_inherited_attr(&source.doc, orig_page_id, key) {
                    page_dict.set(key.to_vec(), inherited);
                }
            }
        }

        // Compute new normalized /Rotate
        let existing_rotate = page_dict
            .get(b"Rotate")
            .ok()
            .and_then(|o| o.as_i64().ok())
            .unwrap_or(0) as i32;
        let new_rotate = normalize_rotation(existing_rotate + op.rotation_delta);
        if new_rotate == 0 {
            page_dict.remove(b"Rotate");
        } else {
            page_dict.set("Rotate", Object::Integer(new_rotate as i64));
        }

        // Clone all referenced objects using a per-source id_map so colliding ObjectIds
        // from different PDFs never overwrite each other while resources within one PDF stay shared.
        let mut refs = Vec::new();
        for (k, v) in page_dict.iter() {
            if k != b"Parent" {
                collect_refs(v, &mut refs);
            }
        }
        for r in refs {
            clone_object_graph(&source.doc, &mut out_doc, r, &mut source.id_map);
        }
        for (k, v) in page_dict.iter_mut() {
            if k != b"Parent" {
                remap_refs(v, &source.id_map);
            }
        }
        page_dict.set("Parent", Object::Reference(pages_id));

        let new_page_id = out_doc.add_object(Object::Dictionary(page_dict));
        kids.push(Object::Reference(new_page_id));
    }

    let pages_dict = dictionary! {
        "Type" => "Pages",
        "Kids" => Object::Array(kids),
        "Count" => operations.len() as i64,
    };
    out_doc
        .objects
        .insert(pages_id, Object::Dictionary(pages_dict));

    let catalog_id = out_doc.add_object(dictionary! {
        "Type" => "Catalog",
        "Pages" => Object::Reference(pages_id),
    });
    out_doc.trailer.set("Root", Object::Reference(catalog_id));
    out_doc.compress();

    let target_dir = resolve_pdf_image_target_dir(input_path, destination)?;
    let stem = input_path
        .file_stem()
        .and_then(|s| s.to_str())
        .ok_or_else(|| anyhow!("Nom de fichier PDF invalide"))?;

    let base_name = format!("{}_organise", stem);
    let mut candidate = target_dir.join(format!("{}.pdf", base_name));
    if !destination.overwrite_existing {
        let mut counter = 1;
        while candidate.exists() {
            candidate = target_dir.join(format!("{} ({}).pdf", base_name, counter));
            counter += 1;
        }
    }

    let mut pdf_bytes = Vec::new();
    out_doc.save_to(&mut pdf_bytes)?;

    let (temp_path, guard) = super::super::file_manager::create_temp_target(&candidate)?;
    std::fs::write(&temp_path, &pdf_bytes)?;
    super::super::file_manager::commit_temp_file(&temp_path, &candidate, guard)?;

    let file_name = candidate
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("")
        .to_string();

    Ok(PdfPageImageResult {
        output_path: candidate.to_string_lossy().to_string(),
        file_name,
        size_bytes: pdf_bytes.len() as u64,
    })
}
