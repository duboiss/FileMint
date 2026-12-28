use anyhow::{anyhow, Result};
use base64::engine::general_purpose::STANDARD as BASE64;
use base64::Engine;
use lopdf::{
    dictionary,
    encryption::{
        crypt_filters::{Aes256CryptFilter, CryptFilter},
        EncryptionState, EncryptionVersion, Permissions,
    },
    Document, Object, Stream,
};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};
use std::io::Cursor;
use std::path::{Path, PathBuf};
use std::sync::Arc;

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

fn patch_xref_whitespace(raw: Vec<u8>) -> Option<Vec<u8>> {
    let mut patched = raw;
    let mut modified = false;

    // Robust fix: in some PDFs (e.g. Crystal Reports), `startxref` or `xref` is followed by spaces before `\n` or `\r\n`.
    // lopdf expects `eol` directly after the keyword. By replacing the space(s) before `\n` with `\r`,
    // the offset is 100% preserved and lopdf parses `\r\n` without error.
    for keyword in [b"startxref".as_slice(), b"xref".as_slice()] {
        let kw_len = keyword.len();
        let mut search_from = 0;
        while let Some(rel_pos) = patched[search_from..]
            .windows(kw_len)
            .position(|w| w == keyword)
        {
            let abs_pos = search_from + rel_pos;
            let mut cursor = abs_pos + kw_len;
            while cursor < patched.len() && patched[cursor] == b' ' {
                if cursor + 1 < patched.len()
                    && (patched[cursor + 1] == b'\n' || patched[cursor + 1] == b'\r')
                {
                    patched[cursor] = b'\r';
                    modified = true;
                }
                cursor += 1;
            }
            search_from = abs_pos + kw_len;
        }
    }

    if modified {
        Some(patched)
    } else {
        None
    }
}

pub fn load_pdf_document(input_path: &Path) -> Result<Document> {
    match Document::load(input_path) {
        Ok(doc) => Ok(doc),
        Err(orig_err) => {
            if let Some(patched) = patch_xref_whitespace(std::fs::read(input_path)?) {
                if let Ok(doc) = Document::load_mem(&patched) {
                    return Ok(doc);
                }
            }

            Err(anyhow!("Impossible de lire le document PDF : {}", orig_err))
        }
    }
}

fn load_pdf_document_with_password(input_path: &Path, password: &str) -> Result<Document> {
    match Document::load_with_password(input_path, password) {
        Ok(doc) => Ok(doc),
        Err(lopdf::Error::InvalidPassword) => Err(anyhow!(
            "Mot de passe incorrect ou chiffrement non supporté"
        )),
        Err(orig_err) => {
            if let Some(patched) = patch_xref_whitespace(std::fs::read(input_path)?) {
                match Document::load_mem_with_options(
                    &patched,
                    lopdf::LoadOptions::with_password(password),
                ) {
                    Ok(doc) => return Ok(doc),
                    Err(lopdf::Error::InvalidPassword) => {
                        return Err(anyhow!(
                            "Mot de passe incorrect ou chiffrement non supporté"
                        ));
                    }
                    Err(_) => {}
                }
            }

            Err(anyhow!("Impossible de lire le document PDF : {}", orig_err))
        }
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

fn compress_doc_internal(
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

fn ensure_document_decrypted(doc: &mut Document) -> Result<()> {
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

    std::fs::write(output_path, &final_bytes)?;

    let compressed_bytes = final_bytes.len() as u64;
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

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PdfDocumentInfo {
    pub path: String,
    pub total_pages: u32,
    pub file_size_bytes: u64,
}

pub fn get_pdf_info(path: &Path) -> Result<PdfDocumentInfo> {
    let file_size_bytes = std::fs::metadata(path)?.len();
    let mut doc = load_pdf_document(path)?;
    let _ = ensure_document_decrypted(&mut doc);
    let total_pages = doc.get_pages().len() as u32;

    Ok(PdfDocumentInfo {
        path: path.to_string_lossy().to_string(),
        total_pages,
        file_size_bytes,
    })
}

fn remap_object_references(obj: &mut Object, id_map: &HashMap<(u32, u16), (u32, u16)>) {
    match obj {
        Object::Reference(id) => {
            if let Some(&new_id) = id_map.get(id) {
                *id = new_id;
            }
        }
        Object::Array(arr) => {
            for item in arr.iter_mut() {
                remap_object_references(item, id_map);
            }
        }
        Object::Dictionary(dict) => {
            for (_, val) in dict.iter_mut() {
                remap_object_references(val, id_map);
            }
        }
        Object::Stream(stream) => {
            for (_, val) in stream.dict.iter_mut() {
                remap_object_references(val, id_map);
            }
        }
        _ => {}
    }
}

pub fn merge_pdfs(input_paths: &[PathBuf], output_path: &Path) -> Result<PdfResultInfo> {
    if input_paths.is_empty() {
        return Err(anyhow!("Aucun fichier PDF spécifié pour la fusion."));
    }

    let mut total_original_bytes: u64 = 0;
    let mut merged_doc = Document::with_version("1.5");
    let pages_id = merged_doc.new_object_id();
    let catalog_id = merged_doc.new_object_id();
    let mut accumulated_page_ids: Vec<Object> = Vec::new();

    for path in input_paths {
        let meta = std::fs::metadata(path)?;
        total_original_bytes += meta.len();

        let mut doc = load_pdf_document(path)
            .map_err(|e| anyhow!("Erreur lors de la lecture de {:?} : {}", path, e))?;

        ensure_document_decrypted(&mut doc)
            .map_err(|_| anyhow!("Le document {:?} est protégé par mot de passe.", path))?;

        doc.renumber_objects();
        let pages = doc.get_pages();
        let page_object_ids: HashSet<(u32, u16)> = pages.values().cloned().collect();

        let mut id_map: HashMap<(u32, u16), (u32, u16)> = HashMap::new();
        for &old_id in doc.objects.keys() {
            id_map.insert(old_id, merged_doc.new_object_id());
        }

        for &page_old_id in pages.values() {
            if let Some(&new_id) = id_map.get(&page_old_id) {
                accumulated_page_ids.push(Object::Reference(new_id));
            }
        }

        for (old_id, mut obj) in doc.objects {
            let new_id = id_map[&old_id];
            remap_object_references(&mut obj, &id_map);

            if page_object_ids.contains(&old_id) {
                if let Ok(dict) = obj.as_dict_mut() {
                    dict.set("Parent", pages_id);
                }
            }

            merged_doc.objects.insert(new_id, obj);
        }
    }

    let total_pages = accumulated_page_ids.len() as u32;

    let mut pages_dict = lopdf::Dictionary::new();
    pages_dict.set("Type", "Pages");
    pages_dict.set("Kids", accumulated_page_ids);
    pages_dict.set("Count", Object::Integer(total_pages as i64));
    merged_doc
        .objects
        .insert(pages_id, Object::Dictionary(pages_dict));

    let mut catalog_dict = lopdf::Dictionary::new();
    catalog_dict.set("Type", "Catalog");
    catalog_dict.set("Pages", pages_id);
    merged_doc
        .objects
        .insert(catalog_id, Object::Dictionary(catalog_dict));

    merged_doc.trailer.set("Root", catalog_id);
    merged_doc.renumber_objects();
    merged_doc.adjust_zero_pages();
    merged_doc.compress();

    if let Some(parent) = output_path.parent() {
        std::fs::create_dir_all(parent)?;
    }

    merged_doc.save(output_path)?;
    let final_bytes = std::fs::metadata(output_path)?.len();

    let saved_percentage = if total_original_bytes > 0 && total_original_bytes > final_bytes {
        let diff = (total_original_bytes - final_bytes) as f64;
        ((diff / (total_original_bytes as f64)) * 100.0).max(0.0) as f32
    } else {
        0.0
    };

    Ok(PdfResultInfo {
        original_bytes: total_original_bytes,
        compressed_bytes: final_bytes,
        saved_percentage,
        pages_count: total_pages,
        image_count_optimized: 0,
    })
}

pub fn extract_pdf_pages(
    input_path: &Path,
    pages_to_keep: &[u32],
    output_path: &Path,
) -> Result<PdfResultInfo> {
    if pages_to_keep.is_empty() {
        return Err(anyhow!("Aucune page sélectionnée pour l'extraction."));
    }

    let original_bytes = std::fs::metadata(input_path)?.len();
    let mut doc = load_pdf_document(input_path)
        .map_err(|e| anyhow!("Impossible de lire le document PDF : {}", e))?;

    ensure_document_decrypted(&mut doc)?;

    let total_pages = doc.get_pages().len() as u32;

    let valid_pages: HashSet<u32> = pages_to_keep
        .iter()
        .cloned()
        .filter(|&p| p >= 1 && p <= total_pages)
        .collect();

    if valid_pages.is_empty() {
        return Err(anyhow!(
            "Les pages sélectionnées sont hors limites (1 à {}).",
            total_pages
        ));
    }

    let to_delete: Vec<u32> = (1..=total_pages)
        .filter(|p| !valid_pages.contains(p))
        .collect();

    if !to_delete.is_empty() && to_delete.len() < total_pages as usize {
        doc.delete_pages(&to_delete);
        doc.prune_objects();
        doc.renumber_objects();
        doc.adjust_zero_pages();
        doc.compress();
    }

    if let Some(parent) = output_path.parent() {
        std::fs::create_dir_all(parent)?;
    }

    doc.save(output_path)?;
    let final_bytes = std::fs::metadata(output_path)?.len();
    let final_pages_count = valid_pages.len() as u32;

    let saved_percentage = if original_bytes > 0 && original_bytes > final_bytes {
        let diff = (original_bytes - final_bytes) as f64;
        ((diff / (original_bytes as f64)) * 100.0).max(0.0) as f32
    } else {
        0.0
    };

    Ok(PdfResultInfo {
        original_bytes,
        compressed_bytes: final_bytes,
        saved_percentage,
        pages_count: final_pages_count,
        image_count_optimized: 0,
    })
}

pub fn split_pdf_all(
    input_path: &Path,
    output_dir: &Path,
    base_name: &str,
) -> Result<Vec<PathBuf>> {
    let mut doc = load_pdf_document(input_path)
        .map_err(|e| anyhow!("Impossible de lire le document PDF : {}", e))?;

    ensure_document_decrypted(&mut doc)?;

    let total_pages = doc.get_pages().len() as u32;
    if total_pages == 0 {
        return Err(anyhow!("Le document ne contient aucune page."));
    }

    std::fs::create_dir_all(output_dir)?;
    let mut generated_files = Vec::with_capacity(total_pages as usize);

    for page_num in 1..=total_pages {
        let mut single_page_doc = doc.clone();
        let to_delete: Vec<u32> = (1..=total_pages).filter(|&p| p != page_num).collect();
        if !to_delete.is_empty() {
            single_page_doc.delete_pages(&to_delete);
            single_page_doc.prune_objects();
            single_page_doc.renumber_objects();
            single_page_doc.adjust_zero_pages();
            single_page_doc.compress();
        }

        let out_filename = format!("{}_page_{}.pdf", base_name, page_num);
        let out_file_path = output_dir.join(out_filename);
        single_page_doc.save(&out_file_path)?;
        generated_files.push(out_file_path);
    }

    Ok(generated_files)
}

pub fn parse_page_ranges(input: &str, total_pages: u32) -> Vec<u32> {
    let mut pages = BTreeSet::new();
    let normalized = input.to_lowercase().replace(';', ",");

    for part in normalized.split([',', ' ']) {
        let trimmed = part.trim();
        if trimmed.is_empty() {
            continue;
        }

        if trimmed == "pairs" || trimmed == "even" {
            for p in (2..=total_pages).step_by(2) {
                pages.insert(p);
            }
            continue;
        }

        if trimmed == "impairs" || trimmed == "odd" {
            for p in (1..=total_pages).step_by(2) {
                pages.insert(p);
            }
            continue;
        }

        if trimmed == "toutes" || trimmed == "all" || trimmed == "*" {
            for p in 1..=total_pages {
                pages.insert(p);
            }
            continue;
        }

        if let Some((start_s, end_s)) = trimmed.split_once('-') {
            let start = start_s.trim().parse::<u32>().unwrap_or(1);
            let end = if end_s.trim() == "fin" || end_s.trim() == "end" {
                total_pages
            } else {
                end_s.trim().parse::<u32>().unwrap_or(total_pages)
            };
            let (from, to) = if start <= end {
                (start, end)
            } else {
                (end, start)
            };
            for p in from..=to {
                if p >= 1 && p <= total_pages {
                    pages.insert(p);
                }
            }
        } else if let Ok(single) = trimmed.parse::<u32>() {
            if single >= 1 && single <= total_pages {
                pages.insert(single);
            }
        }
    }

    pages.into_iter().collect()
}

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

fn resolve_pdf_image_target_dir(
    input_path: &Path,
    destination: &super::file_manager::DestinationConfig,
) -> Result<PathBuf> {
    let parent_dir = input_path.parent().unwrap_or_else(|| Path::new("."));
    match &destination.mode {
        super::file_manager::DestinationMode::FileMintSubfolder => {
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
        super::file_manager::DestinationMode::SameAsOriginal => Ok(parent_dir.to_path_buf()),
        super::file_manager::DestinationMode::Custom(path_str) => {
            super::file_manager::validate_and_sanitize_destination_dir(path_str)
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
    destination: &super::file_manager::DestinationConfig,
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

            let (encoded, _) = super::image_processor::encode_single_image(
                &img,
                target_format,
                effective_quality,
                lossless || target_format == image::ImageFormat::Png,
                true,
            )?;
            encoded
        };

    let (temp_path, guard) = super::file_manager::create_temp_target(&candidate)?;
    std::fs::write(&temp_path, &output_bytes)?;
    super::file_manager::commit_temp_file(&temp_path, &candidate, guard)?;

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
    destination: &super::file_manager::DestinationConfig,
) -> Result<PathBuf> {
    resolve_pdf_image_target_dir(input_path, destination)
}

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
    destination: &super::file_manager::DestinationConfig,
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

    let (temp_path, guard) = super::file_manager::create_temp_target(&candidate)?;
    std::fs::write(&temp_path, &pdf_bytes)?;
    super::file_manager::commit_temp_file(&temp_path, &candidate, guard)?;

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
    destination: &super::file_manager::DestinationConfig,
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

    let (temp_path, guard) = super::file_manager::create_temp_target(&candidate)?;
    std::fs::write(&temp_path, &pdf_bytes)?;
    super::file_manager::commit_temp_file(&temp_path, &candidate, guard)?;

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

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PdfSecurityOptions {
    pub allow_print: bool,
    pub allow_copy: bool,
    pub allow_modify: bool,
}

impl Default for PdfSecurityOptions {
    fn default() -> Self {
        Self {
            allow_print: true,
            allow_copy: true,
            allow_modify: false,
        }
    }
}

/// Checks whether a PDF file is currently encrypted / password-protected.
pub fn is_pdf_encrypted(path: &Path) -> Result<bool> {
    let doc = load_pdf_document(path)?;
    Ok(doc.is_encrypted())
}

/// Encrypts an unencrypted PDF using PDF 2.0 AES-256 (V5 / R6) with a fresh
/// cryptographically random 32-byte file encryption key.
pub fn protect_pdf_with_password(
    input_path: &Path,
    password: &str,
    options: &PdfSecurityOptions,
    destination: &super::file_manager::DestinationConfig,
) -> Result<PdfPageImageResult> {
    let trimmed = password;
    if trimmed.is_empty() {
        return Err(anyhow!("Le mot de passe ne peut pas être vide"));
    }

    let mut doc = load_pdf_document(input_path)?;
    if doc.is_encrypted() {
        return Err(anyhow!("Ce document PDF est déjà protégé par mot de passe"));
    }

    let target_dir = resolve_pdf_image_target_dir(input_path, destination)?;
    let stem = input_path
        .file_stem()
        .and_then(|s| s.to_str())
        .ok_or_else(|| anyhow!("Nom de fichier PDF invalide"))?;

    let base_name = format!("{}_protege", stem);
    let mut candidate = target_dir.join(format!("{}.pdf", base_name));
    if !destination.overwrite_existing {
        let mut counter = 1;
        while candidate.exists() {
            candidate = target_dir.join(format!("{} ({}).pdf", base_name, counter));
            counter += 1;
        }
    }

    // Ensure trailer has a /ID array (required by PDF spec for encrypted files)
    if doc.trailer.get(b"ID").is_err() {
        let mut id_bytes = [0u8; 16];
        getrandom::fill(&mut id_bytes)
            .map_err(|e| anyhow!("Impossible de générer l'identifiant aléatoire : {}", e))?;
        doc.trailer.set(
            "ID",
            Object::Array(vec![
                Object::String(id_bytes.to_vec(), lopdf::StringFormat::Hexadecimal),
                Object::String(id_bytes.to_vec(), lopdf::StringFormat::Hexadecimal),
            ]),
        );
    }

    let mut file_encryption_key = [0u8; 32];
    getrandom::fill(&mut file_encryption_key)
        .map_err(|e| anyhow!("Impossible de générer la clé AES-256 : {}", e))?;

    let mut permissions = Permissions::empty();
    if options.allow_print {
        permissions |= Permissions::PRINTABLE | Permissions::PRINTABLE_IN_HIGH_QUALITY;
    }
    if options.allow_copy {
        permissions |= Permissions::COPYABLE | Permissions::COPYABLE_FOR_ACCESSIBILITY;
    }
    if options.allow_modify {
        permissions |= Permissions::MODIFIABLE | Permissions::ANNOTABLE | Permissions::FILLABLE;
    }

    let crypt_filters: BTreeMap<Vec<u8>, Arc<dyn CryptFilter>> = BTreeMap::from([(
        b"StdCF".to_vec(),
        Arc::new(Aes256CryptFilter) as Arc<dyn CryptFilter>,
    )]);

    let state = EncryptionState::try_from(EncryptionVersion::V5 {
        encrypt_metadata: true,
        crypt_filters,
        file_encryption_key: &file_encryption_key,
        stream_filter: b"StdCF".to_vec(),
        string_filter: b"StdCF".to_vec(),
        owner_password: trimmed,
        user_password: trimmed,
        permissions,
    })
    .map_err(|e| anyhow!("Impossible d'initialiser le chiffrement AES-256 : {}", e))?;

    doc.encrypt(&state)
        .map_err(|e| anyhow!("Échec du chiffrement du PDF : {}", e))?;

    let mut pdf_bytes = Vec::new();
    doc.save_to(&mut pdf_bytes)?;

    let (temp_path, guard) = super::file_manager::create_temp_target(&candidate)?;
    std::fs::write(&temp_path, &pdf_bytes)?;
    super::file_manager::commit_temp_file(&temp_path, &candidate, guard)?;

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

/// Removes password protection from an encrypted PDF using a user-supplied known password.
pub fn unlock_pdf_with_password(
    input_path: &Path,
    password: &str,
    destination: &super::file_manager::DestinationConfig,
) -> Result<PdfPageImageResult> {
    let check_doc = load_pdf_document(input_path)?;
    if !check_doc.is_encrypted() {
        return Err(anyhow!(
            "Ce document PDF n'est pas protégé par mot de passe"
        ));
    }

    // In lopdf 0.48, Document::load skips encrypted objects when no password is supplied,
    // so we must reload with the password to decrypt and retain all objects & object streams.
    let mut doc = load_pdf_document_with_password(input_path, password)?;
    if doc.is_encrypted() {
        return Err(anyhow!(
            "Mot de passe incorrect ou chiffrement non supporté"
        ));
    }

    let target_dir = resolve_pdf_image_target_dir(input_path, destination)?;
    let stem = input_path
        .file_stem()
        .and_then(|s| s.to_str())
        .ok_or_else(|| anyhow!("Nom de fichier PDF invalide"))?;

    let base_name = format!("{}_deverrouille", stem);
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

    let (temp_path, guard) = super::file_manager::create_temp_target(&candidate)?;
    std::fs::write(&temp_path, &pdf_bytes)?;
    super::file_manager::commit_temp_file(&temp_path, &candidate, guard)?;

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

#[cfg(test)]
mod tests {
    use super::*;

    const SAMPLE_PDF_BYTES: &[u8] = b"%PDF-1.5
1 0 obj<</Type/Pages/Kids[5 0 R]/Count 1/Resources 3 0 R/MediaBox[0 0 595 842]>>endobj
2 0 obj<</Type/Font/Subtype/Type1/BaseFont/Courier>>endobj
3 0 obj<</Font<</F1 2 0 R>>>>endobj
4 0 obj<</Length 45>>stream
BT
/F1 48 Tf
100 600 Td
(Hello World!) Tj
ET
endstream endobj
5 0 obj<</Type/Page/Parent 1 0 R/Contents[4 0 R]>>endobj
6 0 obj<</Type/Catalog/Pages 1 0 R>>endobj
xref
0 7
0000000000 65535 f 
0000000009 00000 n 
0000000096 00000 n 
0000000155 00000 n 
0000000191 00000 n 
0000000281 00000 n 
0000000338 00000 n 
trailer
<</Root 6 0 R/Size 7>>
startxref
381
%%EOF
";

    struct TempFileCleaner(std::path::PathBuf);
    impl Drop for TempFileCleaner {
        fn drop(&mut self) {
            let _ = std::fs::remove_file(&self.0);
        }
    }

    fn create_temp_sample_pdf() -> (std::path::PathBuf, TempFileCleaner) {
        let unique_id = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let temp_path =
            std::env::temp_dir().join(format!("filemint_test_sample_{}.pdf", unique_id));
        std::fs::write(&temp_path, SAMPLE_PDF_BYTES).expect("Failed to write temp test PDF");
        (temp_path.clone(), TempFileCleaner(temp_path))
    }

    #[test]
    fn test_extract_page_one() {
        let mut doc = Document::load_mem(SAMPLE_PDF_BYTES).expect("Failed to parse sample PDF");
        // Duplicate the page to make it a 2-page document
        let pages = doc.get_pages();
        let page1_id = *pages.get(&1).unwrap();
        let catalog_id = doc.trailer.get(b"Root").unwrap().as_reference().unwrap();
        let catalog = doc.get_object(catalog_id).unwrap().as_dict().unwrap();
        let pages_id = catalog.get(b"Pages").unwrap().as_reference().unwrap();

        let page2_id = doc.add_object(doc.get_object(page1_id).unwrap().clone());
        let pages_obj = doc.get_object_mut(pages_id).unwrap().as_dict_mut().unwrap();
        let mut kids = pages_obj.get(b"Kids").unwrap().as_array().unwrap().clone();
        kids.push(Object::Reference(page2_id));
        pages_obj.set("Kids", Object::Array(kids));
        pages_obj.set("Count", Object::Integer(2));

        assert_eq!(doc.get_pages().len(), 2);

        // Now test page extraction logic:
        let page_count = doc.get_pages().len() as u32;
        if page_count > 1 {
            let to_delete: Vec<u32> = (2..=page_count).collect();
            doc.delete_pages(&to_delete);
            doc.prune_objects();
        }
        assert_eq!(doc.get_pages().len(), 1);

        let mut out = Vec::new();
        doc.save_to(&mut out).unwrap();
        let doc2 = Document::load_mem(&out).unwrap();
        assert_eq!(doc2.get_pages().len(), 1);
    }

    #[test]
    fn test_generate_pdf_preview() {
        let (temp_path, _cleaner) = create_temp_sample_pdf();
        let opts = PdfCompressionOptions::default();
        let preview = generate_pdf_preview(&temp_path, &opts).unwrap();
        assert_eq!(preview.total_pages, 1);
        assert!(!preview.original_page_pdf_base64.is_empty());
        assert!(!preview.compressed_page_pdf_base64.is_empty());
        assert!(preview.estimated_bytes > 0);
    }

    #[test]
    fn test_merge_pdfs() {
        let (temp1, _cleaner1) = create_temp_sample_pdf();
        let (temp2, _cleaner2) = create_temp_sample_pdf();

        let out_path = std::env::temp_dir().join(format!(
            "filemint_test_merge_{}.pdf",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0)
        ));
        let _cleaner_out = TempFileCleaner(out_path.clone());

        let result = merge_pdfs(&[temp1, temp2], &out_path).unwrap();
        assert_eq!(result.pages_count, 2);
        assert!(result.compressed_bytes > 0);
        assert!(out_path.exists());

        let merged_doc = Document::load(&out_path).unwrap();
        assert_eq!(merged_doc.get_pages().len(), 2);
    }

    #[test]
    fn test_extract_pdf_pages_function() {
        let (temp1, _cleaner1) = create_temp_sample_pdf();
        let (temp2, _cleaner2) = create_temp_sample_pdf();

        let merged_path = std::env::temp_dir().join(format!(
            "filemint_test_merged_for_extract_{}.pdf",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0)
        ));
        let _cleaner_merged = TempFileCleaner(merged_path.clone());
        let _ = merge_pdfs(&[temp1, temp2], &merged_path).unwrap();

        let extract_out = std::env::temp_dir().join(format!(
            "filemint_test_extracted_{}.pdf",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0)
        ));
        let _cleaner_extract = TempFileCleaner(extract_out.clone());

        // Extract page 2 only
        let res = extract_pdf_pages(&merged_path, &[2], &extract_out).unwrap();
        assert_eq!(res.pages_count, 1);
        let extracted_doc = Document::load(&extract_out).unwrap();
        assert_eq!(extracted_doc.get_pages().len(), 1);
    }

    #[test]
    fn test_split_pdf_all() {
        let (temp1, _cleaner1) = create_temp_sample_pdf();
        let (temp2, _cleaner2) = create_temp_sample_pdf();

        let merged_path = std::env::temp_dir().join(format!(
            "filemint_test_merged_for_split_{}.pdf",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0)
        ));
        let _cleaner_merged = TempFileCleaner(merged_path.clone());
        let _ = merge_pdfs(&[temp1, temp2], &merged_path).unwrap();

        let split_dir = std::env::temp_dir().join(format!(
            "filemint_test_split_dir_{}",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0)
        ));
        let files = split_pdf_all(&merged_path, &split_dir, "document").unwrap();
        assert_eq!(files.len(), 2);
        for f in &files {
            assert!(f.exists());
            let doc = Document::load(f).unwrap();
            assert_eq!(doc.get_pages().len(), 1);
            let _ = std::fs::remove_file(f);
        }
        let _ = std::fs::remove_dir(&split_dir);
    }

    #[test]
    fn test_parse_page_ranges() {
        assert_eq!(parse_page_ranges("1-3, 5", 10), vec![1, 2, 3, 5]);
        assert_eq!(parse_page_ranges("pairs", 6), vec![2, 4, 6]);
        assert_eq!(parse_page_ranges("impairs", 6), vec![1, 3, 5]);
        assert_eq!(parse_page_ranges("2-fin", 5), vec![2, 3, 4, 5]);
        assert_eq!(parse_page_ranges("100", 5), Vec::<u32>::new());
    }

    #[test]
    fn test_get_pdf_info() {
        let (temp_path, _cleaner) = create_temp_sample_pdf();
        let info = get_pdf_info(&temp_path).unwrap();
        assert_eq!(info.total_pages, 1);
        assert!(info.file_size_bytes > 0);
    }

    #[test]
    fn test_compress_pdf_with_dct_images() {
        let img = image::RgbImage::from_fn(300, 300, |x, y| {
            image::Rgb([(x % 256) as u8, (y % 256) as u8, 128])
        });
        let mut jpeg_data = Vec::new();
        image::codecs::jpeg::JpegEncoder::new_with_quality(&mut jpeg_data, 95)
            .encode_image(&img)
            .unwrap();

        let mut doc = Document::with_version("1.5");
        let pages_id = doc.new_object_id();
        let page_id = doc.new_object_id();
        let content_id = doc.new_object_id();
        let image_id = doc.new_object_id();

        let mut image_dict = lopdf::Dictionary::new();
        image_dict.set("Type", Object::Name(b"XObject".to_vec()));
        image_dict.set("Subtype", Object::Name(b"Image".to_vec()));
        image_dict.set("Width", Object::Integer(300));
        image_dict.set("Height", Object::Integer(300));
        image_dict.set("ColorSpace", Object::Name(b"DeviceRGB".to_vec()));
        image_dict.set("BitsPerComponent", Object::Integer(8));
        image_dict.set("Filter", Object::Name(b"DCTDecode".to_vec()));
        let image_stream = lopdf::Stream::new(image_dict, jpeg_data);
        doc.objects.insert(image_id, Object::Stream(image_stream));

        let content_stream = lopdf::Stream::new(
            lopdf::Dictionary::new(),
            b"q 300 0 0 300 0 0 cm /Im1 Do Q".to_vec(),
        );
        doc.objects
            .insert(content_id, Object::Stream(content_stream));

        let mut xobjects = lopdf::Dictionary::new();
        xobjects.set("Im1", Object::Reference(image_id));
        let mut resources = lopdf::Dictionary::new();
        resources.set("XObject", Object::Dictionary(xobjects));

        let mut page_dict = lopdf::Dictionary::new();
        page_dict.set("Type", Object::Name(b"Page".to_vec()));
        page_dict.set("Parent", Object::Reference(pages_id));
        page_dict.set("Contents", Object::Reference(content_id));
        page_dict.set("Resources", Object::Dictionary(resources));
        page_dict.set(
            "MediaBox",
            Object::Array(vec![
                Object::Integer(0),
                Object::Integer(0),
                Object::Integer(600),
                Object::Integer(800),
            ]),
        );
        doc.objects.insert(page_id, Object::Dictionary(page_dict));

        let mut pages_dict = lopdf::Dictionary::new();
        pages_dict.set("Type", Object::Name(b"Pages".to_vec()));
        pages_dict.set("Kids", Object::Array(vec![Object::Reference(page_id)]));
        pages_dict.set("Count", Object::Integer(1));
        doc.objects.insert(pages_id, Object::Dictionary(pages_dict));

        let mut catalog = lopdf::Dictionary::new();
        catalog.set("Type", Object::Name(b"Catalog".to_vec()));
        catalog.set("Pages", Object::Reference(pages_id));
        let catalog_id = doc.add_object(Object::Dictionary(catalog));
        doc.trailer.set("Root", Object::Reference(catalog_id));

        let temp_in = std::env::temp_dir().join(format!(
            "test_pdf_dct_in_{}.pdf",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let temp_out = std::env::temp_dir().join(format!(
            "test_pdf_dct_out_{}.pdf",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let _c1 = TempFileCleaner(temp_in.clone());
        let _c2 = TempFileCleaner(temp_out.clone());

        doc.save(&temp_in).unwrap();

        let options = PdfCompressionOptions {
            profile: PdfCompressionProfile::Compact,
            optimize_structure: true,
            recompress_images: true,
            target_size_kb: None,
        };

        let result = compress_pdf(&temp_in, &temp_out, &options).unwrap();
        assert!(
            result.image_count_optimized >= 1,
            "Image should have been optimized!"
        );
        assert!(
            result.compressed_bytes < result.original_bytes,
            "Output should be smaller than input!"
        );
    }

    #[test]
    fn test_compress_pdf_grayscale_devicegray() {
        let img = image::GrayImage::from_fn(250, 250, |x, y| image::Luma([((x + y) % 256) as u8]));
        let mut jpeg_data = Vec::new();
        image::codecs::jpeg::JpegEncoder::new_with_quality(&mut jpeg_data, 95)
            .encode_image(&img)
            .unwrap();

        let mut doc = Document::with_version("1.5");
        let pages_id = doc.new_object_id();
        let page_id = doc.new_object_id();
        let image_id = doc.new_object_id();

        let mut image_dict = lopdf::Dictionary::new();
        image_dict.set("Type", Object::Name(b"XObject".to_vec()));
        image_dict.set("Subtype", Object::Name(b"Image".to_vec()));
        image_dict.set("Width", Object::Integer(250));
        image_dict.set("Height", Object::Integer(250));
        image_dict.set("ColorSpace", Object::Name(b"DeviceGray".to_vec()));
        image_dict.set("BitsPerComponent", Object::Integer(8));
        image_dict.set("Filter", Object::Name(b"DCTDecode".to_vec()));
        let image_stream = lopdf::Stream::new(image_dict, jpeg_data);
        doc.objects.insert(image_id, Object::Stream(image_stream));

        let mut xobjects = lopdf::Dictionary::new();
        xobjects.set("ImGray", Object::Reference(image_id));
        let mut resources = lopdf::Dictionary::new();
        resources.set("XObject", Object::Dictionary(xobjects));

        let mut page_dict = lopdf::Dictionary::new();
        page_dict.set("Type", Object::Name(b"Page".to_vec()));
        page_dict.set("Parent", Object::Reference(pages_id));
        page_dict.set("Resources", Object::Dictionary(resources));
        page_dict.set(
            "MediaBox",
            Object::Array(vec![
                Object::Integer(0),
                Object::Integer(0),
                Object::Integer(500),
                Object::Integer(500),
            ]),
        );
        doc.objects.insert(page_id, Object::Dictionary(page_dict));

        let mut pages_dict = lopdf::Dictionary::new();
        pages_dict.set("Type", Object::Name(b"Pages".to_vec()));
        pages_dict.set("Kids", Object::Array(vec![Object::Reference(page_id)]));
        pages_dict.set("Count", Object::Integer(1));
        doc.objects.insert(pages_id, Object::Dictionary(pages_dict));

        let mut catalog = lopdf::Dictionary::new();
        catalog.set("Type", Object::Name(b"Catalog".to_vec()));
        catalog.set("Pages", Object::Reference(pages_id));
        let catalog_id = doc.add_object(Object::Dictionary(catalog));
        doc.trailer.set("Root", Object::Reference(catalog_id));

        let temp_in = std::env::temp_dir().join(format!(
            "test_gray_in_{}.pdf",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let temp_out = std::env::temp_dir().join(format!(
            "test_gray_out_{}.pdf",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let _c1 = TempFileCleaner(temp_in.clone());
        let _c2 = TempFileCleaner(temp_out.clone());

        doc.save(&temp_in).unwrap();

        let options = PdfCompressionOptions {
            profile: PdfCompressionProfile::Compact,
            optimize_structure: true,
            recompress_images: true,
            target_size_kb: None,
        };

        let result = compress_pdf(&temp_in, &temp_out, &options).unwrap();
        assert!(result.image_count_optimized >= 1);

        // Verify output preserves DeviceGray
        let reloaded = Document::load(&temp_out).unwrap();
        let out_img = reloaded
            .objects
            .get(&image_id)
            .unwrap()
            .as_stream()
            .unwrap();
        let cs = out_img.dict.get(b"ColorSpace").unwrap().as_name().unwrap();
        assert_eq!(cs, b"DeviceGray");
    }

    #[test]
    fn test_strip_page_thumbnails() {
        let (temp_path, _cleaner) = create_temp_sample_pdf();
        let mut doc = Document::load(&temp_path).unwrap();

        // Add a fake thumbnail object
        let thumb_id = doc.new_object_id();
        let thumb_stream = lopdf::Stream::new(lopdf::Dictionary::new(), vec![1, 2, 3, 4]);
        doc.objects.insert(thumb_id, Object::Stream(thumb_stream));

        let page_id = doc.get_pages().into_values().next().unwrap();
        if let Ok(Object::Dictionary(ref mut dict)) = doc.get_object_mut(page_id) {
            dict.set("Thumb", Object::Reference(thumb_id));
        }

        let temp_with_thumb = std::env::temp_dir().join(format!(
            "test_thumb_in_{}.pdf",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let temp_stripped = std::env::temp_dir().join(format!(
            "test_thumb_out_{}.pdf",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let _c1 = TempFileCleaner(temp_with_thumb.clone());
        let _c2 = TempFileCleaner(temp_stripped.clone());

        doc.save(&temp_with_thumb).unwrap();

        let options = PdfCompressionOptions {
            profile: PdfCompressionProfile::Balanced,
            optimize_structure: true,
            recompress_images: false,
            target_size_kb: None,
        };

        compress_pdf(&temp_with_thumb, &temp_stripped, &options).unwrap();

        let reloaded = Document::load(&temp_stripped).unwrap();
        let reloaded_page = reloaded.get_pages().into_values().next().unwrap();
        let page_dict = reloaded
            .get_object(reloaded_page)
            .unwrap()
            .as_dict()
            .unwrap();
        assert!(
            page_dict.get(b"Thumb").is_err(),
            "Thumb key should be removed from Page dictionary"
        );
        assert!(
            !reloaded.objects.contains_key(&thumb_id),
            "Thumb stream object should be pruned"
        );
    }

    #[test]
    fn test_smask_dimensions_preserved() {
        let img = image::RgbImage::from_fn(400, 400, |x, y| {
            image::Rgb([(x % 256) as u8, (y % 256) as u8, 200])
        });
        let mut jpeg_data = Vec::new();
        image::codecs::jpeg::JpegEncoder::new_with_quality(&mut jpeg_data, 95)
            .encode_image(&img)
            .unwrap();

        let mut doc = Document::with_version("1.5");
        let pages_id = doc.new_object_id();
        let page_id = doc.new_object_id();
        let image_id = doc.new_object_id();
        let smask_id = doc.new_object_id();

        // Create fake SMask
        let mut smask_dict = lopdf::Dictionary::new();
        smask_dict.set("Type", Object::Name(b"XObject".to_vec()));
        smask_dict.set("Subtype", Object::Name(b"Image".to_vec()));
        smask_dict.set("Width", Object::Integer(400));
        smask_dict.set("Height", Object::Integer(400));
        smask_dict.set("ColorSpace", Object::Name(b"DeviceGray".to_vec()));
        let smask_stream = lopdf::Stream::new(smask_dict, vec![255; 400 * 400]);
        doc.objects.insert(smask_id, Object::Stream(smask_stream));

        let mut image_dict = lopdf::Dictionary::new();
        image_dict.set("Type", Object::Name(b"XObject".to_vec()));
        image_dict.set("Subtype", Object::Name(b"Image".to_vec()));
        image_dict.set("Width", Object::Integer(400));
        image_dict.set("Height", Object::Integer(400));
        image_dict.set("ColorSpace", Object::Name(b"DeviceRGB".to_vec()));
        image_dict.set("Filter", Object::Name(b"DCTDecode".to_vec()));
        image_dict.set("SMask", Object::Reference(smask_id));
        let image_stream = lopdf::Stream::new(image_dict, jpeg_data);
        doc.objects.insert(image_id, Object::Stream(image_stream));

        let mut xobjects = lopdf::Dictionary::new();
        xobjects.set("ImSmask", Object::Reference(image_id));
        let mut resources = lopdf::Dictionary::new();
        resources.set("XObject", Object::Dictionary(xobjects));

        let mut page_dict = lopdf::Dictionary::new();
        page_dict.set("Type", Object::Name(b"Page".to_vec()));
        page_dict.set("Parent", Object::Reference(pages_id));
        page_dict.set("Resources", Object::Dictionary(resources));
        page_dict.set(
            "MediaBox",
            Object::Array(vec![
                Object::Integer(0),
                Object::Integer(0),
                Object::Integer(600),
                Object::Integer(800),
            ]),
        );
        doc.objects.insert(page_id, Object::Dictionary(page_dict));

        let mut pages_dict = lopdf::Dictionary::new();
        pages_dict.set("Type", Object::Name(b"Pages".to_vec()));
        pages_dict.set("Kids", Object::Array(vec![Object::Reference(page_id)]));
        pages_dict.set("Count", Object::Integer(1));
        doc.objects.insert(pages_id, Object::Dictionary(pages_dict));

        let mut catalog = lopdf::Dictionary::new();
        catalog.set("Type", Object::Name(b"Catalog".to_vec()));
        catalog.set("Pages", Object::Reference(pages_id));
        let catalog_id = doc.add_object(Object::Dictionary(catalog));
        doc.trailer.set("Root", Object::Reference(catalog_id));

        // target_max_dim = 200, smaller than 400x400
        let (out_bytes, opt_count) = compress_doc_internal(doc, 50, 200, true, true, true).unwrap();
        assert!(opt_count >= 1);

        let reloaded = Document::load_mem(&out_bytes).unwrap();
        let img_stream = reloaded
            .objects
            .get(&image_id)
            .unwrap()
            .as_stream()
            .unwrap();
        let w = img_stream.dict.get(b"Width").unwrap().as_i64().unwrap();
        let h = img_stream.dict.get(b"Height").unwrap().as_i64().unwrap();
        // Dimensions must be preserved at 400x400 to maintain SMask alignment!
        assert_eq!(w, 400);
        assert_eq!(h, 400);
    }

    #[test]
    fn test_pdf_target_size_mode_fast() {
        let (temp_path, _cleaner) = create_temp_sample_pdf();
        let original_size = std::fs::metadata(&temp_path).unwrap().len();

        let temp_out = std::env::temp_dir().join(format!(
            "test_target_size_out_{}.pdf",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let _c = TempFileCleaner(temp_out.clone());

        // Target size smaller than original
        let target_kb = (original_size / 2 / 1024).max(1) as u32;
        let options = PdfCompressionOptions {
            profile: PdfCompressionProfile::Balanced,
            optimize_structure: true,
            recompress_images: true,
            target_size_kb: Some(target_kb),
        };

        let result = compress_pdf(&temp_path, &temp_out, &options).unwrap();
        assert!(result.compressed_bytes > 0);
        assert!(std::fs::metadata(&temp_out).unwrap().len() > 0);
    }

    #[test]
    fn test_load_pdf_document_with_trailing_spaces() {
        let (temp_path, _cleaner) = create_temp_sample_pdf();
        let raw = std::fs::read(&temp_path).unwrap();

        // Inject spaces after xref and startxref like Crystal Reports does
        let mut corrupted = Vec::new();
        let mut i = 0;
        while i < raw.len() {
            if raw[i..].starts_with(b"xref\n") {
                corrupted.extend_from_slice(b"xref \n");
                i += 5;
            } else if raw[i..].starts_with(b"startxref\n") {
                corrupted.extend_from_slice(b"startxref \n");
                i += 10;
            } else {
                corrupted.push(raw[i]);
                i += 1;
            }
        }

        let temp_corrupted = std::env::temp_dir().join(format!(
            "test_spaces_pdf_{}.pdf",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let _c = TempFileCleaner(temp_corrupted.clone());
        std::fs::write(&temp_corrupted, corrupted).unwrap();

        // Standard Document::load will fail with Xref(Start) on this
        // But load_pdf_document must recover and succeed!
        let loaded = load_pdf_document(&temp_corrupted);
        assert!(
            loaded.is_ok(),
            "load_pdf_document should recover from trailing spaces in xref keywords"
        );
        assert_eq!(loaded.unwrap().get_pages().len(), 1);
    }

    #[test]
    fn test_flate_raw_raster_image_compression() {
        let mut doc = Document::with_version("1.5");
        let pages_id = doc.new_object_id();
        let page_id = doc.new_object_id();
        let image_id = doc.new_object_id();

        // Smooth gradient RGB pixel samples so JPEG compresses better than Flate
        let raw_pixels: Vec<u8> = (0..100 * 100)
            .flat_map(|i| {
                let x = (i % 100) as u8;
                let y = (i / 100) as u8;
                [x, y, 128]
            })
            .collect();
        let mut compressed_flate = Vec::new();
        {
            use flate2::write::ZlibEncoder;
            use flate2::Compression;
            use std::io::Write;
            let mut encoder = ZlibEncoder::new(&mut compressed_flate, Compression::default());
            encoder.write_all(&raw_pixels).unwrap();
        }

        let mut image_dict = lopdf::Dictionary::new();
        image_dict.set("Type", Object::Name(b"XObject".to_vec()));
        image_dict.set("Subtype", Object::Name(b"Image".to_vec()));
        image_dict.set("Width", Object::Integer(100));
        image_dict.set("Height", Object::Integer(100));
        image_dict.set("ColorSpace", Object::Name(b"DeviceRGB".to_vec()));
        image_dict.set("BitsPerComponent", Object::Integer(8));
        image_dict.set("Filter", Object::Name(b"FlateDecode".to_vec()));

        let image_stream = lopdf::Stream::new(image_dict, compressed_flate);
        doc.objects.insert(image_id, Object::Stream(image_stream));

        let mut page_dict = lopdf::Dictionary::new();
        page_dict.set("Type", Object::Name(b"Page".to_vec()));
        page_dict.set("Parent", Object::Reference(pages_id));
        let mut xobjects = lopdf::Dictionary::new();
        xobjects.set("Im1", Object::Reference(image_id));
        let mut resources = lopdf::Dictionary::new();
        resources.set("XObject", Object::Dictionary(xobjects));
        page_dict.set("Resources", Object::Dictionary(resources));
        page_dict.set(
            "MediaBox",
            Object::Array(vec![0.into(), 0.into(), 500.into(), 500.into()]),
        );
        doc.objects.insert(page_id, Object::Dictionary(page_dict));

        let mut pages_dict = lopdf::Dictionary::new();
        pages_dict.set("Type", Object::Name(b"Pages".to_vec()));
        pages_dict.set("Kids", Object::Array(vec![Object::Reference(page_id)]));
        pages_dict.set("Count", Object::Integer(1));
        doc.objects.insert(pages_id, Object::Dictionary(pages_dict));

        let mut catalog = lopdf::Dictionary::new();
        catalog.set("Type", Object::Name(b"Catalog".to_vec()));
        catalog.set("Pages", Object::Reference(pages_id));
        let catalog_id = doc.add_object(Object::Dictionary(catalog));
        doc.trailer.set("Root", Object::Reference(catalog_id));

        let (out_bytes, opt_count) =
            compress_doc_internal(doc, 70, 1600, true, true, true).unwrap();
        assert!(
            opt_count >= 1,
            "Raw FlateDecode raster image should be detected and recompressed to DCTDecode"
        );

        let reloaded = Document::load_mem(&out_bytes).unwrap();
        let stream = reloaded
            .objects
            .get(&image_id)
            .unwrap()
            .as_stream()
            .unwrap();
        assert_eq!(
            stream.dict.get(b"Filter").unwrap().as_name().unwrap(),
            b"DCTDecode"
        );
    }

    #[test]
    fn test_diagnose_plan1() {
        let path = Path::new(r"C:\Users\Steven\Downloads\plan 1.pdf");
        if !path.exists() {
            println!("plan 1.pdf not found");
            return;
        }

        let doc = load_pdf_document(path).unwrap();
        assert_eq!(doc.get_pages().len(), 2);

        let opts = PdfCompressionOptions::default();
        let prev = generate_pdf_preview(path, &opts).unwrap();
        assert_eq!(prev.total_pages, 2);
        assert!(prev.original_bytes > 0);
        assert!(!prev.original_page_pdf_base64.is_empty());

        let temp_out = std::env::temp_dir().join("plan1_out_balanced.pdf");
        let _c = TempFileCleaner(temp_out.clone());
        let res = compress_pdf(path, &temp_out, &opts).unwrap();
        assert_eq!(prev.estimated_bytes, res.compressed_bytes);
        assert_eq!(prev.saved_percentage, res.saved_percentage);
        assert!(res.compressed_bytes < res.original_bytes);
        assert!(res.image_count_optimized > 0);
    }

    fn make_transparent_test_png() -> Vec<u8> {
        let img = image::RgbaImage::from_fn(4, 4, |x, _y| {
            if x < 2 {
                image::Rgba([0, 128, 255, 255])
            } else {
                image::Rgba([0, 0, 0, 0])
            }
        });
        let mut bytes = Vec::new();
        image::DynamicImage::ImageRgba8(img)
            .write_to(&mut Cursor::new(&mut bytes), image::ImageFormat::Png)
            .unwrap();
        bytes
    }

    #[test]
    fn test_save_pdf_page_image_all_formats_and_padding() {
        let dir = std::env::temp_dir().join(format!(
            "filemint_test_pdf2img_{}",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0)
        ));
        std::fs::create_dir_all(&dir).unwrap();
        let fake_pdf = dir.join("rapport.pdf");
        std::fs::write(&fake_pdf, b"%PDF-1.4").unwrap();

        let png_bytes = make_transparent_test_png();
        let dest = crate::engine::file_manager::DestinationConfig {
            mode: crate::engine::file_manager::DestinationMode::Custom(
                dir.to_string_lossy().to_string(),
            ),
            custom_suffix: None,
            naming_pattern: None,
            overwrite_existing: false,
            subfolder_name: None,
        };

        // Test jpg, jpeg, png, webp extensions & 2-digit padding
        for fmt in ["jpg", "jpeg", "png", "webp"] {
            let res = save_pdf_page_image(
                &fake_pdf,
                1,
                5,
                &png_bytes,
                fmt,
                85,
                false,
                fmt == "png" || fmt == "webp",
                &dest,
            )
            .unwrap();
            assert_eq!(res.file_name, format!("rapport_page_01.{}", fmt));
            assert!(Path::new(&res.output_path).exists());
            assert!(res.size_bytes > 0);
        }

        // Verify transparency preserved for PNG and flattened to white for JPG
        let saved_png = image::open(dir.join("rapport_page_01.png"))
            .unwrap()
            .to_rgba8();
        assert_eq!(saved_png.get_pixel(3, 0)[3], 0);
        let saved_jpg = image::open(dir.join("rapport_page_01.jpg"))
            .unwrap()
            .to_rgb8();
        let white_px = saved_jpg.get_pixel(3, 0);
        assert!(white_px[0] > 240 && white_px[1] > 240 && white_px[2] > 240);

        // Verify PNG flattened to white when transparent_bg = false
        let res_flat =
            save_pdf_page_image(&fake_pdf, 2, 120, &png_bytes, "png", 90, true, false, &dest)
                .unwrap();
        assert_eq!(res_flat.file_name, "rapport_page_002.png");
        let saved_flat = image::open(&res_flat.output_path).unwrap().to_rgba8();
        assert_eq!(saved_flat.get_pixel(3, 0)[3], 255);
        assert_eq!(saved_flat.get_pixel(3, 0)[0], 255);

        // Verify collision avoidance (" (1)")
        let res_dup =
            save_pdf_page_image(&fake_pdf, 1, 5, &png_bytes, "jpg", 85, false, false, &dest)
                .unwrap();
        assert_eq!(res_dup.file_name, "rapport_page_01 (1).jpg");

        // Verify invalid format is rejected
        let err = save_pdf_page_image(&fake_pdf, 1, 5, &png_bytes, "bmp", 85, false, false, &dest);
        assert!(err.is_err());

        // Cleanup
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn test_save_pdf_page_image_webp_passthrough() {
        let dir = std::env::temp_dir().join(format!(
            "filemint_test_pdf2img_webp_{}",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0)
        ));
        std::fs::create_dir_all(&dir).unwrap();
        let fake_pdf = dir.join("doc.pdf");
        std::fs::write(&fake_pdf, b"%PDF-1.4").unwrap();

        let fake_webp = b"RIFF\x10\x00\x00\x00WEBPVP8 \x04\x00\x00\x00\x01\x02\x03\x04";
        let dest = crate::engine::file_manager::DestinationConfig {
            mode: crate::engine::file_manager::DestinationMode::Custom(
                dir.to_string_lossy().to_string(),
            ),
            custom_suffix: None,
            naming_pattern: None,
            overwrite_existing: true,
            subfolder_name: None,
        };

        let res = save_pdf_page_image(&fake_pdf, 3, 12, fake_webp, "webp", 75, false, false, &dest)
            .unwrap();
        assert_eq!(res.file_name, "doc_page_03.webp");
        let saved = std::fs::read(&res.output_path).unwrap();
        assert_eq!(saved, fake_webp);

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn test_save_watermarked_pdf_flattens_pages() {
        let unique_id = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let dir = std::env::temp_dir().join(format!("filemint_wm_pdf_{}", unique_id));
        std::fs::create_dir_all(&dir).unwrap();
        let fake_pdf = dir.join("justificatif.pdf");

        // Build a minimal real JPEG via the image crate
        let img = image::DynamicImage::new_rgb8(40, 60);
        let mut jpeg = Vec::new();
        img.write_to(&mut Cursor::new(&mut jpeg), image::ImageFormat::Jpeg)
            .unwrap();

        let pages = vec![
            WatermarkedPdfPage {
                jpeg_bytes: jpeg.clone(),
                width: 40,
                height: 60,
                page_width_pt: 595.0,
                page_height_pt: 842.0,
            },
            WatermarkedPdfPage {
                jpeg_bytes: jpeg,
                width: 40,
                height: 60,
                page_width_pt: 595.0,
                page_height_pt: 842.0,
            },
        ];

        let dest = crate::engine::file_manager::DestinationConfig {
            mode: crate::engine::file_manager::DestinationMode::Custom(
                dir.to_string_lossy().to_string(),
            ),
            custom_suffix: None,
            naming_pattern: None,
            overwrite_existing: false,
            subfolder_name: None,
        };

        let res1 = save_watermarked_pdf(&fake_pdf, &pages, &dest).unwrap();
        assert_eq!(res1.file_name, "justificatif_filigrane.pdf");
        let reopened = Document::load(&res1.output_path).unwrap();
        assert_eq!(reopened.get_pages().len(), 2);

        let res2 = save_watermarked_pdf(&fake_pdf, &pages, &dest).unwrap();
        assert_eq!(res2.file_name, "justificatif_filigrane (1).pdf");

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn test_save_images_as_pdf_multiple_sizes() {
        let unique_id = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let dir = std::env::temp_dir().join(format!("filemint_img2pdf_{}", unique_id));
        std::fs::create_dir_all(&dir).unwrap();

        let img1_path = dir.join("page1.png");
        let img2_path = dir.join("page2.jpg");
        image::DynamicImage::new_rgba8(120, 80)
            .save(&img1_path)
            .unwrap();
        image::DynamicImage::new_rgb8(80, 120)
            .save(&img2_path)
            .unwrap();

        let dest = crate::engine::file_manager::DestinationConfig {
            mode: crate::engine::file_manager::DestinationMode::Custom(
                dir.to_string_lossy().to_string(),
            ),
            custom_suffix: None,
            naming_pattern: None,
            overwrite_existing: false,
            subfolder_name: None,
        };

        let opts = ImagesToPdfOptions {
            page_size: ImagesToPdfPageSize::A4,
            orientation: ImagesToPdfOrientation::Auto,
            margin_pt: 20.0,
            jpeg_quality: 85,
            output_name: "dossier:test?.pdf".to_string(),
        };

        let res1 =
            save_images_as_pdf(&[img1_path.clone(), img2_path.clone()], &opts, &dest).unwrap();
        assert_eq!(res1.file_name, "dossier_test_.pdf");
        let doc = Document::load(&res1.output_path).unwrap();
        assert_eq!(doc.get_pages().len(), 2);

        let res2 = save_images_as_pdf(&[img1_path, img2_path], &opts, &dest).unwrap();
        assert_eq!(res2.file_name, "dossier_test_ (1).pdf");

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn test_protect_and_unlock_pdf_round_trip() {
        let unique_id = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let dir = std::env::temp_dir().join(format!("filemint_pdf_sec_{}", unique_id));
        std::fs::create_dir_all(&dir).unwrap();

        let src_pdf = dir.join("contrat.pdf");
        std::fs::write(&src_pdf, SAMPLE_PDF_BYTES).unwrap();
        assert!(!is_pdf_encrypted(&src_pdf).unwrap());

        let dest = crate::engine::file_manager::DestinationConfig {
            mode: crate::engine::file_manager::DestinationMode::Custom(
                dir.to_string_lossy().to_string(),
            ),
            custom_suffix: None,
            naming_pattern: None,
            overwrite_existing: false,
            subfolder_name: None,
        };

        // Unlocking an unencrypted PDF must fail
        assert!(unlock_pdf_with_password(&src_pdf, "S3cret!2026", &dest).is_err());

        let protected = protect_pdf_with_password(
            &src_pdf,
            "S3cret!2026",
            &PdfSecurityOptions::default(),
            &dest,
        )
        .unwrap();
        assert_eq!(protected.file_name, "contrat_protege.pdf");
        let protected_path = PathBuf::from(&protected.output_path);
        assert!(is_pdf_encrypted(&protected_path).unwrap());

        // Re-protecting an already encrypted PDF must fail
        assert!(protect_pdf_with_password(
            &protected_path,
            "Other!2026",
            &PdfSecurityOptions::default(),
            &dest,
        )
        .is_err());

        // Wrong password must fail
        assert!(unlock_pdf_with_password(&protected_path, "wrong", &dest).is_err());

        // Right password unlocks cleanly and preserves all pages & stream content
        let unlocked = unlock_pdf_with_password(&protected_path, "S3cret!2026", &dest).unwrap();
        assert_eq!(unlocked.file_name, "contrat_protege_deverrouille.pdf");
        let unlocked_path = PathBuf::from(&unlocked.output_path);
        assert!(!is_pdf_encrypted(&unlocked_path).unwrap());
        let doc = Document::load(&unlocked_path).unwrap();
        assert_eq!(doc.get_pages().len(), 1);
        let page_id = *doc.get_pages().get(&1).unwrap();
        let page_content = doc.get_page_content(page_id);
        let content_str = String::from_utf8_lossy(&page_content);
        assert!(
            content_str.contains("Hello World!"),
            "Decrypted page content missing expected text: {}",
            content_str
        );

        let _ = std::fs::remove_dir_all(&dir);
    }
}
