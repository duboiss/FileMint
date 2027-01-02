use anyhow::{anyhow, Result};
use lopdf::{Document, Object, ObjectId};
use serde::{Deserialize, Serialize};
use std::path::Path;

use super::{load_pdf_document, resolve_pdf_image_target_dir, PdfPageImageResult};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PdfMetadataField {
    pub key: String,
    pub value: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PdfMetadataSummary {
    pub is_encrypted: bool,
    pub info_fields: Vec<PdfMetadataField>,
    pub has_xmp_metadata: bool,
    pub thumbnail_count: usize,
    pub annotation_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PdfMetadataStripOptions {
    pub strip_info: bool,
    pub strip_xmp: bool,
    pub strip_thumbnails: bool,
    pub strip_annotations: bool,
}

impl Default for PdfMetadataStripOptions {
    fn default() -> Self {
        Self {
            strip_info: true,
            strip_xmp: true,
            strip_thumbnails: true,
            strip_annotations: false,
        }
    }
}

const STANDARD_INFO_KEYS: &[&[u8]] = &[
    b"Title",
    b"Author",
    b"Subject",
    b"Keywords",
    b"Creator",
    b"Producer",
    b"CreationDate",
    b"ModDate",
    b"Trapped",
];

fn decode_pdf_text(obj: &Object) -> Option<String> {
    match obj {
        Object::String(bytes, _) => {
            let decoded = if bytes.starts_with(b"\xFE\xFF") {
                lopdf::decode_text_string(obj).unwrap_or_else(|_| {
                    let utf16: Vec<u16> = bytes[2..]
                        .as_chunks::<2>()
                        .0
                        .iter()
                        .map(|c| u16::from_be_bytes([c[0], c[1]]))
                        .collect();
                    String::from_utf16_lossy(&utf16)
                })
            } else if bytes.starts_with(b"\xEF\xBB\xBF") {
                lopdf::decode_text_string(obj)
                    .unwrap_or_else(|_| String::from_utf8_lossy(&bytes[3..]).into_owned())
            } else if let Ok(utf8) = std::str::from_utf8(bytes) {
                utf8.to_string()
            } else {
                // Standard PDF fallback: PDFDocEncoding (handles Latin-1 accents like 0xE9 -> 'é').
                lopdf::decode_text_string(obj)
                    .unwrap_or_else(|_| String::from_utf8_lossy(bytes).into_owned())
            };
            Some(decoded.trim().to_string())
        }
        Object::Name(name) => Some(String::from_utf8_lossy(name).trim().to_string()),
        _ => None,
    }
}

fn get_info_dictionary(doc: &Document) -> Option<&lopdf::Dictionary> {
    let info_obj = doc.trailer.get(b"Info").ok()?;
    match info_obj {
        Object::Reference(id) => doc.get_dictionary(*id).ok(),
        Object::Dictionary(dict) => Some(dict),
        _ => None,
    }
}

fn count_page_entries(doc: &Document) -> (usize, usize) {
    let mut thumb_count = 0usize;
    let mut annot_count = 0usize;
    for (_, page_id) in doc.get_pages() {
        if let Ok(dict) = doc.get_dictionary(page_id) {
            if dict.has(b"Thumb") {
                thumb_count += 1;
            }
            if let Ok(annots) = dict.get(b"Annots") {
                match annots {
                    Object::Array(arr) => annot_count += arr.len(),
                    Object::Reference(id) => {
                        if let Ok(Object::Array(arr)) = doc.get_object(*id) {
                            annot_count += arr.len();
                        }
                    }
                    _ => {}
                }
            }
        }
    }
    (thumb_count, annot_count)
}

/// Inspects metadata present in a PDF (`/Info`, XMP `/Metadata`, embedded `/Thumb`, `/Annots`).
pub fn get_pdf_metadata_summary(path: &Path) -> Result<PdfMetadataSummary> {
    let mut doc = load_pdf_document(path)?;
    if doc.is_encrypted() {
        return Ok(PdfMetadataSummary {
            is_encrypted: true,
            info_fields: Vec::new(),
            has_xmp_metadata: false,
            thumbnail_count: 0,
            annotation_count: 0,
        });
    }
    let _ = doc.decrypt("");

    let mut info_fields = Vec::new();
    if let Some(info_dict) = get_info_dictionary(&doc) {
        for &key in STANDARD_INFO_KEYS {
            if let Ok(val) = info_dict.get(key) {
                if let Some(text) = decode_pdf_text(val) {
                    if !text.is_empty() {
                        info_fields.push(PdfMetadataField {
                            key: String::from_utf8_lossy(key).to_string(),
                            value: text,
                        });
                    }
                }
            }
        }
        // Include any custom /Info entries
        for (k, v) in info_dict.iter() {
            if STANDARD_INFO_KEYS.contains(&k.as_slice()) {
                continue;
            }
            if let Some(text) = decode_pdf_text(v) {
                if !text.is_empty() {
                    info_fields.push(PdfMetadataField {
                        key: String::from_utf8_lossy(k).to_string(),
                        value: text,
                    });
                }
            }
        }
    }

    let has_xmp_metadata = doc.catalog().ok().is_some_and(|cat| cat.has(b"Metadata"));

    let (thumbnail_count, annotation_count) = count_page_entries(&doc);

    Ok(PdfMetadataSummary {
        is_encrypted: false,
        info_fields,
        has_xmp_metadata,
        thumbnail_count,
        annotation_count,
    })
}

/// Removes selected metadata entries (`/Info`, XMP `/Metadata`, embedded `/Thumb`,
/// and optionally `/Annots`) from a PDF and saves a clean copy 100% locally.
pub fn strip_pdf_metadata(
    input_path: &Path,
    options: &PdfMetadataStripOptions,
    destination: &super::super::file_manager::DestinationConfig,
) -> Result<PdfPageImageResult> {
    let mut doc = load_pdf_document(input_path)?;
    if doc.is_encrypted() {
        doc.decrypt("")
            .map_err(|_| anyhow!("Ce document PDF est protégé par mot de passe"))?;
    }

    let mut objects_to_remove: Vec<ObjectId> = Vec::new();

    if options.strip_info {
        if let Ok(info_ref) = doc
            .trailer
            .remove(b"Info")
            .unwrap_or(Object::Null)
            .as_reference()
        {
            objects_to_remove.push(info_ref);
        }
    }

    if options.strip_xmp {
        if let Ok(catalog_id) = doc.trailer.get(b"Root").and_then(Object::as_reference) {
            if let Ok(catalog) = doc.get_dictionary_mut(catalog_id) {
                if let Some(Object::Reference(meta_id)) = catalog.remove(b"Metadata") {
                    objects_to_remove.push(meta_id);
                }
            }
        }
    }

    if options.strip_thumbnails || options.strip_annotations {
        let page_ids: Vec<ObjectId> = doc.get_pages().values().copied().collect();
        for page_id in page_ids {
            if let Ok(dict) = doc.get_dictionary_mut(page_id) {
                if options.strip_thumbnails {
                    if let Some(Object::Reference(thumb_id)) = dict.remove(b"Thumb") {
                        objects_to_remove.push(thumb_id);
                    }
                }
                if options.strip_annotations {
                    if let Some(Object::Reference(annots_id)) = dict.remove(b"Annots") {
                        objects_to_remove.push(annots_id);
                    }
                }
            }
        }
    }

    // Also strip any stray /Metadata streams attached to other dictionaries if requested
    if options.strip_xmp {
        let meta_holders: Vec<ObjectId> = doc
            .objects
            .iter()
            .filter_map(|(&id, obj)| {
                let dict = match obj {
                    Object::Dictionary(d) => d,
                    Object::Stream(s) => &s.dict,
                    _ => return None,
                };
                if dict.has(b"Metadata") {
                    Some(id)
                } else {
                    None
                }
            })
            .collect();
        for holder_id in meta_holders {
            if let Ok(obj) = doc.get_object_mut(holder_id) {
                let removed = match obj {
                    Object::Dictionary(d) => d.remove(b"Metadata"),
                    Object::Stream(s) => s.dict.remove(b"Metadata"),
                    _ => None,
                };
                if let Some(Object::Reference(meta_id)) = removed {
                    objects_to_remove.push(meta_id);
                }
            }
        }
    }

    for id in objects_to_remove {
        doc.objects.remove(&id);
    }

    // Drop unreferenced objects cleanly
    doc.prune_objects();

    let target_dir = resolve_pdf_image_target_dir(input_path, destination)?;
    let stem = input_path
        .file_stem()
        .and_then(|s| s.to_str())
        .ok_or_else(|| anyhow!("Nom de fichier PDF invalide"))?;

    let base_name = format!("{}_nettoye", stem);
    let mut candidate = target_dir.join(format!("{}.pdf", base_name));
    if !destination.overwrite_existing {
        let mut counter = 1;
        while candidate.exists() {
            candidate = target_dir.join(format!("{} ({}).pdf", base_name, counter));
            counter += 1;
        }
    }

    let mut pdf_bytes = Vec::new();
    doc.save_to(&mut pdf_bytes)?;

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
