use anyhow::{anyhow, Result};
use base64::engine::general_purpose::STANDARD as BASE64;
use base64::Engine;
use serde::{Deserialize, Serialize};
use std::io::{BufRead, BufReader};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

pub const VIDEO_EXTENSIONS: &[&str] = &["mp4", "mov", "mkv", "webm", "avi", "m4v"];

pub fn is_video_extension(ext: &str) -> bool {
    VIDEO_EXTENSIONS.contains(&ext.trim().to_ascii_lowercase().as_str())
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum VideoProfile {
    High,
    Balanced,
    Compact,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum VideoMaxResolution {
    Original,
    P1080,
    P720,
    P480,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, Default)]
#[serde(rename_all = "snake_case")]
pub enum VideoOutputFormat {
    #[default]
    Mp4H264,
    Mp4H265,
    WebmVp9,
    Mp4Av1,
}

impl VideoOutputFormat {
    pub fn extension(self) -> &'static str {
        match self {
            VideoOutputFormat::WebmVp9 => "webm",
            VideoOutputFormat::Mp4H264 | VideoOutputFormat::Mp4H265 | VideoOutputFormat::Mp4Av1 => {
                "mp4"
            }
        }
    }

    pub fn encoder_name(self) -> &'static str {
        match self {
            VideoOutputFormat::Mp4H264 => "libx264",
            VideoOutputFormat::Mp4H265 => "libx265",
            VideoOutputFormat::WebmVp9 => "libvpx-vp9",
            VideoOutputFormat::Mp4Av1 => "libsvtav1",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VideoCompressionOptions {
    #[serde(default)]
    pub output_format: VideoOutputFormat,
    pub profile: VideoProfile,
    pub max_resolution: VideoMaxResolution,
    pub strip_audio: bool,
    pub strip_metadata: bool,
}

impl Default for VideoCompressionOptions {
    fn default() -> Self {
        Self {
            output_format: VideoOutputFormat::Mp4H264,
            profile: VideoProfile::Balanced,
            max_resolution: VideoMaxResolution::Original,
            strip_audio: false,
            strip_metadata: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FfmpegStatus {
    pub available: bool,
    pub ffmpeg_path: Option<String>,
    pub ffprobe_path: Option<String>,
    pub version: Option<String>,
    pub source: Option<String>, // "custom" | "path" | "auto"
    #[serde(default)]
    pub encoders: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VideoInfo {
    pub path: String,
    pub duration_secs: f64,
    pub width: u32,
    pub height: u32,
    pub codec: String,
    pub fps: Option<f64>,
    pub has_audio: bool,
    pub file_size_bytes: u64,
    pub thumbnail_data_url: Option<String>,
}

fn configure_command(cmd: &mut Command) {
    #[cfg(windows)]
    {
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
    let _ = cmd;
}

const KNOWN_VIDEO_ENCODERS: &[&str] = &["libx264", "libx265", "libvpx-vp9", "libsvtav1"];

fn parse_available_encoders(stdout: &str) -> Vec<String> {
    let mut found = Vec::new();
    for line in stdout.lines() {
        let trimmed = line.trim();
        if !trimmed.starts_with('V') {
            continue;
        }
        if let Some(name) = trimmed.split_whitespace().nth(1) {
            if KNOWN_VIDEO_ENCODERS.contains(&name) && !found.iter().any(|e| e == name) {
                found.push(name.to_string());
            }
        }
    }
    found
}

fn probe_video_encoders(ffmpeg_path: &Path) -> Vec<String> {
    let mut cmd = Command::new(ffmpeg_path);
    configure_command(&mut cmd);
    let Ok(output) = cmd.arg("-hide_banner").arg("-encoders").output() else {
        return Vec::new();
    };
    if !output.status.success() {
        return Vec::new();
    }
    parse_available_encoders(&String::from_utf8_lossy(&output.stdout))
}

/// Derives `ffprobe` path adjacent to a resolved `ffmpeg` binary if it exists.
fn derive_ffprobe_from_ffmpeg(ffmpeg_path: &Path) -> Option<PathBuf> {
    let probe_name = if cfg!(windows) {
        "ffprobe.exe"
    } else {
        "ffprobe"
    };
    if let Some(parent) = ffmpeg_path.parent() {
        let candidate = parent.join(probe_name);
        if candidate.is_file() {
            return Some(candidate);
        }
    }
    None
}

fn collect_platform_ffmpeg_candidates() -> Vec<PathBuf> {
    let mut candidates = Vec::new();

    #[cfg(windows)]
    {
        if let Ok(local_app_data) = std::env::var("LOCALAPPDATA") {
            let base = PathBuf::from(&local_app_data);
            // WinGet symlink location
            candidates.push(
                base.join("Microsoft")
                    .join("WinGet")
                    .join("Links")
                    .join("ffmpeg.exe"),
            );
            // WinGet Packages directory scan (e.g. Gyan.FFmpeg_*)
            let pkg_dir = base.join("Microsoft").join("WinGet").join("Packages");
            if let Ok(entries) = std::fs::read_dir(&pkg_dir) {
                for entry in entries.flatten() {
                    let name = entry.file_name().to_string_lossy().to_ascii_lowercase();
                    if name.contains("ffmpeg") {
                        if let Ok(sub_entries) = std::fs::read_dir(entry.path()) {
                            for sub in sub_entries.flatten() {
                                let bin = sub.path().join("bin").join("ffmpeg.exe");
                                if bin.is_file() {
                                    candidates.push(bin);
                                }
                            }
                        }
                        let direct_bin = entry.path().join("bin").join("ffmpeg.exe");
                        if direct_bin.is_file() {
                            candidates.push(direct_bin);
                        }
                    }
                }
            }
        }
        if let Ok(user_profile) = std::env::var("USERPROFILE") {
            // Scoop shim
            candidates.push(
                PathBuf::from(user_profile)
                    .join("scoop")
                    .join("shims")
                    .join("ffmpeg.exe"),
            );
        }
        // Chocolatey & manual standard installs
        candidates.push(PathBuf::from(r"C:\ProgramData\chocolatey\bin\ffmpeg.exe"));
        candidates.push(PathBuf::from(r"C:\ffmpeg\bin\ffmpeg.exe"));
    }

    #[cfg(target_os = "macos")]
    {
        candidates.push(PathBuf::from("/opt/homebrew/bin/ffmpeg"));
        candidates.push(PathBuf::from("/usr/local/bin/ffmpeg"));
        candidates.push(PathBuf::from("/opt/local/bin/ffmpeg"));
    }

    #[cfg(target_os = "linux")]
    {
        candidates.push(PathBuf::from("/usr/bin/ffmpeg"));
        candidates.push(PathBuf::from("/usr/local/bin/ffmpeg"));
        candidates.push(PathBuf::from("/snap/bin/ffmpeg"));
    }

    candidates
}

fn read_ffmpeg_version(ffmpeg_bin: &Path) -> Option<String> {
    let mut cmd = Command::new(ffmpeg_bin);
    configure_command(&mut cmd);
    let output = cmd.arg("-version").output().ok()?;
    if !output.status.success() {
        return None;
    }
    let first_line = String::from_utf8_lossy(&output.stdout)
        .lines()
        .next()?
        .to_string();
    // Typical format: "ffmpeg version 7.1.1-essentials_build-www.gyan.dev Copyright..."
    let ver = first_line
        .split_whitespace()
        .nth(2)
        .map(|s| s.split('-').next().unwrap_or(s).to_string())
        .unwrap_or_else(|| first_line.clone());
    Some(ver)
}

pub fn resolve_ffmpeg_binaries(custom_path: Option<&str>) -> FfmpegStatus {
    // 1. User-configured manual path takes highest priority
    if let Some(raw) = custom_path.map(str::trim).filter(|s| !s.is_empty()) {
        let candidate = PathBuf::from(raw);
        if candidate.is_file() {
            if let Some(version) = read_ffmpeg_version(&candidate) {
                let ffprobe =
                    derive_ffprobe_from_ffmpeg(&candidate).map(|p| p.to_string_lossy().to_string());
                return FfmpegStatus {
                    available: true,
                    ffmpeg_path: Some(candidate.to_string_lossy().to_string()),
                    ffprobe_path: ffprobe,
                    version: Some(version),
                    source: Some("custom".to_string()),
                    encoders: probe_video_encoders(&candidate),
                };
            }
        }
    }

    // 2. Check system PATH
    let path_bin = if cfg!(windows) {
        "ffmpeg.exe"
    } else {
        "ffmpeg"
    };
    if let Some(version) = read_ffmpeg_version(Path::new(path_bin)) {
        let probe_bin = if cfg!(windows) {
            "ffprobe.exe"
        } else {
            "ffprobe"
        };
        let has_probe = {
            let mut cmd = Command::new(probe_bin);
            configure_command(&mut cmd);
            cmd.arg("-version")
                .output()
                .is_ok_and(|o| o.status.success())
        };
        return FfmpegStatus {
            available: true,
            ffmpeg_path: Some(path_bin.to_string()),
            ffprobe_path: if has_probe {
                Some(probe_bin.to_string())
            } else {
                None
            },
            version: Some(version),
            source: Some("path".to_string()),
            encoders: probe_video_encoders(Path::new(path_bin)),
        };
    }

    // 3. Fallback scan for WinGet / Scoop / Chocolatey / Homebrew / MacPorts / Snap
    for candidate in collect_platform_ffmpeg_candidates() {
        if candidate.is_file() {
            if let Some(version) = read_ffmpeg_version(&candidate) {
                let ffprobe =
                    derive_ffprobe_from_ffmpeg(&candidate).map(|p| p.to_string_lossy().to_string());
                return FfmpegStatus {
                    available: true,
                    ffmpeg_path: Some(candidate.to_string_lossy().to_string()),
                    ffprobe_path: ffprobe,
                    version: Some(version),
                    source: Some("auto".to_string()),
                    encoders: probe_video_encoders(&candidate),
                };
            }
        }
    }

    FfmpegStatus {
        available: false,
        ffmpeg_path: None,
        ffprobe_path: None,
        version: None,
        source: None,
        encoders: Vec::new(),
    }
}

fn parse_fps(raw: &str) -> Option<f64> {
    let trimmed = raw.trim();
    if let Some((num, den)) = trimmed.split_once('/') {
        let n: f64 = num.parse().ok()?;
        let d: f64 = den.parse().ok()?;
        if d > 0.0 && n > 0.0 {
            return Some(((n / d) * 100.0).round() / 100.0);
        }
        return None;
    }
    trimmed.parse::<f64>().ok().filter(|v| *v > 0.0)
}

/// Parses an `out_time_us=<microseconds>` line from FFmpeg `-progress pipe:1`.
pub fn parse_progress_time_us(line: &str) -> Option<u64> {
    let val = line.trim().strip_prefix("out_time_us=")?;
    val.parse::<u64>().ok()
}

/// Extracts a single JPEG thumbnail as a base64 data URL using FFmpeg.
fn extract_video_thumbnail_data_url(
    ffmpeg_bin: &str,
    input_path: &Path,
    duration_secs: f64,
) -> Option<String> {
    let seek_secs = if duration_secs > 2.0 {
        (duration_secs * 0.1).clamp(0.5, 5.0)
    } else {
        0.0
    };
    let mut cmd = Command::new(ffmpeg_bin);
    configure_command(&mut cmd);
    let output = cmd
        .arg("-hide_banner")
        .arg("-loglevel")
        .arg("error")
        .arg("-ss")
        .arg(format!("{:.2}", seek_secs))
        .arg("-i")
        .arg(input_path)
        .arg("-frames:v")
        .arg("1")
        .arg("-vf")
        .arg("scale='min(640,iw)':-2")
        .arg("-f")
        .arg("image2pipe")
        .arg("-vcodec")
        .arg("mjpeg")
        .arg("-q:v")
        .arg("5")
        .arg("pipe:1")
        .output()
        .ok()?;
    if !output.status.success() || output.stdout.is_empty() {
        return None;
    }
    Some(format!(
        "data:image/jpeg;base64,{}",
        BASE64.encode(&output.stdout)
    ))
}

pub fn get_video_info(input_path: &Path, custom_ffmpeg_path: Option<&str>) -> Result<VideoInfo> {
    let status = resolve_ffmpeg_binaries(custom_ffmpeg_path);
    let ffmpeg_bin = status.ffmpeg_path.as_deref().ok_or_else(|| {
        anyhow!("FFmpeg introuvable. Installez-le ou indiquez son chemin dans les Paramètres.")
    })?;

    let file_size_bytes = std::fs::metadata(input_path)?.len();
    let mut duration_secs = 0.0_f64;
    let mut width = 0_u32;
    let mut height = 0_u32;
    let mut codec = String::from("unknown");
    let mut fps = None;
    let mut has_audio = false;

    if let Some(ffprobe_bin) = status.ffprobe_path.as_deref() {
        let mut cmd = Command::new(ffprobe_bin);
        configure_command(&mut cmd);
        let output = cmd
            .arg("-v")
            .arg("error")
            .arg("-print_format")
            .arg("json")
            .arg("-show_format")
            .arg("-show_streams")
            .arg(input_path)
            .output()?;

        if output.status.success() {
            if let Ok(json) = serde_json::from_slice::<serde_json::Value>(&output.stdout) {
                if let Some(dur_str) = json
                    .get("format")
                    .and_then(|f| f.get("duration"))
                    .and_then(|d| d.as_str())
                {
                    duration_secs = dur_str.parse::<f64>().unwrap_or(0.0);
                }

                if let Some(streams) = json.get("streams").and_then(|s| s.as_array()) {
                    for s in streams {
                        let codec_type = s.get("codec_type").and_then(|c| c.as_str()).unwrap_or("");
                        if codec_type == "video" && width == 0 {
                            width = s.get("width").and_then(|v| v.as_u64()).unwrap_or(0) as u32;
                            height = s.get("height").and_then(|v| v.as_u64()).unwrap_or(0) as u32;
                            if let Some(name) = s.get("codec_name").and_then(|c| c.as_str()) {
                                codec = name.to_ascii_uppercase();
                            }
                            if let Some(rate) = s.get("avg_frame_rate").and_then(|r| r.as_str()) {
                                fps = parse_fps(rate);
                            }
                        } else if codec_type == "audio" {
                            has_audio = true;
                        }
                    }
                }
            }
        }
    }

    let thumbnail_data_url =
        extract_video_thumbnail_data_url(ffmpeg_bin, input_path, duration_secs);

    Ok(VideoInfo {
        path: input_path.to_string_lossy().to_string(),
        duration_secs,
        width,
        height,
        codec,
        fps,
        has_audio,
        file_size_bytes,
        thumbnail_data_url,
    })
}

/// Builds deterministic FFmpeg CLI arguments for all supported output formats
/// (MP4 H.264, MP4 H.265/HEVC, WebM VP9, MP4 AV1). When `source_size_and_duration`
/// is provided, adds a soft `-maxrate`/`-bufsize` ceiling derived from the source
/// bitrate so already-compressed clips do not bloat.
pub fn build_video_ffmpeg_args(
    input_path: &Path,
    output_path: &Path,
    options: &VideoCompressionOptions,
    source_size_and_duration: Option<(u64, f64)>,
) -> Vec<String> {
    let audio_kbps: u64 = match (options.output_format, options.profile) {
        (VideoOutputFormat::WebmVp9, VideoProfile::High) => 96,
        (VideoOutputFormat::WebmVp9, VideoProfile::Balanced) => 80,
        (VideoOutputFormat::WebmVp9, VideoProfile::Compact) => 64,
        (_, VideoProfile::High) => 128,
        (_, VideoProfile::Balanced) => 96,
        (_, VideoProfile::Compact) => 64,
    };
    let max_bitrate_factor: f64 = match options.profile {
        VideoProfile::High => 0.90,
        VideoProfile::Balanced => 0.70,
        VideoProfile::Compact => 0.45,
    };

    let mut args = vec![
        "-y".to_string(),
        "-hide_banner".to_string(),
        "-loglevel".to_string(),
        "error".to_string(),
        "-progress".to_string(),
        "pipe:1".to_string(),
        "-i".to_string(),
        input_path.to_string_lossy().to_string(),
    ];

    match options.output_format {
        VideoOutputFormat::Mp4H264 => {
            let (crf, preset) = match options.profile {
                VideoProfile::High => ("23", "medium"),
                VideoProfile::Balanced => ("26", "medium"),
                VideoProfile::Compact => ("30", "fast"),
            };
            args.extend([
                "-c:v".to_string(),
                "libx264".to_string(),
                "-preset".to_string(),
                preset.to_string(),
                "-crf".to_string(),
                crf.to_string(),
                "-pix_fmt".to_string(),
                "yuv420p".to_string(),
            ]);
        }
        VideoOutputFormat::Mp4H265 => {
            let (crf, preset) = match options.profile {
                VideoProfile::High => ("26", "medium"),
                VideoProfile::Balanced => ("29", "medium"),
                VideoProfile::Compact => ("33", "fast"),
            };
            args.extend([
                "-c:v".to_string(),
                "libx265".to_string(),
                "-preset".to_string(),
                preset.to_string(),
                "-crf".to_string(),
                crf.to_string(),
                "-tag:v".to_string(),
                "hvc1".to_string(),
                "-x265-params".to_string(),
                "log-level=error".to_string(),
                "-pix_fmt".to_string(),
                "yuv420p".to_string(),
            ]);
        }
        VideoOutputFormat::WebmVp9 => {
            let (crf, cpu_used) = match options.profile {
                VideoProfile::High => ("31", "2"),
                VideoProfile::Balanced => ("35", "3"),
                VideoProfile::Compact => ("40", "4"),
            };
            args.extend([
                "-c:v".to_string(),
                "libvpx-vp9".to_string(),
                "-b:v".to_string(),
                "0".to_string(),
                "-crf".to_string(),
                crf.to_string(),
                "-deadline".to_string(),
                "good".to_string(),
                "-cpu-used".to_string(),
                cpu_used.to_string(),
                "-row-mt".to_string(),
                "1".to_string(),
                "-pix_fmt".to_string(),
                "yuv420p".to_string(),
            ]);
        }
        VideoOutputFormat::Mp4Av1 => {
            let (crf, preset) = match options.profile {
                VideoProfile::High => ("30", "6"),
                VideoProfile::Balanced => ("34", "7"),
                VideoProfile::Compact => ("39", "8"),
            };
            args.extend([
                "-c:v".to_string(),
                "libsvtav1".to_string(),
                "-preset".to_string(),
                preset.to_string(),
                "-crf".to_string(),
                crf.to_string(),
                "-pix_fmt".to_string(),
                "yuv420p".to_string(),
            ]);
        }
    }

    if let Some((orig_bytes, duration_secs)) = source_size_and_duration {
        if orig_bytes > 0 && duration_secs > 0.5 {
            let source_total_kbps = ((orig_bytes as f64) * 8.0) / (duration_secs * 1000.0);
            let reserved_audio_kbps = if options.strip_audio {
                0.0
            } else {
                audio_kbps as f64
            };
            let target_total_kbps = source_total_kbps * max_bitrate_factor;
            let max_video_kbps =
                (target_total_kbps - reserved_audio_kbps).round().max(150.0) as u64;
            args.push("-maxrate".to_string());
            args.push(format!("{}k", max_video_kbps));
            args.push("-bufsize".to_string());
            args.push(format!("{}k", max_video_kbps * 2));
        }
    }

    // Never upscale; enforce even dimensions required by yuv420p codecs
    let max_height = match options.max_resolution {
        VideoMaxResolution::Original => None,
        VideoMaxResolution::P1080 => Some(1080),
        VideoMaxResolution::P720 => Some(720),
        VideoMaxResolution::P480 => Some(480),
    };
    if let Some(h) = max_height {
        args.push("-vf".to_string());
        args.push(format!(
            "scale='if(gt(ih,{h}),trunc(oh*a/2)*2,trunc(iw/2)*2)':'if(gt(ih,{h}),{h},trunc(ih/2)*2)'"
        ));
    } else {
        args.push("-vf".to_string());
        args.push("scale=trunc(iw/2)*2:trunc(ih/2)*2".to_string());
    }

    if options.strip_audio {
        args.push("-an".to_string());
    } else if matches!(options.output_format, VideoOutputFormat::WebmVp9) {
        args.push("-c:a".to_string());
        args.push("libopus".to_string());
        args.push("-b:a".to_string());
        args.push(format!("{}k", audio_kbps));
    } else {
        args.push("-c:a".to_string());
        args.push("aac".to_string());
        args.push("-b:a".to_string());
        args.push(format!("{}k", audio_kbps));
    }

    if options.strip_metadata {
        args.push("-map_metadata".to_string());
        args.push("-1".to_string());
    }

    match options.output_format {
        VideoOutputFormat::WebmVp9 => {
            args.push("-f".to_string());
            args.push("webm".to_string());
        }
        _ => {
            args.push("-movflags".to_string());
            args.push("+faststart".to_string());
            args.push("-f".to_string());
            args.push("mp4".to_string());
        }
    }
    args.push(output_path.to_string_lossy().to_string());
    args
}

/// Compresses a video into MP4 (H.264 + AAC) using the user's local FFmpeg binary.
/// Streams progress callbacks and kills FFmpeg cleanly if `cancel_flag` is set.
pub fn compress_video<F>(
    input_path: &Path,
    output_temp_path: &Path,
    options: &VideoCompressionOptions,
    custom_ffmpeg_path: Option<&str>,
    cancel_flag: &Arc<AtomicBool>,
    mut on_progress: F,
) -> Result<u64>
where
    F: FnMut(f32),
{
    let status = resolve_ffmpeg_binaries(custom_ffmpeg_path);
    let ffmpeg_bin = status.ffmpeg_path.ok_or_else(|| {
        anyhow!(
            "FFmpeg introuvable. Installez FFmpeg ou configurez son chemin dans les Paramètres."
        )
    })?;

    let orig_size = std::fs::metadata(input_path).map(|m| m.len()).unwrap_or(0);
    let info = get_video_info(input_path, custom_ffmpeg_path).ok();
    let duration_secs = info.as_ref().map(|i| i.duration_secs).unwrap_or(0.0);
    let duration_us = (duration_secs * 1_000_000.0) as u64;
    let source_meta = if orig_size > 0 && duration_secs > 0.5 {
        Some((orig_size, duration_secs))
    } else {
        None
    };

    let required_encoder = options.output_format.encoder_name();
    if !status.encoders.is_empty() && !status.encoders.iter().any(|e| e == required_encoder) {
        return Err(anyhow!(
            "Encodeur vidéo '{}' non disponible dans votre installation FFmpeg.",
            required_encoder
        ));
    }

    let args = build_video_ffmpeg_args(input_path, output_temp_path, options, source_meta);
    let mut cmd = Command::new(&ffmpeg_bin);
    configure_command(&mut cmd);
    let mut child = cmd
        .args(&args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| anyhow!("Impossible de lancer FFmpeg : {}", e))?;

    if let Some(stdout) = child.stdout.take() {
        let reader = BufReader::new(stdout);
        for line in reader.lines().map_while(Result::ok) {
            if cancel_flag.load(Ordering::Relaxed) {
                let _ = child.kill();
                let _ = child.wait();
                return Err(anyhow!("Traitement vidéo annulé"));
            }
            if duration_us > 0 {
                if let Some(us) = parse_progress_time_us(&line) {
                    let pct = ((us as f64) / (duration_us as f64)).clamp(0.0, 0.99) as f32;
                    on_progress(pct);
                }
            }
        }
    }

    let output = child.wait_with_output()?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(anyhow!(
            "Échec FFmpeg : {}",
            stderr.trim().lines().last().unwrap_or("erreur inconnue")
        ));
    }

    on_progress(1.0);
    let mut final_size = std::fs::metadata(output_temp_path)?.len();

    // Anti-bloat safety net: if no forced edit was requested (same resolution, keep audio & metadata)
    // and the source is already an MP4 smaller than our re-encoded output, keep the original bytes.
    let is_mp4_input = input_path
        .extension()
        .and_then(|e| e.to_str())
        .is_some_and(|e| e.eq_ignore_ascii_case("mp4"));
    let has_forced_edit = options.strip_audio
        || options.strip_metadata
        || !matches!(options.max_resolution, VideoMaxResolution::Original);
    if matches!(options.output_format, VideoOutputFormat::Mp4H264)
        && is_mp4_input
        && !has_forced_edit
        && orig_size > 0
        && final_size >= orig_size
    {
        std::fs::copy(input_path, output_temp_path)?;
        final_size = orig_size;
    }

    Ok(final_size)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_is_video_extension() {
        assert!(is_video_extension("mp4"));
        assert!(is_video_extension("MOV"));
        assert!(is_video_extension("mkv"));
        assert!(is_video_extension("webm"));
        assert!(!is_video_extension("jpg"));
        assert!(!is_video_extension("pdf"));
    }

    #[test]
    fn test_parse_progress_time_us_and_fps() {
        assert_eq!(
            parse_progress_time_us("out_time_us=1500000"),
            Some(1_500_000)
        );
        assert_eq!(parse_progress_time_us("progress=continue"), None);
        assert_eq!(parse_fps("30000/1001"), Some(29.97));
        assert_eq!(parse_fps("60/1"), Some(60.0));
        assert_eq!(parse_fps("0/0"), None);
    }

    #[test]
    fn test_parse_available_encoders() {
        let sample = "\
Encoders:
 V....D libx264              libx264 H.264 / AVC
 V....D libx265              libx265 H.265 / HEVC
 V....D libvpx-vp9           libvpx VP9
 A....D aac                  AAC (Advanced Audio Coding)
";
        let found = parse_available_encoders(sample);
        assert_eq!(found, vec!["libx264", "libx265", "libvpx-vp9"]);
    }

    #[test]
    fn test_build_video_ffmpeg_args_all_formats() {
        let input = Path::new("/tmp/clip.mov");
        let output_mp4 = Path::new("/tmp/clip.mp4");
        let output_webm = Path::new("/tmp/clip.webm");

        let compact_muted = build_video_ffmpeg_args(
            input,
            output_mp4,
            &VideoCompressionOptions {
                output_format: VideoOutputFormat::Mp4H264,
                profile: VideoProfile::Compact,
                max_resolution: VideoMaxResolution::P720,
                strip_audio: true,
                strip_metadata: true,
            },
            Some((40_000_000, 60.0)),
        );
        assert!(compact_muted.contains(&"libx264".to_string()));
        assert!(compact_muted.contains(&"30".to_string()));
        assert!(compact_muted.contains(&"-maxrate".to_string()));
        assert!(compact_muted.contains(&"-an".to_string()));
        assert!(compact_muted.contains(&"-map_metadata".to_string()));
        assert!(compact_muted.contains(&"+faststart".to_string()));
        assert!(compact_muted.iter().any(|a| a.contains("720")));

        let hevc = build_video_ffmpeg_args(
            input,
            output_mp4,
            &VideoCompressionOptions {
                output_format: VideoOutputFormat::Mp4H265,
                profile: VideoProfile::High,
                max_resolution: VideoMaxResolution::Original,
                strip_audio: false,
                strip_metadata: false,
            },
            None,
        );
        assert!(hevc.contains(&"libx265".to_string()));
        assert!(hevc.contains(&"hvc1".to_string()));
        assert!(hevc.contains(&"aac".to_string()));
        assert!(!hevc.contains(&"-an".to_string()));

        let vp9 = build_video_ffmpeg_args(
            input,
            output_webm,
            &VideoCompressionOptions {
                output_format: VideoOutputFormat::WebmVp9,
                profile: VideoProfile::Balanced,
                max_resolution: VideoMaxResolution::P1080,
                strip_audio: false,
                strip_metadata: true,
            },
            Some((20_000_000, 30.0)),
        );
        assert!(vp9.contains(&"libvpx-vp9".to_string()));
        assert!(vp9.contains(&"libopus".to_string()));
        assert!(vp9.contains(&"webm".to_string()));
        assert!(vp9.contains(&"-row-mt".to_string()));
        assert!(!vp9.contains(&"+faststart".to_string()));

        let av1 = build_video_ffmpeg_args(
            input,
            output_mp4,
            &VideoCompressionOptions {
                output_format: VideoOutputFormat::Mp4Av1,
                profile: VideoProfile::Compact,
                max_resolution: VideoMaxResolution::Original,
                strip_audio: true,
                strip_metadata: true,
            },
            None,
        );
        assert!(av1.contains(&"libsvtav1".to_string()));
        assert!(av1.contains(&"39".to_string()));
        assert!(av1.contains(&"-an".to_string()));
    }
}
