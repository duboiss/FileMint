# FileMint 🍃

<p align="center">
  <img src="public/logo.svg" alt="FileMint Logo" width="100" height="100" />
</p>

<p align="center">
  <strong>Schneller, lokaler und datenschutzfreundlicher Desktop-Konverter und Stapeloptimierer.</strong><br>
  <em>100% Offline • AI Vibe-Coded • Keine Telemetrie • Native Rust-Engine • Windows, macOS & Linux</em>
</p>

<p align="center">
  <a href="README.md"><img src="https://img.shields.io/badge/Language-English-lightgrey" alt="English version" /></a>
  <a href="README.fr.md"><img src="https://img.shields.io/badge/Langue-Français-lightgrey" alt="Version française" /></a>
  <a href="README.es.md"><img src="https://img.shields.io/badge/Idioma-Español-lightgrey" alt="Versión en español" /></a>
  <a href="README.de.md"><img src="https://img.shields.io/badge/Sprache-Deutsch-10b981" alt="Deutsche Version" /></a>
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
  <img src="docs/screenshots/app-main.png" alt="FileMint Studio Oberfläche & Live-Vergleich" width="850" />
</p>

> [!NOTE]
> **✨ AI Vibe-Coded Projekt** — FileMint wurde mit **KI entworfen und entwickelt** (Google DeepMind Antigravity). Sämtliche Rust-Engines, die React- & Tailwind-Oberfläche sowie alle Systemintegrationen entstanden im Pair-Programming mit KI.

---

## 🌟 Grundprinzipien

- **🔒 100% Lokal & Privat:** Keine Cloud, kein Konto, keine Telemetrie. Dateien verlassen niemals Ihren Computer.
- **⚡ Native Rust-Performance:** Multi-Threaded Bild- und PDF-Optimierung (`image`, `image-webp`, `oxipng`, `lopdf`, `rayon`) sowie lokale Videokomprimierung über FFmpeg.
- **🛡️ Nicht-destruktiv:** Quelldateien bleiben unberührt; Exporte landen in Unterordnern mit Kollisionsschutz.
- **👁️ Live-Vergleich:** Echte Nebeneinander-Ansicht und interaktiver Vorher/Nachher-Schieberegler mit exakter Echtzeit-Schätzung (inkl. EXIF-Anteil).
- **🌍 Mehrsprachige Oberfläche:** Verfügbar auf **Englisch**, **Französisch**, **Spanisch** und **Deutsch**.
- **🪟 Tiefe OS-Integration:** Plattformübergreifendes Infobereich-Symbol mit Mini-Dropzone (Windows/macOS/Linux), Windows-Kontextmenü (modern & klassisch), automatisches `.app`-Update unter macOS (Prüfung beim Start und alle 3 Std.), überwachte Ordner und Linux-Support.

---

## 📸 Überblick über die Oberfläche

| Startseite & Drag & Drop | Lokale Videokomprimierung (FFmpeg) |
|:---:|:---:|
| <img src="docs/screenshots/dropzone.png" alt="Startseite" width="420" /> | <img src="docs/screenshots/video-compression.png" alt="Lokale Videokomprimierung" width="420" /> |
| **PDF-Komprimierungsprofile** | **PDF in Bild umwandeln** |
| <img src="docs/screenshots/pdf-compression.png" alt="PDF-Profile" width="420" /> | <img src="docs/screenshots/pdf-to-image.png" alt="PDF zu Bild" width="420" /> |
| **Ergebnisse & Ersparnis** | **Einstellungen & Infobereich** |
| <img src="docs/screenshots/results-summary.png" alt="Ergebnisse" width="420" /> | <img src="docs/screenshots/settings.png" alt="Einstellungen und Infobereich" width="420" /> |

---

## 🚀 Hauptfunktionen

### 🖼️ Bildoptimierung & Konvertierung
- **Intelligente Größe & Geometrie:** Pixelmaße, Prozent, Maximalgrenzen mit Seitenverhältnis-Sync, Drehungen (90°/180°/270°), Spiegelungen und Farbeffekte (Graustufen, Sepia, Negativ, reines S/W).
- **Empirische Live-Größenschätzung:** Echtzeit-Kodierung im Speicher unter Rust (unskaliert bis 1600 px für exaktes JPEG/WebP/PNG, 4×4-Superblock-Raster für AVIF inkl. EXIF-Größe).
- **Zielgrößen-Modus (Max. KB/MB):** Festes Größenlimit (200 KB, 500 KB, 1 MB, 2 MB, 5 MB oder benutzerdefiniert). FileMint bestimmt Qualität und Lanczos-Skalierung automatisch per binärer Suche.
- **Qualität & Verlustfrei:** Stufenloser Regler (10–100) mit echtem verlustbehaftetem WebP (`image-webp`), Qualität immer aktiv bei verlustbehafteten Formaten (`WebP`, `JPEG`, `AVIF`, Standard 85%), verlustfreies PNG/WebP und *Ohne Kompression* nur für `Original` / `PNG`.
- **Eigene Profile (Import / Export):** Arbeitsabläufe speichern, als JSON exportieren und auf anderen Geräten importieren.
- **Datenschutz & Metadaten:** Selektives Entfernen von GPS-Daten (Kameradaten bleiben erhalten) oder vollständige EXIF-Bereinigung, inkl. WebP-EXIF-Erhalt.
- **Formate:** JPEG, PNG (mit Transparenz), WebP, AVIF, BMP, GIF und TIFF.
- **Bilder zu PDF:** Fügt eine sortierte Bildauswahl lokal zu einem mehrseitigen PDF zusammen — mit Seitenformat (`A4`, `Letter` oder *An Bild anpassen*), Ausrichtung (`Auto` / `Hochformat` / `Querformat`), Rändern, JPEG-Qualität und Abflachung transparenter Flächen auf Weiß.

### 🎬 Lokale Videokomprimierung (FFmpeg)
- **Nutzt installiertes FFmpeg:** Automatische Erkennung von `ffmpeg` / `ffprobe` (`PATH`, `winget`, Homebrew) oder manueller Pfad unter *Einstellungen → Videos*.
- **Ein- & Ausgabeformate:** Konvertiert `MP4`, `MOV`, `MKV`, `WebM`, `AVI` und `M4V` nach **MP4 (H.264)**, **MP4 (H.265 / HEVC)**, **WebM (VP9)** oder **MP4 (AV1)** je nach verfügbaren Encodern.
- **Profile & Optionen:** 3 CRF-Profile (*Hohe Qualität*, *Ausgewogen*, *Kompakt*), maximale Auflösung (`Original` / `1080p` / `720p` / `480p`), optionales Stummschalten (Audio entfernen) und Entfernen von Metadaten.
- **Unabhängiger Fortschritt:** Echtzeit-Prozentanzeige und separater Abbruch unabhängig von Bild- und PDF-Stapeln.

### 🛡️ Wasserzeichen für Sensible Dokumente (Bilder & PDF)
- **Abgeflacht & Nicht Entfernbar:** Brennt Wasserzeichen (diagonal wiederholt oder zentriert) direkt in die Pixel von Bildern und gerasterten PDF-Seiten ein — in PDF-Editoren nicht entfernbar.
- **Anpassbar & Privat:** Standardtext (`Confidentiel`, in den Einstellungen änderbar), **+ Heutiges Datum**, Live-Vorschau, Deckkraft, Größe, Winkel, Abstand und Farben — 100% offline inkl. EXIF-Bereinigung bei Bildern.

### 📄 Umfassende PDF-Suite (Komprimieren, Fügen, Teilen, Wasserzeichen, Sicherheit & in Bilder konvertieren)
- **PDF-Passwort (AES-256) & Metadaten-Bereinigung:** Schützt sensible PDFs mit Standard-PDF-2.0-**AES-256**-Verschlüsselung (256-Bit-Zufallsschlüssel + Rechte), entsperrt bekannte Passwörter oder entfernt `/Info`-Felder, XMP-Daten, eingebettete Vorschauen und Anmerkungen — 100% offline.
- **Seiten organisieren (Sortieren, Drehen, Löschen):** Visuelles Vorschaubilder-Raster mit Drag & Drop, ±90°-Drehung und Löschen/Wiederherstellen vor dem verlustfreien Export.
- **3 Komprimierungsprofile + Eigene PDF-Profile:** *Lesbar* (~200–250 DPI), *Ausgewogen* (~150 DPI) und *Kompakt* (~100 DPI) sowie eigene reine Komprimierungsprofile (wiederverwendbar in Studio, Express-Stapel und Infobereich). Bereits optimale PDFs werden unverändert übernommen (Export wird deaktiviert, wenn keine Verkleinerung möglich ist).
- **Zielgrößen-Komprimierung:** Hält Upload-Limits für Behördenportale oder E-Mails ein.
- **Strukturoptimierung:** FlateDecode-Neukodierung und Objektbereinigung ohne Beeinträchtigung von markierbarem Text oder Vektorgrafiken.
- **PDFs zusammenführen:** Mehrere PDF-Dokumente in gewünschter Reihenfolge mit benutzerdefiniertem Namen kombinieren.
- **Teilen & Extrahieren:** Interaktives Vorschaubilder-Raster, Seitenbereiche (z. B. `1, 3-5, even, odd`), Extraktion in 1 PDF oder Aufteilung in Einzelseiten.
- **PDF in Bild konvertieren (`JPG`, `JPEG`, `PNG`, `WebP`):** Exportiert ausgewählte oder alle Seiten der aktiven PDF als hochwertige Bilddateien:
  - Exakte Zielerweiterung wählbar: **`JPG`**, **`JPEG`**, **`PNG`** oder **`WebP`**.
  - Auflösung einstellbar (**72 / 150 / 200 / 300 DPI**) mit Echtzeit-Vorschau der Pixelmaße.
  - Kodierungsqualität (10–100%), **verlustfreies WebP** und optional **transparenter Hintergrund** (`PNG` / `WebP`).
  - Automatische Benennung mit führenden Nullen (`{nom}_page_01.{ext}`) für saubere Sortierung.

### 📥 Infobereich & Mini-Dropzone
- **Schnellablage-Fenster:** Plattformübergreifendes Tray-Symbol (`Windows`, `macOS`, `Linux`) mit kompakter Dropzone per Klick oder konfigurierbarem globalem Tastenkürzel (Standard `Ctrl+Alt+M` / `⌘⌥M`).
- **Konfigurierbare Standards:** Automatischer Start beim Ablegen, beim Schließen in den Infobereich minimieren und Standardprofile für Bild (inkl. eigener Profile), PDF (inkl. eigener Komprimierungsprofile) und Video unter *Einstellungen → Allgemein*.

### 📂 Automatisch überwachte Ordner
- **Parallele Überwachung:** Beliebig viele überwachte Ordner gleichzeitig im Hintergrund.
- **Eigene Profile & Ziele:** Jedem überwachten Ordner ein eigenes Optimierungsprofil und Ausgabeziel zuweisen.
- **Drop-Box-Modus:** Quelldateien optional nach erfolgreicher Verarbeitung löschen.
- **Volle Kontrolle:** Regeln individuell benennen, aktivieren oder deaktivieren, inkl. Live-Statuszähler im Kopfbereich.

### 📊 Einsparungsbilanz & Umbenennung
- **Gesamtersparnis:** Zählt lokal den insgesamt gesparten Speicherplatz und die optimierten Dateien (jederzeit zurücksetzbar).
- **Dynamische Muster:** Stapelumbenennung mit `{nom}`, `{profil}`, `{largeur}`, `{qualite}`, `{date}`, `{index}`.
- **Flexible Ziele:** Relativer Unterordner (Standard), gleicher Ordner mit `(1)`-Suffix oder benutzerdefinierter Pfad.

---

## 💻 Download & Installation

Laden Sie die aktuelle Version unter [**GitHub Releases**](https://github.com/duboiss/FileMint/releases) herunter:

| Betriebssystem | Verfügbare Formate |
|---|---|
| **Windows** (10 / 11) | NSIS-Installer (`.exe`) |
| **macOS** (Apple Silicon & Intel) | Disk-Image (`.dmg`) mit automatischem In-App-Update |
| **Linux** (Debian, Ubuntu usw.) | `.deb`-Paket & eigenständiges `.AppImage` |

> [!TIP]
> **Windows-SmartScreen-Hinweis:** Da es sich um kostenlose Open-Source-Software ohne teures Unternehmenszertifikat handelt, kann Windows beim ersten Start eine SmartScreen-Meldung anzeigen. Klicken Sie auf **„Weitere Informationen“** und dann auf **„Trotzdem ausführen“**.
>
> **macOS-Gatekeeper-Hinweis (Erstinstallation):** Ohne kostenpflichtige Apple Developer ID stellt macOS heruntergeladene Apps unter Quarantäne. Falls *„FileMint.app ist beschädigt“* erscheint, führen Sie einmalig im Terminal aus:
> ```bash
> xattr -cr /Applications/FileMint.app
> ```
> Zukünftige Updates mounten das DMG automatisch, tauschen `FileMint.app` aus, entfernen die Quarantäne und starten die App ohne manuelles Ziehen und Ablegen neu.

---

## 🛠️ Entwicklung & Kompilierung

```bash
# Klonen und installieren
git clone https://github.com/duboiss/FileMint.git && cd FileMint
npm install

# Entwicklungsmodus starten (Hot Reload)
npm run tauri dev

# Produktions-Binaries bauen
npm run tauri build
```

---

## ⚖️ Lizenz

Lizenziert unter der Open-Source-[**MIT-Lizenz**](LICENSE). Copyright (c) 2026 Steven DUBOIS und FileMint-Mitwirkende.
