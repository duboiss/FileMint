use anyhow::{anyhow, Result};
use base64::engine::general_purpose::STANDARD as BASE64;
use base64::Engine;
use lopdf::{Document, Object};
use serde::{Deserialize, Serialize};
use std::io::Cursor;
use std::path::Path;

use super::load_pdf_document;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum PdfCompressionProfile {
    Readable, // Office docs (~200-250 DPI)
    Balanced, // Recommended balance (~150 DPI)
    Compact,  // Aggressive scan compression (~96-120 DPI)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PdfCompressionOptions {
    pub profile: PdfCompressionProfile,
    pub optimize_structure: bool,
    pub recompress_images: bool,
    #[serde(default)]
    pub target_size_kb: Option<u32>,
}

impl Default for PdfCompressionOptions {
    fn default() -> Self {
        Self {
            profile: PdfCompressionProfile::Balanced,
            optimize_structure: true,
            recompress_images: true,
            target_size_kb: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PdfResultInfo {
    pub original_bytes: u64,
    pub compressed_bytes: u64,
    pub saved_percentage: f32,
    pub pages_count: u32,
    pub image_count_optimized: u32,
}

fn get_stream_image_bytes(stream: &lopdf::Stream) -> Option<std::borrow::Cow<'_, [u8]>> {
    // 1. Try standard decompression (handles FlateDecode, LZWDecode, ASCII85, etc.)
    if let Ok(decompressed) = stream.decompressed_content() {
        return Some(std::borrow::Cow::Owned(decompressed));
    }

    // 2. Check if stream is multi-filtered with FlateDecode + DCTDecode:
    // In many CAD/architectural or Adobe PDFs, a JPEG stream is also wrapped in FlateDecode.
    // lopdf's decompressed_content() fails on DCTDecode, so we manually inflate the zlib wrapper.
    let has_flate = stream
        .dict
        .get(b"Filter")
        .is_ok_and(|filter_obj| match filter_obj {
            Object::Name(name) => name == b"FlateDecode",
            Object::Array(arr) => arr
                .iter()
                .any(|item| item.as_name().is_ok_and(|n| n == b"FlateDecode")),
            _ => false,
        })
        || (stream.content.len() >= 2 && stream.content[0] == 0x78);

    if has_flate && !stream.content.is_empty() {
        use flate2::read::ZlibDecoder;
        use std::io::Read;
        let mut z = ZlibDecoder::new(&stream.content[..]);
        let mut deflated = Vec::new();
        if z.read_to_end(&mut deflated).is_ok() && !deflated.is_empty() {
            return Some(std::borrow::Cow::Owned(deflated));
        }
    }

    // 3. Raw DCTDecode (JPEG directly in stream.content):
    let is_dct = stream
        .dict
        .get(b"Filter")
        .is_ok_and(|filter_obj| match filter_obj {
            Object::Name(name) => name == b"DCTDecode",
            Object::Array(arr) => arr
                .iter()
                .any(|item| item.as_name().is_ok_and(|n| n == b"DCTDecode")),
            _ => false,
        })
        || stream.content.starts_with(&[0xFF, 0xD8]);

    if is_dct && !stream.content.is_empty() {
        return Some(std::borrow::Cow::Borrowed(&stream.content));
    }

    None
}

fn is_image_pure_grayscale(img: &image::DynamicImage) -> bool {
    match img {
        image::DynamicImage::ImageLuma8(_) | image::DynamicImage::ImageLuma16(_) => true,
        image::DynamicImage::ImageRgb8(rgb) => {
            let (chunks, _) = rgb.as_raw().as_chunks::<3>();
            if chunks.is_empty() {
                return false;
            }
            let step = (chunks.len() / 50).clamp(1, 100);
            for chunk in chunks.iter().step_by(step) {
                if chunk[0] != chunk[1] || chunk[1] != chunk[2] {
                    return false;
                }
            }
            true
        }
        image::DynamicImage::ImageRgba8(rgba) => {
            let (chunks, _) = rgba.as_raw().as_chunks::<4>();
            if chunks.is_empty() {
                return false;
            }
            let step = (chunks.len() / 50).clamp(1, 100);
            for chunk in chunks.iter().step_by(step) {
                if chunk[0] != chunk[1] || chunk[1] != chunk[2] {
                    return false;
                }
            }
            true
        }
        _ => false,
    }
}

fn extract_dynamic_image_from_stream(
    doc: &Document,
    stream: &lopdf::Stream,
) -> Option<(image::DynamicImage, bool, bool)> {
    let has_smask = stream.dict.get(b"SMask").is_ok() || stream.dict.get(b"Mask").is_ok();
    let orig_is_gray = stream
        .dict
        .get(b"ColorSpace")
        .is_ok_and(|cs| cs.as_name().is_ok_and(|n| n == b"DeviceGray"));

    // 1. First attempt: standard image load from decompressed or DCT bytes (handles JPEG, PNG, etc.)
    if let Some(image_data) = get_stream_image_bytes(stream) {
        if let Ok(img) = image::load_from_memory(&image_data) {
            return Some((img, orig_is_gray, has_smask));
        }
    }

    // 2. Second attempt: Raw raster samples from decompressed Flate/uncompressed stream
    let w = stream.dict.get(b"Width").ok()?.as_i64().ok()? as u32;
    let h = stream.dict.get(b"Height").ok()?.as_i64().ok()? as u32;
    if w == 0 || h == 0 {
        return None;
    }

    let bpc = stream
        .dict
        .get(b"BitsPerComponent")
        .ok()
        .and_then(|v| v.as_i64().ok())
        .unwrap_or(8) as u32;

    if bpc != 8 {
        return None;
    }

    let decompressed = stream.decompressed_content().ok()?;
    let pixel_count = (w as usize).checked_mul(h as usize)?;

    // Inspect ColorSpace
    let cs_obj = stream.dict.get(b"ColorSpace").ok();
    let resolved_cs = match cs_obj {
        Some(Object::Reference(ref_id)) => doc.objects.get(ref_id),
        Some(other) => Some(other),
        None => None,
    };

    // Case A: /DeviceRGB or 3 channels
    let is_rgb = match resolved_cs {
        Some(Object::Name(name)) => name == b"DeviceRGB",
        Some(Object::Array(arr)) => arr.first().is_some_and(|item| {
            item.as_name()
                .is_ok_and(|n| n == b"DeviceRGB" || n == b"ICCBased")
        }),
        _ => false,
    };
    if (is_rgb || decompressed.len() >= pixel_count * 3) && decompressed.len() >= pixel_count * 3 {
        if let Some(rgb_img) =
            image::RgbImage::from_raw(w, h, decompressed[..pixel_count * 3].to_vec())
        {
            return Some((
                image::DynamicImage::ImageRgb8(rgb_img),
                orig_is_gray,
                has_smask,
            ));
        }
    }

    // Case B: /DeviceGray or 1 channel
    let is_gray = orig_is_gray
        || match resolved_cs {
            Some(Object::Name(name)) => name == b"DeviceGray",
            _ => false,
        };
    if (is_gray || decompressed.len() == pixel_count) && decompressed.len() >= pixel_count {
        if let Some(gray_img) =
            image::GrayImage::from_raw(w, h, decompressed[..pixel_count].to_vec())
        {
            return Some((image::DynamicImage::ImageLuma8(gray_img), true, has_smask));
        }
    }

    // Case C: /DeviceCMYK (4 channels)
    let is_cmyk = match resolved_cs {
        Some(Object::Name(name)) => name == b"DeviceCMYK",
        _ => false,
    };
    if (is_cmyk || decompressed.len() >= pixel_count * 4) && decompressed.len() >= pixel_count * 4 {
        let (cmyk_chunks, _) = decompressed[..pixel_count * 4].as_chunks::<4>();
        let mut rgb_data = Vec::with_capacity(pixel_count * 3);
        for chunk in cmyk_chunks {
            let (c, m, y, k) = (
                chunk[0] as u32,
                chunk[1] as u32,
                chunk[2] as u32,
                chunk[3] as u32,
            );
            let r = ((255 - c) * (255 - k) / 255) as u8;
            let g = ((255 - m) * (255 - k) / 255) as u8;
            let b = ((255 - y) * (255 - k) / 255) as u8;
            rgb_data.push(r);
            rgb_data.push(g);
            rgb_data.push(b);
        }
        if let Some(rgb_img) = image::RgbImage::from_raw(w, h, rgb_data) {
            return Some((image::DynamicImage::ImageRgb8(rgb_img), false, has_smask));
        }
    }

    // Case D: /Indexed [/Indexed, base, hival, lookup]
    if let Some(Object::Array(arr)) = resolved_cs {
        if arr
            .first()
            .is_some_and(|n| n.as_name().is_ok_and(|name| name == b"Indexed"))
        {
            let palette_bytes: Option<Vec<u8>> = match arr.get(3) {
                Some(Object::String(bytes, _)) => Some(bytes.clone()),
                Some(Object::Reference(pal_ref)) => {
                    if let Some(Object::Stream(pal_stream)) = doc.objects.get(pal_ref) {
                        pal_stream.decompressed_content().ok()
                    } else {
                        None
                    }
                }
                _ => None,
            };

            if let Some(palette) = palette_bytes {
                if decompressed.len() >= pixel_count {
                    let mut rgb_data = Vec::with_capacity(pixel_count * 3);
                    for &idx in &decompressed[..pixel_count] {
                        let i = (idx as usize) * 3;
                        if i + 2 < palette.len() {
                            rgb_data.push(palette[i]);
                            rgb_data.push(palette[i + 1]);
                            rgb_data.push(palette[i + 2]);
                        } else {
                            rgb_data.push(idx);
                            rgb_data.push(idx);
                            rgb_data.push(idx);
                        }
                    }
                    if let Some(rgb_img) = image::RgbImage::from_raw(w, h, rgb_data) {
                        return Some((image::DynamicImage::ImageRgb8(rgb_img), false, has_smask));
                    }
                }
            }
        }
    }

    None
}

pub(super) fn compress_doc_internal(
    mut doc: Document,
    target_jpeg_quality: u8,
    target_max_dim: u32,
    recompress_images: bool,
    optimize_structure: bool,
    recompress_flate: bool,
) -> Result<(Vec<u8>, u32)> {
    let mut image_count_optimized = 0;

    if recompress_images {
        let object_ids: Vec<_> = doc.objects.keys().cloned().collect();
        for id in object_ids {
            let extracted = {
                if let Some(Object::Stream(stream)) = doc.objects.get(&id) {
                    let is_image = stream
                        .dict
                        .get(b"Subtype")
                        .is_ok_and(|val| val.as_name().is_ok_and(|name| name == b"Image"));
                    if is_image {
                        extract_dynamic_image_from_stream(&doc, stream)
                    } else {
                        None
                    }
                } else {
                    None
                }
            };

            if let Some((dynamic_img, orig_is_gray, has_smask)) = extracted {
                let orig_stream_len = if let Some(Object::Stream(s)) = doc.objects.get(&id) {
                    s.content.len()
                } else {
                    continue;
                };

                let (orig_w, orig_h) = (dynamic_img.width(), dynamic_img.height());
                // Do not alter spatial dimensions if image relies on an SMask transparency mask
                let should_resize =
                    !has_smask && (orig_w > target_max_dim || orig_h > target_max_dim);

                let resized_img = if should_resize {
                    dynamic_img.thumbnail(target_max_dim, target_max_dim)
                } else {
                    dynamic_img
                };

                let is_grayscale = orig_is_gray
                    || resized_img.color() == image::ColorType::L8
                    || is_image_pure_grayscale(&resized_img);

                let (final_img, colorspace_name) = if is_grayscale {
                    (
                        image::DynamicImage::ImageLuma8(resized_img.to_luma8()),
                        b"DeviceGray".as_slice(),
                    )
                } else {
                    (
                        image::DynamicImage::ImageRgb8(resized_img.to_rgb8()),
                        b"DeviceRGB".as_slice(),
                    )
                };

                let mut recompressed_bytes = Vec::new();
                let mut cursor = Cursor::new(&mut recompressed_bytes);
                let mut encoder = image::codecs::jpeg::JpegEncoder::new_with_quality(
                    &mut cursor,
                    target_jpeg_quality,
                );

                if encoder.encode_image(&final_img).is_ok()
                    && recompressed_bytes.len() < orig_stream_len
                {
                    if let Some(Object::Stream(stream)) = doc.objects.get_mut(&id) {
                        stream.set_plain_content(recompressed_bytes);
                        stream
                            .dict
                            .set("Filter", Object::Name(b"DCTDecode".to_vec()));
                        stream.dict.remove(b"DecodeParms");
                        stream
                            .dict
                            .set("Width", Object::Integer(final_img.width() as i64));
                        stream
                            .dict
                            .set("Height", Object::Integer(final_img.height() as i64));
                        stream
                            .dict
                            .set("ColorSpace", Object::Name(colorspace_name.to_vec()));
                        stream.dict.set("BitsPerComponent", Object::Integer(8));
                        image_count_optimized += 1;
                    }
                }
            }
        }
    }

    if optimize_structure {
        // Strip embedded page thumbnails (/Thumb) so they get garbage-collected by prune_objects
        let page_ids: Vec<lopdf::ObjectId> = doc.get_pages().values().cloned().collect();
        for page_id in page_ids {
            if let Ok(Object::Dictionary(ref mut dict)) = doc.get_object_mut(page_id) {
                dict.remove(b"Thumb");
            }
        }

        doc.prune_objects();
        if recompress_flate {
            doc.compress();
        }
    }

    let mut output_bytes = Vec::new();
    doc.save_to(&mut output_bytes)?;

    Ok((output_bytes, image_count_optimized))
}

pub(super) fn ensure_document_decrypted(doc: &mut Document) -> Result<()> {
    if doc.is_encrypted() && doc.decrypt("").is_err() {
        return Err(anyhow!("Le document PDF est protégé par mot de passe."));
    }
    Ok(())
}

pub fn compress_pdf(
    input_path: &Path,
    output_path: &Path,
    options: &PdfCompressionOptions,
) -> Result<PdfResultInfo> {
    let original_bytes = std::fs::metadata(input_path)?.len();
    let mut doc = load_pdf_document(input_path)
        .map_err(|e| anyhow!("Impossible de lire le document PDF : {}", e))?;

    ensure_document_decrypted(&mut doc)?;

    let pages_count = doc.get_pages().len() as u32;

    let (final_bytes, image_count_optimized) = if let Some(target_kb) = options.target_size_kb {
        let target_bytes = (target_kb as u64) * 1024;

        let has_raster_images = options.recompress_images
            && doc.objects.values().any(|obj| {
                if let Object::Stream(stream) = obj {
                    stream
                        .dict
                        .get(b"Subtype")
                        .is_ok_and(|val| val.as_name().is_ok_and(|name| name == b"Image"))
                } else {
                    false
                }
            });

        // Fast-path: If the file is already within the target size, or if it has no raster images, run a single structure optimization pass.
        if original_bytes <= target_bytes || !has_raster_images {
            compress_doc_internal(doc, 85, 2400, false, options.optimize_structure, true)?
        } else {
            let tiers = [
                (85u8, 2000u32),
                (70u8, 1500u32),
                (55u8, 1100u32),
                (40u8, 850u32),
                (25u8, 650u32),
            ];

            // If target is very close to original (>= 90%), test if structure-only compression suffices
            let structure_only_suffices = if target_bytes >= (original_bytes * 9 / 10) {
                if let Ok((light_bytes, _)) = compress_doc_internal(
                    doc.clone(),
                    85,
                    2400,
                    false,
                    options.optimize_structure,
                    true,
                ) {
                    if (light_bytes.len() as u64) <= target_bytes {
                        Some(light_bytes)
                    } else {
                        None
                    }
                } else {
                    None
                }
            } else {
                None
            };

            if let Some(light_bytes) = structure_only_suffices {
                (light_bytes, 0)
            } else {
                // Binary search across progressive tiers using ultra-fast probes (recompress_flate = false)
                let mut best_tier_index: Option<usize> = None;
                let mut low = 0;
                let mut high = tiers.len() - 1;

                while low <= high {
                    let mid = (low + high) / 2;
                    let (q, dim) = tiers[mid];

                    if let Ok((tier_buf, count)) = compress_doc_internal(
                        doc.clone(),
                        q,
                        dim,
                        options.recompress_images,
                        options.optimize_structure,
                        false, // Fast probe without full Zlib Flate recompression
                    ) {
                        let len = tier_buf.len() as u64;

                        // If no images could be optimized at all, further image quality tiers won't help
                        if count == 0 {
                            break;
                        }

                        if len <= target_bytes {
                            best_tier_index = Some(mid);
                            if mid == 0 {
                                break;
                            }
                            high = mid - 1;
                        } else {
                            if best_tier_index.is_none() {
                                best_tier_index = Some(mid);
                            }
                            low = mid + 1;
                        }
                    } else {
                        break;
                    }
                }

                // Apply full final compression (with recompress_flate = true) once on the selected winning tier
                let (final_q, final_dim) = match best_tier_index {
                    Some(idx) => tiers[idx],
                    None => (tiers.last().unwrap().0, tiers.last().unwrap().1),
                };

                compress_doc_internal(
                    doc,
                    final_q,
                    final_dim,
                    options.recompress_images,
                    options.optimize_structure,
                    true, // Single final full Flate pass
                )?
            }
        }
    } else {
        // Standard profile-based compression
        let (target_jpeg_quality, target_max_dim) = match options.profile {
            PdfCompressionProfile::Readable => (85u8, 2400u32),
            PdfCompressionProfile::Balanced => (70u8, 1600u32),
            PdfCompressionProfile::Compact => (50u8, 1000u32),
        };

        compress_doc_internal(
            doc,
            target_jpeg_quality,
            target_max_dim,
            options.recompress_images,
            options.optimize_structure,
            true,
        )?
    };

    let (compressed_bytes, image_count_optimized) = if (final_bytes.len() as u64) >= original_bytes
    {
        // Never emit a PDF larger than the input (matches generate_pdf_preview clamping).
        if input_path != output_path {
            std::fs::copy(input_path, output_path)?;
        }
        (original_bytes, 0)
    } else {
        std::fs::write(output_path, &final_bytes)?;
        (final_bytes.len() as u64, image_count_optimized)
    };
    let saved_percentage = if original_bytes > 0 {
        let diff = (original_bytes as f64) - (compressed_bytes as f64);
        ((diff / (original_bytes as f64)) * 100.0).max(0.0) as f32
    } else {
        0.0
    };

    Ok(PdfResultInfo {
        original_bytes,
        compressed_bytes,
        saved_percentage,
        pages_count,
        image_count_optimized,
    })
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PdfPreviewResponse {
    pub original_page_pdf_base64: String,
    pub compressed_page_pdf_base64: String,
    pub original_bytes: u64,
    pub estimated_bytes: u64,
    pub saved_percentage: f32,
    pub total_pages: u32,
}

fn extract_page_one_doc(mut doc: Document) -> Result<Document> {
    let page_count = doc.get_pages().len() as u32;
    if page_count > 1 {
        let to_delete: Vec<u32> = (2..=page_count).collect();
        doc.delete_pages(&to_delete);
    }
    doc.prune_objects();
    Ok(doc)
}

pub fn generate_pdf_preview(
    input_path: &Path,
    options: &PdfCompressionOptions,
) -> Result<PdfPreviewResponse> {
    let original_bytes = std::fs::metadata(input_path)?.len();
    let mut doc = load_pdf_document(input_path)
        .map_err(|e| anyhow!("Impossible de lire le document PDF : {}", e))?;

    ensure_document_decrypted(&mut doc)?;

    let total_pages = doc.get_pages().len() as u32;
    if total_pages == 0 {
        return Err(anyhow!("Le document PDF ne contient aucune page valide."));
    }

    let (orig_page_bytes, _) = if total_pages == 1 {
        let raw = std::fs::read(input_path)?;
        (raw, doc.clone())
    } else {
        let mut orig_doc = extract_page_one_doc(doc.clone())?;
        let mut bytes = Vec::new();
        orig_doc.save_to(&mut bytes)?;
        (bytes, orig_doc)
    };

    let (target_jpeg_quality, target_max_dim) = if let Some(target_kb) = options.target_size_kb {
        let target_bytes = (target_kb as u64) * 1024;
        let ratio = if original_bytes > 0 {
            (target_bytes as f64) / (original_bytes as f64)
        } else {
            1.0
        };
        let (q, dim) = if ratio >= 0.8 {
            (85u8, 2000u32)
        } else if ratio >= 0.6 {
            (70u8, 1500u32)
        } else if ratio >= 0.45 {
            (55u8, 1100u32)
        } else if ratio >= 0.3 {
            (40u8, 850u32)
        } else {
            (25u8, 650u32)
        };
        (q, dim)
    } else {
        match options.profile {
            PdfCompressionProfile::Readable => (85u8, 2400u32),
            PdfCompressionProfile::Balanced => (70u8, 1600u32),
            PdfCompressionProfile::Compact => (50u8, 1000u32),
        }
    };

    let (estimated_bytes, saved_percentage) = if let Some(target_kb) = options.target_size_kb {
        let target_bytes = (target_kb as u64) * 1024;
        let est = std::cmp::min(original_bytes, target_bytes);
        let pct = if original_bytes > 0 && original_bytes > est {
            (((original_bytes - est) as f64 / original_bytes as f64) * 100.0) as f32
        } else {
            0.0
        };
        (est, pct)
    } else {
        // Empirical probe: run compress_doc_internal directly on cloned doc in memory.
        // For documents up to 25 pages, compressing the full document in memory gives
        // a 100% single-byte exact match with actual compress_pdf execution.
        // For documents with > 25 pages, we extract and compress a 3-page sample and
        // measure the actual empirical compression ratio.
        let probe_result = if total_pages <= 25 {
            compress_doc_internal(
                doc.clone(),
                target_jpeg_quality,
                target_max_dim,
                options.recompress_images,
                options.optimize_structure,
                true,
            )
            .map(|(bytes, _)| {
                let est = std::cmp::min(original_bytes, bytes.len() as u64);
                let pct = if original_bytes > 0 && original_bytes > est {
                    (((original_bytes - est) as f64 / original_bytes as f64) * 100.0) as f32
                } else {
                    0.0
                };
                (est, pct)
            })
        } else {
            let mut sample_doc = doc.clone();
            let pages_to_delete: Vec<u32> = (4..=total_pages).collect();
            sample_doc.delete_pages(&pages_to_delete);
            sample_doc.prune_objects();

            let mut sample_orig_bytes = Vec::new();
            let orig_sample_len = if sample_doc.save_to(&mut sample_orig_bytes).is_ok()
                && !sample_orig_bytes.is_empty()
            {
                sample_orig_bytes.len() as u64
            } else {
                1
            };

            compress_doc_internal(
                sample_doc,
                target_jpeg_quality,
                target_max_dim,
                options.recompress_images,
                options.optimize_structure,
                true,
            )
            .map(|(sample_compressed, _)| {
                let sample_ratio = (sample_compressed.len() as f64) / (orig_sample_len as f64);
                let est = ((original_bytes as f64) * sample_ratio)
                    .round()
                    .min(original_bytes as f64) as u64;
                let pct = if original_bytes > 0 && original_bytes > est {
                    (((original_bytes - est) as f64 / original_bytes as f64) * 100.0) as f32
                } else {
                    0.0
                };
                (est, pct)
            })
        };

        probe_result.unwrap_or((original_bytes, 0.0))
    };

    let compressed_page_pdf_base64 = if orig_page_bytes.len() <= 512 * 1024 {
        BASE64.encode(&orig_page_bytes)
    } else {
        String::new()
    };

    Ok(PdfPreviewResponse {
        original_page_pdf_base64: BASE64.encode(&orig_page_bytes),
        compressed_page_pdf_base64,
        original_bytes,
        estimated_bytes,
        saved_percentage,
        total_pages,
    })
}
