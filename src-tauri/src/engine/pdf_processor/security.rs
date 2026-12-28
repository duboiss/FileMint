use anyhow::{anyhow, Result};
use lopdf::{
    encryption::{
        crypt_filters::{Aes256CryptFilter, CryptFilter},
        EncryptionState, EncryptionVersion, Permissions,
    },
    Object,
};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::path::Path;
use std::sync::Arc;

use super::{
    load_pdf_document, load_pdf_document_with_password, resolve_pdf_image_target_dir,
    PdfPageImageResult,
};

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
    destination: &super::super::file_manager::DestinationConfig,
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

/// Removes password protection from an encrypted PDF using a user-supplied known password.
pub fn unlock_pdf_with_password(
    input_path: &Path,
    password: &str,
    destination: &super::super::file_manager::DestinationConfig,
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
