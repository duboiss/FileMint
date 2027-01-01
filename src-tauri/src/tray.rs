use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, Rect, State, WebviewUrl, WebviewWindow,
    WebviewWindowBuilder, WindowEvent,
};

use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};

use crate::engine::config_manager;

pub const TRAY_ID: &str = "main-tray";
pub const TRAY_WINDOW_LABEL: &str = "tray";
pub const DEFAULT_TRAY_SHORTCUT: &str = "CommandOrControl+Alt+M";
pub const POPOVER_WIDTH: f64 = 340.0;
pub const POPOVER_HEIGHT: f64 = 300.0;
const BLUR_GRACE_MS: u64 = 180;

pub struct TrayRuntimeState {
    pub enabled: AtomicBool,
    pub minimize_on_close: AtomicBool,
    pub dialog_open: AtomicBool,
    pub opened_at_ms: AtomicU64,
}

impl TrayRuntimeState {
    pub fn from_config(cfg: &config_manager::AppConfig) -> Self {
        Self {
            enabled: AtomicBool::new(cfg.tray_enabled.unwrap_or(true)),
            minimize_on_close: AtomicBool::new(cfg.minimize_to_tray_on_close.unwrap_or(false)),
            dialog_open: AtomicBool::new(false),
            opened_at_ms: AtomicU64::new(0),
        }
    }
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

pub fn localized_menu_labels(lang: Option<&str>) -> (&'static str, &'static str, &'static str) {
    match lang.unwrap_or("en") {
        "fr" => ("Ouvrir FileMint", "Lot express", "Quitter"),
        "es" => ("Abrir FileMint", "Lote exprés", "Salir"),
        "de" => ("FileMint öffnen", "Express-Stapel", "Beenden"),
        _ => ("Open FileMint", "Express Batch", "Quit"),
    }
}

fn build_tray_menu(app: &AppHandle, lang: Option<&str>) -> tauri::Result<Menu<tauri::Wry>> {
    let (open_label, express_label, quit_label) = localized_menu_labels(lang);
    let open_item = MenuItem::with_id(app, "open_main", open_label, true, None::<&str>)?;
    let express_item = MenuItem::with_id(app, "open_express", express_label, true, None::<&str>)?;
    let sep = PredefinedMenuItem::separator(app)?;
    let quit_item = MenuItem::with_id(app, "quit", quit_label, true, None::<&str>)?;
    Menu::with_items(app, &[&open_item, &express_item, &sep, &quit_item])
}

#[derive(Debug, Clone, Copy)]
pub struct PixelRect {
    pub x: i32,
    pub y: i32,
    pub w: i32,
    pub h: i32,
}

/// Computes a clamped top-left physical coordinate for the tray popover across OSes.
/// Falls back cleanly to top-right (macOS/Linux) or bottom-right (Windows) when `tray_rect`
/// is missing or empty (e.g. under Wayland compositors).
pub fn compute_popover_position(
    os: &str,
    work: PixelRect,
    popover_size: (i32, i32),
    tray_rect: Option<PixelRect>,
    margin: i32,
) -> (i32, i32) {
    let (pop_w, pop_h) = popover_size;
    let min_x = work.x + margin;
    let max_x = (work.x + work.w - pop_w - margin).max(min_x);
    let min_y = work.y + margin;
    let max_y = (work.y + work.h - pop_h - margin).max(min_y);

    let (raw_x, raw_y) = match tray_rect {
        Some(tr) if tr.w > 0 && tr.h > 0 => {
            let cx = tr.x + tr.w / 2 - pop_w / 2;
            let place_above = os == "windows" || (os != "macos" && tr.y > work.y + work.h / 2);
            let y = if place_above {
                tr.y - pop_h - margin
            } else {
                tr.y + tr.h + margin
            };
            (cx, y)
        }
        _ => {
            let x = max_x;
            let y = if os == "windows" { max_y } else { min_y };
            (x, y)
        }
    };

    (raw_x.clamp(min_x, max_x), raw_y.clamp(min_y, max_y))
}

fn reveal_main(app: &AppHandle, open_quick_drop: bool) {
    if let Some(tray_win) = app.get_webview_window(TRAY_WINDOW_LABEL) {
        let _ = tray_win.hide();
    }
    if let Some(main_win) = app.get_webview_window("main") {
        let _ = main_win.show();
        let _ = main_win.unminimize();
        let _ = main_win.set_focus();
        if open_quick_drop {
            let _ = main_win.emit("filemint://open-quick-drop", ());
        }
    }
}

pub fn show_main_window(app: &AppHandle) {
    reveal_main(app, false);
}

fn ensure_tray_window(app: &AppHandle) -> tauri::Result<WebviewWindow> {
    if let Some(existing) = app.get_webview_window(TRAY_WINDOW_LABEL) {
        return Ok(existing);
    }

    let window = WebviewWindowBuilder::new(
        app,
        TRAY_WINDOW_LABEL,
        WebviewUrl::App("index.html?window=tray".into()),
    )
    .title("FileMint")
    .inner_size(POPOVER_WIDTH, POPOVER_HEIGHT)
    .resizable(false)
    .decorations(false)
    .always_on_top(true)
    .skip_taskbar(true)
    .visible(false)
    .focused(true)
    .shadow(true)
    .build()?;

    let app_handle = app.clone();
    let win_clone = window.clone();
    window.on_window_event(move |event| {
        if let WindowEvent::Focused(false) = event {
            if let Some(state) = app_handle.try_state::<TrayRuntimeState>() {
                let elapsed = now_ms().saturating_sub(state.opened_at_ms.load(Ordering::Relaxed));
                if elapsed < BLUR_GRACE_MS || state.dialog_open.load(Ordering::Relaxed) {
                    return;
                }
            }
            let _ = win_clone.hide();
        }
    });

    Ok(window)
}

fn extract_physical_rect(rect: Rect, scale: f64) -> PixelRect {
    let pos = rect.position.to_physical::<f64>(scale);
    let size = rect.size.to_physical::<f64>(scale);
    PixelRect {
        x: pos.x.round() as i32,
        y: pos.y.round() as i32,
        w: size.width.round() as i32,
        h: size.height.round() as i32,
    }
}

fn toggle_tray_window(app: &AppHandle, tray_rect: Option<Rect>) {
    let Ok(win) = ensure_tray_window(app) else {
        return;
    };
    if win.is_visible().unwrap_or(false) {
        let _ = win.hide();
        return;
    }

    let monitor = win
        .current_monitor()
        .ok()
        .flatten()
        .or_else(|| app.primary_monitor().ok().flatten());
    if let Some(monitor) = monitor {
        let scale = monitor.scale_factor();
        let area = monitor.work_area();
        let opt_rect = tray_rect.and_then(|r| {
            let rect_px = extract_physical_rect(r, scale);
            if rect_px.w > 0 && rect_px.h > 0 {
                Some(rect_px)
            } else {
                None
            }
        });
        let pop_w = (POPOVER_WIDTH * scale).round() as i32;
        let pop_h = (POPOVER_HEIGHT * scale).round() as i32;
        let margin = (8.0 * scale).round() as i32;
        let (x, y) = compute_popover_position(
            std::env::consts::OS,
            PixelRect {
                x: area.position.x,
                y: area.position.y,
                w: area.size.width as i32,
                h: area.size.height as i32,
            },
            (pop_w, pop_h),
            opt_rect,
            margin,
        );
        let _ = win.set_position(PhysicalPosition::new(x, y));
    }

    if let Some(state) = app.try_state::<TrayRuntimeState>() {
        state.opened_at_ms.store(now_ms(), Ordering::Relaxed);
    }
    let _ = win.show();
    let _ = win.set_focus();
    let _ = win.emit("filemint://tray-shown", ());
}

#[cfg(target_os = "macos")]
fn load_tray_icon(app: &AppHandle) -> Option<tauri::image::Image<'static>> {
    let bytes = include_bytes!("../icons/tray-template.png");
    if let Ok(img) = image::load_from_memory(bytes) {
        let rgba = img.to_rgba8();
        let (w, h) = rgba.dimensions();
        return Some(tauri::image::Image::new_owned(rgba.into_raw(), w, h));
    }
    app.default_window_icon().map(|i| i.clone().to_owned())
}

#[cfg(not(target_os = "macos"))]
fn load_tray_icon(app: &AppHandle) -> Option<tauri::image::Image<'static>> {
    app.default_window_icon().map(|i| i.clone().to_owned())
}

pub fn setup_tray(app: &AppHandle, cfg: &config_manager::AppConfig) -> tauri::Result<()> {
    let menu = build_tray_menu(app, cfg.language.as_deref())?;
    let enabled = cfg.tray_enabled.unwrap_or(true);

    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .tooltip("FileMint")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "open_main" => reveal_main(app, false),
            "open_express" => reveal_main(app, true),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                rect,
                ..
            } = event
            {
                toggle_tray_window(tray.app_handle(), Some(rect));
            }
        });

    if let Some(icon) = load_tray_icon(app) {
        builder = builder.icon(icon);
    }
    #[cfg(target_os = "macos")]
    {
        builder = builder.icon_as_template(true);
    }

    let tray = builder.build(app)?;
    let _ = tray.set_visible(enabled);
    Ok(())
}

#[tauri::command]
pub fn open_main_window(app: AppHandle, open_quick_drop: Option<bool>) {
    reveal_main(&app, open_quick_drop.unwrap_or(false));
}

#[tauri::command]
pub fn hide_tray_window(app: AppHandle) {
    if let Some(win) = app.get_webview_window(TRAY_WINDOW_LABEL) {
        let _ = win.hide();
    }
}

#[tauri::command]
pub fn set_tray_dialog_open(state: State<'_, TrayRuntimeState>, open: bool) {
    state.dialog_open.store(open, Ordering::Relaxed);
}

pub fn apply_tray_shortcut(app: &AppHandle, shortcut: Option<&str>) -> Result<(), String> {
    let gs = app.global_shortcut();
    let _ = gs.unregister_all();
    let Some(raw) = shortcut.map(str::trim).filter(|s| !s.is_empty()) else {
        return Ok(());
    };
    let parsed: Shortcut = raw
        .parse()
        .map_err(|err| format!("Invalid shortcut '{raw}': {err}"))?;
    gs.on_shortcut(parsed, |app, _shortcut, event| {
        if event.state() == ShortcutState::Pressed {
            toggle_tray_window(app, None);
        }
    })
    .map_err(|err| format!("Could not register shortcut '{raw}': {err}"))
}

#[tauri::command]
pub fn set_tray_shortcut(
    app: AppHandle,
    state: State<'_, TrayRuntimeState>,
    shortcut: String,
) -> Result<(), String> {
    if !state.enabled.load(Ordering::Relaxed) {
        let _ = app.global_shortcut().unregister_all();
        return Ok(());
    }
    apply_tray_shortcut(&app, Some(&shortcut))
}

#[tauri::command]
pub fn apply_tray_settings(
    app: AppHandle,
    state: State<'_, TrayRuntimeState>,
    enabled: bool,
    minimize_on_close: bool,
    lang: Option<String>,
) -> Result<(), String> {
    state.enabled.store(enabled, Ordering::Relaxed);
    state
        .minimize_on_close
        .store(minimize_on_close, Ordering::Relaxed);
    if let Some(tray) = app.tray_by_id(TRAY_ID) {
        let _ = tray.set_visible(enabled);
        if let Ok(menu) = build_tray_menu(&app, lang.as_deref()) {
            let _ = tray.set_menu(Some(menu));
        }
    }
    if !enabled {
        let _ = app.global_shortcut().unregister_all();
        if let Some(win) = app.get_webview_window(TRAY_WINDOW_LABEL) {
            let _ = win.hide();
        }
    } else {
        let cfg = config_manager::load_config();
        let sc = cfg.tray_shortcut.as_deref().or(Some(DEFAULT_TRAY_SHORTCUT));
        let _ = apply_tray_shortcut(&app, sc);
    }
    Ok(())
}

#[tauri::command]
pub fn notify_stats_updated(app: AppHandle) {
    let _ = app.emit("filemint://stats-updated", ());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn positions_popover_above_windows_taskbar_and_clamps() {
        let (x, y) = compute_popover_position(
            "windows",
            PixelRect {
                x: 0,
                y: 0,
                w: 1920,
                h: 1040,
            },
            (340, 300),
            Some(PixelRect {
                x: 1800,
                y: 1040,
                w: 24,
                h: 40,
            }),
            8,
        );
        assert_eq!(x, 1920 - 340 - 8);
        assert_eq!(y, 1040 - 300 - 8);
    }

    #[test]
    fn positions_popover_below_macos_menubar_and_handles_missing_rect() {
        let (x, y) = compute_popover_position(
            "macos",
            PixelRect {
                x: 0,
                y: 24,
                w: 1440,
                h: 876,
            },
            (340, 300),
            Some(PixelRect {
                x: 1100,
                y: 0,
                w: 28,
                h: 24,
            }),
            8,
        );
        assert_eq!(x, 1100 + 14 - 170);
        assert_eq!(y, 24 + 8);

        let (fx, fy) = compute_popover_position(
            "linux",
            PixelRect {
                x: 0,
                y: 0,
                w: 1280,
                h: 720,
            },
            (340, 300),
            None,
            8,
        );
        assert_eq!((fx, fy), (1280 - 340 - 8, 8));
    }

    #[test]
    fn parses_default_tray_shortcut() {
        let parsed: Shortcut = DEFAULT_TRAY_SHORTCUT.parse().unwrap();
        assert_eq!(parsed.id(), parsed.id());
    }

    #[test]
    fn localizes_tray_menu_labels() {
        assert_eq!(localized_menu_labels(Some("fr")).0, "Ouvrir FileMint");
        assert_eq!(localized_menu_labels(Some("en")).2, "Quit");
        assert_eq!(localized_menu_labels(Some("es")).1, "Lote exprés");
        assert_eq!(localized_menu_labels(Some("de")).0, "FileMint öffnen");
    }
}
