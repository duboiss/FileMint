use super::image_processor;
use base64::{engine::general_purpose::STANDARD, Engine as _};
use image::{DynamicImage, ImageFormat};
use std::{io::Cursor, path::Path};

fn encode_thumbnail(image: DynamicImage) -> image::ImageResult<String> {
    let mut bytes = Cursor::new(Vec::new());
    image
        .thumbnail(216, 144)
        .into_rgba8()
        .write_to(&mut bytes, ImageFormat::WebP)?;
    Ok(format!(
        "data:image/webp;base64,{}",
        STANDARD.encode(bytes.into_inner())
    ))
}

// Keep the active preview cache intact while the filmstrip scrolls.
#[tauri::command]
pub async fn generate_thumbnail(path: String) -> Result<String, String> {
    tokio::task::spawn_blocking(move || {
        let (image, _) =
            image_processor::load_dynamic_image(Path::new(&path)).map_err(|err| err.to_string())?;
        encode_thumbnail(image).map_err(|err| err.to_string())
    })
    .await
    .map_err(|err| err.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fits_portraits_and_landscapes_without_distortion() {
        for (w, h, expected) in [(800, 400, (216, 108)), (400, 800, (72, 144))] {
            let url = encode_thumbnail(DynamicImage::new_rgba16(w, h)).unwrap();
            let bytes = STANDARD
                .decode(url.strip_prefix("data:image/webp;base64,").unwrap())
                .unwrap();
            let decoded = image::load_from_memory(&bytes).unwrap();
            assert_eq!((decoded.width(), decoded.height()), expected);
        }
    }
}
