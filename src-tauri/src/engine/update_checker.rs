use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::time::Duration;
use tauri::{AppHandle, Emitter};
use tokio::fs::File;
use tokio::io::AsyncWriteExt;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateInfo {
    pub has_update: bool,
    pub latest_version: String,
    pub release_notes_url: String,
    pub download_url: Option<String>,
    pub asset_name: Option<String>,
    pub asset_size: Option<u64>,
    #[serde(default)]
    pub sha256: Option<String>,
    pub is_downloaded: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PendingUpdate {
    pub version: String,
    pub installer_path: String,
    #[serde(default)]
    pub sha256: Option<String>,
}

#[derive(Deserialize)]
struct GitHubAsset {
    name: String,
    browser_download_url: String,
    size: u64,
}

#[derive(Deserialize)]
struct GitHubRelease {
    tag_name: String,
    html_url: String,
    #[serde(default)]
    assets: Vec<GitHubAsset>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateProgressPayload {
    pub downloaded_bytes: u64,
    pub total_bytes: u64,
    pub percent: u32,
}

pub fn get_update_dir() -> PathBuf {
    let dir = dirs::data_local_dir()
        .map(|d| d.join("FileMint").join("Updates"))
        .unwrap_or_else(|| std::env::temp_dir().join("FileMint-Updates"));
    std::fs::create_dir_all(&dir).ok();
    dir
}

pub fn get_pending_update_file() -> PathBuf {
    get_update_dir().join("pending_update.json")
}

pub fn read_pending_update() -> Option<PendingUpdate> {
    let path = get_pending_update_file();
    if path.exists() {
        if let Ok(content) = std::fs::read_to_string(&path) {
            if let Ok(pending) = serde_json::from_str::<PendingUpdate>(&content) {
                if Path::new(&pending.installer_path).exists() {
                    return Some(pending);
                }
            }
        }
    }
    None
}

pub fn save_pending_update(version: &str, installer_path: &Path, sha256: Option<&str>) {
    let pending = PendingUpdate {
        version: version.to_string(),
        installer_path: installer_path.to_string_lossy().to_string(),
        sha256: sha256.map(|s| s.to_ascii_lowercase()),
    };
    if let Ok(json) = serde_json::to_string(&pending) {
        let _ = std::fs::write(get_pending_update_file(), json);
    }
}

pub fn is_valid_sha256_hex(s: &str) -> bool {
    s.len() == 64 && s.bytes().all(|b| b.is_ascii_hexdigit())
}

/// Parses standard `sha256sum` output (`<hash>  <filename>` or `<hash> *<filename>`)
/// and returns the lowercased SHA-256 hex digest matching `asset_name`.
pub fn parse_checksum_for_asset(checksums_text: &str, asset_name: &str) -> Option<String> {
    let target = Path::new(asset_name)
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or(asset_name);

    for raw_line in checksums_text.lines() {
        let line = raw_line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        let mut parts = line.splitn(2, char::is_whitespace);
        let hash = parts.next()?.trim();
        let file_part = parts.next()?.trim().trim_start_matches('*');
        let normalized_file = file_part.trim_start_matches("./").trim_start_matches(".\\");
        let file_base = Path::new(normalized_file)
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or(normalized_file);

        if is_valid_sha256_hex(hash) && (normalized_file == target || file_base == target) {
            return Some(hash.to_ascii_lowercase());
        }
    }
    None
}

fn bytes_to_hex(bytes: &[u8]) -> String {
    use std::fmt::Write;
    let mut out = String::with_capacity(bytes.len() * 2);
    for b in bytes {
        let _ = write!(&mut out, "{:02x}", b);
    }
    out
}

pub fn compute_file_sha256(path: &Path) -> Result<String, String> {
    let mut file =
        std::fs::File::open(path).map_err(|e| format!("Impossible d'ouvrir le fichier : {}", e))?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 65536];
    loop {
        let n = file
            .read(&mut buf)
            .map_err(|e| format!("Erreur de lecture lors du calcul SHA-256 : {}", e))?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(bytes_to_hex(&hasher.finalize()))
}

fn verify_file_sha256(path: &Path, expected_sha256: &str) -> Result<(), String> {
    let expected = expected_sha256.trim().to_ascii_lowercase();
    if !is_valid_sha256_hex(&expected) {
        return Err("Empreinte SHA-256 attendue invalide.".to_string());
    }
    let actual = compute_file_sha256(path)?;
    if actual != expected {
        return Err(format!(
            "Vérification d'intégrité SHA-256 échouée (attendu: {}..., reçu: {}...).",
            &expected[..12],
            &actual[..12]
        ));
    }
    Ok(())
}

pub fn clear_pending_update() {
    let _ = std::fs::remove_file(get_pending_update_file());
}

pub fn is_update_downloaded(version: &str) -> bool {
    if let Some(pending) = read_pending_update() {
        if pending.version == version {
            return true;
        }
    }
    false
}

pub async fn check_for_updates(current_version: &str) -> Option<UpdateInfo> {
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(3))
        .user_agent("FileMint-Update-Check/1.0")
        .build()
        .ok()?;

    let response = client
        .get("https://api.github.com/repos/duboiss/FileMint/releases/latest")
        .send()
        .await
        .ok()?;

    if !response.status().is_success() {
        return None;
    }

    let release: GitHubRelease = response.json().await.ok()?;
    let latest_tag = release.tag_name.trim_start_matches('v');

    let has_update = is_newer_version(latest_tag, current_version);
    let is_downloaded = has_update && is_update_downloaded(latest_tag);

    let target_asset = release.assets.iter().find(|a| {
        #[cfg(target_os = "windows")]
        {
            a.name.ends_with("-setup.exe") || a.name.ends_with(".exe")
        }
        #[cfg(target_os = "macos")]
        {
            a.name.ends_with(".dmg") || a.name.ends_with(".tar.gz")
        }
        #[cfg(target_os = "linux")]
        {
            a.name.ends_with(".AppImage") || a.name.ends_with(".deb")
        }
        #[cfg(not(any(target_os = "windows", target_os = "macos", target_os = "linux")))]
        {
            false
        }
    });

    let sha256 = if let Some(asset) = target_asset {
        let checksum_asset = release.assets.iter().find(|a| {
            matches!(
                a.name.to_ascii_lowercase().as_str(),
                "checksums.txt" | "sha256sums.txt" | "sha256sums"
            )
        });
        if let Some(cs) = checksum_asset {
            if cs
                .browser_download_url
                .starts_with("https://github.com/duboiss/FileMint/releases/")
            {
                if let Ok(cs_res) = client.get(&cs.browser_download_url).send().await {
                    if cs_res.status().is_success() {
                        if let Ok(cs_text) = cs_res.text().await {
                            parse_checksum_for_asset(&cs_text, &asset.name)
                        } else {
                            None
                        }
                    } else {
                        None
                    }
                } else {
                    None
                }
            } else {
                None
            }
        } else {
            None
        }
    } else {
        None
    };

    Some(UpdateInfo {
        has_update,
        latest_version: latest_tag.to_string(),
        release_notes_url: release.html_url,
        download_url: target_asset.map(|a| a.browser_download_url.clone()),
        asset_name: target_asset.map(|a| a.name.clone()),
        asset_size: target_asset.map(|a| a.size),
        sha256,
        is_downloaded,
    })
}

pub async fn download_update(
    app: &AppHandle,
    download_url: &str,
    asset_name: &str,
    version: &str,
    expected_sha256: Option<&str>,
) -> Result<(), String> {
    // [SEC-03] Validate download URL strictly
    if !download_url.starts_with("https://github.com/duboiss/FileMint/releases/") {
        return Err(
            "URL de téléchargement non autorisée (doit provenir des releases officielles FileMint)"
                .to_string(),
        );
    }

    // [SEC-01] Path traversal sanitization
    let file_name = Path::new(asset_name)
        .file_name()
        .and_then(|n| n.to_str())
        .ok_or_else(|| "Nom de fichier d'installation invalide".to_string())?;

    if file_name.contains('/') || file_name.contains('\\') || file_name.contains("..") {
        return Err("Nom de fichier d'installation suspect".to_string());
    }

    let client = reqwest::Client::builder()
        .user_agent("FileMint-Update-Downloader/1.0")
        .build()
        .map_err(|e| format!("Erreur client HTTP : {}", e))?;

    let mut response = client
        .get(download_url)
        .send()
        .await
        .map_err(|e| format!("Erreur lors de la requête de téléchargement : {}", e))?;

    if !response.status().is_success() {
        return Err(format!(
            "Échec du téléchargement, code HTTP : {}",
            response.status()
        ));
    }

    let total_bytes = response.content_length().unwrap_or(0);
    let mut downloaded_bytes: u64 = 0;
    let mut hasher = Sha256::new();

    let update_dir = get_update_dir();
    let installer_path = update_dir.join(file_name);

    if !installer_path.starts_with(&update_dir) {
        return Err("Chemin d'installation hors du dossier de mises à jour".to_string());
    }

    if installer_path.exists() {
        let _ = std::fs::remove_file(&installer_path);
    }

    {
        let mut file = File::create(&installer_path)
            .await
            .map_err(|e| format!("Impossible de créer le fichier d'installation : {}", e))?;

        while let Some(chunk) = response
            .chunk()
            .await
            .map_err(|e| format!("Erreur lors de la réception des données : {}", e))?
        {
            hasher.update(&chunk);
            file.write_all(&chunk)
                .await
                .map_err(|e| format!("Erreur lors de l'écriture du fichier : {}", e))?;

            downloaded_bytes += chunk.len() as u64;

            let percent = if total_bytes > 0 {
                ((downloaded_bytes as f64 / total_bytes as f64) * 100.0).min(100.0) as u32
            } else {
                0
            };

            let _ = app.emit(
                "filemint://update-download-progress",
                UpdateProgressPayload {
                    downloaded_bytes,
                    total_bytes,
                    percent,
                },
            );
        }

        file.flush()
            .await
            .map_err(|e| format!("Erreur lors de la finalisation du fichier : {}", e))?;

        // CRITICAL: Drop file explicitly to release Windows write lock (avoids os error 32)
        drop(file);
    }

    let actual_sha256 = bytes_to_hex(&hasher.finalize());
    if let Some(expected_raw) = expected_sha256 {
        let expected = expected_raw.trim().to_ascii_lowercase();
        if !expected.is_empty() && (!is_valid_sha256_hex(&expected) || actual_sha256 != expected) {
            let _ = std::fs::remove_file(&installer_path);
            clear_pending_update();
            return Err(format!(
                "Vérification d'intégrité SHA-256 échouée : le fichier téléchargé a été supprimé (reçu: {}...).",
                &actual_sha256[..12]
            ));
        }
    }

    save_pending_update(version, &installer_path, Some(&actual_sha256));

    let _ = app.emit(
        "filemint://update-download-progress",
        UpdateProgressPayload {
            downloaded_bytes,
            total_bytes,
            percent: 100,
        },
    );

    Ok(())
}

/// Finds the enclosing `.app` bundle directory from an executable path (e.g.
/// `/Applications/FileMint.app/Contents/MacOS/filemint` -> `/Applications/FileMint.app`).
#[cfg(any(target_os = "macos", test))]
fn find_macos_app_bundle(exe_path: &Path) -> Option<PathBuf> {
    let mut current = exe_path.parent();
    while let Some(dir) = current {
        if dir.extension().and_then(|e| e.to_str()) == Some("app") {
            return Some(dir.to_path_buf());
        }
        current = dir.parent();
    }
    None
}

#[cfg(target_os = "macos")]
fn is_dir_writable(dir: &Path) -> bool {
    let probe = dir.join(format!(".filemint_write_test_{}", std::process::id()));
    match std::fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&probe)
    {
        Ok(_) => {
            let _ = std::fs::remove_file(&probe);
            true
        }
        Err(_) => false,
    }
}

pub fn launch_installer_detached(installer_path: &Path) -> Result<(), String> {
    let update_dir = get_update_dir();
    if !installer_path.starts_with(&update_dir) {
        return Err("Chemin de l'installeur non sécurisé".to_string());
    }

    if !installer_path.exists() {
        return Err("Le fichier d'installation n'existe pas sur le disque.".to_string());
    }

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        // Do not combine DETACHED_PROCESS with CREATE_NO_WINDOW (Win32 ignores CREATE_NO_WINDOW).
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        const CREATE_NEW_PROCESS_GROUP: u32 = 0x00000200;

        let ext = installer_path
            .extension()
            .and_then(|e| e.to_str())
            .unwrap_or("")
            .to_lowercase();

        let current_exe = std::env::current_exe().map_err(|e| {
            format!(
                "Impossible de déterminer le chemin de l'application : {}",
                e
            )
        })?;
        let pid = std::process::id().to_string();
        let log_path = update_dir.join("update.log");

        // Pass paths via environment variables to avoid any PowerShell quoting/escaping issues
        // (spaces, quotes, accented characters, etc.).
        let ps_script = r#"
$ErrorActionPreference = 'Continue'
$pidToWait = [int]$env:FILEMINT_UPD_PID
$installer = $env:FILEMINT_UPD_INSTALLER
$exePath   = $env:FILEMINT_UPD_EXE
$ext       = $env:FILEMINT_UPD_EXT
$logPath   = $env:FILEMINT_UPD_LOG

function Log($msg) {
  try {
    Add-Content -Path $logPath -Value ("[{0}] {1}" -f (Get-Date -Format 'o'), $msg) -Encoding UTF8
  } catch {}
}

Log "Updater helper started (waiting for PID $pidToWait)"
try {
  Wait-Process -Id $pidToWait -Timeout 30 -ErrorAction SilentlyContinue
} catch {}
Start-Sleep -Milliseconds 400

Log "Launching installer: $installer ($ext)"
try {
  if ($ext -eq 'msi') {
    Start-Process -FilePath 'msiexec.exe' -ArgumentList @('/i', $installer, '/passive', '/norestart') -Wait
  } else {
    Start-Process -FilePath $installer -ArgumentList @('/S') -Wait
  }
  Log "Installer exited."
} catch {
  Log "Installer error: $($_.Exception.Message)"
  exit 1
}

Start-Sleep -Milliseconds 500
try {
  if (Test-Path -LiteralPath $installer) {
    Remove-Item -LiteralPath $installer -Force -ErrorAction SilentlyContinue
  }
} catch {}

if (Test-Path -LiteralPath $exePath) {
  Log "Relaunching $exePath"
  try {
    Start-Process -FilePath $exePath -WorkingDirectory (Split-Path -Parent $exePath)
    Log "Relaunch command issued."
  } catch {
    Log "Relaunch error: $($_.Exception.Message)"
  }
} else {
  Log "ERROR: executable not found at $exePath"
}
"#;

        let mut cmd = std::process::Command::new("powershell.exe");
        cmd.creation_flags(CREATE_NO_WINDOW | CREATE_NEW_PROCESS_GROUP)
            .args([
                "-NoProfile",
                "-WindowStyle",
                "Hidden",
                "-Command",
                ps_script,
            ])
            .env("FILEMINT_UPD_PID", &pid)
            .env("FILEMINT_UPD_INSTALLER", installer_path)
            .env("FILEMINT_UPD_EXE", &current_exe)
            .env("FILEMINT_UPD_EXT", &ext)
            .env("FILEMINT_UPD_LOG", &log_path)
            .stdin(std::process::Stdio::null())
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null());

        cmd.spawn()
            .map_err(|e| format!("Impossible de lancer l'assistant de mise à jour : {}", e))?;
        Ok(())
    }

    #[cfg(target_os = "macos")]
    {
        let is_dmg = installer_path
            .extension()
            .and_then(|e| e.to_str())
            .map(|e| e.eq_ignore_ascii_case("dmg"))
            .unwrap_or(false);

        if is_dmg {
            if let Ok(exe_path) = std::env::current_exe() {
                if let Some(app_bundle) = find_macos_app_bundle(&exe_path) {
                    if let Some(parent_dir) = app_bundle.parent() {
                        if is_dir_writable(parent_dir) {
                            let pid = std::process::id().to_string();
                            let log_path = update_dir.join("update.log");
                            // Positional args ($1=pid, $2=dmg, $3=target .app, $4=log) avoid shell escaping issues
                            let script = r#"
PID="$1"
DMG="$2"
DEST="$3"
LOG="$4"
BACKUP="${DEST}.bak"
STAGING="${DEST}.new"
MNT="$(mktemp -d /tmp/filemint-update.XXXXXX)" || { open "$DMG"; exit 1; }

log() {
  printf '[%s] %s\n' "$(date '+%Y-%m-%dT%H:%M:%S')" "$1" >> "$LOG" 2>/dev/null || true
}

cleanup() {
  hdiutil detach "$MNT" -quiet >/dev/null 2>&1 || hdiutil detach "$MNT" -force -quiet >/dev/null 2>&1 || true
  rmdir "$MNT" >/dev/null 2>&1 || true
}
trap cleanup EXIT

log "Updater helper started (waiting for PID $PID)"

# Wait up to 30s until the running FileMint process exits completely
WAITED=0
while kill -0 "$PID" 2>/dev/null && [ "$WAITED" -lt 150 ]; do
  sleep 0.2
  WAITED=$((WAITED + 1))
done
sleep 0.5

# Mount the DMG silently without Finder window
log "Mounting DMG: $DMG"
if ! hdiutil attach -nobrowse -readonly -mountpoint "$MNT" "$DMG" >> "$LOG" 2>&1; then
  log "ERROR: hdiutil attach failed, falling back to open DMG"
  open "$DMG"
  exit 1
fi

SRC="$(find "$MNT" -maxdepth 2 -name "*.app" -type d | head -n 1)"
if [ -z "$SRC" ]; then
  log "ERROR: no .app bundle found inside DMG"
  open "$DMG"
  exit 1
fi

log "Copying $SRC to staging $STAGING"
rm -rf "$STAGING" "$BACKUP"
if ! ditto "$SRC" "$STAGING" >> "$LOG" 2>&1; then
  log "ERROR: ditto failed"
  rm -rf "$STAGING"
  open "$DMG"
  exit 1
fi

# Atomic-like swap with backup rollback on failure
if mv "$DEST" "$BACKUP" && mv "$STAGING" "$DEST"; then
  log "Swapped app bundle successfully"
  rm -rf "$BACKUP"
  xattr -cr "$DEST" >/dev/null 2>&1 || true
  touch "$DEST" >/dev/null 2>&1 || true
  rm -f "$DMG" >/dev/null 2>&1 || true
  sleep 0.5

  # Detach DMG before relaunching so LaunchServices sees a clean state
  hdiutil detach "$MNT" -quiet >/dev/null 2>&1 || hdiutil detach "$MNT" -force -quiet >/dev/null 2>&1 || true

  log "Relaunching $DEST"
  if /usr/bin/open "$DEST" >> "$LOG" 2>&1; then
    log "Relaunched via open"
    exit 0
  elif /usr/bin/open -n "$DEST" >> "$LOG" 2>&1; then
    log "Relaunched via open -n"
    exit 0
  else
    BIN="$(find "$DEST/Contents/MacOS" -maxdepth 1 -type f -perm +111 | head -n 1)"
    if [ -n "$BIN" ]; then
      log "Fallback relaunch via direct binary: $BIN"
      nohup "$BIN" >/dev/null 2>&1 &
      exit 0
    fi
    log "ERROR: all relaunch methods failed"
    exit 1
  fi
else
  log "ERROR: bundle swap failed, rolling back"
  if [ -d "$BACKUP" ] && [ ! -d "$DEST" ]; then
    mv "$BACKUP" "$DEST" >/dev/null 2>&1 || true
  fi
  rm -rf "$STAGING" >/dev/null 2>&1 || true
  open "$DMG"
  exit 1
fi
"#;

                            // Use nohup so the updater survives parent exit/SIGHUP cleanly
                            if std::process::Command::new("/usr/bin/nohup")
                                .arg("/bin/sh")
                                .arg("-c")
                                .arg(script)
                                .arg("--")
                                .arg(&pid)
                                .arg(installer_path)
                                .arg(&app_bundle)
                                .arg(&log_path)
                                .stdin(std::process::Stdio::null())
                                .stdout(std::process::Stdio::null())
                                .stderr(std::process::Stdio::null())
                                .spawn()
                                .is_ok()
                            {
                                return Ok(());
                            }
                        }
                    }
                }
            }
        }

        // Fallback: open DMG normally if auto-replace isn't applicable (e.g. non-writable /Applications)
        std::process::Command::new("open")
            .arg(installer_path)
            .spawn()
            .map_err(|e| format!("Impossible d'ouvrir l'image disque : {}", e))?;
        Ok(())
    }

    #[cfg(target_os = "linux")]
    {
        use std::os::unix::fs::PermissionsExt;
        if let Ok(metadata) = std::fs::metadata(installer_path) {
            let mut perms = metadata.permissions();
            perms.set_mode(0o755);
            let _ = std::fs::set_permissions(installer_path, perms);
        }

        std::process::Command::new(installer_path)
            .spawn()
            .map_err(|e| format!("Impossible de lancer la nouvelle version : {}", e))?;
        Ok(())
    }

    #[cfg(not(any(target_os = "windows", target_os = "macos", target_os = "linux")))]
    {
        Err("Plateforme non supportée pour l'auto-mise à jour".to_string())
    }
}

pub fn install_update_and_restart(app: &AppHandle) -> Result<(), String> {
    let pending = read_pending_update()
        .ok_or_else(|| "Aucune mise à jour téléchargée trouvée.".to_string())?;

    let installer_path = PathBuf::from(&pending.installer_path);
    if !installer_path.exists() {
        clear_pending_update();
        return Err("Le fichier d'installation est introuvable.".to_string());
    }

    if let Some(ref expected) = pending.sha256 {
        if let Err(err) = verify_file_sha256(&installer_path, expected) {
            clear_pending_update();
            let _ = std::fs::remove_file(&installer_path);
            return Err(err);
        }
    }

    clear_pending_update();

    launch_installer_detached(&installer_path)?;

    std::thread::sleep(Duration::from_millis(200));
    app.exit(0);
    Ok(())
}

pub fn apply_pending_update_on_startup() -> bool {
    let current_version = env!("CARGO_PKG_VERSION");
    if let Some(pending) = read_pending_update() {
        if is_newer_version(&pending.version, current_version) {
            let installer_path = PathBuf::from(&pending.installer_path);
            let update_dir = get_update_dir();
            if installer_path.starts_with(&update_dir) && installer_path.exists() {
                if let Some(ref expected) = pending.sha256 {
                    if verify_file_sha256(&installer_path, expected).is_err() {
                        clear_pending_update();
                        let _ = std::fs::remove_file(&installer_path);
                        return false;
                    }
                }
                clear_pending_update();
                if launch_installer_detached(&installer_path).is_ok() {
                    return true;
                }
            } else {
                clear_pending_update();
            }
        } else {
            clear_pending_update();
            let _ = std::fs::remove_file(&pending.installer_path);
        }
    }
    false
}

pub async fn download_and_install(
    app: &AppHandle,
    download_url: &str,
    asset_name: &str,
    version: &str,
    expected_sha256: Option<&str>,
) -> Result<(), String> {
    let ver = if !version.trim().is_empty() {
        version.trim()
    } else {
        asset_name
            .split('_')
            .nth(1)
            .unwrap_or("")
            .split('-')
            .next()
            .unwrap_or("")
    };
    download_update(app, download_url, asset_name, ver, expected_sha256).await?;
    install_update_and_restart(app)
}

pub fn is_newer_version(latest: &str, current: &str) -> bool {
    let parse_v = |s: &str| -> Option<semver::Version> {
        let trimmed = s.trim().trim_start_matches('v');
        semver::Version::parse(trimmed).ok()
    };

    match (parse_v(latest), parse_v(current)) {
        (Some(l), Some(c)) => l > c,
        _ => {
            let clean = |s: &str| -> Vec<u32> {
                let base = s
                    .trim()
                    .trim_start_matches('v')
                    .split('-')
                    .next()
                    .unwrap_or(s);
                base.split('.')
                    .filter_map(|p| p.parse::<u32>().ok())
                    .collect()
            };

            let latest_parts = clean(latest);
            let current_parts = clean(current);

            latest_parts > current_parts
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_is_newer_version() {
        assert!(is_newer_version("1.7.1", "1.7.0"));
        assert!(is_newer_version("1.8.0", "1.7.9"));
        assert!(is_newer_version("1.8.0-beta.1", "1.7.9"));
        assert!(is_newer_version("2.0.0", "1.9.9"));
        assert!(!is_newer_version("1.7.0", "1.7.0"));
        assert!(!is_newer_version("1.6.9", "1.7.0"));
        assert!(!is_newer_version("1.7.0-beta.1", "1.7.0"));
    }

    #[test]
    fn test_find_macos_app_bundle() {
        let exe = Path::new("/Applications/FileMint.app/Contents/MacOS/filemint");
        assert_eq!(
            find_macos_app_bundle(exe),
            Some(PathBuf::from("/Applications/FileMint.app"))
        );

        let user_exe = Path::new("/Users/alice/Applications/FileMint.app/Contents/MacOS/filemint");
        assert_eq!(
            find_macos_app_bundle(user_exe),
            Some(PathBuf::from("/Users/alice/Applications/FileMint.app"))
        );

        let dev_exe = Path::new("/Users/alice/projects/filemint/target/debug/filemint");
        assert_eq!(find_macos_app_bundle(dev_exe), None);
    }

    #[test]
    fn test_parse_checksum_for_asset() {
        let valid_hash = "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824";
        let valid_hash_upper = "E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855";
        let text = format!(
            "# SHA256 checksums\n\
             {}  FileMint_1.7.62_x64-setup.exe\n\
             {} *./FileMint_1.7.62_aarch64.dmg\n\
             not_a_hash  FileMint_bad.AppImage\n",
            valid_hash, valid_hash_upper
        );

        assert_eq!(
            parse_checksum_for_asset(&text, "FileMint_1.7.62_x64-setup.exe"),
            Some(valid_hash.to_string())
        );
        assert_eq!(
            parse_checksum_for_asset(&text, "FileMint_1.7.62_aarch64.dmg"),
            Some(valid_hash_upper.to_ascii_lowercase())
        );
        assert_eq!(
            parse_checksum_for_asset(&text, "FileMint_bad.AppImage"),
            None
        );
        assert_eq!(parse_checksum_for_asset(&text, "missing.exe"), None);
    }

    #[test]
    fn test_compute_and_verify_file_sha256() {
        let path = std::env::temp_dir().join(format!(
            "filemint_sha256_test_{}",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0)
        ));
        std::fs::write(&path, b"hello").unwrap();

        let expected = "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824";
        assert_eq!(compute_file_sha256(&path).unwrap(), expected);
        assert!(verify_file_sha256(&path, expected).is_ok());
        assert!(verify_file_sha256(
            &path,
            "0000000000000000000000000000000000000000000000000000000000000000"
        )
        .is_err());

        let _ = std::fs::remove_file(&path);
    }
}
