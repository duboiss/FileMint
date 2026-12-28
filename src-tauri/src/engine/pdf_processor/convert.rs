use anyhow::{anyhow, Result};
use lopdf::{dictionary, Document, Object, Stream};
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PdfPageImageResult {
    pub output_path: String,
    pub file_name: String,
    pub size_bytes: u64,
}

fn flatten_alpha_to_white(img: image::DynamicImage) -> image::DynamicImage {
    if !img.color().has_alpha() {
        return img;
    }
    let (w, h) = (img.width(), img.height());
    let rgba = img.to_rgba8();
    let mut rgb = image::ImageBuffer::new(w, h);
    for (x, y, pixel) in rgba.enumerate_pixels() {
        let alpha = (pixel[3] as f32) / 255.0;
        let r = ((pixel[0] as f32) * alpha + 255.0 * (1.0 - alpha)) as u8;
        let g = ((pixel[1] as f32) * alpha + 255.0 * (1.0 - alpha)) as u8;
        let b = ((pixel[2] as f32) * alpha + 255.0 * (1.0 - alpha)) as u8;
        rgb.put_pixel(x, y, image::Rgb([r, g, b]));
    }
    image::DynamicImage::ImageRgb8(rgb)
}

fn is_webp_bytes(bytes: &[u8]) -> bool {
    bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP"
}

pub(crate) fn resolve_pdf_image_target_dir(
    input_path: &Path,
    destination: &super::super::file_manager::DestinationConfig,
) -> Result<PathBuf> {
    let parent_dir = input_path.parent().unwrap_or_else(|| Path::new("."));
    match &destination.mode {
        super::super::file_manager::DestinationMode::FileMintSubfolder => {
            let folder_name = destination
                .subfolder_name
                .as_deref()
                .map(|s| s.trim())
                .filter(|s| !s.is_empty())
                .unwrap_or("FileMint");
            if folder_name.contains('/') || folder_name.contains('\\') || folder_name.contains("..")
            {
                return Err(anyhow!(
                    "Nom de sous-dossier invalide : les séparateurs de chemin et '..' sont interdits"
                ));
            }
            let subfolder = parent_dir.join(folder_name);
            if !subfolder.exists() {
                std::fs::create_dir_all(&subfolder)?;
            }
            Ok(subfolder)
        }
        super::super::file_manager::DestinationMode::SameAsOriginal => Ok(parent_dir.to_path_buf()),
        super::super::file_manager::DestinationMode::Custom(path_str) => {
            super::super::file_manager::validate_and_sanitize_destination_dir(path_str)
        }
    }
}

#[allow(clippy::too_many_arguments)]
pub fn save_pdf_page_image(
    input_path: &Path,
    page_num: u32,
    total_pages: u32,
    image_bytes: &[u8],
    format: &str,
    quality: u8,
    lossless: bool,
    transparent_bg: bool,
    destination: &super::super::file_manager::DestinationConfig,
) -> Result<PdfPageImageResult> {
    let normalized_ext = match format.trim().to_ascii_lowercase().as_str() {
        "jpg" => "jpg",
        "jpeg" => "jpeg",
        "png" => "png",
        "webp" => "webp",
        other => {
            return Err(anyhow!(
                "Format d'image non supporté : '{}' (attendu : jpg, jpeg, png ou webp)",
                other
            ));
        }
    };

    if image_bytes.is_empty() {
        return Err(anyhow!("Données d'image vides pour la page {}", page_num));
    }

    let target_dir = resolve_pdf_image_target_dir(input_path, destination)?;
    let stem = input_path
        .file_stem()
        .and_then(|s| s.to_str())
        .ok_or_else(|| anyhow!("Nom de fichier PDF invalide"))?;

    let pad_width = total_pages.max(page_num).max(10).to_string().len().max(2);
    let base_name = format!("{}_page_{:0width$}", stem, page_num, width = pad_width);

    let mut candidate = target_dir.join(format!("{}.{}", base_name, normalized_ext));
    if !destination.overwrite_existing {
        let mut counter = 1;
        while candidate.exists() {
            candidate = target_dir.join(format!("{} ({}).{}", base_name, counter, normalized_ext));
            counter += 1;
        }
    }

    let effective_quality = quality.clamp(1, 100);

    let output_bytes: Vec<u8> =
        if normalized_ext == "webp" && !lossless && is_webp_bytes(image_bytes) {
            // WebView already encoded true lossy WebP with requested quality
            image_bytes.to_vec()
        } else {
            let mut img = image::load_from_memory(image_bytes).map_err(|e| {
                anyhow!(
                    "Impossible de décoder le rendu de la page {} : {}",
                    page_num,
                    e
                )
            })?;

            let target_format = match normalized_ext {
                "jpg" | "jpeg" => image::ImageFormat::Jpeg,
                "png" => image::ImageFormat::Png,
                "webp" => image::ImageFormat::WebP,
                _ => unreachable!(),
            };

            if !transparent_bg && !matches!(target_format, image::ImageFormat::Jpeg) {
                img = flatten_alpha_to_white(img);
            }

            let (encoded, _) = super::super::image_processor::encode_single_image(
                &img,
                target_format,
                effective_quality,
                lossless || target_format == image::ImageFormat::Png,
                true,
            )?;
            encoded
        };

    let (temp_path, guard) = super::super::file_manager::create_temp_target(&candidate)?;
    std::fs::write(&temp_path, &output_bytes)?;
    super::super::file_manager::commit_temp_file(&temp_path, &candidate, guard)?;

    let file_name = candidate
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("")
        .to_string();

    Ok(PdfPageImageResult {
        output_path: candidate.to_string_lossy().to_string(),
        file_name,
        size_bytes: output_bytes.len() as u64,
    })
}

pub(crate) fn resolve_output_dir(
    input_path: &Path,
    destination: &super::super::file_manager::DestinationConfig,
) -> Result<PathBuf> {
    resolve_pdf_image_target_dir(input_path, destination)
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ImagesToPdfPageSize {
    A4,
    Letter,
    FitImage,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ImagesToPdfOrientation {
    Auto,
    Portrait,
    Landscape,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ImagesToPdfOptions {
    pub page_size: ImagesToPdfPageSize,
    pub orientation: ImagesToPdfOrientation,
    pub margin_pt: f32,
    pub jpeg_quality: u8,
    pub output_name: String,
}

fn sanitize_pdf_output_stem(raw: &str) -> String {
    let trimmed = raw.trim().trim_end_matches(".pdf").trim_end_matches(".PDF");
    let cleaned: String = trimmed
        .chars()
        .map(|c| {
            if matches!(c, '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|') {
                '_'
            } else {
                c
            }
        })
        .collect();
    let final_stem = cleaned.trim().trim_matches('.');
    if final_stem.is_empty() {
        "images_combinees".to_string()
    } else {
        final_stem.to_string()
    }
}

/// Converts an ordered list of image files into a single multi-page PDF entirely locally.
pub fn save_images_as_pdf(
    input_paths: &[PathBuf],
    options: &ImagesToPdfOptions,
    destination: &super::super::file_manager::DestinationConfig,
) -> Result<PdfPageImageResult> {
    if input_paths.is_empty() {
        return Err(anyhow!("Aucune image sélectionnée pour créer le PDF"));
    }

    let first_input = &input_paths[0];
    let target_dir = resolve_pdf_image_target_dir(first_input, destination)?;
    let stem = sanitize_pdf_output_stem(&options.output_name);

    let mut candidate = target_dir.join(format!("{}.pdf", stem));
    if !destination.overwrite_existing {
        let mut counter = 1;
        while candidate.exists() {
            candidate = target_dir.join(format!("{} ({}).pdf", stem, counter));
            counter += 1;
        }
    }

    let quality = options.jpeg_quality.clamp(40, 100);
    let margin = options.margin_pt.clamp(0.0, 100.0);

    let mut doc = Document::with_version("1.5");
    let pages_id = doc.new_object_id();
    let mut page_ids: Vec<Object> = Vec::with_capacity(input_paths.len());

    for path in input_paths {
        let img = image::open(path).map_err(|e| {
            anyhow!(
                "Impossible de lire l'image '{}' : {}",
                path.file_name().and_then(|n| n.to_str()).unwrap_or(""),
                e
            )
        })?;

        // Flatten any alpha channel onto a clean white page background
        let rgb_img = flatten_alpha_to_white(img).to_rgb8();
        let (orig_w, orig_h) = (rgb_img.width(), rgb_img.height());
        if orig_w == 0 || orig_h == 0 {
            continue;
        }

        // Downscale extreme resolutions slightly when quality < 95 to keep PDF size reasonable
        let max_edge = if quality < 95 { 2400 } else { 4096 };
        let final_rgb = if orig_w.max(orig_h) > max_edge {
            let scale = max_edge as f32 / orig_w.max(orig_h) as f32;
            let nw = (orig_w as f32 * scale).round().max(1.0) as u32;
            let nh = (orig_h as f32 * scale).round().max(1.0) as u32;
            image::imageops::resize(&rgb_img, nw, nh, image::imageops::FilterType::Lanczos3)
        } else {
            rgb_img
        };

        let (img_w, img_h) = (final_rgb.width(), final_rgb.height());
        let mut jpeg_bytes = Vec::new();
        let mut encoder =
            image::codecs::jpeg::JpegEncoder::new_with_quality(&mut jpeg_bytes, quality);
        encoder.encode(
            final_rgb.as_raw(),
            img_w,
            img_h,
            image::ExtendedColorType::Rgb8,
        )?;

        // Compute page dimensions in PDF points
        let (page_w, page_h) = match options.page_size {
            ImagesToPdfPageSize::FitImage => {
                // Convert image px to points using a sensible 150 DPI default, clamped within PDF bounds
                let pw = (orig_w as f32 * 72.0 / 150.0).clamp(72.0, 2000.0);
                let ph = (orig_h as f32 * 72.0 / 150.0).clamp(72.0, 2000.0);
                (pw, ph)
            }
            ImagesToPdfPageSize::A4 | ImagesToPdfPageSize::Letter => {
                let (base_w, base_h) = match options.page_size {
                    ImagesToPdfPageSize::A4 => (595.28_f32, 841.89_f32),
                    ImagesToPdfPageSize::Letter => (612.0_f32, 792.0_f32),
                    ImagesToPdfPageSize::FitImage => unreachable!(),
                };
                match options.orientation {
                    ImagesToPdfOrientation::Portrait => (base_w, base_h),
                    ImagesToPdfOrientation::Landscape => (base_h, base_w),
                    ImagesToPdfOrientation::Auto => {
                        if orig_w > orig_h {
                            (base_h, base_w)
                        } else {
                            (base_w, base_h)
                        }
                    }
                }
            }
        };

        let eff_margin = if matches!(options.page_size, ImagesToPdfPageSize::FitImage) {
            0.0
        } else {
            margin.min((page_w.min(page_h) - 20.0).max(0.0) / 2.0)
        };
        let avail_w = (page_w - 2.0 * eff_margin).max(1.0);
        let avail_h = (page_h - 2.0 * eff_margin).max(1.0);

        let img_aspect = img_w as f32 / img_h as f32;
        let box_aspect = avail_w / avail_h;
        let (draw_w, draw_h) = if img_aspect > box_aspect {
            (avail_w, avail_w / img_aspect)
        } else {
            (avail_h * img_aspect, avail_h)
        };
        let offset_x = eff_margin + (avail_w - draw_w) / 2.0;
        let offset_y = eff_margin + (avail_h - draw_h) / 2.0;

        let img_dict = dictionary! {
            "Type" => "XObject",
            "Subtype" => "Image",
            "Width" => img_w as i64,
            "Height" => img_h as i64,
            "ColorSpace" => "DeviceRGB",
            "BitsPerComponent" => 8,
            "Filter" => "DCTDecode",
        };
        let img_id = doc.add_object(Stream::new(img_dict, jpeg_bytes));

        let content = format!(
            "q {:.3} 0 0 {:.3} {:.3} {:.3} cm /Im0 Do Q",
            draw_w, draw_h, offset_x, offset_y
        );
        let content_id = doc.add_object(Stream::new(dictionary! {}, content.into_bytes()));

        let resources = dictionary! {
            "XObject" => dictionary! {
                "Im0" => img_id,
            },
        };
        let page_dict = dictionary! {
            "Type" => "Page",
            "Parent" => pages_id,
            "MediaBox" => vec![0.into(), 0.into(), page_w.into(), page_h.into()],
            "Resources" => resources,
            "Contents" => content_id,
        };
        let page_id = doc.add_object(page_dict);
        page_ids.push(page_id.into());
    }

    if page_ids.is_empty() {
        return Err(anyhow!("Aucune image valide n'a pu être convertie en PDF"));
    }

    let pages_dict = dictionary! {
        "Type" => "Pages",
        "Kids" => page_ids.clone(),
        "Count" => page_ids.len() as i64,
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
