# FileMint 🍃

<p align="center">
  <img src="public/logo.svg" alt="FileMint Logo" width="100" height="100" />
</p>

<p align="center">
  <strong>Conversor y optimizador de escritorio local, rápido y respetuoso con tu privacidad.</strong><br>
  <em>100% Sin conexión • Vibe-coded con IA • Cero telemetría • Motor nativo en Rust • Windows, macOS y Linux</em>
</p>

<p align="center">
  <a href="README.md"><img src="https://img.shields.io/badge/Language-English-lightgrey" alt="English version" /></a>
  <a href="README.fr.md"><img src="https://img.shields.io/badge/Langue-Français-lightgrey" alt="Version française" /></a>
  <a href="README.es.md"><img src="https://img.shields.io/badge/Idioma-Español-10b981" alt="Versión en español" /></a>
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
  <img src="docs/screenshots/app-main.png" alt="Interfaz FileMint Studio y vista previa lado a lado" width="850" />
</p>

> [!NOTE]
> **✨ Proyecto Vibe-Coded con IA** — FileMint ha sido diseñado y **vibe-coded con IA** (Google DeepMind Antigravity). Todos los motores nativos en Rust, la interfaz React & Tailwind y las integraciones del sistema se desarrollaron mediante programación en pareja con IA.

---

## 🌟 Principios Fundamentales

- **🔒 100% Local y Privado:** Sin nube, sin cuenta y cero telemetría. Tus archivos nunca salen de tu equipo.
- **⚡ Rendimiento Nativo:** Motor multihilo de optimización de imágenes y PDF en Rust (`image`, `image-webp`, `oxipng`, `lopdf`, `rayon`) y compresión de vídeo local con FFmpeg.
- **🛡️ No Destructivo:** Los originales permanecen intactos; los resultados se guardan en subcarpetas con control de colisiones.
- **👁️ Comparador en Tiempo Real:** Vista lado a lado real y deslizador interactivo antes/después con estimación exacta en memoria (metadatos EXIF incluidos).
- **🌍 Interfaz Multilingüe:** Disponible en **inglés**, **francés**, **español** y **alemán**.
- **🪟 Integración Profunda con el Sistema:** Bandeja del sistema con mini zona de carga (Windows/macOS/Linux), menú contextual de Windows (moderno y clásico), actualización automática `.app` en macOS (comprobada al inicio y cada 3 h), carpetas vigiladas y soporte Linux.

---

## 📸 Vista General de la Interfaz

| Inicio y Arrastrar/Soltar | Compresión de vídeo local (FFmpeg) |
|:---:|:---:|
| <img src="docs/screenshots/dropzone.png" alt="Zona de carga" width="420" /> | <img src="docs/screenshots/video-compression.png" alt="Compresión de vídeo local" width="420" /> |
| **Perfiles de compresión PDF** | **Conversión PDF a Imagen** |
| <img src="docs/screenshots/pdf-compression.png" alt="Perfiles PDF" width="420" /> | <img src="docs/screenshots/pdf-to-image.png" alt="Conversión PDF a imagen" width="420" /> |
| **Resumen y Ahorro** | **Ajustes y Bandeja del sistema** |
| <img src="docs/screenshots/results-summary.png" alt="Resultados" width="420" /> | <img src="docs/screenshots/settings.png" alt="Ajustes y bandeja del sistema" width="420" /> |

---

## 🚀 Características Principales

### 🖼️ Optimización y Conversión de Imágenes
- **Redimensionamiento y Geometría Inteligente:** Píxeles, porcentajes, límites máximos con proporción sincronizada, rotaciones (90°/180°/270°), espejos y efectos de color (Escala de grises, Sepia, Negativo, B/N puro). Detección inteligente cuando no hay cambios reales.
- **Estimación Empírica en Directo:** Codificación en memoria en tiempo real con Rust (imagen sin escalar hasta 1600 px para JPEG/WebP/PNG exactos, rejilla 4×4 de 64×64 para AVIF y peso EXIF incluido).
- **Modo Tamaño Objetivo (KB/MB máx.):** Define un límite estricto (200 KB, 500 KB, 1 MB, 2 MB, 5 MB o personalizado). FileMint ajusta automáticamente calidad y escalado Lanczos mediante búsqueda binaria.
- **Calidad y Sin Pérdida:** Deslizador continuo (10–100) con WebP real con pérdida (`image-webp`), calidad siempre activa en formatos con pérdida (`WebP`, `JPEG`, `AVIF`, 85% por defecto), PNG/WebP sin pérdida y *Sin compresión* reservado a `Original` / `PNG`.
- **Perfiles Personalizados (Importar / Exportar):** Guarda tus flujos de trabajo, expórtalos a JSON e impórtalos en otro equipo.
- **Privacidad y Metadatos:** Eliminación selectiva de GPS (conservando datos de cámara) o limpieza completa EXIF, con preservación EXIF en WebP.
- **Formatos:** JPEG, PNG (con transparencia), WebP, AVIF, BMP, GIF y TIFF.
- **Imágenes a PDF:** Combina un lote ordenado de imágenes en un único PDF multipágina localmente, con tamaño (`A4`, `Letter` o *Ajustar a imagen*), orientación (`Auto` / `Vertical` / `Horizontal`), márgenes, calidad JPEG y aplanado de transparencias sobre blanco.

### 🎬 Compresión de Vídeo Local (FFmpeg)
- **Con tu FFmpeg instalado:** Detección automática de `ffmpeg` / `ffprobe` (`PATH`, `winget`, Homebrew), o ruta manual configurable en *Ajustes → Vídeos*.
- **Formatos de entrada y salida:** Convierte `MP4`, `MOV`, `MKV`, `WebM`, `AVI` y `M4V` a **MP4 (H.264)**, **MP4 (H.265 / HEVC)**, **WebM (VP9)** o **MP4 (AV1)** según los codificadores disponibles.
- **Perfiles y opciones:** 3 perfiles calibrados en CRF (*Alta calidad*, *Equilibrado*, *Compacto*), resolución máxima (`Original` / `1080p` / `720p` / `480p`), eliminación opcional del audio y limpieza de metadatos.
- **Progreso independiente:** Porcentaje en directo y cancelación dedicada, independiente de los lotes de imágenes y PDF.

### 🛡️ Marca de Agua para Documentos Sensibles (Imágenes y PDF)
- **Aplanada y No Editable:** Incrusta la marca de agua (diagonal repetida o centrada) directamente en los píxeles de imágenes y páginas PDF rasterizadas, imposible de eliminar en un editor PDF.
- **Personalizable y Privada:** Texto predeterminado (`Confidentiel`, configurable en Ajustes), botón **+ Fecha de hoy**, vista previa en tiempo real, opacidad, tamaño, ángulo, espaciado y colores — 100% sin conexión y sin metadatos EXIF en imágenes.

### 📄 Suite Completa PDF (Comprimir, Unir, Dividir, Marca de agua, Seguridad y Convertir a Imágenes)
- **Contraseña PDF (AES-256) y Limpieza de metadatos:** Protege PDFs sensibles con cifrado estándar PDF 2.0 **AES-256** (clave aleatoria de 256 bits + permisos), elimina una contraseña conocida o borra campos `/Info`, metadatos XMP, miniaturas incrustadas y anotaciones — 100% sin conexión.
- **Organización de páginas (Reordenar, Girar, Eliminar):** Cuadrícula visual con arrastrar y soltar, rotación ±90° y eliminación/restauración antes de exportar sin pérdida vectorial.
- **3 Perfiles de Compresión + Perfiles PDF Personalizados:** *Legible* (~200–250 DPI), *Equilibrado* (~150 DPI) y *Compacto* (~100 DPI), más perfiles personalizados solo de compresión reutilizables en Studio, Lote Express y la bandeja. Los PDFs ya optimizados nunca aumentan de tamaño y se desactiva la exportación si no hay reducción posible.
- **Optimización por Tamaño Objetivo:** Ajusta PDFs a límites de portales administrativos o correo electrónico.
- **Optimización Estructural:** Recompresión FlateDecode y limpieza de objetos sin alterar el texto seleccionable ni los gráficos vectoriales.
- **Unir PDFs:** Combina varios archivos PDF en un único documento ordenado con nombre personalizado y recuento de páginas en directo.
- **Dividir y Extraer Páginas:** Cuadrícula visual interactiva de miniaturas, rangos personalizados (ej.: `1, 3-5, even, odd`), extracción en un PDF único o división por página.
- **Conversión de PDF a Imagen (`JPG`, `JPEG`, `PNG`, `WebP`):** Exporta todas o las páginas elegidas del PDF activo como imágenes de alta fidelidad:
  - Extensión exacta a elegir: **`JPG`**, **`JPEG`**, **`PNG`** o **`WebP`**.
  - Resolución configurable (**72 / 150 / 200 / 300 DPI**) con vista previa de dimensiones reales en píxeles.
  - Control de calidad (10–100%), modo **WebP sin pérdida** y opción de **fondo transparente** (`PNG` / `WebP`).
  - Nomenclatura automática con ceros a la izquierda (`{nom}_page_01.{ext}`) para mantener el orden natural.

### 📥 Bandeja del Sistema y Mini Zona
- **Ventana Rápida:** Icono multiplataforma (`Windows`, `macOS`, `Linux`) con mini zona de carga accesible por clic o atajo global configurable (por defecto `Ctrl+Alt+M` / `⌘⌥M`).
- **Preferencias Dedicadas:** Inicio automático al soltar, minimizar en la bandeja al cerrar y perfiles predeterminados de Imagen (incluidos personalizados), PDF (incluidos personalizados) y Vídeo en *Ajustes → General*.

### 📂 Carpetas Vigiladas Automáticas
- **Vigilancia Multicarpetas:** Configura múltiples carpetas vigiladas ejecutándose en paralelo en segundo plano.
- **Perfiles y Destinos por Carpeta:** Asigna a cada carpeta su propio perfil de optimización y directorio de salida.
- **Modo Buzón:** Opción para eliminar el archivo original tras un procesamiento exitoso.
- **Control y Estado en Directo:** Nombra, activa o desactiva cada regla con contador animado en el encabezado.

### 📊 Estadísticas de Impacto y Renombrado
- **Impacto Acumulado:** Registro local del espacio ahorrado y archivos optimizados (reiniciable en cualquier momento).
- **Variables Dinámicas:** Renombra lotes con `{nom}`, `{profil}`, `{largeur}`, `{qualite}`, `{date}`, `{index}`.
- **Destinos Flexibles:** Subcarpeta relativa (predeterminado), misma carpeta con sufijo `(1)` o ruta personalizada.

---

## 💻 Descarga e Instalación

Visita [**GitHub Releases**](https://github.com/duboiss/FileMint/releases) para descargar el instalador más reciente:

| Sistema operativo | Formatos disponibles |
|---|---|
| **Windows** (10 / 11) | Instalador NSIS (`.exe`) |
| **macOS** (Apple Silicon e Intel) | Imagen de disco (`.dmg`) con actualización automática integrada |
| **Linux** (Debian, Ubuntu, etc.) | Paquete `.deb` y binario autónomo `.AppImage` |

> [!TIP]
> **Aviso Windows SmartScreen:** Al ser software de código abierto sin un certificado comercial de pago, Windows puede mostrar un aviso en el primer inicio. Haz clic en **«Más información»** y luego en **«Ejecutar de todas formas»**.
>
> **Aviso macOS Gatekeeper (Primera instalación):** Al no disponer de certificado Apple Developer ID de pago, macOS pone en cuarentena la app descargada. Si muestra *"FileMint.app está dañada y no se puede abrir"*, abre la Terminal y ejecuta:
> ```bash
> xattr -cr /Applications/FileMint.app
> ```
> Las actualizaciones posteriores montan el DMG automáticamente, reemplazan `FileMint.app`, eliminan la cuarentena y reinician la aplicación sin arrastrar ni soltar.

---

## 🛠️ Desarrollo y Compilación

```bash
# Clonar e instalar
git clone https://github.com/duboiss/FileMint.git && cd FileMint
npm install

# Ejecutar en modo desarrollo (Hot Reload)
npm run tauri dev

# Compilar binarios de producción
npm run tauri build
```

---

## ⚖️ Licencia

Bajo la licencia de código abierto [**MIT**](LICENSE). Copyright (c) 2026 Steven DUBOIS y colaboradores de FileMint.
