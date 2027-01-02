pub mod thumbnail;

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, State};

use crate::engine::batch_runner::{BatchRequest, BatchRunner, BatchSummary};
use crate::engine::config_manager::{self, AppConfig};
use crate::engine::file_manager;
use crate::engine::image_processor::{self, ImageTransformOptions, PreviewResult};
use crate::engine::pdf_processor::{self, PdfCompressionOptions, PdfPreviewResponse};
use crate::engine::update_checker::{self, UpdateInfo};
use crate::engine::video_processor;
use crate::engine::watch_folder::{WatchFolderConfig, WatchFolderManager, WatchFolderRule};
use crate::shell::windows_registry;

pub struct AppState {
    pub runner: Mutex<BatchRunner>,
    pub cancel_flag: Arc<AtomicBool>,
    pub cancel_flags: Mutex<HashMap<String, Arc<AtomicBool>>>,
    pub cli_files: Mutex<Vec<String>>,
    pub watch_manager: WatchFolderManager,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FileMetadataResponse {
    pub path: String,
    pub name: String,
    pub size_bytes: u64,
    pub file_type: String, // "image", "pdf", or "unknown"
    pub format: String,
    pub width: Option<u32>,
    pub height: Option<u32>,
    #[serde(default)]
    pub has_gps: Option<bool>,
    #[serde(default)]
    pub has_exif: Option<bool>,
}

#[tauri::command]
pub fn get_files_metadata(paths: Vec<String>) -> Vec<FileMetadataResponse> {
    paths
        .into_iter()
        .filter_map(|p_str| {
            let path = PathBuf::from(&p_str);
            if !path.exists() {
                return None;
            }

            let name = path
                .file_name()
                .and_then(|n| n.to_str())
                .unwrap_or("unknown")
                .to_string();

            let size_bytes = std::fs::metadata(&path).map(|m| m.len()).unwrap_or(0);
            let ext = path
                .extension()
                .and_then(|e| e.to_str())
                .unwrap_or("")
                .to_lowercase();

            if ext == "pdf" {
                Some(FileMetadataResponse {
                    path: p_str,
                    name,
                    size_bytes,
                    file_type: "pdf".to_string(),
                    format: "PDF".to_string(),
                    width: None,
                    height: None,
                    has_gps: None,
                    has_exif: None,
                })
            } else if matches!(
                ext.as_str(),
                "jpg" | "jpeg" | "png" | "webp" | "bmp" | "gif" | "tiff" | "avif" | "heic" | "heif"
            ) {
                let img_meta = image_processor::get_metadata(&path).ok();
                Some(FileMetadataResponse {
                    path: p_str,
                    name,
                    size_bytes,
                    file_type: "image".to_string(),
                    format: img_meta
                        .as_ref()
                        .map(|m| m.format.clone())
                        .unwrap_or_else(|| ext.to_uppercase()),
                    width: img_meta.as_ref().map(|m| m.width),
                    height: img_meta.as_ref().map(|m| m.height),
                    has_gps: img_meta.as_ref().map(|m| m.has_gps),
                    has_exif: img_meta.as_ref().map(|m| m.has_exif),
                })
            } else if video_processor::is_video_extension(&ext) {
                Some(FileMetadataResponse {
                    path: p_str,
                    name,
                    size_bytes,
                    file_type: "video".to_string(),
                    format: ext.to_uppercase(),
                    width: None,
                    height: None,
                    has_gps: None,
                    has_exif: None,
                })
            } else {
                None
            }
        })
        .collect()
}

#[tauri::command]
pub async fn generate_image_preview(
    path: String,
    options: ImageTransformOptions,
) -> Result<PreviewResult, String> {
    tokio::task::spawn_blocking(move || {
        let p = Path::new(&path);
        image_processor::generate_preview(p, &options).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn generate_pdf_preview(
    path: String,
    options: PdfCompressionOptions,
) -> Result<PdfPreviewResponse, String> {
    tokio::task::spawn_blocking(move || {
        let p = Path::new(&path);
        pdf_processor::generate_pdf_preview(p, &options).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn merge_pdfs(
    input_paths: Vec<String>,
    output_path: String,
) -> Result<pdf_processor::PdfResultInfo, String> {
    tokio::task::spawn_blocking(move || {
        let paths: Vec<PathBuf> = input_paths.into_iter().map(PathBuf::from).collect();
        let out = PathBuf::from(output_path);
        pdf_processor::merge_pdfs(&paths, &out).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn extract_pdf_pages(
    input_path: String,
    pages: Vec<u32>,
    output_path: String,
) -> Result<pdf_processor::PdfResultInfo, String> {
    tokio::task::spawn_blocking(move || {
        let input = PathBuf::from(input_path);
        let out = PathBuf::from(output_path);
        pdf_processor::extract_pdf_pages(&input, &pages, &out).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn split_pdf_all(
    input_path: String,
    output_dir: String,
    base_name: String,
) -> Result<Vec<String>, String> {
    tokio::task::spawn_blocking(move || {
        let input = PathBuf::from(input_path);
        let out_dir = PathBuf::from(output_dir);
        let files = pdf_processor::split_pdf_all(&input, &out_dir, &base_name)
            .map_err(|e| e.to_string())?;
        Ok(files
            .into_iter()
            .map(|p| p.to_string_lossy().to_string())
            .collect())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn get_pdf_info(path: String) -> Result<pdf_processor::PdfDocumentInfo, String> {
    tokio::task::spawn_blocking(move || {
        let p = Path::new(&path);
        pdf_processor::get_pdf_info(p).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn load_pdf_bytes(path: String) -> Result<tauri::ipc::Response, String> {
    tokio::task::spawn_blocking(move || {
        let bytes = std::fs::read(&path)
            .map_err(|e| format!("Impossible de lire le document PDF : {}", e))?;
        Ok(tauri::ipc::Response::new(bytes))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn load_image_bytes(path: String) -> Result<tauri::ipc::Response, String> {
    tokio::task::spawn_blocking(move || {
        let bytes =
            std::fs::read(&path).map_err(|e| format!("Impossible de lire l'image : {}", e))?;
        Ok(tauri::ipc::Response::new(bytes))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn save_watermarked_pdf(
    input_path: String,
    pages: Vec<pdf_processor::WatermarkedPdfPage>,
    destination: file_manager::DestinationConfig,
    output_name: Option<String>,
) -> Result<pdf_processor::PdfPageImageResult, String> {
    tokio::task::spawn_blocking(move || {
        let input = PathBuf::from(input_path);
        pdf_processor::save_watermarked_pdf(&input, &pages, &destination, output_name.as_deref())
            .map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn save_images_as_pdf(
    input_paths: Vec<String>,
    options: pdf_processor::ImagesToPdfOptions,
    destination: file_manager::DestinationConfig,
) -> Result<pdf_processor::PdfPageImageResult, String> {
    tokio::task::spawn_blocking(move || {
        let paths: Vec<PathBuf> = input_paths.into_iter().map(PathBuf::from).collect();
        pdf_processor::save_images_as_pdf(&paths, &options, &destination).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn check_pdf_encrypted(path: String) -> Result<bool, String> {
    tokio::task::spawn_blocking(move || {
        let p = Path::new(&path);
        pdf_processor::is_pdf_encrypted(p).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn protect_pdf_with_password(
    input_path: String,
    password: String,
    options: pdf_processor::PdfSecurityOptions,
    destination: file_manager::DestinationConfig,
    output_name: Option<String>,
) -> Result<pdf_processor::PdfPageImageResult, String> {
    tokio::task::spawn_blocking(move || {
        let input = PathBuf::from(input_path);
        pdf_processor::protect_pdf_with_password(
            &input,
            &password,
            &options,
            &destination,
            output_name.as_deref(),
        )
        .map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn unlock_pdf_with_password(
    input_path: String,
    password: String,
    destination: file_manager::DestinationConfig,
    output_name: Option<String>,
) -> Result<pdf_processor::PdfPageImageResult, String> {
    tokio::task::spawn_blocking(move || {
        let input = PathBuf::from(input_path);
        pdf_processor::unlock_pdf_with_password(
            &input,
            &password,
            &destination,
            output_name.as_deref(),
        )
        .map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn organize_pdf_pages(
    input_path: String,
    operations: Vec<pdf_processor::PdfPageOperation>,
    destination: file_manager::DestinationConfig,
    output_name: Option<String>,
) -> Result<pdf_processor::PdfPageImageResult, String> {
    tokio::task::spawn_blocking(move || {
        let input = PathBuf::from(input_path);
        pdf_processor::organize_pdf_pages(&input, &operations, &destination, output_name.as_deref())
            .map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn get_pdf_metadata_summary(
    path: String,
) -> Result<pdf_processor::PdfMetadataSummary, String> {
    tokio::task::spawn_blocking(move || {
        let p = Path::new(&path);
        pdf_processor::get_pdf_metadata_summary(p).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn strip_pdf_metadata(
    input_path: String,
    options: pdf_processor::PdfMetadataStripOptions,
    destination: file_manager::DestinationConfig,
    output_name: Option<String>,
) -> Result<pdf_processor::PdfPageImageResult, String> {
    tokio::task::spawn_blocking(move || {
        let input = PathBuf::from(input_path);
        pdf_processor::strip_pdf_metadata(&input, &options, &destination, output_name.as_deref())
            .map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[allow(clippy::too_many_arguments)]
#[tauri::command]
pub async fn save_pdf_page_image(
    input_path: String,
    page_num: u32,
    total_pages: u32,
    image_bytes: Vec<u8>,
    format: String,
    quality: u8,
    lossless: bool,
    transparent_bg: bool,
    destination: file_manager::DestinationConfig,
    output_name: Option<String>,
) -> Result<pdf_processor::PdfPageImageResult, String> {
    tokio::task::spawn_blocking(move || {
        let input = PathBuf::from(input_path);
        pdf_processor::save_pdf_page_image(
            &input,
            page_num,
            total_pages,
            &image_bytes,
            &format,
            quality,
            lossless,
            transparent_bg,
            &destination,
            output_name.as_deref(),
        )
        .map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

fn infer_batch_type_key(request: &BatchRequest) -> &'static str {
    match request.items.first().map(|i| &i.action) {
        Some(crate::engine::batch_runner::ItemAction::Video(_)) => "video",
        Some(crate::engine::batch_runner::ItemAction::Pdf(_)) => "pdf",
        Some(crate::engine::batch_runner::ItemAction::Image(_)) => "image",
        None => "default",
    }
}

#[tauri::command]
pub async fn start_batch_processing(
    app: AppHandle,
    state: State<'_, AppState>,
    request: BatchRequest,
) -> Result<BatchSummary, String> {
    let type_key = infer_batch_type_key(&request).to_string();
    let cancel_flag = Arc::new(AtomicBool::new(false));
    {
        let mut flags = state.cancel_flags.lock().unwrap_or_else(|e| e.into_inner());
        flags.insert(type_key.clone(), cancel_flag.clone());
    }
    state.cancel_flag.store(false, Ordering::SeqCst);

    let result = tokio::task::spawn_blocking(move || {
        let runner = BatchRunner::with_cancel_flag(cancel_flag);
        runner.run(app, request).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?;

    if let Ok(mut flags) = state.cancel_flags.lock() {
        flags.remove(&type_key);
    }
    result
}

#[tauri::command]
pub fn cancel_batch_processing(
    state: State<'_, AppState>,
    batch_type: Option<String>,
) -> Result<(), String> {
    if let Some(key) = batch_type {
        if let Ok(flags) = state.cancel_flags.lock() {
            if let Some(flag) = flags.get(&key) {
                flag.store(true, Ordering::SeqCst);
            }
        }
        return Ok(());
    }
    state.cancel_flag.store(true, Ordering::SeqCst);
    if let Ok(flags) = state.cancel_flags.lock() {
        for flag in flags.values() {
            flag.store(true, Ordering::SeqCst);
        }
    }
    Ok(())
}

#[tauri::command]
pub fn open_path_in_explorer(path: String) -> Result<(), String> {
    let p = Path::new(&path);
    file_manager::open_directory_in_explorer(p).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn check_update(current_version: String) -> Option<UpdateInfo> {
    update_checker::check_for_updates(&current_version).await
}

#[tauri::command]
pub async fn download_update(
    app: AppHandle,
    download_url: String,
    asset_name: String,
    version: String,
    expected_sha256: Option<String>,
) -> Result<(), String> {
    update_checker::download_update(
        &app,
        &download_url,
        &asset_name,
        &version,
        expected_sha256.as_deref(),
    )
    .await
}

#[tauri::command]
pub async fn install_update(app: AppHandle) -> Result<(), String> {
    update_checker::install_update_and_restart(&app)
}

#[tauri::command]
pub async fn download_and_install_update(
    app: AppHandle,
    download_url: String,
    asset_name: String,
    version: Option<String>,
    expected_sha256: Option<String>,
) -> Result<(), String> {
    let ver = version.as_deref().unwrap_or("");
    update_checker::download_and_install(
        &app,
        &download_url,
        &asset_name,
        ver,
        expected_sha256.as_deref(),
    )
    .await
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ContextMenuStatus {
    pub enabled: bool,
    pub mode: String,
}

#[tauri::command]
pub async fn toggle_windows_context_menu(
    enable: bool,
    mode: Option<String>,
    lang: Option<String>,
) -> Result<ContextMenuStatus, String> {
    tokio::task::spawn_blocking(move || {
        let target_mode = mode.unwrap_or_else(|| "modern".to_string());
        if enable && target_mode != "disabled" {
            windows_registry::register_context_menu(&target_mode, lang.as_deref())
                .map_err(|e| e.to_string())?;
        } else {
            windows_registry::unregister_context_menu().map_err(|e| e.to_string())?;
        }
        Ok(ContextMenuStatus {
            enabled: windows_registry::is_context_menu_registered(),
            mode: windows_registry::get_context_menu_mode(),
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub fn get_windows_context_menu_status() -> ContextMenuStatus {
    ContextMenuStatus {
        enabled: windows_registry::is_context_menu_registered(),
        mode: windows_registry::get_context_menu_mode(),
    }
}

#[tauri::command]
pub fn get_cli_files(state: State<'_, AppState>) -> Vec<String> {
    let mut files = state.cli_files.lock().unwrap_or_else(|e| e.into_inner());
    std::mem::take(&mut *files)
}

#[tauri::command]
pub fn get_watch_folder_rules(state: State<'_, AppState>) -> Vec<WatchFolderRule> {
    state.watch_manager.get_rules()
}

#[tauri::command]
pub fn set_watch_folder_rules(
    app: AppHandle,
    state: State<'_, AppState>,
    rules: Vec<WatchFolderRule>,
) -> Result<(), String> {
    state.watch_manager.update_rules(app, rules);
    Ok(())
}

#[tauri::command]
pub fn get_watch_folder_config(state: State<'_, AppState>) -> WatchFolderConfig {
    state.watch_manager.get_legacy_config()
}

#[tauri::command]
pub fn set_watch_folder_config(
    app: AppHandle,
    state: State<'_, AppState>,
    config: WatchFolderConfig,
) -> Result<(), String> {
    state.watch_manager.update_legacy_config(app, config);
    Ok(())
}

#[tauri::command]
pub fn get_app_config() -> AppConfig {
    config_manager::load_config()
}

#[tauri::command]
pub fn save_app_config(app: AppHandle, config: AppConfig) -> Result<(), String> {
    config_manager::save_config(&config)?;
    let _ = app.emit("filemint://config-updated", ());
    Ok(())
}

#[tauri::command]
pub fn get_platform_os() -> String {
    std::env::consts::OS.to_string()
}

#[tauri::command]
pub async fn check_ffmpeg_available(
    custom_path: Option<String>,
) -> Result<video_processor::FfmpegStatus, String> {
    tokio::task::spawn_blocking(move || {
        let cfg = config_manager::load_config();
        let target = custom_path.or(cfg.ffmpeg_path);
        Ok(video_processor::resolve_ffmpeg_binaries(target.as_deref()))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn get_video_info(path: String) -> Result<video_processor::VideoInfo, String> {
    tokio::task::spawn_blocking(move || {
        let cfg = config_manager::load_config();
        let p = Path::new(&path);
        video_processor::get_video_info(p, cfg.ffmpeg_path.as_deref()).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}
