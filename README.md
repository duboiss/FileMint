# FileMint 🍃

<p align="center">
  <img src="public/logo.svg" alt="FileMint Logo" width="100" height="100" />
</p>

<p align="center">
  <strong>Fast, local, privacy-first desktop converter and batch optimizer.</strong><br>
  <em>100% Offline • AI Vibe-Coded • Zero Telemetry • Native Rust Engine • Windows, macOS & Linux</em>
</p>

<p align="center">
  <a href="README.md"><img src="https://img.shields.io/badge/Language-English-10b981" alt="English version" /></a>
  <a href="README.fr.md"><img src="https://img.shields.io/badge/Langue-Français-lightgrey" alt="Version française" /></a>
  <a href="README.es.md"><img src="https://img.shields.io/badge/Idioma-Español-lightgrey" alt="Versión en español" /></a>
  <a href="README.de.md"><img src="https://img.shields.io/badge/Sprache-Deutsch-lightgrey" alt="Deutsche Version" /></a>
</p>

<p align="center">
  <a href="https://github.com/duboiss/FileMint/releases"><img src="https://img.shields.io/github/v/release/duboiss/FileMint?color=10b981&logo=github" alt="Release" /></a>
  <a href="https://github.com/duboiss/FileMint/actions/workflows/ci.yml"><img src="https://github.com/duboiss/FileMint/actions/workflows/ci.yml/badge.svg" alt="CI Status" /></a>
  <a href="https://github.com/duboiss/FileMint/actions/workflows/codeql.yml"><img src="https://github.com/duboiss/FileMint/actions/workflows/codeql.yml/badge.svg" alt="CodeQL" /></a>
  <img src="https://img.shields.io/badge/Vibe%20Coded-with%20AI-8b5cf6?logo=sparkles&logoColor=white" alt="Vibe Coded" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT" /></a>
  <a href="https://tauri.app/"><img src="https://img.shields.io/badge/Tauri-2.13-24c8db?logo=tauri&logoColor=white" alt="Tauri 2.13" /></a>
  <a href="https://www.rust-lang.org/"><img src="https://img.shields.io/badge/Rust-1.99-orange?logo=rust&logoColor=white" alt="Rust 1.99" /></a>
</p>

<p align="center">
  <img src="docs/screenshots/app-main.png" alt="FileMint Studio Interface & Live Side-by-Side Preview" width="850" />
</p>

> [!NOTE]
> **✨ AI Vibe-Coded Project** — FileMint was designed and **vibe-coded with AI** (Google DeepMind Antigravity). All native Rust engines, React & Tailwind UI, and system integrations were developed through pair programming with the AI.

---

## 🌟 Core Principles

- **🔒 100% Local & Private:** No cloud, no account, zero telemetry. Files never leave your machine.
- **⚡ Native Rust Engine:** Multi-threaded image & PDF optimization (`image`, `image-webp`, `oxipng`, `lopdf`, `rayon`) plus local FFmpeg video compression.
- **🛡️ Non-Destructive:** Source files are untouched; outputs go to dedicated subfolders with collision detection.
- **👁️ Live Visual Diff:** True side-by-side preview and interactive comparison slider with exact in-memory size estimation (including EXIF overhead).
- **🌍 Multilingual Interface:** Available in **English**, **French**, **Spanish**, and **German**.
- **🪟 Deep OS Integration:** Cross-platform system tray with mini dropzone, Windows context menu (modern & classic), automatic macOS in-app `.app` updates (checked at launch and every 3 hours), watch folders, and Linux support.

---

## 📸 Interface Overview

| Drag & Drop Home | Local Video Compression (FFmpeg) |
|:---:|:---:|
| <img src="docs/screenshots/dropzone.png" alt="Dropzone" width="420" /> | <img src="docs/screenshots/video-compression.png" alt="Local Video Compression" width="420" /> |
| **PDF Compression Profiles** | **PDF to Image Conversion** |
| <img src="docs/screenshots/pdf-compression.png" alt="PDF Compression Profiles" width="420" /> | <img src="docs/screenshots/pdf-to-image.png" alt="PDF to Image Conversion" width="420" /> |
| **Batch Results & Savings** | **Settings & System Tray** |
| <img src="docs/screenshots/results-summary.png" alt="Batch Results" width="420" /> | <img src="docs/screenshots/settings.png" alt="Settings & System Tray" width="420" /> |

---

## 🚀 Key Features

### 🖼️ Image Optimization & Conversion
- **Smart Sizing & Semantic Geometry:** Pixel dimensions, percentages, max bounds with aspect ratio sync, rotations (90°/180°/270°), flips, and color effects (Grayscale, Sepia, Invert, Pure B&W thresholding). Intelligent semantic detection recognizes 100% and matching original dimensions as non-resizing.
- **Live Empirical Weight Estimation:** Real-time in-memory encoding in Rust (unscaled up to 1600 px for exact JPEG/WebP/PNG sizing, 4×4 AV1 superblock grid sampling for AVIF, and exact EXIF overhead).
- **Target Size Mode (Max KB/MB):** Set a strict file ceiling (200 KB, 500 KB, 1 MB, 2 MB, 5 MB, or custom). FileMint automatically determines optimal quality and Lanczos downscaling via binary search.
- **Quality & Lossless:** Continuous slider (10–100) with real lossy WebP (`image-webp`), always active on lossy formats (`WebP`, `JPEG`, `AVIF`, defaulting to 85%), lossless PNG/WebP, and *No compression* reserved for `Original` / `PNG`.
- **Custom Profiles (Import / Export):** Save personal workflows, export presets to JSON, and import them across machines.
- **Privacy Sanitization:** Selective GPS stripping (keeps camera settings) or complete EXIF scrub, including WebP EXIF preservation.
- **Formats:** JPEG, PNG (with alpha), WebP, AVIF, BMP, GIF, and TIFF.
- **Images to PDF:** Combine an ordered batch of images into a single multi-page PDF locally, with page size (`A4`, `Letter`, or *Fit image*), orientation (`Auto` / `Portrait` / `Landscape`), margins, JPEG quality, and automatic transparency flattening onto white.

### 🎬 Local Video Compression (FFmpeg)
- **Uses Your Installed FFmpeg:** Automatically detects `ffmpeg` / `ffprobe` via `PATH`, `winget`, or Homebrew — or set a custom binary path in *Settings → Videos*.
- **Output & Input Formats:** Converts `MP4`, `MOV`, `MKV`, `WebM`, `AVI`, and `M4V` to **MP4 (H.264)**, **MP4 (H.265 / HEVC)**, **WebM (VP9)**, or **MP4 (AV1)** based on available encoders.
- **Profiles & Options:** 3 CRF-tuned quality profiles (*High quality*, *Balanced*, *Compact*), max resolution cap (`Original` / `1080p` / `720p` / `480p`), optional audio removal (mute), and metadata stripping.
- **Independent Progress:** Tracks real-time FFmpeg percentage and supports cancelling video batches independently from image and PDF jobs.

### 🛡️ Sensitive Document Watermark (Images & PDF)
- **Flattened & Non-Removable:** Paint diagonal repeating or centered watermarks directly into image pixels and rasterized PDF pages so they cannot be stripped in a PDF editor.
- **Customizable & Private:** Default text (`Confidentiel`, configurable in Settings), one-click **+ Today’s date**, live canvas preview, opacity, size, angle, spacing, and color swatches — 100% offline with EXIF metadata stripped on images.

### 📄 Comprehensive PDF Suite (Compress, Merge, Split, Watermark, Security & Convert to Images)
- **Password Protect / Unlock (AES-256) & Metadata Cleanup:** Encrypt sensitive PDFs using standard PDF 2.0 **AES-256** (256-bit random key + print/copy/edit permissions), unlock with a known password, or strip `/Info` fields, XMP metadata, embedded thumbnails, and annotations — 100% offline.
- **Organize Pages (Reorder, Rotate, Delete):** Visual thumbnail grid with drag-and-drop reordering, ±90° page rotation, and soft-delete/restore before exporting a clean PDF without vector loss.
- **3 Compression Profiles + Custom PDF Profiles:** *Readable* (~200–250 DPI), *Balanced* (~150 DPI), and *Compact* (~100 DPI), plus custom compression-only presets reusable across Studio, Express Batch, and the system tray. Already-optimal PDFs are kept verbatim (export disabled when no reduction is possible).
- **Target Size Optimization:** Fit PDFs under upload thresholds for government or career portals.
- **Structural Optimization:** FlateDecode recompression and object cleanup without altering selectable text or vector typography.
- **PDF Merge:** Merge multiple PDF files into a single ordered document with custom naming and real-time page count.
- **PDF Split & Page Extraction:** Visual interactive page thumbnail grid, custom page ranges (e.g. `1, 3-5, even, odd`), and one-click split-all or single-document extraction.
- **PDF to Image Conversion (`JPG`, `JPEG`, `PNG`, `WebP`):** Export selected or all pages of the active PDF as high-fidelity images:
  - Choose exact output extension: **`JPG`**, **`JPEG`**, **`PNG`**, or **`WebP`**.
  - Select rendering resolution (**72 / 150 / 200 / 300 DPI**) with real-time pixel dimension preview.
  - Adjust encoding quality (10–100%), enable **lossless WebP**, or preserve **transparent backgrounds** (`PNG` / `WebP`).
  - Automatic zero-padded naming (`{name}_page_01.{ext}`) for clean explorer sorting.

### 📥 System Tray & Mini Dropzone
- **Quick Drop Popover:** Cross-platform tray icon (`Windows`, `macOS`, `Linux`) with a compact dropzone toggled by click or configurable global shortcut (default `Ctrl+Alt+M` / `⌘⌥M`).
- **Configurable Defaults:** Toggle auto-start on drop, minimize-to-tray on close, and choose default Image (including custom profiles), PDF (including custom compression profiles), and Video profiles in *Settings → General*.

### 📂 Automatic Watch Folders
- **Multi-Folder Background Monitoring:** Configure unlimited watched folders running concurrently in the background.
- **Per-Folder Profiles & Destinations:** Assign dedicated optimization profiles (Web, Quality, Light, or custom presets) and custom destination folders to each watched folder.
- **Drop Box Mode:** Optionally delete source files upon success (ideal for temporary drop boxes).
- **Per-Rule Control & Status:** Name, toggle, or delete rules individually, with live counter and animated pulse in the app header (`Watching active (2)`).

### 📊 Lifetime Storage Stats & Renaming
- **Lifetime Impact:** Tracks cumulative disk space saved and total files optimized (100% local, reset anytime).
- **Context-Aware Dynamic Masks:** Rename batches with `{name}`, `{profile}`, `{width}`, `{quality}`, `{date}`, `{index}`.
- **Flexible Destinations:** Subfolder (default), same directory with `(1)` collision handling, or custom path.

---

## 💻 Download & Installation

Visit [**GitHub Releases**](https://github.com/duboiss/FileMint/releases) to download the latest installer:

| Operating System | Available Formats |
|---|---|
| **Windows** (10 / 11) | NSIS Installer (`.exe`) |
| **macOS** (Apple Silicon & Intel) | Disk Image (`.dmg`) with automatic in-app update |
| **Linux** (Debian, Ubuntu, etc.) | `.deb` package & standalone `.AppImage` |

> [!TIP]
> **Windows SmartScreen Notice:** As open-source software without an expensive enterprise certificate, Windows may show a standard SmartScreen prompt on first run. Click **"More info"** then **"Run anyway"**.
>
> **macOS Gatekeeper Notice (First Install):** As FileMint is free and open-source without an expensive Apple Developer ID signature, macOS quarantines downloaded apps on first install. If macOS displays *"FileMint.app is damaged and can't be opened"*, open Terminal and run:
> ```bash
> xattr -cr /Applications/FileMint.app
> ```
> Subsequent in-app updates automatically mount the DMG, replace `FileMint.app`, clear the quarantine flag, and relaunch the app without manual drag-and-drop.

---

## 🛠️ Development & Building

```bash
# Clone and install
git clone https://github.com/duboiss/FileMint.git && cd FileMint
npm install

# Start development (Hot Reload)
npm run tauri dev

# Build production binaries
npm run tauri build
```

---

## ⚖️ License

Licensed under the open-source [**MIT License**](LICENSE). Copyright (c) 2026 Steven DUBOIS and FileMint contributors.
