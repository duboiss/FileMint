# FileMint 🍃

<p align="center">
  <img src="public/logo.svg" alt="FileMint Logo" width="100" height="100" />
</p>

<p align="center">
  <strong>Convertisseur et optimiseur desktop local, rapide, respectueux de votre vie privée.</strong><br>
  <em>100% Hors-ligne • Vibe-codé avec IA • Aucune télémétrie • Moteur Rust haute performance • Windows, macOS & Linux</em>
</p>

<p align="center">
  <a href="README.md"><img src="https://img.shields.io/badge/Language-English-lightgrey" alt="English version" /></a>
  <a href="README.fr.md"><img src="https://img.shields.io/badge/Langue-Français-10b981" alt="Version française" /></a>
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
  <img src="docs/screenshots/app-main.png" alt="Interface Studio FileMint et comparateur temps réel" width="850" />
</p>

> [!NOTE]
> **✨ Projet Vibe-Codé avec IA** — FileMint est une application conçue et **vibe-codée avec une IA** (Google DeepMind Antigravity). L'ensemble des moteurs Rust, de l'interface React & Tailwind et des intégrations système a été développé en pair programming interactif.

---

## 🌟 Principes Fondateurs

- **🔒 100% Local & Privé :** Zéro cloud, aucun compte, aucune télémétrie. Vos fichiers ne quittent jamais votre machine.
- **⚡ Performance Native :** Moteur d'optimisation d'images et PDF multi-threadé en Rust (`image`, `image-webp`, `oxipng`, `lopdf`, `rayon`) et compression vidéo locale via FFmpeg.
- **🛡️ Non Destructif :** Vos originaux restent intacts ; sorties vers des sous-dossiers dédiés avec gestion anti-écrasement.
- **👁️ Comparateur Temps Réel :** Affichage côte à côte véritable et curseur avant/après interactif avec estimation exacte en mémoire (métadonnées EXIF incluses).
- **🌍 Interface Multilingue :** Disponible en **français**, **anglais**, **espagnol** et **allemand**.
- **🪟 Intégration Système Complète :** Icône dans la zone de notification avec mini dropzone (Windows/macOS/Linux), menu contextuel Windows (moderne & classique), mise à jour automatique `.app` sur macOS (vérifiée au démarrage puis toutes les 3 h), dossiers surveillés et support Linux.

---

## 📸 Aperçu de l'Interface

| Écran d'accueil & Dépôt | Compression vidéo locale (FFmpeg) |
|:---:|:---:|
| <img src="docs/screenshots/dropzone.png" alt="Dépôt" width="420" /> | <img src="docs/screenshots/video-compression.png" alt="Compression vidéo locale" width="420" /> |
| **Profils de compression PDF** | **Conversion PDF vers Image** |
| <img src="docs/screenshots/pdf-compression.png" alt="Profils de compression PDF" width="420" /> | <img src="docs/screenshots/pdf-to-image.png" alt="Conversion PDF vers image" width="420" /> |
| **Bilan & Économies disque** | **Paramètres & Zone de notification** |
| <img src="docs/screenshots/results-summary.png" alt="Bilan" width="420" /> | <img src="docs/screenshots/settings.png" alt="Paramètres et zone de notification" width="420" /> |

---

## 🚀 Fonctionnalités Clés

### 🖼️ Optimisation & Conversion d'Images
- **Dimensions & Géométrie Intelligente :** Pixels, pourcentages, limitation maximale (*Max bounds*) avec synchronisation du ratio, rotations (90°/180°/270°), miroirs et effets de couleur (Niveaux de gris, Sépia, Négatif / Inversé, Noir & Blanc pur seuillé). La détection sémantique reconnaît intelligemment 100% et les dimensions d'origine.
- **Estimation Empirique en Direct :** Calcul en temps réel par encodage en mémoire sous Rust (image non redimensionnée jusqu'à 1600 px pour JPEG/WebP/PNG exacts, grille 4×4 de tuiles 64×64 pour AVIF et poids EXIF inclus).
- **Mode Taille Cible (Ko / Mo max) :** Fixez un plafond strict (200 Ko, 500 Ko, 1 Mo, 2 Mo, 5 Mo, sur-mesure). FileMint détermine la qualité optimale et le sous-échantillonnage Lanczos par dichotomie.
- **Qualité & Sans perte :** Curseur 10–100 avec vrai WebP avec perte (`image-webp`), qualité toujours active sur les formats avec perte (`WebP`, `JPEG`, `AVIF`, à 85% par défaut), mode sans perte (PNG/WebP), et *Sans compression* réservé à `Original` / `PNG`.
- **Profils Personnalisés (Import / Export) :** Sauvegardez vos propres préréglages, exportez-les au format JSON et importez-les d'une machine à l'autre.
- **Vie privée & Métadonnées :** Suppression sélective des coordonnées GPS ou nettoyage EXIF intégral, avec préservation EXIF sur WebP.
- **Formats :** JPEG, PNG (avec transparence), WebP, AVIF, BMP, GIF et TIFF.
- **Images vers PDF :** Assemblez un lot ordonné d'images en un seul PDF multi-pages localement, avec format de page (`A4`, `Letter` ou *Ajusté à l'image*), orientation (`Auto` / `Portrait` / `Paysage`), marges, qualité JPEG et aplatissement des transparences sur fond blanc.

### 🎬 Compression Vidéo Locale (FFmpeg)
- **Via votre FFmpeg installé :** Détection automatique de `ffmpeg` / `ffprobe` (`PATH`, `winget`, Homebrew), ou chemin manuel configurable dans *Paramètres → Vidéos*.
- **Formats en entrée & sortie :** Convertit `MP4`, `MOV`, `MKV`, `WebM`, `AVI` et `M4V` vers **MP4 (H.264)**, **MP4 (H.265 / HEVC)**, **WebM (VP9)** ou **MP4 (AV1)** selon les encodeurs disponibles.
- **Profils & options :** 3 profils calibrés en CRF (*Haute qualité*, *Équilibré*, *Compact*), résolution maximale (`Originale` / `1080p` / `720p` / `480p`), suppression de la piste audio et nettoyage des métadonnées.
- **Progression indépendante :** Suivi en pourcentage en direct et annulation dédiée, indépendamment des lots d'images et de PDF.

### 🛡️ Filigrane pour Documents Sensibles (Images & PDF)
- **Aplati & Non Effaçable :** Incruste le filigrane (diagonale répétée ou centré) directement dans les pixels des images et des pages PDF rastérisées, impossible à retirer dans un éditeur PDF.
- **Personnalisable & Privé :** Texte par défaut (`Confidentiel`, modifiable dans les paramètres), ajout rapide **+ Date du jour**, aperçu temps réel, opacité, taille, angle, espacement et couleurs — 100% hors-ligne avec suppression des métadonnées EXIF sur les images.

### 📄 Suite Complète PDF (Compression, Fusion, Découpage, Filigrane, Sécurité & Conversion en Images)
- **Mot de passe PDF (AES-256) & Nettoyage des métadonnées :** Protégez vos PDF sensibles par chiffrement standard PDF 2.0 **AES-256** (clé aléatoire 256 bits + permissions), retirez un mot de passe connu ou supprimez champs `/Info`, flux XMP, miniatures intégrées et annotations — 100% hors-ligne.
- **Organisation des pages (Réordonner, Pivoter, Supprimer) :** Grille visuelle avec glisser-déposer, rotation ±90° et suppression/restauration des pages avant export sans perte vectorielle.
- **3 Profils Dédiés + Profils PDF Personnalisés :** *Lisible* (~200–250 DPI), *Équilibré* (~150 DPI) et *Compact* (~100 DPI), plus vos propres préréglages dédiés à la compression PDF (réutilisables dans le Studio, le Lot Express et le system tray). Les PDF déjà optimisés ne grossissent jamais et l'export est désactivé si aucun gain n'est possible.
- **Compression par Taille Cible :** Respectez les limites de poids imposées par les portails administratifs et courriels.
- **Optimisation Structurelle :** Recompression FlateDecode et nettoyage d'objets sans altérer les textes sélectionnables ni les liens vectoriels.
- **Fusion de PDF :** Combinez plusieurs documents PDF en un fichier unique ordonné avec nommage personnalisé et décompte des pages en direct.
- **Découpage & Extraction de Pages :** Grille visuelle de vignettes des pages, sélection par plages (ex : `1, 3-5, pairs, impairs`), extraction dans un PDF dédié ou découpage de toutes les pages en fichiers distincts.
- **Conversion PDF vers Image (`JPG`, `JPEG`, `PNG`, `WebP`) :** Exportez tout ou partie des pages du PDF actif en fichiers image haute fidélité :
  - Extension exacte au choix : **`JPG`**, **`JPEG`**, **`PNG`** ou **`WebP`**.
  - Choix de la résolution (**72 / 150 / 200 / 300 DPI**) avec aperçu des dimensions réelles en pixels.
  - Réglage de la qualité (10–100%), mode **WebP sans perte**, et option **fond transparent** (`PNG` / `WebP`).
  - Nommage automatique avec zéro initial (`{nom}_page_01.{ext}`) pour un tri naturel dans l'Explorateur.

### 📥 Zone de Notification & Mini Dropzone
- **Dépôt Rapide :** Icône multi-plateforme (`Windows`, `macOS`, `Linux`) avec mini dropzone accessible au clic ou via un raccourci global configurable (défaut `Ctrl+Alt+M` / `⌘⌥M`).
- **Réglages Dédiés :** Lancement automatique au dépôt, réduction dans la zone de notification à la fermeture et choix des profils par défaut Image (y compris personnalisés), PDF (y compris personnalisés) et Vidéo dans *Paramètres → Général*.

### 📂 Dossiers de Surveillance Automatique
- **Surveillance Multi-Dossiers :** Configurez autant de dossiers surveillés que vous le souhaitez, avec exécution asynchrone indépendante en arrière-plan.
- **Profils & Destinations Personnalisés :** Associez à chaque dossier surveillé son propre profil d'optimisation (Web, Qualité, Léger ou profil sur-mesure) et son dossier de sortie dédié.
- **Mode Boîte de Dépôt :** Option pour supprimer le fichier source après traitement réussi (idéal pour les dossiers temporaires de transit).
- **Contrôle & Retour Visuel :** Nommez et activez/désactivez chaque règle individuellement, avec pastille animée et compteur dynamique dans l'en-tête (`Surveillance active (2)`).

### 📊 Statistiques d'Impact & Renommage
- **Compteur à Vie :** Suivez le cumul d'espace disque économisé et de fichiers traités (100% local, réinitialisable).
- **Masques Dynamiques Contextuels :** Renommez vos lots avec `{nom}`, `{profil}`, `{largeur}`, `{qualite}`, `{date}`, `{index}`.
- **Destinations Flexibles :** Sous-dossier dédié (par défaut), même dossier avec suffixe `(1)`, ou dossier fixe personnalisé.

---

## 💻 Téléchargement & Installation

Téléchargez la dernière version sur la page [**GitHub Releases**](https://github.com/duboiss/FileMint/releases) :

| Système d'exploitation | Formats disponibles |
|---|---|
| **Windows** (10 / 11) | Installateur NSIS (`.exe`) |
| **macOS** (Apple Silicon & Intel) | Image disque (`.dmg`) avec mise à jour automatique intégrée |
| **Linux** (Debian, Ubuntu, etc.) | Paquet `.deb` & binaire autonome `.AppImage` |

> [!TIP]
> **Avertissement Windows SmartScreen :** En tant que logiciel open source sans certificat payant d'entreprise, Windows peut afficher un écran bleu au premier lancement. Cliquez sur **« Informations complémentaires »** puis **« Exécuter quand même »**.
>
> **Avertissement macOS Gatekeeper (Première installation) :** En l'absence de certificat payant Apple Developer ID, macOS place l'application téléchargée en quarantaine lors de la première installation. Si macOS affiche *"FileMint.app est endommagé et ne peut pas être ouvert"*, ouvrez le Terminal et exécutez :
> ```bash
> xattr -cr /Applications/FileMint.app
> ```
> Les mises à jour suivantes remplacent ensuite automatiquement `FileMint.app` depuis le DMG, retirent la quarantaine et relancent l'application sans glisser-déposer manuel.

---

## 🛠️ Développement & Compilation

```bash
# Cloner et installer
git clone https://github.com/duboiss/FileMint.git && cd FileMint
npm install

# Lancer en mode développement (Hot Reload)
npm run tauri dev

# Compiler les binaires de production
npm run tauri build
```

---

## ⚖️ Licence

Sous licence open source [**MIT**](LICENSE). Copyright (c) 2026 Steven DUBOIS et contributeurs FileMint.
