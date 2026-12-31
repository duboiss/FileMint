use ab_glyph::{point, Font, FontRef, PxScale, ScaleFont};
use image::{DynamicImage, RgbaImage};
use serde::{Deserialize, Serialize};
use std::sync::OnceLock;

static WATERMARK_FONT: OnceLock<FontRef<'static>> = OnceLock::new();

fn watermark_font() -> Option<&'static FontRef<'static>> {
    if let Some(font) = WATERMARK_FONT.get() {
        return Some(font);
    }
    let bytes: &'static [u8] = include_bytes!("../../assets/fonts/LiberationSans-Bold.ttf");
    let parsed = FontRef::try_from_slice(bytes).ok()?;
    let _ = WATERMARK_FONT.set(parsed);
    WATERMARK_FONT.get()
}

fn default_mode() -> String {
    "tiled".to_string()
}
fn default_opacity() -> u8 {
    28
}
fn default_font_size() -> u16 {
    24
}
fn default_angle() -> i16 {
    -35
}
fn default_spacing() -> u16 {
    115
}
fn default_color() -> String {
    "#475569".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ImageWatermarkOptions {
    pub text: String,
    #[serde(default = "default_mode")]
    pub mode: String, // "tiled" | "center"
    #[serde(default = "default_opacity")]
    pub opacity: u8, // 10..=80
    #[serde(default = "default_font_size")]
    pub font_size: u16, // 12..=64 (relative scale)
    #[serde(default = "default_angle")]
    pub angle: i16, // -60..=60 deg
    #[serde(default = "default_spacing")]
    pub spacing: u16, // 60..=200 percent
    #[serde(default = "default_color")]
    pub color: String, // hex color
}

impl Default for ImageWatermarkOptions {
    fn default() -> Self {
        Self {
            text: String::new(),
            mode: default_mode(),
            opacity: default_opacity(),
            font_size: default_font_size(),
            angle: default_angle(),
            spacing: default_spacing(),
            color: default_color(),
        }
    }
}

impl ImageWatermarkOptions {
    pub fn is_active(&self) -> bool {
        !self.text.trim().is_empty()
    }
}

fn parse_hex_color(hex: &str) -> [u8; 3] {
    let cleaned = hex.trim().trim_start_matches('#');
    if cleaned.len() == 6 {
        if let (Ok(r), Ok(g), Ok(b)) = (
            u8::from_str_radix(&cleaned[0..2], 16),
            u8::from_str_radix(&cleaned[2..4], 16),
            u8::from_str_radix(&cleaned[4..6], 16),
        ) {
            return [r, g, b];
        }
    }
    [0x47, 0x55, 0x69]
}

struct AlphaMask {
    width: usize,
    height: usize,
    data: Vec<u8>,
}

fn measure_line_width(font: &FontRef<'_>, scale: PxScale, line: &str) -> f32 {
    let scaled = font.as_scaled(scale);
    let mut width = 0.0f32;
    let mut prev: Option<ab_glyph::GlyphId> = None;
    for ch in line.chars() {
        let gid = scaled.glyph_id(ch);
        if let Some(p) = prev {
            width += scaled.kern(p, gid);
        }
        width += scaled.h_advance(gid);
        prev = Some(gid);
    }
    width
}

fn rasterize_text_mask(font: &FontRef<'_>, text: &str, font_px: f32, pad: usize) -> AlphaMask {
    let scale = PxScale::from(font_px);
    let scaled = font.as_scaled(scale);
    let ascent = scaled.ascent();
    let line_height = (scaled.ascent() - scaled.descent() + scaled.line_gap()).max(font_px * 1.15);

    let lines: Vec<&str> = text.lines().collect();
    if lines.is_empty() {
        return AlphaMask {
            width: 0,
            height: 0,
            data: Vec::new(),
        };
    }

    let line_widths: Vec<f32> = lines
        .iter()
        .map(|l| measure_line_width(font, scale, l))
        .collect();
    let max_w = line_widths.iter().copied().fold(0.0f32, f32::max);

    let width = (max_w.ceil() as usize).saturating_add(pad * 2).max(1);
    let height = ((line_height * lines.len() as f32).ceil() as usize)
        .saturating_add(pad * 2)
        .max(1);
    let mut data = vec![0u8; width * height];

    for (line_idx, line) in lines.iter().enumerate() {
        let line_w = line_widths[line_idx];
        let mut cursor_x = pad as f32 + ((max_w - line_w) * 0.5);
        let baseline_y = pad as f32 + ascent + (line_idx as f32 * line_height);
        let mut prev: Option<ab_glyph::GlyphId> = None;

        for ch in line.chars() {
            let gid = scaled.glyph_id(ch);
            if let Some(p) = prev {
                cursor_x += scaled.kern(p, gid);
            }
            let glyph = gid.with_scale_and_position(scale, point(cursor_x, baseline_y));
            if let Some(outlined) = font.outline_glyph(glyph) {
                let bounds = outlined.px_bounds();
                outlined.draw(|gx, gy, cov| {
                    let px = bounds.min.x.floor() as isize + gx as isize;
                    let py = bounds.min.y.floor() as isize + gy as isize;
                    if px >= 0 && py >= 0 && (px as usize) < width && (py as usize) < height {
                        let idx = py as usize * width + px as usize;
                        let val = (cov.clamp(0.0, 1.0) * 255.0).round() as u8;
                        if val > data[idx] {
                            data[idx] = val;
                        }
                    }
                });
            }
            cursor_x += scaled.h_advance(gid);
            prev = Some(gid);
        }
    }

    AlphaMask {
        width,
        height,
        data,
    }
}

fn dilate_mask(src: &AlphaMask, radius: usize) -> AlphaMask {
    if radius == 0 || src.width == 0 || src.height == 0 {
        return AlphaMask {
            width: src.width,
            height: src.height,
            data: src.data.clone(),
        };
    }
    let w = src.width;
    let h = src.height;
    let mut out = vec![0u8; w * h];
    let r = radius as isize;
    let r_sq = (r * r) as f32;
    for y in 0..h {
        for x in 0..w {
            let mut max_v = 0u8;
            for dy in -r..=r {
                let sy = y as isize + dy;
                if sy < 0 || sy >= h as isize {
                    continue;
                }
                for dx in -r..=r {
                    if (dx * dx + dy * dy) as f32 > r_sq + 0.5 {
                        continue;
                    }
                    let sx = x as isize + dx;
                    if sx < 0 || sx >= w as isize {
                        continue;
                    }
                    let v = src.data[sy as usize * w + sx as usize];
                    if v > max_v {
                        max_v = v;
                    }
                }
            }
            out[y * w + x] = max_v;
        }
    }
    AlphaMask {
        width: w,
        height: h,
        data: out,
    }
}

fn sample_bilinear(mask: &AlphaMask, x: f32, y: f32) -> f32 {
    if x < 0.0 || y < 0.0 || mask.width == 0 || mask.height == 0 {
        return 0.0;
    }
    let max_x = (mask.width - 1) as f32;
    let max_y = (mask.height - 1) as f32;
    if x > max_x || y > max_y {
        return 0.0;
    }
    let x0 = x.floor() as usize;
    let y0 = y.floor() as usize;
    let x1 = (x0 + 1).min(mask.width - 1);
    let y1 = (y0 + 1).min(mask.height - 1);
    let fx = x - x0 as f32;
    let fy = y - y0 as f32;

    let v00 = mask.data[y0 * mask.width + x0] as f32;
    let v10 = mask.data[y0 * mask.width + x1] as f32;
    let v01 = mask.data[y1 * mask.width + x0] as f32;
    let v11 = mask.data[y1 * mask.width + x1] as f32;

    let top = v00 * (1.0 - fx) + v10 * fx;
    let bot = v01 * (1.0 - fx) + v11 * fx;
    top * (1.0 - fy) + bot * fy
}

fn rotate_mask(src: &AlphaMask, angle_rad: f32) -> AlphaMask {
    if src.width == 0 || src.height == 0 {
        return AlphaMask {
            width: 0,
            height: 0,
            data: Vec::new(),
        };
    }
    let cos = angle_rad.cos();
    let sin = angle_rad.sin();
    let sw = src.width as f32;
    let sh = src.height as f32;

    let rw = (sw * cos.abs() + sh * sin.abs()).ceil() as usize;
    let rh = (sw * sin.abs() + sh * cos.abs()).ceil() as usize;
    let cx = sw * 0.5;
    let cy = sh * 0.5;
    let rcx = rw as f32 * 0.5;
    let rcy = rh as f32 * 0.5;

    let mut data = vec![0u8; rw * rh];
    for dy in 0..rh {
        let fy = dy as f32 - rcy;
        for dx in 0..rw {
            let fx = dx as f32 - rcx;
            let sx = fx * cos + fy * sin + cx;
            let sy = -fx * sin + fy * cos + cy;
            let v = sample_bilinear(src, sx, sy).round().clamp(0.0, 255.0) as u8;
            data[dy * rw + dx] = v;
        }
    }
    AlphaMask {
        width: rw,
        height: rh,
        data,
    }
}

fn blend_mask_onto(
    dst: &mut RgbaImage,
    mask: &AlphaMask,
    center_x: i32,
    center_y: i32,
    color: [u8; 3],
    opacity: f32,
) {
    let img_w = dst.width() as i32;
    let img_h = dst.height() as i32;
    let start_x = center_x - (mask.width as i32 / 2);
    let start_y = center_y - (mask.height as i32 / 2);

    let y_min = 0.max(start_y);
    let y_max = img_h.min(start_y + mask.height as i32);
    let x_min = 0.max(start_x);
    let x_max = img_w.min(start_x + mask.width as i32);

    for py in y_min..y_max {
        let my = (py - start_y) as usize;
        let row_offset = my * mask.width;
        for px in x_min..x_max {
            let mx = (px - start_x) as usize;
            let cov = mask.data[row_offset + mx];
            if cov == 0 {
                continue;
            }
            let src_a = (cov as f32 / 255.0) * opacity;
            if src_a <= 0.001 {
                continue;
            }
            let p = dst.get_pixel_mut(px as u32, py as u32);
            let dst_a = p[3] as f32 / 255.0;
            let out_a = src_a + dst_a * (1.0 - src_a);
            if out_a <= 0.0 {
                continue;
            }
            let r = (color[0] as f32 * src_a + p[0] as f32 * dst_a * (1.0 - src_a)) / out_a;
            let g = (color[1] as f32 * src_a + p[1] as f32 * dst_a * (1.0 - src_a)) / out_a;
            let b = (color[2] as f32 * src_a + p[2] as f32 * dst_a * (1.0 - src_a)) / out_a;
            p[0] = r.round().clamp(0.0, 255.0) as u8;
            p[1] = g.round().clamp(0.0, 255.0) as u8;
            p[2] = b.round().clamp(0.0, 255.0) as u8;
            p[3] = (out_a * 255.0).round().clamp(0.0, 255.0) as u8;
        }
    }
}

/// Applies an anti-aliased flattened watermark directly onto the image pixels.
/// Keeps the original color layout (RGB or RGBA) intact when possible.
pub fn apply_watermark(img: DynamicImage, options: &ImageWatermarkOptions) -> DynamicImage {
    let text = options.text.trim();
    if text.is_empty() || img.width() == 0 || img.height() == 0 {
        return img;
    }
    let Some(font) = watermark_font() else {
        return img;
    };

    let had_alpha = img.color().has_alpha();
    let mut rgba = img.to_rgba8();
    let width = rgba.width();
    let height = rgba.height();

    let base_size = width.min(height) as f32;
    let rel_size = options.font_size.clamp(12, 64) as f32;
    let mut font_px = ((rel_size / 600.0) * base_size).max(10.0);
    let angle_rad = (options.angle.clamp(-60, 60) as f32).to_radians();
    let opacity = (options.opacity.clamp(10, 80) as f32 / 100.0).clamp(0.05, 0.95);
    let color = parse_hex_color(&options.color);
    let use_halo = color == [255, 255, 255];

    if options.mode == "center" {
        let max_allowed = (width as f32).hypot(height as f32) * 0.72;
        let measured = text
            .lines()
            .map(|l| measure_line_width(font, PxScale::from(font_px), l))
            .fold(0.0f32, f32::max);
        if measured > max_allowed && measured > 0.0 {
            font_px = (font_px * (max_allowed / measured)).max(8.0);
        }
    }

    let halo_radius = if use_halo {
        ((font_px * 0.06).round() as usize).max(1)
    } else {
        0
    };
    let pad = halo_radius + 2;

    let raw_mask = rasterize_text_mask(font, text, font_px, pad);
    let unrot_w = raw_mask.width as f32;
    let rot_mask = rotate_mask(&raw_mask, angle_rad);
    let rot_halo = if use_halo {
        Some(rotate_mask(&dilate_mask(&raw_mask, halo_radius), angle_rad))
    } else {
        None
    };

    if options.mode == "center" {
        let cx = width as i32 / 2;
        let cy = height as i32 / 2;
        if let Some(ref halo) = rot_halo {
            blend_mask_onto(&mut rgba, halo, cx, cy, [15, 23, 42], opacity * 0.35);
        }
        blend_mask_onto(&mut rgba, &rot_mask, cx, cy, color, opacity);
    } else {
        let measured = unrot_w.max(font_px * 4.0);
        let spacing_factor = (options.spacing.clamp(60, 200) as f32 / 100.0).clamp(0.6, 2.2);
        let step_x = (measured * 1.15 * spacing_factor).max(font_px * 3.0);
        let step_y = (font_px * 4.2 * spacing_factor).max(font_px * 2.4);

        let diag = (width as f32).hypot(height as f32);
        let img_cx = width as f32 * 0.5;
        let img_cy = height as f32 * 0.5;
        let cos = angle_rad.cos();
        let sin = angle_rad.sin();

        let half_diag = diag * 0.8;
        let mut row: i32 = 0;
        let mut y = -half_diag;
        while y <= half_diag {
            let stagger = if row % 2 == 0 { 0.0 } else { step_x * 0.5 };
            let mut x = -half_diag + stagger;
            while x <= half_diag {
                let px = (img_cx + x * cos - y * sin).round() as i32;
                let py = (img_cy + x * sin + y * cos).round() as i32;
                let margin_x = rot_mask.width as i32 / 2 + 4;
                let margin_y = rot_mask.height as i32 / 2 + 4;
                if px + margin_x >= 0
                    && px - margin_x <= width as i32
                    && py + margin_y >= 0
                    && py - margin_y <= height as i32
                {
                    if let Some(ref halo) = rot_halo {
                        blend_mask_onto(&mut rgba, halo, px, py, [15, 23, 42], opacity * 0.35);
                    }
                    blend_mask_onto(&mut rgba, &rot_mask, px, py, color, opacity);
                }
                x += step_x;
            }
            y += step_y;
            row += 1;
        }
    }

    if had_alpha {
        DynamicImage::ImageRgba8(rgba)
    } else {
        DynamicImage::ImageRgb8(DynamicImage::ImageRgba8(rgba).to_rgb8())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::Rgb;

    #[test]
    fn test_parse_hex_color() {
        assert_eq!(parse_hex_color("#dc2626"), [0xdc, 0x26, 0x26]);
        assert_eq!(parse_hex_color("ffffff"), [255, 255, 255]);
        assert_eq!(parse_hex_color("invalid"), [0x47, 0x55, 0x69]);
    }

    #[test]
    fn test_watermark_empty_text_is_noop() {
        let img =
            DynamicImage::ImageRgb8(image::RgbImage::from_pixel(120, 120, Rgb([240, 240, 240])));
        let out = apply_watermark(img.clone(), &ImageWatermarkOptions::default());
        assert_eq!(out.as_bytes(), img.as_bytes());
    }

    #[test]
    fn test_watermark_center_modifies_pixels() {
        let base = image::RgbImage::from_pixel(400, 300, Rgb([255, 255, 255]));
        let img = DynamicImage::ImageRgb8(base.clone());
        let opts = ImageWatermarkOptions {
            text: "CONFIDENTIEL".to_string(),
            mode: "center".to_string(),
            opacity: 50,
            font_size: 40,
            angle: 0,
            color: "#dc2626".to_string(),
            ..Default::default()
        };
        let out = apply_watermark(img, &opts).to_rgb8();
        let changed = base
            .pixels()
            .zip(out.pixels())
            .filter(|(a, b)| a != b)
            .count();
        assert!(
            changed > 50,
            "Expected center watermark to paint pixels, got {changed}"
        );
    }

    #[test]
    fn test_watermark_tiled_covers_image_and_handles_accents() {
        let base = image::RgbImage::from_pixel(500, 500, Rgb([250, 250, 250]));
        let img = DynamicImage::ImageRgb8(base.clone());
        let opts = ImageWatermarkOptions {
            text: "Réservé — Vertraulich".to_string(),
            mode: "tiled".to_string(),
            opacity: 40,
            font_size: 28,
            angle: -35,
            spacing: 100,
            color: "#0f172a".to_string(),
        };
        let out = apply_watermark(img, &opts).to_rgb8();
        let changed = base
            .pixels()
            .zip(out.pixels())
            .filter(|(a, b)| a != b)
            .count();
        assert!(
            changed > 200,
            "Expected tiled watermark to paint across image, got {changed}"
        );
    }

    #[test]
    fn test_watermark_white_with_halo_on_light_bg() {
        let base = image::RgbImage::from_pixel(400, 300, Rgb([255, 255, 255]));
        let img = DynamicImage::ImageRgb8(base.clone());
        let opts = ImageWatermarkOptions {
            text: "CONFIDENTIEL".to_string(),
            mode: "center".to_string(),
            opacity: 60,
            font_size: 40,
            angle: 0,
            color: "#ffffff".to_string(),
            ..Default::default()
        };
        let out = apply_watermark(img, &opts).to_rgb8();
        let changed = base
            .pixels()
            .zip(out.pixels())
            .filter(|(a, b)| a != b)
            .count();
        assert!(
            changed > 20,
            "Expected white watermark halo to remain visible on white background"
        );
    }
}
