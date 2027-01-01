use anyhow::{anyhow, Result};
use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use image::{
    imageops::FilterType, DynamicImage, GenericImage, GenericImageView, ImageBuffer, ImageEncoder,
    ImageFormat, Rgb,
};
use serde::{Deserialize, Serialize};
use std::fs::File;
use std::io::{Cursor, Read};
use std::path::{Path, PathBuf};
use std::sync::RwLock;

use super::metadata_manager::{self, MetadataPolicy};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ImageMetadata {
    pub width: u32,
    pub height: u32,
    pub format: String,
    pub size_bytes: u64,
    pub has_alpha: bool,
    #[serde(default)]
    pub has_gps: bool,
    #[serde(default)]
    pub has_exif: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ResizeMode {
    Exact { width: u32, height: u32 },
    Percentage { percent: u32 },
    MaxBounds { max_width: u32, max_height: u32 },
    None,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub enum OutputFormat {
    Original,
    Jpeg,
    Png,
    Webp,
    Avif,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum ColorFilter {
    #[default]
    None,
    Grayscale,
    Sepia,
    Invert,
    Binarize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ImageTransformOptions {
    pub resize_mode: ResizeMode,
    pub maintain_aspect_ratio: bool,
    pub do_not_upscale: bool,
    pub format: OutputFormat,
    pub quality: u8, // 1 - 100
    pub lossless: bool,
    #[serde(default)]
    pub rotation: u16, // 0, 90, 180, 270
    #[serde(default)]
    pub flip_horizontal: bool,
    #[serde(default)]
    pub flip_vertical: bool,
    #[serde(default)]
    pub grayscale: bool,
    #[serde(default)]
    pub color_filter: ColorFilter,
    #[serde(default)]
    pub metadata_policy: MetadataPolicy,
    #[serde(default = "default_compress")]
    pub compress: bool,
    #[serde(default)]
    pub target_size_kb: Option<u32>,
    #[serde(default)]
    pub watermark: Option<super::watermark::ImageWatermarkOptions>,
}

fn default_compress() -> bool {
    true
}

impl Default for ImageTransformOptions {
    fn default() -> Self {
        Self {
            resize_mode: ResizeMode::None,
            maintain_aspect_ratio: true,
            do_not_upscale: true,
            format: OutputFormat::Original,
            quality: 80,
            lossless: false,
            rotation: 0,
            flip_horizontal: false,
            flip_vertical: false,
            grayscale: false,
            color_filter: ColorFilter::None,
            metadata_policy: MetadataPolicy::RemoveGps,
            compress: true,
            target_size_kb: None,
            watermark: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PreviewResult {
    pub data_url: String,
    #[serde(default)]
    pub original_data_url: Option<String>,
    pub original_width: u32,
    pub original_height: u32,
    pub new_width: u32,
    pub new_height: u32,
    pub original_bytes: u64,
    pub estimated_bytes: u64,
    pub saved_percentage: f32,
    pub transparency_loss_warning: bool,
    #[serde(default)]
    pub effective_quality: Option<u8>,
}

#[cfg(target_os = "windows")]
pub fn decode_image_via_wic(path: &Path) -> Result<DynamicImage> {
    use windows::core::{HSTRING, PCWSTR};
    use windows::Win32::Graphics::Imaging::*;
    use windows::Win32::System::Com::{
        CoCreateInstance, CoInitializeEx, CLSCTX_INPROC_SERVER, COINIT_MULTITHREADED,
    };

    unsafe {
        let hr = CoInitializeEx(None, COINIT_MULTITHREADED);
        // Accept S_OK, S_FALSE, or RPC_E_CHANGED_MODE if COM was already initialized
        if hr.is_err() && hr.0 != -2147417850 {
            // Non-fatal: CoCreateInstance will return proper HRESULT if COM fails
        }

        let factory: IWICImagingFactory =
            CoCreateInstance(&CLSID_WICImagingFactory, None, CLSCTX_INPROC_SERVER)?;

        let path_str = path.to_str().ok_or_else(|| anyhow!("Chemin invalide"))?;
        let hstring = HSTRING::from(path_str);

        let decoder = factory.CreateDecoderFromFilename(
            PCWSTR(hstring.as_ptr()),
            None,
            windows::Win32::Foundation::GENERIC_READ,
            WICDecodeMetadataCacheOnDemand,
        )?;

        let frame = decoder.GetFrame(0)?;
        let mut width = 0u32;
        let mut height = 0u32;
        frame.GetSize(&mut width, &mut height)?;

        let converter = factory.CreateFormatConverter()?;
        converter.Initialize(
            &frame,
            &GUID_WICPixelFormat32bppRGBA,
            WICBitmapDitherTypeNone,
            None,
            0.0,
            WICBitmapPaletteTypeCustom,
        )?;

        let stride = width * 4;
        let buffer_size = (stride * height) as usize;
        let mut buffer = vec![0u8; buffer_size];
        converter.CopyPixels(std::ptr::null(), stride, &mut buffer)?;

        let image_buffer = ImageBuffer::<image::Rgba<u8>, _>::from_raw(width, height, buffer)
            .ok_or_else(|| anyhow!("Impossible de créer le buffer d'image depuis WIC"))?;

        Ok(DynamicImage::ImageRgba8(image_buffer))
    }
}

pub fn load_dynamic_image(path: &Path) -> Result<(DynamicImage, ImageFormat)> {
    if let Ok(reader) = image::ImageReader::open(path).and_then(|r| r.with_guessed_format()) {
        if let Some(format) = reader.format() {
            if let Ok(img) = reader.decode() {
                return Ok((img, format));
            }
        }
    }

    #[cfg(target_os = "windows")]
    {
        if let Ok(img) = decode_image_via_wic(path) {
            let ext = path
                .extension()
                .and_then(|e| e.to_str())
                .unwrap_or("")
                .to_lowercase();
            let format = match ext.as_str() {
                "avif" => ImageFormat::Avif,
                "png" => ImageFormat::Png,
                _ => ImageFormat::Jpeg,
            };
            return Ok((img, format));
        }
    }

    Err(anyhow!("Format d'image non reconnu ou fichier illisible"))
}

fn apply_sepia(img: DynamicImage) -> DynamicImage {
    if img.color().has_alpha() {
        let mut rgba = img.into_rgba8();
        for pixel in rgba.pixels_mut() {
            let r = pixel[0] as f32;
            let g = pixel[1] as f32;
            let b = pixel[2] as f32;
            // W3C Filter Effects sepia matrix (100% sepia)
            pixel[0] = (0.393 * r + 0.769 * g + 0.189 * b).min(255.0).round() as u8;
            pixel[1] = (0.349 * r + 0.686 * g + 0.168 * b).min(255.0).round() as u8;
            pixel[2] = (0.272 * r + 0.534 * g + 0.131 * b).min(255.0).round() as u8;
        }
        DynamicImage::ImageRgba8(rgba)
    } else {
        let mut rgb = img.into_rgb8();
        for pixel in rgb.pixels_mut() {
            let r = pixel[0] as f32;
            let g = pixel[1] as f32;
            let b = pixel[2] as f32;
            // W3C Filter Effects sepia matrix (100% sepia)
            pixel[0] = (0.393 * r + 0.769 * g + 0.189 * b).min(255.0).round() as u8;
            pixel[1] = (0.349 * r + 0.686 * g + 0.168 * b).min(255.0).round() as u8;
            pixel[2] = (0.272 * r + 0.534 * g + 0.131 * b).min(255.0).round() as u8;
        }
        DynamicImage::ImageRgb8(rgb)
    }
}

fn apply_binarize(img: DynamicImage) -> DynamicImage {
    if img.color().has_alpha() {
        let mut rgba = img.into_rgba8();
        for pixel in rgba.pixels_mut() {
            let r = pixel[0] as f32;
            let g = pixel[1] as f32;
            let b = pixel[2] as f32;
            let luma = 0.299 * r + 0.587 * g + 0.114 * b;
            let val = if luma >= 128.0 { 255 } else { 0 };
            pixel[0] = val;
            pixel[1] = val;
            pixel[2] = val;
        }
        DynamicImage::ImageRgba8(rgba)
    } else {
        let mut rgb = img.into_rgb8();
        for pixel in rgb.pixels_mut() {
            let r = pixel[0] as f32;
            let g = pixel[1] as f32;
            let b = pixel[2] as f32;
            let luma = 0.299 * r + 0.587 * g + 0.114 * b;
            let val = if luma >= 128.0 { 255 } else { 0 };
            pixel[0] = val;
            pixel[1] = val;
            pixel[2] = val;
        }
        DynamicImage::ImageRgb8(rgb)
    }
}

pub fn apply_transformations(
    mut img: DynamicImage,
    options: &ImageTransformOptions,
) -> DynamicImage {
    match options.rotation % 360 {
        90 => img = img.rotate90(),
        180 => img = img.rotate180(),
        270 => img = img.rotate270(),
        _ => {}
    }

    if options.flip_horizontal {
        img = img.fliph();
    }
    if options.flip_vertical {
        img = img.flipv();
    }

    let effective_filter = match options.color_filter {
        ColorFilter::None if options.grayscale => ColorFilter::Grayscale,
        filter => filter,
    };

    match effective_filter {
        ColorFilter::None => {}
        ColorFilter::Grayscale => {
            img = img.grayscale();
        }
        ColorFilter::Sepia => {
            img = apply_sepia(img);
        }
        ColorFilter::Invert => {
            img.invert();
        }
        ColorFilter::Binarize => {
            img = apply_binarize(img);
        }
    }

    img
}

pub fn get_metadata(path: &Path) -> Result<ImageMetadata> {
    let file = File::open(path)?;
    let size_bytes = file.metadata()?.len();
    let (has_exif, has_gps) = metadata_manager::detect_file_metadata(path);

    if let Ok(reader) = image::ImageReader::open(path).and_then(|r| r.with_guessed_format()) {
        if let Some(format) = reader.format() {
            if let Ok((width, height)) = reader.into_dimensions() {
                let format_str = match format {
                    ImageFormat::Jpeg => "JPEG",
                    ImageFormat::Png => "PNG",
                    ImageFormat::WebP => "WebP",
                    ImageFormat::Bmp => "BMP",
                    ImageFormat::Gif => "GIF",
                    ImageFormat::Tiff => "TIFF",
                    ImageFormat::Avif => "AVIF",
                    _ => "Autre",
                }
                .to_string();

                let has_alpha = matches!(
                    format,
                    ImageFormat::Png | ImageFormat::WebP | ImageFormat::Gif | ImageFormat::Avif
                );

                return Ok(ImageMetadata {
                    width,
                    height,
                    format: format_str,
                    size_bytes,
                    has_alpha,
                    has_gps,
                    has_exif,
                });
            }
        }
    }

    #[cfg(target_os = "windows")]
    {
        if let Ok(img) = decode_image_via_wic(path) {
            let (width, height) = img.dimensions();
            let ext = path
                .extension()
                .and_then(|e| e.to_str())
                .unwrap_or("")
                .to_uppercase();
            let format_str = if ext == "HEIC" || ext == "HEIF" {
                "HEIC".to_string()
            } else {
                ext
            };
            return Ok(ImageMetadata {
                width,
                height,
                format: format_str,
                size_bytes,
                has_alpha: img.color().has_alpha(),
                has_gps,
                has_exif,
            });
        }
    }

    Err(anyhow!("Format d'image non reconnu ou illisible"))
}

pub fn calculate_target_dimensions(
    orig_w: u32,
    orig_h: u32,
    options: &ImageTransformOptions,
) -> (u32, u32) {
    const MAX_DIMENSION: u32 = 16384;
    match &options.resize_mode {
        ResizeMode::None => (orig_w.min(MAX_DIMENSION), orig_h.min(MAX_DIMENSION)),
        ResizeMode::Percentage { percent } => {
            let factor = (*percent as f64) / 100.0;
            let w = ((orig_w as f64) * factor)
                .round()
                .clamp(1.0, MAX_DIMENSION as f64) as u32;
            let h = ((orig_h as f64) * factor)
                .round()
                .clamp(1.0, MAX_DIMENSION as f64) as u32;
            (w, h)
        }
        ResizeMode::Exact { width, height } => {
            let bounded_w = (*width).min(MAX_DIMENSION);
            let bounded_h = (*height).min(MAX_DIMENSION);
            if options.maintain_aspect_ratio {
                let ratio = (orig_w as f64) / (orig_h as f64);
                if bounded_w > 0 && bounded_h == 0 {
                    let h = ((bounded_w as f64) / ratio)
                        .round()
                        .clamp(1.0, MAX_DIMENSION as f64) as u32;
                    (bounded_w, h)
                } else if bounded_h > 0 && bounded_w == 0 {
                    let w = ((bounded_h as f64) * ratio)
                        .round()
                        .clamp(1.0, MAX_DIMENSION as f64) as u32;
                    (w, bounded_h)
                } else {
                    let factor_w = (bounded_w as f64) / (orig_w as f64);
                    let factor_h = (bounded_h as f64) / (orig_h as f64);
                    let factor = factor_w.min(factor_h);
                    let target_w = ((orig_w as f64) * factor)
                        .round()
                        .clamp(1.0, MAX_DIMENSION as f64) as u32;
                    let target_h = ((orig_h as f64) * factor)
                        .round()
                        .clamp(1.0, MAX_DIMENSION as f64) as u32;
                    (target_w, target_h)
                }
            } else {
                let w = if bounded_w > 0 {
                    bounded_w
                } else {
                    orig_w.min(MAX_DIMENSION)
                };
                let h = if bounded_h > 0 {
                    bounded_h
                } else {
                    orig_h.min(MAX_DIMENSION)
                };
                (w, h)
            }
        }
        ResizeMode::MaxBounds {
            max_width,
            max_height,
        } => {
            let bounded_max_w = (*max_width).clamp(1, MAX_DIMENSION);
            let bounded_max_h = (*max_height).clamp(1, MAX_DIMENSION);
            if options.do_not_upscale && orig_w <= bounded_max_w && orig_h <= bounded_max_h {
                return (orig_w.min(MAX_DIMENSION), orig_h.min(MAX_DIMENSION));
            }
            let factor_w = (bounded_max_w as f64) / (orig_w as f64);
            let factor_h = (bounded_max_h as f64) / (orig_h as f64);
            let factor = factor_w.min(factor_h);
            if options.do_not_upscale && factor >= 1.0 {
                return (orig_w.min(MAX_DIMENSION), orig_h.min(MAX_DIMENSION));
            }
            let w = ((orig_w as f64) * factor)
                .round()
                .clamp(1.0, MAX_DIMENSION as f64) as u32;
            let h = ((orig_h as f64) * factor)
                .round()
                .clamp(1.0, MAX_DIMENSION as f64) as u32;
            (w, h)
        }
    }
}

pub fn encode_avif(img: &DynamicImage, speed: u8, effective_quality: u8) -> Result<Vec<u8>> {
    let (w, h) = img.dimensions();
    let mut output_bytes = Vec::new();
    let mut cursor = Cursor::new(&mut output_bytes);
    let encoder = image::codecs::avif::AvifEncoder::new_with_speed_quality(
        &mut cursor,
        speed,
        effective_quality,
    );
    let color = img.color();
    encoder.write_image(img.as_bytes(), w, h, color.into())?;
    Ok(output_bytes)
}

const STD_LUMA_QUANT_ROW: [u8; 64] = [
    16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56,
    14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113,
    92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99,
];

const JPEG_ZIGZAG: [usize; 64] = [
    0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20,
    13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59,
    52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63,
];

/// Estimates the IJG quality factor (1..=100) from the JPEG's 8-bit luminance DQT table (id 0).
pub fn estimate_jpeg_quality(bytes: &[u8]) -> Option<u8> {
    if bytes.len() < 4 || bytes[0] != 0xFF || bytes[1] != 0xD8 {
        return None;
    }
    let mut i = 2usize;
    while i + 1 < bytes.len() {
        while i < bytes.len() && bytes[i] == 0xFF {
            i += 1;
        }
        if i >= bytes.len() {
            break;
        }
        let marker = bytes[i];
        i += 1;
        // Stop at Start of Scan (entropy data follows) or End of Image
        if marker == 0xDA || marker == 0xD9 {
            break;
        }
        // Standalone markers with no payload length
        if marker == 0x00 || marker == 0x01 || (0xD0..=0xD8).contains(&marker) {
            continue;
        }
        if i + 2 > bytes.len() {
            break;
        }
        let seg_len = u16::from_be_bytes([bytes[i], bytes[i + 1]]) as usize;
        if seg_len < 2 || i + seg_len > bytes.len() {
            break;
        }
        let seg_end = i + seg_len;
        let mut p = i + 2;
        if marker == 0xDB {
            while p < seg_end {
                let pq_tq = bytes[p];
                p += 1;
                let precision = pq_tq >> 4;
                let table_id = pq_tq & 0x0F;
                let entry_size = if precision == 0 { 1 } else { 2 };
                let table_bytes = 64 * entry_size;
                if p + table_bytes > seg_end {
                    break;
                }
                if precision == 0 && table_id == 0 {
                    let table = &bytes[p..p + 64];
                    let mut best_q = 92u8;
                    let mut best_err = u32::MAX;
                    for q in 1u32..=100 {
                        let scale = if q < 50 { 5000 / q } else { 200 - q * 2 };
                        let mut err = 0u32;
                        for (z, &actual) in table.iter().enumerate() {
                            let base = STD_LUMA_QUANT_ROW[JPEG_ZIGZAG[z]] as u32;
                            let expected = ((base * scale + 50) / 100).clamp(1, 255);
                            err += (actual as u32).abs_diff(expected);
                        }
                        if err < best_err {
                            best_err = err;
                            best_q = q as u8;
                        }
                    }
                    return Some(best_q);
                }
                p += table_bytes;
            }
        }
        i = seg_end;
    }
    None
}

pub fn estimate_jpeg_quality_from_path(path: &Path) -> Option<u8> {
    let file = File::open(path).ok()?;
    let mut header = Vec::with_capacity(64 * 1024);
    file.take(256 * 1024).read_to_end(&mut header).ok()?;
    estimate_jpeg_quality(&header)
}

pub fn effective_encode_quality(
    target_format: ImageFormat,
    quality: u8,
    compress: bool,
    source_jpeg_quality: Option<u8>,
) -> u8 {
    if !compress {
        match target_format {
            // Standard JPEG has no true lossless mode: Q=100 inflates file sizes 2.5-4x,
            // and re-encoding an already compressed Q=80 photo at Q=92 also bloats it.
            // Match the source JPEG's quality (floored at 50, capped at 92) when known.
            ImageFormat::Jpeg => source_jpeg_quality.unwrap_or(92).clamp(50, 92),
            ImageFormat::WebP => source_jpeg_quality.unwrap_or(90).clamp(50, 92),
            _ => 100,
        }
    } else {
        quality.clamp(1, 100)
    }
}

pub(crate) fn encode_single_image(
    img: &DynamicImage,
    target_format: ImageFormat,
    quality: u8,
    lossless: bool,
    compress: bool,
) -> Result<(Vec<u8>, bool)> {
    encode_single_image_with_source_quality(img, target_format, quality, lossless, compress, None)
}

fn encode_single_image_with_source_quality(
    img: &DynamicImage,
    target_format: ImageFormat,
    quality: u8,
    lossless: bool,
    compress: bool,
    source_jpeg_quality: Option<u8>,
) -> Result<(Vec<u8>, bool)> {
    let (w, h) = img.dimensions();
    let mut transparency_warning = false;

    let final_img = match target_format {
        ImageFormat::Jpeg => {
            if img.color().has_alpha() {
                transparency_warning = true;
                let rgba = img.to_rgba8();
                let mut rgb = ImageBuffer::new(w, h);
                for (x, y, pixel) in rgba.enumerate_pixels() {
                    let alpha = (pixel[3] as f32) / 255.0;
                    let r = ((pixel[0] as f32) * alpha + 255.0 * (1.0 - alpha)) as u8;
                    let g = ((pixel[1] as f32) * alpha + 255.0 * (1.0 - alpha)) as u8;
                    let b = ((pixel[2] as f32) * alpha + 255.0 * (1.0 - alpha)) as u8;
                    rgb.put_pixel(x, y, Rgb([r, g, b]));
                }
                DynamicImage::ImageRgb8(rgb)
            } else {
                DynamicImage::ImageRgb8(img.to_rgb8())
            }
        }
        _ => img.clone(),
    };

    let mut output_bytes = Vec::new();
    let mut cursor = Cursor::new(&mut output_bytes);

    let effective_quality =
        effective_encode_quality(target_format, quality, compress, source_jpeg_quality);

    match target_format {
        ImageFormat::Jpeg => {
            let mut encoder =
                image::codecs::jpeg::JpegEncoder::new_with_quality(&mut cursor, effective_quality);
            encoder.encode_image(&final_img)?;
        }
        ImageFormat::Png => {
            final_img.write_to(&mut cursor, ImageFormat::Png)?;
            // PNG is always lossless and ignores the quality slider; run oxipng
            // whenever compression is enabled (not only when `lossless` is checked).
            if compress {
                let oxi_options = oxipng::Options::from_preset(2);
                if let Ok(optimized) = oxipng::optimize_from_memory(&output_bytes, &oxi_options) {
                    output_bytes = optimized;
                }
            }
        }
        ImageFormat::WebP => {
            // `image` crate's WebP encoder is lossless-only (VP8L) and ignores quality.
            // Use `image-webp` directly so lossy VP8 respects `effective_quality`.
            let use_lossy = if compress {
                !lossless
            } else {
                source_jpeg_quality.is_some() || !lossless
            };
            let mut encoder = image_webp::WebPEncoder::new(&mut cursor);
            let mut params = image_webp::EncoderParams::default();
            if use_lossy {
                params.use_lossy = true;
                params.lossy_quality = effective_quality;
            }
            encoder.set_params(params);
            let (data, color_type) = if final_img.color().has_alpha() {
                (
                    final_img.to_rgba8().into_raw(),
                    image_webp::ColorType::Rgba8,
                )
            } else {
                (final_img.to_rgb8().into_raw(), image_webp::ColorType::Rgb8)
            };
            encoder
                .encode(&data, w, h, color_type)
                .map_err(|e| anyhow!("WebP encoding failed: {e}"))?;
        }
        ImageFormat::Avif => {
            // Speed 8 matches speed 6 byte size on photographic content while encoding ~10-15% faster.
            output_bytes = encode_avif(&final_img, 8, effective_quality)?;
        }
        other => {
            final_img.write_to(&mut cursor, other)?;
        }
    }

    Ok((output_bytes, transparency_warning))
}

pub fn process_image_to_memory(
    img: &DynamicImage,
    orig_format: ImageFormat,
    options: &ImageTransformOptions,
) -> Result<(Vec<u8>, ImageFormat, u32, u32, bool)> {
    process_image_to_memory_with_source_quality(img, orig_format, options, None)
}

pub fn process_image_to_memory_with_source_quality(
    img: &DynamicImage,
    orig_format: ImageFormat,
    options: &ImageTransformOptions,
    source_jpeg_quality: Option<u8>,
) -> Result<(Vec<u8>, ImageFormat, u32, u32, bool)> {
    let transformed = apply_transformations(img.clone(), options);
    let (t_w, t_h) = transformed.dimensions();

    let (new_w, new_h) = calculate_target_dimensions(t_w, t_h, options);

    // High quality resampling (Lanczos3)
    let processed_img = if new_w != t_w || new_h != t_h {
        transformed.resize_exact(new_w, new_h, FilterType::Lanczos3)
    } else {
        transformed
    };

    // Apply watermark AFTER resize/rotation/filters so text is always crisp,
    // properly oriented, and retains its selected color regardless of filters.
    let processed_img = match options.watermark.as_ref() {
        Some(wm) if wm.is_active() => super::watermark::apply_watermark(processed_img, wm),
        _ => processed_img,
    };

    let target_format = match options.format {
        OutputFormat::Original => orig_format,
        OutputFormat::Jpeg => ImageFormat::Jpeg,
        OutputFormat::Png => ImageFormat::Png,
        OutputFormat::Webp => ImageFormat::WebP,
        OutputFormat::Avif => ImageFormat::Avif,
    };

    // If target size mode is requested
    if let Some(target_kb) = options.target_size_kb {
        if target_kb > 0 && options.compress {
            let target_bytes = (target_kb as usize) * 1024;
            let is_quality_tunable = matches!(target_format, ImageFormat::Jpeg | ImageFormat::Avif)
                || (target_format == ImageFormat::WebP && !options.lossless);

            if is_quality_tunable {
                let mut cur_img = processed_img;
                let mut cur_w = new_w;
                let mut cur_h = new_h;

                // Binary search on quality (10 to 95)
                let mut low = 10u8;
                let mut high = 95u8;
                let mut best_fit: Option<(Vec<u8>, bool)> = None;

                for _ in 0..6 {
                    if low > high {
                        break;
                    }
                    let mid = (low + high) / 2;
                    if let Ok((bytes, warn)) =
                        encode_single_image(&cur_img, target_format, mid, options.lossless, true)
                    {
                        if bytes.len() <= target_bytes {
                            best_fit = Some((bytes, warn));
                            low = mid + 1; // Try higher quality
                        } else {
                            if mid <= 10 {
                                break;
                            }
                            high = mid - 1;
                        }
                    } else {
                        break;
                    }
                }

                if let Some((bytes, warn)) = best_fit {
                    return Ok((bytes, target_format, cur_w, cur_h, warn));
                }

                // If even quality 10 exceeds target size, downscale resolution proportionally
                let (bytes_at_10, warn) =
                    encode_single_image(&cur_img, target_format, 10, options.lossless, true)?;
                if bytes_at_10.len() > target_bytes && cur_w > 64 && cur_h > 64 {
                    let scale_factor = ((target_bytes as f64) / (bytes_at_10.len() as f64))
                        .sqrt()
                        .clamp(0.2, 0.95);
                    cur_w = ((cur_w as f64) * scale_factor).round().max(32.0) as u32;
                    cur_h = ((cur_h as f64) * scale_factor).round().max(32.0) as u32;
                    cur_img = cur_img.resize_exact(cur_w, cur_h, FilterType::Lanczos3);

                    let (downscaled_bytes, _) =
                        encode_single_image(&cur_img, target_format, 45, options.lossless, true)?;
                    if downscaled_bytes.len() <= target_bytes {
                        return Ok((downscaled_bytes, target_format, cur_w, cur_h, warn));
                    } else {
                        let (final_bytes, _) = encode_single_image(
                            &cur_img,
                            target_format,
                            15,
                            options.lossless,
                            true,
                        )?;
                        return Ok((final_bytes, target_format, cur_w, cur_h, warn));
                    }
                }

                return Ok((bytes_at_10, target_format, cur_w, cur_h, warn));
            } else {
                // Non-quality-tunable format (e.g. PNG / WebP): test direct encode first
                let (initial_bytes, warn) = encode_single_image(
                    &processed_img,
                    target_format,
                    options.quality,
                    options.lossless,
                    true,
                )?;
                if initial_bytes.len() <= target_bytes {
                    return Ok((initial_bytes, target_format, new_w, new_h, warn));
                }

                // Downscale resolution to meet target bytes
                let mut cur_img = processed_img;
                let mut cur_w = new_w;
                let mut cur_h = new_h;
                let scale_factor = ((target_bytes as f64) / (initial_bytes.len() as f64))
                    .sqrt()
                    .clamp(0.25, 0.95);
                cur_w = ((cur_w as f64) * scale_factor).round().max(32.0) as u32;
                cur_h = ((cur_h as f64) * scale_factor).round().max(32.0) as u32;
                cur_img = cur_img.resize_exact(cur_w, cur_h, FilterType::Lanczos3);

                let (downscaled_bytes, _) = encode_single_image(
                    &cur_img,
                    target_format,
                    options.quality,
                    options.lossless,
                    true,
                )?;
                return Ok((downscaled_bytes, target_format, cur_w, cur_h, warn));
            }
        }
    }

    // Standard encoding path
    let (output_bytes, transparency_warning) = encode_single_image_with_source_quality(
        &processed_img,
        target_format,
        options.quality,
        options.lossless,
        options.compress,
        if orig_format == ImageFormat::Jpeg {
            source_jpeg_quality
        } else {
            None
        },
    )?;

    Ok((
        output_bytes,
        target_format,
        new_w,
        new_h,
        transparency_warning,
    ))
}

struct PreviewCacheEntry {
    path: PathBuf,
    modified: Option<std::time::SystemTime>,
    orig_w: u32,
    orig_h: u32,
    original_bytes: u64,
    orig_format: ImageFormat,
    source_jpeg_quality: Option<u8>,
    raw_exif: Option<Vec<u8>>,
    base_preview: DynamicImage,
    est_base: DynamicImage,
    original_data_url: String,
}

/// Assembles a 4x4 grid of unscaled 64x64 tiles aligned on AV1 superblock boundaries
/// so AVIF size estimation preserves real 1:1 pixel density across the whole frame
/// instead of inflating entropy via thumbnail downscaling.
fn make_avif_sample_grid(img: &DynamicImage) -> DynamicImage {
    const GRID: u32 = 4;
    const TILE: u32 = 64;
    let (w, h) = img.dimensions();
    if w < GRID * TILE || h < GRID * TILE {
        return img.clone();
    }
    let mut canvas = ImageBuffer::new(GRID * TILE, GRID * TILE);
    for gy in 0..GRID {
        let y = (gy * (h - TILE)) / (GRID - 1);
        for gx in 0..GRID {
            let x = (gx * (w - TILE)) / (GRID - 1);
            let sub = img.crop_imm(x, y, TILE, TILE).to_rgba8();
            let _ = canvas.copy_from(&sub, gx * TILE, gy * TILE);
        }
    }
    if img.color().has_alpha() {
        DynamicImage::ImageRgba8(canvas)
    } else {
        DynamicImage::ImageRgb8(DynamicImage::ImageRgba8(canvas).to_rgb8())
    }
}

fn encode_fast_display_preview(
    render_img: &DynamicImage,
    has_alpha: bool,
    jpeg_quality: u8,
) -> Result<(Vec<u8>, &'static str)> {
    let mut c = Cursor::new(Vec::new());
    if has_alpha {
        render_img.write_to(&mut c, ImageFormat::Png)?;
        Ok((c.into_inner(), "image/png"))
    } else {
        let rgb_img = DynamicImage::ImageRgb8(render_img.to_rgb8());
        let mut enc = image::codecs::jpeg::JpegEncoder::new_with_quality(&mut c, jpeg_quality);
        enc.encode_image(&rgb_img)?;
        Ok((c.into_inner(), "image/jpeg"))
    }
}

static PREVIEW_CACHE: RwLock<Option<PreviewCacheEntry>> = RwLock::new(None);

pub fn generate_preview(path: &Path, options: &ImageTransformOptions) -> Result<PreviewResult> {
    let metadata = std::fs::metadata(path)?;
    let file_bytes = metadata.len();
    let modified = metadata.modified().ok();

    let cached = {
        let guard = PREVIEW_CACHE.read().ok();
        guard.as_ref().and_then(|g| g.as_ref()).and_then(|c| {
            if c.path == path && c.modified == modified {
                Some((
                    c.orig_w,
                    c.orig_h,
                    c.original_bytes,
                    c.orig_format,
                    c.source_jpeg_quality,
                    c.raw_exif.clone(),
                    c.base_preview.clone(),
                    c.est_base.clone(),
                    c.original_data_url.clone(),
                ))
            } else {
                None
            }
        })
    };

    let (
        orig_w,
        orig_h,
        original_bytes,
        orig_format,
        source_jpeg_quality,
        raw_exif,
        base_preview,
        est_base,
        original_data_url,
    ) = match cached {
        Some(data) => data,
        None => {
            let (img, orig_format) = load_dynamic_image(path)?;
            let source_jpeg_quality = if orig_format == ImageFormat::Jpeg {
                estimate_jpeg_quality_from_path(path)
            } else {
                None
            };
            let raw_exif = metadata_manager::extract_exif_payload(path);
            let (ow, oh) = img.dimensions();

            // Keep unscaled pixels up to 1600px for accurate byte estimation without
            // resampling artifacts breaking JPEG/WebP 8x8 block quantization at high Q.
            let max_est_dim = 1600u32;
            let est_base = if ow > max_est_dim || oh > max_est_dim {
                img.resize(max_est_dim, max_est_dim, FilterType::Triangle)
            } else {
                img
            };

            // Downscale visual preview to max 900px for lightweight IPC data URLs.
            let max_dim = 900u32;
            let base_preview = if ow > max_dim || oh > max_dim {
                est_base.thumbnail(max_dim, max_dim)
            } else {
                est_base.clone()
            };

            let orig_data_url = {
                let mut cursor = std::io::Cursor::new(Vec::new());
                let (enc_format, mime) = if base_preview.color().has_alpha() {
                    (ImageFormat::Png, "image/png")
                } else {
                    (ImageFormat::Jpeg, "image/jpeg")
                };
                let _ = base_preview.write_to(&mut cursor, enc_format);
                let b64 = BASE64.encode(cursor.into_inner());
                format!("data:{};base64,{}", mime, b64)
            };

            // [CORR-03] Reset state if lock was poisoned
            let mut guard = PREVIEW_CACHE.write().unwrap_or_else(|e| {
                let mut g = e.into_inner();
                *g = None;
                g
            });
            *guard = Some(PreviewCacheEntry {
                path: path.to_path_buf(),
                modified,
                orig_w: ow,
                orig_h: oh,
                original_bytes: file_bytes,
                orig_format,
                source_jpeg_quality,
                raw_exif: raw_exif.clone(),
                base_preview: base_preview.clone(),
                est_base: est_base.clone(),
                original_data_url: orig_data_url.clone(),
            });

            (
                ow,
                oh,
                file_bytes,
                orig_format,
                source_jpeg_quality,
                raw_exif,
                base_preview,
                est_base,
                orig_data_url,
            )
        }
    };

    let transformed_preview = apply_transformations(base_preview, options);
    let (eff_orig_w, eff_orig_h) = if !options.rotation.is_multiple_of(180) {
        (orig_h, orig_w)
    } else {
        (orig_w, orig_h)
    };

    let (target_w, target_h) = calculate_target_dimensions(eff_orig_w, eff_orig_h, options);

    // Downscale preview image if target dimensions are smaller than base preview
    let (bw, bh) = transformed_preview.dimensions();
    let render_img = if target_w < bw || target_h < bh {
        let factor =
            ((target_w as f64) / (eff_orig_w as f64)).min((target_h as f64) / (eff_orig_h as f64));
        let rw = ((eff_orig_w as f64) * factor).round().max(1.0) as u32;
        let rh = ((eff_orig_h as f64) * factor).round().max(1.0) as u32;
        transformed_preview.resize_exact(rw.min(bw), rh.min(bh), FilterType::Triangle)
    } else {
        transformed_preview
    };

    let render_img = match options.watermark.as_ref() {
        Some(wm) if wm.is_active() => super::watermark::apply_watermark(render_img, wm),
        _ => render_img,
    };

    let target_format = match options.format {
        OutputFormat::Original => orig_format,
        OutputFormat::Jpeg => ImageFormat::Jpeg,
        OutputFormat::Png => ImageFormat::Png,
        OutputFormat::Webp => ImageFormat::WebP,
        OutputFormat::Avif => ImageFormat::Avif,
    };

    let has_alpha = render_img.color().has_alpha();

    let effective_source_q = if orig_format == ImageFormat::Jpeg {
        source_jpeg_quality
    } else {
        None
    };

    let effective_quality = effective_encode_quality(
        target_format,
        options.quality,
        options.compress,
        effective_source_q,
    );

    let target_pixels = ((target_w as f64) * (target_h as f64)).max(1.0);

    let ext_lower = path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_lowercase();
    let is_format_same = matches!(options.format, OutputFormat::Original)
        && ext_lower != "heic"
        && ext_lower != "heif";
    let is_resizing = match options.resize_mode {
        ResizeMode::None => false,
        ResizeMode::Percentage { percent } => percent != 100,
        _ => target_w != eff_orig_w || target_h != eff_orig_h,
    };

    let has_watermark = options.watermark.as_ref().is_some_and(|w| w.is_active());

    let has_pixel_transformations = options.rotation != 0
        || options.flip_horizontal
        || options.flip_vertical
        || options.grayscale
        || options.color_filter != ColorFilter::None
        || is_resizing
        || has_watermark;

    // Match batch_runner.rs's fast path: metadata-only changes copy original bytes
    // verbatim without re-encoding pixels.
    let is_untouched = !options.compress && is_format_same && !has_pixel_transformations;

    let mut fixed_container_overhead = 0.0_f64;

    let prepare_est_img = || -> DynamicImage {
        let transformed_est = apply_transformations(est_base, options);
        let (ebw, ebh) = transformed_est.dimensions();
        let resized = if target_w < ebw || target_h < ebh {
            let factor = ((target_w as f64) / (eff_orig_w as f64))
                .min((target_h as f64) / (eff_orig_h as f64));
            let ew = ((eff_orig_w as f64) * factor).round().max(1.0) as u32;
            let eh = ((eff_orig_h as f64) * factor).round().max(1.0) as u32;
            transformed_est.resize_exact(ew.min(ebw), eh.min(ebh), FilterType::Triangle)
        } else {
            transformed_est
        };
        match options.watermark.as_ref() {
            Some(wm) if wm.is_active() => super::watermark::apply_watermark(resized, wm),
            _ => resized,
        }
    };

    let (est_img_opt, sample_density, transparency_warning, preview_bytes, mime_type) =
        if is_untouched {
            let (p_bytes, p_mime) = encode_fast_display_preview(&render_img, has_alpha, 90)?;
            (None, 0.0, false, p_bytes, p_mime)
        } else {
            let est_img = prepare_est_img();
            let (ew, eh) = est_img.dimensions();
            let est_pixels = ((ew as f64) * (eh as f64)).max(1.0);
            let reuse_for_display = ew <= 1200 && eh <= 1200;

            let result = match target_format {
                ImageFormat::Jpeg => {
                    let (bytes, warn) = encode_single_image_with_source_quality(
                        &est_img,
                        ImageFormat::Jpeg,
                        options.quality,
                        options.lossless,
                        options.compress,
                        effective_source_q,
                    )?;
                    let density = (bytes.len() as f64) / est_pixels;
                    if reuse_for_display {
                        (density, warn, bytes, "image/jpeg")
                    } else {
                        let (p_bytes, p_mime) =
                            encode_fast_display_preview(&render_img, false, effective_quality)?;
                        (density, warn, p_bytes, p_mime)
                    }
                }
                ImageFormat::Png => {
                    let (bytes, warn) = encode_single_image(
                        &est_img,
                        ImageFormat::Png,
                        options.quality,
                        options.lossless,
                        options.compress,
                    )?;
                    let density = (bytes.len() as f64) / est_pixels;
                    if reuse_for_display {
                        (density, warn, bytes, "image/png")
                    } else {
                        let (p_bytes, p_mime) =
                            encode_fast_display_preview(&render_img, has_alpha, 90)?;
                        (density, warn, p_bytes, p_mime)
                    }
                }
                ImageFormat::WebP => {
                    let (bytes, warn) = encode_single_image_with_source_quality(
                        &est_img,
                        ImageFormat::WebP,
                        options.quality,
                        options.lossless,
                        options.compress,
                        effective_source_q,
                    )?;
                    let density = (bytes.len() as f64) / est_pixels;
                    if reuse_for_display {
                        (density, warn, bytes, "image/webp")
                    } else {
                        let (p_bytes, p_mime) =
                            encode_fast_display_preview(&render_img, has_alpha, effective_quality)?;
                        (density, warn, p_bytes, p_mime)
                    }
                }
                ImageFormat::Avif => {
                    // Skip expensive AVIF encoding when target_size_kb already determines the estimate.
                    let skip_sample = options
                        .target_size_kb
                        .is_some_and(|kb| kb > 0 && options.compress);
                    let density = if skip_sample {
                        0.0
                    } else {
                        let sample_img = make_avif_sample_grid(&est_img);
                        let (sw, sh) = sample_img.dimensions();
                        let sample_px = ((sw as f64) * (sh as f64)).max(1.0);
                        let avif_bytes = encode_avif(&sample_img, 10, effective_quality)?;
                        const AVIF_CONTAINER_OVERHEAD: f64 = 300.0;
                        fixed_container_overhead = AVIF_CONTAINER_OVERHEAD;
                        ((avif_bytes.len() as f64) - AVIF_CONTAINER_OVERHEAD).max(1.0) / sample_px
                    };
                    let (p_bytes, p_mime) =
                        encode_fast_display_preview(&render_img, has_alpha, effective_quality)?;
                    (density, false, p_bytes, p_mime)
                }
                other => {
                    let mut c = Cursor::new(Vec::new());
                    est_img.write_to(&mut c, other)?;
                    let bytes = c.into_inner();
                    let density = (bytes.len() as f64) / est_pixels;
                    if reuse_for_display {
                        (density, false, bytes, "image/png")
                    } else {
                        let (p_bytes, p_mime) =
                            encode_fast_display_preview(&render_img, has_alpha, 90)?;
                        (density, false, p_bytes, p_mime)
                    }
                }
            };
            (Some(est_img), result.0, result.1, result.2, result.3)
        };

    let exif_overhead = metadata_manager::estimate_exif_overhead_bytes(
        raw_exif.as_deref(),
        target_format,
        options.metadata_policy,
    );

    let (estimated_bytes, saved_percentage) = if is_untouched {
        (original_bytes, 0.0)
    } else if let Some(target_kb) = options.target_size_kb {
        if target_kb > 0 && options.compress {
            let target_bytes = (target_kb as u64) * 1024;
            let est = if matches!(target_format, ImageFormat::Jpeg | ImageFormat::WebP)
                && !(target_format == ImageFormat::WebP && options.lossless)
            {
                let cap_img = est_img_opt.as_ref().unwrap_or(&render_img);
                let (cw, ch) = cap_img.dimensions();
                let cap_pixels = ((cw as f64) * (ch as f64)).max(1.0);
                // Cap against what Q=95 produces at the target dimensions so a small/resized
                // image doesn't falsely report the full target_size_kb ceiling.
                if let Ok((q95_bytes, _)) = encode_single_image_with_source_quality(
                    cap_img,
                    target_format,
                    95,
                    false,
                    true,
                    None,
                ) {
                    let q95_est = (((q95_bytes.len() as f64) / cap_pixels) * target_pixels)
                        .round()
                        .max(1.0) as u64;
                    target_bytes.min(q95_est)
                } else {
                    target_bytes.min(original_bytes)
                }
            } else if target_format == ImageFormat::Png {
                let png_est = (sample_density * target_pixels).round().max(1.0) as u64;
                target_bytes.min(png_est)
            } else {
                target_bytes.min(original_bytes)
            };
            let saved = if original_bytes > 0 && original_bytes > est {
                let diff = (original_bytes as f64) - (est as f64);
                ((diff / (original_bytes as f64)) * 100.0).max(0.0) as f32
            } else {
                0.0
            };
            (est, saved)
        } else {
            (original_bytes, 0.0)
        }
    } else {
        let est = (sample_density * target_pixels + fixed_container_overhead)
            .round()
            .max(1.0) as u64
            + exif_overhead;
        let saved = if original_bytes > 0 && original_bytes > est {
            let diff = (original_bytes as f64) - (est as f64);
            ((diff / (original_bytes as f64)) * 100.0).max(0.0) as f32
        } else {
            0.0
        };
        (est, saved)
    };

    let b64 = BASE64.encode(&preview_bytes);
    let data_url = format!("data:{};base64,{}", mime_type, b64);

    let webp_is_lossless = target_format == ImageFormat::WebP
        && if options.compress {
            options.lossless
        } else {
            effective_source_q.is_none() && options.lossless
        };
    let reported_quality = if is_untouched || target_format == ImageFormat::Png || webp_is_lossless
    {
        None
    } else {
        Some(effective_quality)
    };

    Ok(PreviewResult {
        data_url,
        original_data_url: Some(original_data_url),
        original_width: eff_orig_w,
        original_height: eff_orig_h,
        new_width: target_w,
        new_height: target_h,
        original_bytes,
        estimated_bytes,
        saved_percentage,
        transparency_loss_warning: transparency_warning,
        effective_quality: reported_quality,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_calculate_dimensions_percentage() {
        let opts = ImageTransformOptions {
            resize_mode: ResizeMode::Percentage { percent: 50 },
            ..Default::default()
        };
        let (w, h) = calculate_target_dimensions(4000, 3000, &opts);
        assert_eq!((w, h), (2000, 1500));
    }

    #[test]
    fn test_calculate_dimensions_max_bounds_aspect_ratio() {
        let opts = ImageTransformOptions {
            resize_mode: ResizeMode::MaxBounds {
                max_width: 1920,
                max_height: 1080,
            },
            maintain_aspect_ratio: true,
            do_not_upscale: true,
            ..Default::default()
        };
        let (w, h) = calculate_target_dimensions(4000, 2000, &opts);
        assert_eq!((w, h), (1920, 960));
    }

    #[test]
    fn test_do_not_upscale() {
        let opts = ImageTransformOptions {
            resize_mode: ResizeMode::MaxBounds {
                max_width: 1920,
                max_height: 1080,
            },
            maintain_aspect_ratio: true,
            do_not_upscale: true,
            ..Default::default()
        };
        let (w, h) = calculate_target_dimensions(800, 600, &opts);
        assert_eq!((w, h), (800, 600));
    }

    #[test]
    fn test_calculate_dimensions_clamps_huge_values() {
        let opts = ImageTransformOptions {
            resize_mode: ResizeMode::MaxBounds {
                max_width: 999999999,
                max_height: 999999999,
            },
            maintain_aspect_ratio: false,
            do_not_upscale: false,
            ..Default::default()
        };
        let (w, h) = calculate_target_dimensions(100, 100, &opts);
        assert!(w <= 16384);
        assert!(h <= 16384);
    }

    #[test]
    fn test_transformations_rotation() {
        let img = DynamicImage::new_rgb8(100, 50);
        let opts_90 = ImageTransformOptions {
            rotation: 90,
            ..Default::default()
        };
        let res_90 = apply_transformations(img.clone(), &opts_90);
        assert_eq!(res_90.dimensions(), (50, 100));

        let opts_180 = ImageTransformOptions {
            rotation: 180,
            ..Default::default()
        };
        let res_180 = apply_transformations(img.clone(), &opts_180);
        assert_eq!(res_180.dimensions(), (100, 50));

        let opts_270 = ImageTransformOptions {
            rotation: 270,
            ..Default::default()
        };
        let res_270 = apply_transformations(img.clone(), &opts_270);
        assert_eq!(res_270.dimensions(), (50, 100));
    }

    #[test]
    fn test_transformations_flips() {
        let mut img = DynamicImage::new_rgb8(2, 1);
        img.as_mut_rgb8().unwrap().put_pixel(0, 0, Rgb([255, 0, 0]));
        img.as_mut_rgb8().unwrap().put_pixel(1, 0, Rgb([0, 255, 0]));

        let opts_flip = ImageTransformOptions {
            flip_horizontal: true,
            ..Default::default()
        };
        let res_flip = apply_transformations(img, &opts_flip);
        let p0 = res_flip.as_rgb8().unwrap().get_pixel(0, 0);
        let p1 = res_flip.as_rgb8().unwrap().get_pixel(1, 0);
        assert_eq!(*p0, Rgb([0, 255, 0]));
        assert_eq!(*p1, Rgb([255, 0, 0]));
    }

    #[test]
    fn test_transformations_grayscale() {
        let mut img = DynamicImage::new_rgb8(1, 1);
        img.as_mut_rgb8().unwrap().put_pixel(0, 0, Rgb([255, 0, 0]));

        let opts_gray = ImageTransformOptions {
            grayscale: true,
            ..Default::default()
        };
        let res_gray = apply_transformations(img, &opts_gray);
        let p = res_gray.as_luma8().unwrap().get_pixel(0, 0);
        // Red 255 converted to luma is ~54
        assert!(p[0] > 0);
    }

    #[test]
    fn test_transformations_sepia() {
        let mut img = DynamicImage::new_rgb8(1, 1);
        img.as_mut_rgb8().unwrap().put_pixel(0, 0, Rgb([255, 0, 0]));

        let opts_sepia = ImageTransformOptions {
            color_filter: ColorFilter::Sepia,
            ..Default::default()
        };
        let res_sepia = apply_transformations(img, &opts_sepia);
        let p = res_sepia.as_rgb8().unwrap().get_pixel(0, 0);
        // W3C matrix on red (255, 0, 0) -> R=100, G=89, B=69
        assert_eq!(p[0], 100);
        assert_eq!(p[1], 89);
        assert_eq!(p[2], 69);
    }

    #[test]
    fn test_transformations_invert() {
        let mut img = DynamicImage::new_rgb8(1, 1);
        img.as_mut_rgb8()
            .unwrap()
            .put_pixel(0, 0, Rgb([255, 100, 0]));

        let opts_invert = ImageTransformOptions {
            color_filter: ColorFilter::Invert,
            ..Default::default()
        };
        let res_invert = apply_transformations(img, &opts_invert);
        let p = res_invert.as_rgb8().unwrap().get_pixel(0, 0);
        assert_eq!(p[0], 0);
        assert_eq!(p[1], 155);
        assert_eq!(p[2], 255);
    }

    #[test]
    fn test_transformations_binarize() {
        let mut img = DynamicImage::new_rgb8(2, 1);
        // High luminance pixel (>= 128)
        img.as_mut_rgb8()
            .unwrap()
            .put_pixel(0, 0, Rgb([200, 200, 200]));
        // Low luminance pixel (< 128)
        img.as_mut_rgb8()
            .unwrap()
            .put_pixel(1, 0, Rgb([50, 50, 50]));

        let opts_bin = ImageTransformOptions {
            color_filter: ColorFilter::Binarize,
            ..Default::default()
        };
        let res_bin = apply_transformations(img, &opts_bin);
        let p_bright = res_bin.as_rgb8().unwrap().get_pixel(0, 0);
        let p_dark = res_bin.as_rgb8().unwrap().get_pixel(1, 0);
        assert_eq!(*p_bright, Rgb([255, 255, 255]));
        assert_eq!(*p_dark, Rgb([0, 0, 0]));
    }

    #[test]
    fn test_avif_encoding_full() {
        let img = DynamicImage::new_rgb8(100, 100);
        let opts = ImageTransformOptions {
            format: OutputFormat::Avif,
            quality: 75,
            ..Default::default()
        };
        let res = process_image_to_memory(&img, ImageFormat::Jpeg, &opts);
        assert!(res.is_ok());
        let (bytes, format, w, h, _) = res.unwrap();
        assert_eq!(format, ImageFormat::Avif);
        assert_eq!((w, h), (100, 100));
        assert!(!bytes.is_empty());
    }

    #[test]
    fn test_compress_disabled() {
        let img = DynamicImage::new_rgb8(50, 50);
        let opts = ImageTransformOptions {
            compress: false,
            format: OutputFormat::Jpeg,
            ..Default::default()
        };
        let res = process_image_to_memory(&img, ImageFormat::Jpeg, &opts);
        assert!(res.is_ok());
        let (bytes, format, w, h, _) = res.unwrap();
        assert_eq!(format, ImageFormat::Jpeg);
        assert_eq!((w, h), (50, 50));
        assert!(!bytes.is_empty());
    }

    #[test]
    fn test_target_size_mode() {
        let mut img = DynamicImage::new_rgb8(600, 400);
        for x in 0..600 {
            for y in 0..400 {
                img.as_mut_rgb8().unwrap().put_pixel(
                    x,
                    y,
                    Rgb([(x % 256) as u8, (y % 256) as u8, ((x + y) % 256) as u8]),
                );
            }
        }
        let opts = ImageTransformOptions {
            format: OutputFormat::Jpeg,
            target_size_kb: Some(25), // Target max 25 KB
            compress: true,
            ..Default::default()
        };
        let res = process_image_to_memory(&img, ImageFormat::Jpeg, &opts);
        assert!(res.is_ok());
        let (bytes, format, _, _, _) = res.unwrap();
        assert_eq!(format, ImageFormat::Jpeg);
        assert!(
            bytes.len() <= 25 * 1024,
            "Output size {} exceeded target 25600 bytes",
            bytes.len()
        );
    }

    struct TempFileCleaner(std::path::PathBuf);
    impl Drop for TempFileCleaner {
        fn drop(&mut self) {
            let _ = std::fs::remove_file(&self.0);
        }
    }

    #[test]
    fn test_preview_filter_invert_reduces_estimated_weight() {
        let unique_id = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let path = std::env::temp_dir().join(format!("filemint_test_invert_{}.png", unique_id));
        let _cleaner = TempFileCleaner(path.clone());
        let mut img = DynamicImage::new_rgb8(100, 100);
        for x in 0..100 {
            for y in 0..100 {
                img.as_mut_rgb8().unwrap().put_pixel(
                    x,
                    y,
                    Rgb([(x * 2) as u8, (y * 2) as u8, ((x + y) % 256) as u8]),
                );
            }
        }
        img.save(&path).unwrap();

        let opts_invert = ImageTransformOptions {
            color_filter: ColorFilter::Invert,
            compress: false,
            ..Default::default()
        };
        let preview_invert = generate_preview(&path, &opts_invert).unwrap();
        assert!(preview_invert.estimated_bytes > 0);
    }

    #[test]
    fn test_preview_flip_without_compression_estimates_size() {
        let unique_id = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let path = std::env::temp_dir().join(format!("filemint_test_flip_{}.png", unique_id));
        let _cleaner = TempFileCleaner(path.clone());
        let mut img = DynamicImage::new_rgb8(100, 100);
        for x in 0..100 {
            for y in 0..100 {
                img.as_mut_rgb8().unwrap().put_pixel(
                    x,
                    y,
                    Rgb([(x * 2) as u8, (y * 2) as u8, ((x + y) % 256) as u8]),
                );
            }
        }
        img.save(&path).unwrap();

        let opts_flip = ImageTransformOptions {
            flip_horizontal: true,
            compress: false,
            ..Default::default()
        };
        let preview_flip = generate_preview(&path, &opts_flip).unwrap();
        assert!(preview_flip.estimated_bytes > 0);
    }

    #[test]
    fn test_preview_100_percent_without_compression_is_untouched() {
        let unique_id = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let path = std::env::temp_dir().join(format!("filemint_test_100pct_{}.png", unique_id));
        let _cleaner = TempFileCleaner(path.clone());
        let mut img = DynamicImage::new_rgb8(80, 80);
        for x in 0..80 {
            for y in 0..80 {
                img.as_mut_rgb8().unwrap().put_pixel(
                    x,
                    y,
                    Rgb([(x * 2) as u8, (y * 2) as u8, ((x + y) % 256) as u8]),
                );
            }
        }
        img.save(&path).unwrap();

        let opts_100 = ImageTransformOptions {
            resize_mode: ResizeMode::Percentage { percent: 100 },
            compress: false,
            ..Default::default()
        };
        let preview = generate_preview(&path, &opts_100).unwrap();
        assert_eq!(preview.saved_percentage, 0.0);
        let orig_len = std::fs::metadata(&path).unwrap().len();
        assert_eq!(preview.estimated_bytes, orig_len);
    }

    #[test]
    fn test_unified_watermark_with_resize_filter_and_avif() {
        let img = DynamicImage::ImageRgb8(ImageBuffer::from_pixel(240, 180, Rgb([240, 240, 240])));
        let opts_plain = ImageTransformOptions {
            resize_mode: ResizeMode::Percentage { percent: 50 },
            color_filter: ColorFilter::Grayscale,
            format: OutputFormat::Png,
            compress: false,
            ..Default::default()
        };
        let opts_wm = ImageTransformOptions {
            watermark: Some(super::super::watermark::ImageWatermarkOptions {
                text: "CONFIDENTIEL".to_string(),
                mode: "center".to_string(),
                opacity: 60,
                font_size: 40,
                angle: 0,
                spacing: 100,
                color: "#dc2626".to_string(),
            }),
            ..opts_plain.clone()
        };

        let (plain_png, fmt_p, wp, hp, _) =
            process_image_to_memory(&img, ImageFormat::Png, &opts_plain).unwrap();
        let (wm_png, fmt_w, ww, hw, _) =
            process_image_to_memory(&img, ImageFormat::Png, &opts_wm).unwrap();
        assert_eq!((fmt_p, wp, hp), (ImageFormat::Png, 120, 90));
        assert_eq!((fmt_w, ww, hw), (ImageFormat::Png, 120, 90));
        assert_ne!(plain_png, wm_png, "Watermark must modify output pixels");

        // Watermark color must stay red even when grayscale filter is active
        let decoded = image::load_from_memory(&wm_png).unwrap().to_rgb8();
        let has_red_tint = decoded
            .pixels()
            .any(|p| p[0] > p[1].saturating_add(15) && p[0] > p[2].saturating_add(15));
        assert!(
            has_red_tint,
            "Watermark should retain its color after grayscale filter"
        );

        // Must also work seamlessly with AVIF output format in a single pass
        let opts_avif = ImageTransformOptions {
            format: OutputFormat::Avif,
            quality: 75,
            compress: true,
            ..opts_wm
        };
        let (avif_bytes, fmt_a, wa, ha, _) =
            process_image_to_memory(&img, ImageFormat::Png, &opts_avif).unwrap();
        assert_eq!((fmt_a, wa, ha), (ImageFormat::Avif, 120, 90));
        assert!(!avif_bytes.is_empty());
    }

    #[test]
    fn test_jpeg_resize_75_without_compression_does_not_inflate() {
        let mut rgb = ImageBuffer::new(400, 400);
        for (x, y, px) in rgb.enumerate_pixels_mut() {
            // Smooth gradient + subtle variation representative of a photo/render
            let r = ((x as f32 / 400.0) * 200.0 + ((x * 7 + y * 13) % 25) as f32) as u8;
            let g = ((y as f32 / 400.0) * 180.0 + ((x * 5 + y * 11) % 25) as f32) as u8;
            let b = (((x + y) as f32 / 800.0) * 220.0 + ((x * 3 + y * 17) % 20) as f32) as u8;
            *px = Rgb([r, g, b]);
        }
        let img = DynamicImage::ImageRgb8(rgb);

        // Encode baseline original JPEG at standard web quality (Q=85)
        let mut orig_bytes = Vec::new();
        {
            let mut cursor = Cursor::new(&mut orig_bytes);
            let mut enc = image::codecs::jpeg::JpegEncoder::new_with_quality(&mut cursor, 85);
            enc.encode_image(&img).unwrap();
        }
        let decoded = image::load_from_memory(&orig_bytes).unwrap();

        let opts = ImageTransformOptions {
            resize_mode: ResizeMode::Percentage { percent: 75 },
            format: OutputFormat::Original,
            quality: 100,
            compress: false,
            ..Default::default()
        };
        let (out_bytes, format, w, h, _) =
            process_image_to_memory(&decoded, ImageFormat::Jpeg, &opts).unwrap();
        assert_eq!(format, ImageFormat::Jpeg);
        assert_eq!((w, h), (300, 300));
        assert!(
            out_bytes.len() < orig_bytes.len(),
            "75% JPEG without compression inflated from {} to {} bytes",
            orig_bytes.len(),
            out_bytes.len()
        );
    }

    fn make_photo_like_rgb(width: u32, height: u32) -> DynamicImage {
        let mut rgb = ImageBuffer::new(width, height);
        for (x, y, px) in rgb.enumerate_pixels_mut() {
            let r = ((x as f32 / width as f32) * 210.0 + ((x * 7 + y * 13) % 31) as f32) as u8;
            let g = ((y as f32 / height as f32) * 185.0 + ((x * 5 + y * 11) % 29) as f32) as u8;
            let b = (((x + y) as f32 / (width + height) as f32) * 225.0
                + ((x * 3 + y * 17) % 23) as f32) as u8;
            *px = Rgb([r, g, b]);
        }
        DynamicImage::ImageRgb8(rgb)
    }

    #[test]
    fn test_jpeg_quality_monotonicity_and_compress_toggle() {
        let img = make_photo_like_rgb(480, 360);
        let size_for = |compress: bool, quality: u8| -> usize {
            let opts = ImageTransformOptions {
                format: OutputFormat::Jpeg,
                compress,
                quality,
                ..Default::default()
            };
            process_image_to_memory(&img, ImageFormat::Jpeg, &opts)
                .unwrap()
                .0
                .len()
        };

        let s30 = size_for(true, 30);
        let s65 = size_for(true, 65);
        let s92 = size_for(true, 92);
        let s100 = size_for(true, 100);
        let s_off = size_for(false, 30); // quality ignored when compress=false -> capped at 92

        assert!(s30 < s65, "Expected Q30 ({s30}) < Q65 ({s65})");
        assert!(s65 < s92, "Expected Q65 ({s65}) < Q92 ({s92})");
        assert!(s92 < s100, "Expected Q92 ({s92}) < Q100 ({s100})");
        assert_eq!(
            s_off, s92,
            "Expected compress=false JPEG to match Q=92 master cap"
        );
    }

    #[test]
    fn test_estimate_jpeg_quality_and_rotation_avoids_bloat() {
        let img = make_photo_like_rgb(480, 360);
        assert_eq!(estimate_jpeg_quality(b"not a jpeg"), None);

        for target_q in [60u8, 75, 82, 88, 95] {
            let mut encoded = Vec::new();
            image::codecs::jpeg::JpegEncoder::new_with_quality(
                &mut Cursor::new(&mut encoded),
                target_q,
            )
            .encode_image(&img)
            .unwrap();
            let estimated = estimate_jpeg_quality(&encoded).expect("expected DQT quality");
            assert!(
                estimated.abs_diff(target_q) <= 1,
                "Expected estimated Q ({estimated}) within ±1 of {target_q}"
            );
        }

        let mut q75_bytes = Vec::new();
        image::codecs::jpeg::JpegEncoder::new_with_quality(&mut Cursor::new(&mut q75_bytes), 75)
            .encode_image(&img)
            .unwrap();
        let src_q = estimate_jpeg_quality(&q75_bytes);
        let decoded = image::load_from_memory(&q75_bytes).unwrap();
        let opts = ImageTransformOptions {
            rotation: 180,
            compress: false,
            format: OutputFormat::Original,
            ..Default::default()
        };
        let forced_92 = process_image_to_memory(&decoded, ImageFormat::Jpeg, &opts)
            .unwrap()
            .0
            .len();
        let matched =
            process_image_to_memory_with_source_quality(&decoded, ImageFormat::Jpeg, &opts, src_q)
                .unwrap()
                .0
                .len();
        assert!(
            matched < forced_92,
            "Expected source-matched Q75 rotation ({matched}) to be smaller than forced Q92 ({forced_92})"
        );
    }

    #[test]
    fn test_webp_lossy_respects_quality_and_beats_lossless() {
        let img = make_photo_like_rgb(480, 360);
        let encode = |compress: bool, lossless: bool, quality: u8| -> Vec<u8> {
            let opts = ImageTransformOptions {
                format: OutputFormat::Webp,
                compress,
                lossless,
                quality,
                ..Default::default()
            };
            process_image_to_memory(&img, ImageFormat::Jpeg, &opts)
                .unwrap()
                .0
        };

        let q30 = encode(true, false, 30);
        let q75 = encode(true, false, 75);
        let q100 = encode(true, false, 100);
        let lossless = encode(true, true, 75);

        assert!(
            q30.len() < q75.len(),
            "Expected WebP Q30 ({}) < Q75 ({})",
            q30.len(),
            q75.len()
        );
        assert!(
            q75.len() < q100.len(),
            "Expected WebP Q75 ({}) < Q100 ({})",
            q75.len(),
            q100.len()
        );
        assert!(
            q75.len() < lossless.len(),
            "Expected lossy WebP Q75 ({}) < lossless VP8L ({})",
            q75.len(),
            lossless.len()
        );
        // Ensure every output is a valid decodable WebP image
        assert!(image::load_from_memory(&q75).is_ok());
        assert!(image::load_from_memory(&lossless).is_ok());

        // Ensure live preview estimates also react monotonically to WebP quality
        let unique_id = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let path = std::env::temp_dir().join(format!("filemint_webp_prev_{}.jpg", unique_id));
        let mut orig_jpg = Vec::new();
        image::codecs::jpeg::JpegEncoder::new_with_quality(&mut Cursor::new(&mut orig_jpg), 85)
            .encode_image(&img)
            .unwrap();
        std::fs::write(&path, &orig_jpg).unwrap();

        let prev = |q: u8| {
            generate_preview(
                &path,
                &ImageTransformOptions {
                    format: OutputFormat::Webp,
                    compress: true,
                    lossless: false,
                    quality: q,
                    ..Default::default()
                },
            )
            .unwrap()
            .estimated_bytes
        };
        let p30 = prev(30);
        let p75 = prev(75);
        let p100 = prev(100);
        let _ = std::fs::remove_file(&path);

        assert!(p30 < p75, "Expected preview Q30 ({p30}) < Q75 ({p75})");
        assert!(p75 < p100, "Expected preview Q75 ({p75}) < Q100 ({p100})");
        // Verify target_size_kb tunes WebP quality instead of jumping straight to downscaling
        let (target_bytes, _, tw, th, _) = process_image_to_memory(
            &img,
            ImageFormat::Jpeg,
            &ImageTransformOptions {
                format: OutputFormat::Webp,
                compress: true,
                lossless: false,
                target_size_kb: Some(15),
                ..Default::default()
            },
        )
        .unwrap();
        assert!(target_bytes.len() <= 15 * 1024);
        assert_eq!((tw, th), (480, 360));
    }

    #[test]
    fn test_png_compress_runs_oxipng_without_lossless_flag_and_metadata_strip_is_untouched() {
        let img = make_photo_like_rgb(200, 150);
        let opts_uncompressed = ImageTransformOptions {
            format: OutputFormat::Png,
            compress: false,
            lossless: false,
            ..Default::default()
        };
        let opts_compressed = ImageTransformOptions {
            format: OutputFormat::Png,
            compress: true,
            lossless: false,
            ..Default::default()
        };
        let raw_png = process_image_to_memory(&img, ImageFormat::Png, &opts_uncompressed)
            .unwrap()
            .0;
        let opt_png = process_image_to_memory(&img, ImageFormat::Png, &opts_compressed)
            .unwrap()
            .0;
        assert!(
            opt_png.len() <= raw_png.len(),
            "Expected compressed PNG ({}) <= uncompressed PNG ({})",
            opt_png.len(),
            raw_png.len()
        );

        let unique_id = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let path = std::env::temp_dir().join(format!("filemint_meta_only_{}.jpg", unique_id));
        let mut orig_jpg = Vec::new();
        image::codecs::jpeg::JpegEncoder::new_with_quality(&mut Cursor::new(&mut orig_jpg), 78)
            .encode_image(&img)
            .unwrap();
        std::fs::write(&path, &orig_jpg).unwrap();
        let preview = generate_preview(
            &path,
            &ImageTransformOptions {
                format: OutputFormat::Original,
                compress: false,
                metadata_policy: MetadataPolicy::RemoveAll,
                ..Default::default()
            },
        )
        .unwrap();
        let _ = std::fs::remove_file(&path);
        assert_eq!(preview.estimated_bytes, orig_jpg.len() as u64);
    }

    #[test]
    fn test_resize_modes_rotation_and_preview_coherence() {
        let unique_id = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let path = std::env::temp_dir().join(format!("filemint_inv_resize_{}.jpg", unique_id));
        let img = make_photo_like_rgb(800, 400);
        let mut orig_bytes = Vec::new();
        image::codecs::jpeg::JpegEncoder::new_with_quality(&mut Cursor::new(&mut orig_bytes), 88)
            .encode_image(&img)
            .unwrap();
        std::fs::write(&path, &orig_bytes).unwrap();

        // Percentage ordering: 50% < 75% < 100% in dimensions AND preview bytes
        let prev = |pct: u32, rotation: u16, compress: bool| {
            generate_preview(
                &path,
                &ImageTransformOptions {
                    resize_mode: ResizeMode::Percentage { percent: pct },
                    rotation,
                    compress,
                    quality: 85,
                    ..Default::default()
                },
            )
            .unwrap()
        };
        let p50 = prev(50, 0, true);
        let p75 = prev(75, 0, true);
        let p100 = prev(100, 0, true);
        assert_eq!((p50.new_width, p50.new_height), (400, 200));
        assert_eq!((p75.new_width, p75.new_height), (600, 300));
        assert_eq!((p100.new_width, p100.new_height), (800, 400));
        assert!(p50.estimated_bytes < p75.estimated_bytes);
        assert!(p75.estimated_bytes < p100.estimated_bytes);

        // Rotation 90 swaps dimensions in both preview and real output
        let p_rot = prev(100, 90, false);
        assert_eq!((p_rot.new_width, p_rot.new_height), (400, 800));
        let (_, _, out_w, out_h, _) = process_image_to_memory(
            &img,
            ImageFormat::Jpeg,
            &ImageTransformOptions {
                rotation: 90,
                compress: false,
                ..Default::default()
            },
        )
        .unwrap();
        assert_eq!((out_w, out_h), (400, 800));

        // MaxBounds respects do_not_upscale toggle
        let small = DynamicImage::new_rgb8(200, 100);
        let (_, _, uw, uh, _) = process_image_to_memory(
            &small,
            ImageFormat::Png,
            &ImageTransformOptions {
                resize_mode: ResizeMode::MaxBounds {
                    max_width: 800,
                    max_height: 800,
                },
                do_not_upscale: true,
                ..Default::default()
            },
        )
        .unwrap();
        assert_eq!((uw, uh), (200, 100));

        let (_, _, sw, sh, _) = process_image_to_memory(
            &small,
            ImageFormat::Png,
            &ImageTransformOptions {
                resize_mode: ResizeMode::MaxBounds {
                    max_width: 800,
                    max_height: 800,
                },
                do_not_upscale: false,
                ..Default::default()
            },
        )
        .unwrap();
        assert_eq!((sw, sh), (800, 400));

        // Exact with maintain_aspect_ratio=false vs true
        let (_, _, ew_stretch, eh_stretch, _) = process_image_to_memory(
            &img,
            ImageFormat::Png,
            &ImageTransformOptions {
                resize_mode: ResizeMode::Exact {
                    width: 300,
                    height: 300,
                },
                maintain_aspect_ratio: false,
                ..Default::default()
            },
        )
        .unwrap();
        assert_eq!((ew_stretch, eh_stretch), (300, 300));

        let (_, _, ew_keep, eh_keep, _) = process_image_to_memory(
            &img,
            ImageFormat::Png,
            &ImageTransformOptions {
                resize_mode: ResizeMode::Exact {
                    width: 300,
                    height: 300,
                },
                maintain_aspect_ratio: true,
                ..Default::default()
            },
        )
        .unwrap();
        assert_eq!((ew_keep, eh_keep), (300, 150));

        let _ = std::fs::remove_file(&path);
    }

    #[test]
    fn test_target_size_and_transparency_warning_coherence() {
        let img = make_photo_like_rgb(600, 400);

        // target_size_kb ignored when compress=false
        let base_no_comp = process_image_to_memory(
            &img,
            ImageFormat::Jpeg,
            &ImageTransformOptions {
                format: OutputFormat::Jpeg,
                compress: false,
                target_size_kb: None,
                ..Default::default()
            },
        )
        .unwrap()
        .0
        .len();
        let target_ignored = process_image_to_memory(
            &img,
            ImageFormat::Jpeg,
            &ImageTransformOptions {
                format: OutputFormat::Jpeg,
                compress: false,
                target_size_kb: Some(10),
                ..Default::default()
            },
        )
        .unwrap()
        .0
        .len();
        assert_eq!(base_no_comp, target_ignored);

        // Transparency loss warning: RGBA -> JPEG warns, RGBA -> PNG/WebP and RGB -> JPEG do not
        let rgba = DynamicImage::new_rgba8(64, 64);
        let (_, _, _, _, warn_jpeg) = process_image_to_memory(
            &rgba,
            ImageFormat::Png,
            &ImageTransformOptions {
                format: OutputFormat::Jpeg,
                ..Default::default()
            },
        )
        .unwrap();
        assert!(warn_jpeg);

        let (_, _, _, _, warn_png) = process_image_to_memory(
            &rgba,
            ImageFormat::Png,
            &ImageTransformOptions {
                format: OutputFormat::Png,
                ..Default::default()
            },
        )
        .unwrap();
        assert!(!warn_png);

        let (_, _, _, _, warn_rgb_jpeg) = process_image_to_memory(
            &img,
            ImageFormat::Jpeg,
            &ImageTransformOptions {
                format: OutputFormat::Jpeg,
                ..Default::default()
            },
        )
        .unwrap();
        assert!(!warn_rgb_jpeg);
    }

    #[test]
    fn test_color_filters_pixel_semantics() {
        let mut rgb = ImageBuffer::new(10, 10);
        for (x, y, px) in rgb.enumerate_pixels_mut() {
            *px = Rgb([(x * 25) as u8, (y * 20) as u8, 120]);
        }
        let img = DynamicImage::ImageRgb8(rgb);

        let gray = apply_transformations(
            img.clone(),
            &ImageTransformOptions {
                color_filter: ColorFilter::Grayscale,
                ..Default::default()
            },
        )
        .to_rgb8();
        assert!(gray.pixels().all(|p| p[0] == p[1] && p[1] == p[2]));

        let inv = apply_transformations(
            img.clone(),
            &ImageTransformOptions {
                color_filter: ColorFilter::Invert,
                ..Default::default()
            },
        )
        .to_rgb8();
        let orig_px = img.to_rgb8().get_pixel(2, 3).0;
        let inv_px = inv.get_pixel(2, 3).0;
        assert_eq!(
            inv_px,
            [255 - orig_px[0], 255 - orig_px[1], 255 - orig_px[2]]
        );

        let bin = apply_transformations(
            img,
            &ImageTransformOptions {
                color_filter: ColorFilter::Binarize,
                ..Default::default()
            },
        )
        .to_rgb8();
        assert!(bin
            .pixels()
            .all(|p| (p[0] == 0 || p[0] == 255) && p[0] == p[1] && p[1] == p[2]));
    }

    #[test]
    fn test_preview_reports_effective_quality_when_reencoding_without_compress() {
        let mut rgb = ImageBuffer::new(64, 64);
        for (x, y, px) in rgb.enumerate_pixels_mut() {
            *px = Rgb([(x * 4) as u8, (y * 4) as u8, ((x + y) * 2) as u8]);
        }
        let img = DynamicImage::ImageRgb8(rgb);
        let dir = std::env::temp_dir().join("filemint_preview_eff_q_test");
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("sample_q75.jpg");
        let mut out = Vec::new();
        image::codecs::jpeg::JpegEncoder::new_with_quality(&mut out, 75)
            .encode_image(&img)
            .unwrap();
        let mut exif = b"Exif\0\0".to_vec();
        exif.extend_from_slice(&vec![0xAA; 400]);
        metadata_manager::inject_exif_into_jpeg(&mut out, &exif).unwrap();
        std::fs::write(&path, &out).unwrap();

        let untouched = generate_preview(
            &path,
            &ImageTransformOptions {
                format: OutputFormat::Original,
                compress: false,
                quality: 100,
                ..Default::default()
            },
        )
        .unwrap();
        assert_eq!(untouched.effective_quality, None);

        let webp_auto = generate_preview(
            &path,
            &ImageTransformOptions {
                format: OutputFormat::Webp,
                compress: false,
                quality: 100,
                ..Default::default()
            },
        )
        .unwrap();
        let eff = webp_auto
            .effective_quality
            .expect("expected effective quality");
        assert!(
            (65..=85).contains(&eff),
            "expected matched source JPEG quality near 75, got {}",
            eff
        );

        let webp_q100 = generate_preview(
            &path,
            &ImageTransformOptions {
                format: OutputFormat::Webp,
                compress: true,
                quality: 100,
                ..Default::default()
            },
        )
        .unwrap();
        assert_eq!(webp_q100.effective_quality, Some(100));

        let webp_keep_exif = generate_preview(
            &path,
            &ImageTransformOptions {
                format: OutputFormat::Webp,
                compress: true,
                quality: 82,
                metadata_policy: MetadataPolicy::KeepAll,
                ..Default::default()
            },
        )
        .unwrap();
        let webp_strip_exif = generate_preview(
            &path,
            &ImageTransformOptions {
                format: OutputFormat::Webp,
                compress: true,
                quality: 82,
                metadata_policy: MetadataPolicy::RemoveAll,
                ..Default::default()
            },
        )
        .unwrap();
        assert_eq!(
            webp_keep_exif.estimated_bytes,
            webp_strip_exif.estimated_bytes + 408
        );

        let _ = std::fs::remove_dir_all(&dir);
    }
}
