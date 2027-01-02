use anyhow::{anyhow, Result};
use lopdf::Document;
use std::path::Path;

pub(crate) mod compress;
mod convert;
mod merge_split;
mod metadata;
mod organize;
mod security;
mod watermark;

#[cfg(test)]
mod tests;

pub use compress::{
    compress_pdf, generate_pdf_preview, PdfCompressionOptions, PdfCompressionProfile,
    PdfPreviewResponse, PdfResultInfo,
};
pub(crate) use convert::resolve_pdf_image_target_dir;

/// Resolves a custom PDF tool output name (supporting `{nom}` / `{name}` placeholders),
/// stripping any trailing `.pdf` extension and sanitizing OS-forbidden characters.
/// Falls back to `{input_stem}{default_suffix}` when `custom_name` is missing or empty.
pub(crate) fn resolve_pdf_output_stem(
    input_path: &Path,
    default_suffix: &str,
    custom_name: Option<&str>,
) -> Result<String> {
    let input_stem = input_path
        .file_stem()
        .and_then(|s| s.to_str())
        .ok_or_else(|| anyhow!("Nom de fichier PDF invalide"))?;

    if let Some(raw) = custom_name {
        let trimmed = raw.trim();
        if !trimmed.is_empty() {
            let expanded = trimmed
                .replace("{nom}", input_stem)
                .replace("{NOM}", input_stem)
                .replace("{name}", input_stem)
                .replace("{NAME}", input_stem);
            let without_ext = expanded
                .strip_suffix(".pdf")
                .or_else(|| expanded.strip_suffix(".PDF"))
                .unwrap_or(&expanded);
            let cleaned: String = without_ext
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
            if !final_stem.is_empty() {
                return Ok(final_stem.to_string());
            }
        }
    }

    Ok(format!("{}{}", input_stem, default_suffix))
}
pub use convert::{
    save_images_as_pdf, save_pdf_page_image, ImagesToPdfOptions, ImagesToPdfOrientation,
    ImagesToPdfPageSize, PdfPageImageResult,
};
pub use merge_split::{
    extract_pdf_pages, get_pdf_info, merge_pdfs, parse_page_ranges, split_pdf_all, PdfDocumentInfo,
};
pub use metadata::{
    get_pdf_metadata_summary, strip_pdf_metadata, PdfMetadataField, PdfMetadataStripOptions,
    PdfMetadataSummary,
};
pub use organize::{organize_pdf_pages, PdfPageOperation};
pub use security::{
    is_pdf_encrypted, protect_pdf_with_password, unlock_pdf_with_password, PdfSecurityOptions,
};
pub use watermark::{save_watermarked_pdf, WatermarkedPdfPage};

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
