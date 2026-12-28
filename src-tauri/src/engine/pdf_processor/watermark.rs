use anyhow::{anyhow, Result};
use lopdf::{dictionary, Document, Object, Stream};
use serde::{Deserialize, Serialize};
use std::path::Path;

use super::{resolve_pdf_image_target_dir, PdfPageImageResult};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WatermarkedPdfPage {
    pub jpeg_bytes: Vec<u8>,
    pub width: u32,
    pub height: u32,
    pub page_width_pt: f32,
    pub page_height_pt: f32,
}

/// Assembles a brand-new, fully flattened (rasterized) PDF from JPEG page renders
/// so embedded watermarks cannot be selected or removed by PDF editors.
pub fn save_watermarked_pdf(
    input_path: &Path,
    pages: &[WatermarkedPdfPage],
    destination: &super::super::file_manager::DestinationConfig,
) -> Result<PdfPageImageResult> {
    if pages.is_empty() {
        return Err(anyhow!("Aucune page à enregistrer dans le PDF filigrané"));
    }

    let target_dir = resolve_pdf_image_target_dir(input_path, destination)?;
    let stem = input_path
        .file_stem()
        .and_then(|s| s.to_str())
        .ok_or_else(|| anyhow!("Nom de fichier PDF invalide"))?;

    let base_name = format!("{}_filigrane", stem);
    let mut candidate = target_dir.join(format!("{}.pdf", base_name));
    if !destination.overwrite_existing {
        let mut counter = 1;
        while candidate.exists() {
            candidate = target_dir.join(format!("{} ({}).pdf", base_name, counter));
            counter += 1;
        }
    }

    let mut doc = Document::with_version("1.5");
    let pages_id = doc.new_object_id();
    let mut page_ids: Vec<Object> = Vec::with_capacity(pages.len());

    for page in pages {
        if page.jpeg_bytes.is_empty() || page.width == 0 || page.height == 0 {
            return Err(anyhow!("Données de page filigranée invalides"));
        }
        let w_pt = page.page_width_pt.max(1.0);
        let h_pt = page.page_height_pt.max(1.0);

        let img_dict = dictionary! {
            "Type" => "XObject",
            "Subtype" => "Image",
            "Width" => page.width as i64,
            "Height" => page.height as i64,
            "ColorSpace" => "DeviceRGB",
            "BitsPerComponent" => 8,
            "Filter" => "DCTDecode",
        };
        let img_stream = Stream::new(img_dict, page.jpeg_bytes.clone());
        let img_id = doc.add_object(img_stream);

        let content = format!("q {:.3} 0 0 {:.3} 0 0 cm /Im0 Do Q", w_pt, h_pt);
        let content_id = doc.add_object(Stream::new(dictionary! {}, content.into_bytes()));

        let resources = dictionary! {
            "XObject" => dictionary! {
                "Im0" => img_id,
            },
        };
        let page_dict = dictionary! {
            "Type" => "Page",
            "Parent" => pages_id,
            "MediaBox" => vec![0.into(), 0.into(), w_pt.into(), h_pt.into()],
            "Resources" => resources,
            "Contents" => content_id,
        };
        let page_id = doc.add_object(page_dict);
        page_ids.push(page_id.into());
    }

    let pages_dict = dictionary! {
        "Type" => "Pages",
        "Kids" => page_ids,
        "Count" => pages.len() as i64,
    };
    doc.objects.insert(pages_id, Object::Dictionary(pages_dict));

    let catalog_id = doc.add_object(dictionary! {
        "Type" => "Catalog",
        "Pages" => pages_id,
    });
    doc.trailer.set("Root", catalog_id);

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
