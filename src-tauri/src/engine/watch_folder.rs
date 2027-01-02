use anyhow::{anyhow, Result};
use serde::{Deserialize, Serialize};
use std::collections::{HashSet, VecDeque};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::SystemTime;
use tauri::{AppHandle, Emitter};
use tokio::sync::Semaphore;

use crate::engine::file_manager::{
    commit_temp_file, create_temp_target, validate_and_sanitize_destination_dir,
};
use crate::engine::image_processor::{self, ImageTransformOptions};
use crate::engine::pdf_processor::{self, PdfCompressionOptions};
use crate::engine::video_processor::{self, VideoCompressionOptions};

const IMAGE_EXTENSIONS: &[&str] = &[
    "jpg", "jpeg", "png", "webp", "avif", "heic", "heif", "bmp", "gif", "tiff",
];

type FileSignature = (PathBuf, u64, Option<SystemTime>);

#[derive(Default)]
struct SignatureTracker {
    set: HashSet<FileSignature>,
    order: VecDeque<FileSignature>,
}

impl SignatureTracker {
    fn contains(&self, sig: &FileSignature) -> bool {
        self.set.contains(sig)
    }

    fn record(&mut self, sig: FileSignature) {
        if self.set.insert(sig.clone()) {
            self.order.push_back(sig);
            if self.order.len() > 2000 {
                if let Some(oldest) = self.order.pop_front() {
                    self.set.remove(&oldest);
                }
            }
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WatchFolderRule {
    pub id: String,
    #[serde(default)]
    pub name: Option<String>,
    pub enabled: bool,
    pub watch_path: String,
    pub output_path: Option<String>,
    #[serde(default)]
    pub delete_source: bool,
    #[serde(default)]
    pub profile_id: Option<String>,
    #[serde(default)]
    pub image_options: Option<ImageTransformOptions>,
    #[serde(default)]
    pub pdf_profile_id: Option<String>,
    #[serde(default)]
    pub pdf_options: Option<PdfCompressionOptions>,
    #[serde(default)]
    pub video_profile_id: Option<String>,
    #[serde(default)]
    pub video_options: Option<VideoCompressionOptions>,
    #[serde(default)]
    pub ffmpeg_path: Option<String>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct WatchFolderConfig {
    #[serde(default)]
    pub rules: Vec<WatchFolderRule>,
    #[serde(default)]
    pub enabled: bool,
    #[serde(default)]
    pub watch_path: String,
    pub output_path: Option<String>,
    #[serde(default)]
    pub delete_source: bool,
    #[serde(default)]
    pub profile_id: Option<String>,
    #[serde(default)]
    pub image_options: Option<ImageTransformOptions>,
    #[serde(default)]
    pub pdf_profile_id: Option<String>,
    #[serde(default)]
    pub pdf_options: Option<PdfCompressionOptions>,
    #[serde(default)]
    pub video_profile_id: Option<String>,
    #[serde(default)]
    pub video_options: Option<VideoCompressionOptions>,
    #[serde(default)]
    pub ffmpeg_path: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WatchProcessedEvent {
    #[serde(default)]
    pub rule_id: Option<String>,
    pub file_name: String,
    pub input_path: String,
    pub output_path: String,
    pub original_bytes: u64,
    pub final_bytes: u64,
    pub saved_bytes: i64,
    pub success: bool,
    pub error: Option<String>,
}

pub struct WatchFolderManager {
    rules: Mutex<Vec<WatchFolderRule>>,
    stop_flags: Mutex<Vec<Arc<AtomicBool>>>,
    /// Serialize FFmpeg encodes across all watched folders so background videos don't saturate CPU.
    video_semaphore: Arc<Semaphore>,
}

impl Default for WatchFolderManager {
    fn default() -> Self {
        Self::new()
    }
}

impl WatchFolderManager {
    pub fn new() -> Self {
        Self {
            rules: Mutex::new(Vec::new()),
            stop_flags: Mutex::new(Vec::new()),
            video_semaphore: Arc::new(Semaphore::new(1)),
        }
    }

    pub fn get_rules(&self) -> Vec<WatchFolderRule> {
        self.rules.lock().unwrap().clone()
    }

    pub fn get_legacy_config(&self) -> WatchFolderConfig {
        let rules = self.rules.lock().unwrap().clone();
        if let Some(first) = rules.first() {
            WatchFolderConfig {
                rules: rules.clone(),
                enabled: first.enabled,
                watch_path: first.watch_path.clone(),
                output_path: first.output_path.clone(),
                delete_source: first.delete_source,
                profile_id: first.profile_id.clone(),
                image_options: first.image_options.clone(),
                pdf_profile_id: first.pdf_profile_id.clone(),
                pdf_options: first.pdf_options.clone(),
                video_profile_id: first.video_profile_id.clone(),
                video_options: first.video_options.clone(),
                ffmpeg_path: first.ffmpeg_path.clone(),
            }
        } else {
            WatchFolderConfig {
                rules,
                ..Default::default()
            }
        }
    }

    pub fn update_rules(&self, app: AppHandle, new_rules: Vec<WatchFolderRule>) {
        {
            let mut flag_guard = self.stop_flags.lock().unwrap();
            for flag in flag_guard.iter() {
                flag.store(true, Ordering::SeqCst);
            }
            flag_guard.clear();
        }

        let mut stored_rules = self.rules.lock().unwrap();
        *stored_rules = new_rules.clone();

        let mut new_flags = Vec::new();
        let mut seen_paths = HashSet::new();

        for rule in new_rules.into_iter() {
            if !rule.enabled || rule.watch_path.trim().is_empty() {
                continue;
            }

            let watch_path = PathBuf::from(&rule.watch_path);
            if !watch_path.is_dir() {
                continue;
            }

            let canonical = watch_path
                .canonicalize()
                .unwrap_or_else(|_| watch_path.clone());
            if !seen_paths.insert(canonical) {
                continue;
            }

            let stop_flag = Arc::new(AtomicBool::new(false));
            new_flags.push(stop_flag.clone());

            let app_clone = app.clone();
            let video_sem = self.video_semaphore.clone();
            tauri::async_runtime::spawn(async move {
                run_watch_loop(app_clone, rule, stop_flag, video_sem).await;
            });
        }

        let mut flag_guard = self.stop_flags.lock().unwrap();
        *flag_guard = new_flags;
    }

    pub fn update_legacy_config(&self, app: AppHandle, config: WatchFolderConfig) {
        if !config.rules.is_empty() {
            self.update_rules(app, config.rules);
        } else if !config.watch_path.trim().is_empty() {
            let rule = WatchFolderRule {
                id: "default".to_string(),
                name: Some("Dossier principal".to_string()),
                enabled: config.enabled,
                watch_path: config.watch_path,
                output_path: config.output_path,
                delete_source: config.delete_source,
                profile_id: config.profile_id,
                image_options: config.image_options,
                pdf_profile_id: config.pdf_profile_id,
                pdf_options: config.pdf_options,
                video_profile_id: config.video_profile_id,
                video_options: config.video_options,
                ffmpeg_path: config.ffmpeg_path,
            };
            self.update_rules(app, vec![rule]);
        } else {
            self.update_rules(app, Vec::new());
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum WatchedKind {
    Image,
    Pdf,
    Video,
}

fn classify_watched_extension(ext: &str, rule: &WatchFolderRule) -> Option<WatchedKind> {
    if ext == "pdf" {
        return (rule.pdf_profile_id.as_deref() != Some("off")).then_some(WatchedKind::Pdf);
    }
    if video_processor::is_video_extension(ext) {
        let enabled =
            rule.video_options.is_some() && rule.video_profile_id.as_deref() != Some("off");
        return enabled.then_some(WatchedKind::Video);
    }
    if IMAGE_EXTENSIONS.contains(&ext) {
        return Some(WatchedKind::Image);
    }
    None
}

fn resolve_watch_dest_dir(rule: &WatchFolderRule) -> Result<PathBuf> {
    let dest_dir = if let Some(ref custom_dest) = rule.output_path {
        let trimmed = custom_dest.trim();
        if !trimmed.is_empty() {
            let custom_path = validate_and_sanitize_destination_dir(trimmed)?;
            let watch_dir = PathBuf::from(&rule.watch_path);
            let is_same_folder = custom_path == watch_dir
                || (custom_path.exists()
                    && watch_dir.exists()
                    && custom_path.canonicalize().ok() == watch_dir.canonicalize().ok());
            if is_same_folder {
                watch_dir.join("FileMint_Optimized")
            } else {
                custom_path
            }
        } else {
            PathBuf::from(&rule.watch_path).join("FileMint_Optimized")
        }
    } else {
        PathBuf::from(&rule.watch_path).join("FileMint_Optimized")
    };

    if !dest_dir.exists() {
        std::fs::create_dir_all(&dest_dir)?;
    }
    Ok(dest_dir)
}

fn unique_output_path(dest_dir: &Path, source_path: &Path, stem: &str, ext: &str) -> PathBuf {
    let mut out_file = dest_dir.join(format!("{}.{}", stem, ext));
    if out_file == *source_path || out_file.exists() {
        let mut counter = 1;
        while out_file.exists() {
            out_file = dest_dir.join(format!("{}_{}.{}", stem, counter, ext));
            counter += 1;
        }
    }
    out_file
}

fn process_watched_image_or_pdf(
    path: &Path,
    rule: &WatchFolderRule,
) -> Result<(PathBuf, u64, u64)> {
    let orig_len = std::fs::metadata(path)?.len();
    if orig_len == 0 {
        return Err(anyhow!("Fichier vide"));
    }

    let ext = path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_lowercase();

    let dest_dir = resolve_watch_dest_dir(rule)?;
    let stem = path
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("document");

    if ext == "pdf" {
        let pdf_opts = rule.pdf_options.clone().unwrap_or_default();
        let out_file = unique_output_path(&dest_dir, path, stem, "pdf");
        let res = pdf_processor::compress_pdf(path, &out_file, &pdf_opts)?;
        Ok((out_file, res.original_bytes, res.compressed_bytes))
    } else {
        let img_opts = rule.image_options.clone().unwrap_or_default();
        let (img, orig_format) = image_processor::load_dynamic_image(path)?;
        let source_jpeg_quality = if orig_format == image::ImageFormat::Jpeg && !img_opts.compress {
            image_processor::estimate_jpeg_quality_from_path(path)
        } else {
            None
        };
        let (bytes, target_format, _, _, _) =
            image_processor::process_image_to_memory_with_source_quality(
                &img,
                orig_format,
                &img_opts,
                source_jpeg_quality,
            )?;

        let target_ext = match target_format {
            image::ImageFormat::Jpeg => "jpg",
            image::ImageFormat::Png => "png",
            image::ImageFormat::WebP => "webp",
            image::ImageFormat::Avif => "avif",
            _ => "jpg",
        };

        let out_file = unique_output_path(&dest_dir, path, stem, target_ext);
        let (temp_path, guard) = create_temp_target(&out_file)?;
        std::fs::write(&temp_path, &bytes)?;
        commit_temp_file(&temp_path, &out_file, guard)?;
        Ok((out_file, orig_len, bytes.len() as u64))
    }
}

fn process_watched_video(
    path: &Path,
    rule: &WatchFolderRule,
    cancel_flag: &Arc<AtomicBool>,
) -> Result<(PathBuf, u64, u64)> {
    let orig_len = std::fs::metadata(path)?.len();
    if orig_len == 0 {
        return Err(anyhow!("Fichier vide"));
    }
    let video_opts = rule
        .video_options
        .clone()
        .ok_or_else(|| anyhow!("Compression vidéo désactivée pour cette règle"))?;
    let dest_dir = resolve_watch_dest_dir(rule)?;
    let stem = path.file_stem().and_then(|s| s.to_str()).unwrap_or("video");
    let out_file = unique_output_path(&dest_dir, path, stem, video_opts.output_format.extension());
    let (temp_path, guard) = create_temp_target(&out_file)?;
    let final_len = video_processor::compress_video(
        path,
        &temp_path,
        &video_opts,
        rule.ffmpeg_path.as_deref(),
        cancel_flag,
        |_| {},
    )?;
    commit_temp_file(&temp_path, &out_file, guard)?;
    Ok((out_file, orig_len, final_len))
}

/// Ensures a file has finished being copied or exported before processing it.
/// Videos use two 1.5s checks (3s total) plus a read-open test to guard against
/// partially written or exclusively locked files.
async fn wait_until_file_stable(
    path: &Path,
    initial_size: u64,
    initial_mtime: Option<SystemTime>,
    is_video: bool,
    stop_flag: &AtomicBool,
) -> bool {
    let (checks, interval_ms) = if is_video { (2, 1500) } else { (1, 500) };
    let mut prev_size = initial_size;
    let mut prev_mtime = initial_mtime;

    for _ in 0..checks {
        tokio::time::sleep(tokio::time::Duration::from_millis(interval_ms)).await;
        if stop_flag.load(Ordering::Relaxed) {
            return false;
        }
        let meta = match std::fs::metadata(path) {
            Ok(m) => m,
            Err(_) => return false,
        };
        let len = meta.len();
        let mtime = meta.modified().ok();
        if len == 0 || len != prev_size || mtime != prev_mtime {
            return false;
        }
        prev_size = len;
        prev_mtime = mtime;
    }

    if is_video && std::fs::File::open(path).is_err() {
        return false;
    }
    true
}

fn emit_watch_result(
    app: &AppHandle,
    rule: &WatchFolderRule,
    path: &Path,
    file_name: &str,
    sig: FileSignature,
    tracker: &Arc<Mutex<SignatureTracker>>,
    result: Result<(PathBuf, u64, u64)>,
) {
    match result {
        Ok((out_path, orig_len, final_len)) => {
            let saved = (orig_len as i64) - (final_len as i64);
            let event = WatchProcessedEvent {
                rule_id: Some(rule.id.clone()),
                file_name: file_name.to_string(),
                input_path: path.to_string_lossy().to_string(),
                output_path: out_path.to_string_lossy().to_string(),
                original_bytes: orig_len,
                final_bytes: final_len,
                saved_bytes: saved,
                success: true,
                error: None,
            };
            let _ = app.emit("filemint://watch-file-processed", &event);

            if let Ok(meta_out) = std::fs::metadata(&out_path) {
                tracker.lock().unwrap().record((
                    out_path.clone(),
                    meta_out.len(),
                    meta_out.modified().ok(),
                ));
            }

            if rule.delete_source {
                let _ = std::fs::remove_file(path);
            } else {
                tracker.lock().unwrap().record(sig);
            }
        }
        Err(err) => {
            let event = WatchProcessedEvent {
                rule_id: Some(rule.id.clone()),
                file_name: file_name.to_string(),
                input_path: path.to_string_lossy().to_string(),
                output_path: String::new(),
                original_bytes: sig.1,
                final_bytes: sig.1,
                saved_bytes: 0,
                success: false,
                error: Some(err.to_string()),
            };
            let _ = app.emit("filemint://watch-file-processed", &event);
            tracker.lock().unwrap().record(sig);
        }
    }
}

async fn run_watch_loop(
    app: AppHandle,
    rule: WatchFolderRule,
    stop_flag: Arc<AtomicBool>,
    video_semaphore: Arc<Semaphore>,
) {
    let watch_dir = PathBuf::from(&rule.watch_path);
    let tracker = Arc::new(Mutex::new(SignatureTracker::default()));
    let in_flight_videos = Arc::new(Mutex::new(HashSet::<PathBuf>::new()));

    // Populate initial existing files so they are not re-processed immediately unless delete_source is set
    if !rule.delete_source {
        if let Ok(entries) = std::fs::read_dir(&watch_dir) {
            let mut guard = tracker.lock().unwrap();
            for entry in entries.flatten() {
                if let Ok(meta) = entry.metadata() {
                    if meta.is_file() {
                        guard.record((entry.path(), meta.len(), meta.modified().ok()));
                    }
                }
            }
        }
    }

    while !stop_flag.load(Ordering::Relaxed) {
        tokio::time::sleep(tokio::time::Duration::from_millis(1500)).await;

        if stop_flag.load(Ordering::Relaxed) {
            break;
        }

        if !watch_dir.is_dir() {
            continue;
        }

        let entries = match std::fs::read_dir(&watch_dir) {
            Ok(e) => e,
            Err(_) => continue,
        };

        for entry in entries.flatten() {
            if stop_flag.load(Ordering::Relaxed) {
                break;
            }

            let path = entry.path();
            let meta = match entry.metadata() {
                Ok(m) => m,
                Err(_) => continue,
            };

            if !meta.is_file() {
                continue;
            }

            let file_name = match path.file_name().and_then(|n| n.to_str()) {
                Some(n) => n.to_string(),
                None => continue,
            };

            // Skip hidden or temp files
            if file_name.starts_with('.')
                || file_name.starts_with('~')
                || file_name.ends_with(".tmp")
                || file_name.ends_with(".crdownload")
                || file_name.ends_with(".part")
            {
                continue;
            }

            let ext = path
                .extension()
                .and_then(|e| e.to_str())
                .unwrap_or("")
                .to_lowercase();
            let Some(kind) = classify_watched_extension(&ext, &rule) else {
                continue;
            };

            let file_size = meta.len();
            if file_size == 0 {
                continue;
            }

            let mtime = meta.modified().ok();
            let sig = (path.clone(), file_size, mtime);
            if tracker.lock().unwrap().contains(&sig) {
                continue;
            }

            if kind == WatchedKind::Video {
                {
                    let mut guard = in_flight_videos.lock().unwrap();
                    if !guard.insert(path.clone()) {
                        continue;
                    }
                }
                let app_clone = app.clone();
                let rule_clone = rule.clone();
                let stop_clone = stop_flag.clone();
                let tracker_clone = tracker.clone();
                let in_flight_clone = in_flight_videos.clone();
                let sem_clone = video_semaphore.clone();
                let path_clone = path.clone();

                tokio::spawn(async move {
                    let stable =
                        wait_until_file_stable(&path_clone, file_size, mtime, true, &stop_clone)
                            .await;
                    if !stable {
                        in_flight_clone.lock().unwrap().remove(&path_clone);
                        return;
                    }

                    let Ok(_permit) = sem_clone.acquire().await else {
                        in_flight_clone.lock().unwrap().remove(&path_clone);
                        return;
                    };
                    if stop_clone.load(Ordering::Relaxed) {
                        in_flight_clone.lock().unwrap().remove(&path_clone);
                        return;
                    }

                    let p = path_clone.clone();
                    let r = rule_clone.clone();
                    let flag = stop_clone.clone();
                    let result =
                        tokio::task::spawn_blocking(move || process_watched_video(&p, &r, &flag))
                            .await
                            .unwrap_or_else(|e| Err(anyhow!("Task failed: {}", e)));

                    if !stop_clone.load(Ordering::Relaxed) {
                        emit_watch_result(
                            &app_clone,
                            &rule_clone,
                            &path_clone,
                            &file_name,
                            sig,
                            &tracker_clone,
                            result,
                        );
                    }
                    in_flight_clone.lock().unwrap().remove(&path_clone);
                });
                continue;
            }

            if !wait_until_file_stable(&path, file_size, mtime, false, &stop_flag).await {
                continue;
            }

            let path_clone = path.clone();
            let rule_clone = rule.clone();
            let result = tokio::task::spawn_blocking(move || {
                process_watched_image_or_pdf(&path_clone, &rule_clone)
            })
            .await
            .unwrap_or_else(|e| Err(anyhow!("Task failed: {}", e)));

            emit_watch_result(&app, &rule, &path, &file_name, sig, &tracker, result);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::engine::video_processor::{VideoMaxResolution, VideoOutputFormat, VideoProfile};

    #[test]
    fn test_watch_folder_rule_serialization() {
        let rule = WatchFolderRule {
            id: "rule_1".to_string(),
            name: Some("Photos Dropbox".to_string()),
            enabled: true,
            watch_path: "C:\\Drop".to_string(),
            output_path: Some("C:\\Out".to_string()),
            delete_source: true,
            profile_id: Some("preset_web".to_string()),
            image_options: None,
            pdf_profile_id: Some("pdf_preset_balanced".to_string()),
            pdf_options: None,
            video_profile_id: Some("balanced".to_string()),
            video_options: Some(VideoCompressionOptions {
                output_format: VideoOutputFormat::Mp4H264,
                profile: VideoProfile::Balanced,
                max_resolution: VideoMaxResolution::Original,
                strip_audio: false,
                strip_metadata: true,
            }),
            ffmpeg_path: None,
        };

        let json = serde_json::to_string(&rule).expect("Serialize error");
        let deserialized: WatchFolderRule = serde_json::from_str(&json).expect("Deserialize error");
        assert_eq!(deserialized.id, "rule_1");
        assert_eq!(deserialized.name, Some("Photos Dropbox".to_string()));
        assert!(deserialized.enabled);
        assert!(deserialized.delete_source);
        assert_eq!(deserialized.output_path, Some("C:\\Out".to_string()));
        assert_eq!(
            deserialized.pdf_profile_id,
            Some("pdf_preset_balanced".to_string())
        );
        assert_eq!(deserialized.video_profile_id, Some("balanced".to_string()));
        assert!(deserialized.video_options.is_some());
    }

    #[test]
    fn test_legacy_watch_folder_rule_json_deserializes_with_videos_disabled() {
        let json = r#"{
            "id": "legacy_1",
            "enabled": true,
            "watch_path": "C:\\Legacy",
            "output_path": null,
            "delete_source": false
        }"#;
        let rule: WatchFolderRule = serde_json::from_str(json).expect("Deserialize error");
        assert_eq!(
            classify_watched_extension("png", &rule),
            Some(WatchedKind::Image)
        );
        assert_eq!(
            classify_watched_extension("pdf", &rule),
            Some(WatchedKind::Pdf)
        );
        assert_eq!(classify_watched_extension("mp4", &rule), None);
    }

    #[test]
    fn test_classify_watched_extension_respects_pdf_and_video_modes() {
        let rule = WatchFolderRule {
            id: "r".to_string(),
            name: None,
            enabled: true,
            watch_path: "C:\\Drop".to_string(),
            output_path: None,
            delete_source: false,
            profile_id: None,
            image_options: None,
            pdf_profile_id: Some("off".to_string()),
            pdf_options: None,
            video_profile_id: Some("compact".to_string()),
            video_options: Some(VideoCompressionOptions::default()),
            ffmpeg_path: None,
        };
        assert_eq!(
            classify_watched_extension("jpg", &rule),
            Some(WatchedKind::Image)
        );
        assert_eq!(classify_watched_extension("pdf", &rule), None);
        assert_eq!(
            classify_watched_extension("mp4", &rule),
            Some(WatchedKind::Video)
        );
        assert_eq!(
            classify_watched_extension("mkv", &rule),
            Some(WatchedKind::Video)
        );
        assert_eq!(classify_watched_extension("txt", &rule), None);
    }

    #[test]
    fn test_legacy_watch_folder_config_compatibility() {
        let manager = WatchFolderManager::new();
        assert!(manager.get_rules().is_empty());

        let legacy = WatchFolderConfig {
            rules: vec![],
            enabled: true,
            watch_path: "C:\\LegacyWatch".to_string(),
            output_path: None,
            delete_source: false,
            profile_id: None,
            image_options: None,
            pdf_profile_id: None,
            pdf_options: None,
            video_profile_id: None,
            video_options: None,
            ffmpeg_path: None,
        };

        let json = serde_json::to_string(&legacy).expect("Serialize error");
        let parsed: WatchFolderConfig = serde_json::from_str(&json).expect("Deserialize error");
        assert!(parsed.enabled);
        assert_eq!(parsed.watch_path, "C:\\LegacyWatch");
    }

    #[tokio::test]
    async fn test_wait_until_file_stable_detects_steady_and_stopped_files() {
        let unique_id = SystemTime::now()
            .duration_since(SystemTime::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let file = std::env::temp_dir().join(format!("filemint_watch_stable_{}.mp4", unique_id));
        std::fs::write(&file, b"video-data").unwrap();
        let meta = std::fs::metadata(&file).unwrap();
        let stop = AtomicBool::new(false);

        assert!(
            wait_until_file_stable(&file, meta.len(), meta.modified().ok(), false, &stop).await
        );

        stop.store(true, Ordering::SeqCst);
        assert!(
            !wait_until_file_stable(&file, meta.len(), meta.modified().ok(), true, &stop).await
        );

        let _ = std::fs::remove_file(&file);
    }
}
