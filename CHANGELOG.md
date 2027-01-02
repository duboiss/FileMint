# Changelog

All notable changes to FileMint are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [1.11.0](https://github.com/duboiss/FileMint/compare/v1.10.0...v1.11.0) - 2027-01-02

### Added

- [feat(pdf): add live custom output file name across all PDF tabs](https://github.com/duboiss/FileMint/commit/817cee68c0dc2d66328f3e91fbe68160c627333f)
- [feat(watch): support video and per-rule PDF profiles with safe background encoding](https://github.com/duboiss/FileMint/commit/11c2ade59d436094b721a9a6cf470d5058e72f64)
- [feat(pdf): add insert-PDF plus card at the end of Pages grid](https://github.com/duboiss/FileMint/commit/0dc67607be57188e51b3ec6cd34ab54efaa30043)
- [feat(pdf): allow inserting pages from external PDFs in Pages organizer](https://github.com/duboiss/FileMint/commit/c7bd9421f83c92d453d03589b9d6830af01ef0ff)
- [feat(watermark): add plain-language helper text for PDF DPI choices](https://github.com/duboiss/FileMint/commit/3fafb5b9e1b100bb910e32fdabde90461c26a6a7)
- [feat(pdf): hide Protect/Unlock selector when encryption state is detected](https://github.com/duboiss/FileMint/commit/839739f4862fea41eacac0c87ebb7c3d0cc15a01)
- [feat(tray): add bounded recent files history with open-folder actions](https://github.com/duboiss/FileMint/commit/ca6cbdd9e3f8d46b0685faa6e52ca7982a5d1ed3)

### Fixed

- [fix(pdf): decode PDFDocEncoding and UTF-8 BOM metadata text strings](https://github.com/duboiss/FileMint/commit/e04ab19ca081dc78afb2c52607f443e8315db8b4)
- [fix(pdf): localize metadata field labels and prevent mid-word wrapping](https://github.com/duboiss/FileMint/commit/da828ce289adb55193f7c64d42268aa9d3f0b7d5)
- [fix(pdf): keep export disabled while rechecking an already-optimal PDF](https://github.com/duboiss/FileMint/commit/2c774d7bbb4cf83da153e110168471b87521d3f3)

### Changed

- [docs: add video compression screenshot and update READMEs for v1.10.0](https://github.com/duboiss/FileMint/commit/33dd506ab595449afd626cddbdaa47a6e5b45c02)
- [chore(pdf): remove redundant insert-PDF button from Pages sidebar](https://github.com/duboiss/FileMint/commit/18cb3f558b09b94117cc25022206a65d4bd9cb61)
- [chore(i18n): mention adding pages in PDF Pages subtitle](https://github.com/duboiss/FileMint/commit/a30f62ebce661325ed214eaf938d61c0fd480650)

## [1.10.0](https://github.com/duboiss/FileMint/compare/v1.9.0...v1.10.0) - 2027-01-01

### Added

- [feat(pdf): add custom compression-only profiles across studio, tray, and express batch](https://github.com/duboiss/FileMint/commit/20c8b90117b8a6164a50f06e32b2828e95833a03)
- [feat(tray): support custom image profiles in Settings and mini dropzone](https://github.com/duboiss/FileMint/commit/74339a395a5b91116cb7c4e03d00f764d7733ae1)
- [feat(tray): add configurable default image, PDF, and video profiles in Settings](https://github.com/duboiss/FileMint/commit/5ef0fb54cbf07d6e04c1d150042c6be5a1accec6)
- [feat(pdf): disable compression export when no reduction is possible](https://github.com/duboiss/FileMint/commit/af3e7e88309f770c8b36b58eb47c969bc13fdf13)

### Fixed

- [fix(tray): always resync custom image profiles from config in tray window](https://github.com/duboiss/FileMint/commit/97b6dccc5106ae4c4c97d8cc76fa368493c86707)
- [fix(tray): replace deprecated icon_as_template with icon_templated](https://github.com/duboiss/FileMint/commit/b33d7e0736eb9935b915619a7ec6866564f6eb2f)
- [fix(pdf): keep original file verbatim when compression cannot reduce size](https://github.com/duboiss/FileMint/commit/86e9a009e586f2398e75e1242113d616eaaa0304)

## [1.9.0](https://github.com/duboiss/FileMint/compare/v1.8.0...v1.9.0) - 2027-01-01

### Added

- [feat(ui): show spinner, exporting label, and progress on submit button](https://github.com/duboiss/FileMint/commit/d3b6fcd6fe109d328d21db4b589a7532f3850690)
- [feat(ui): explain significant JPEG re-encoding size changes without compression](https://github.com/duboiss/FileMint/commit/a3a5b26532aedc2bc08bd61a5b65f6a377cbdd0d)
- [feat(tray): add configurable global keyboard shortcut for mini dropzone](https://github.com/duboiss/FileMint/commit/d29565369ff7c47f7fc37c69f564d94e90e9feff)
- [feat(tray): add cross-platform system tray with mini dropzone popover](https://github.com/duboiss/FileMint/commit/4eccd30e23d1705b0d5dca3b6e23794ecad407ad)

### Fixed

- [fix(ui): hide frozen 0% during export and explain larger outputs inline](https://github.com/duboiss/FileMint/commit/68f3f31f28d55f6324e9098b9eb5eb0b42711767)
- [fix(image): eliminate preview resampling errors and sample AVIF with 4x4 grid](https://github.com/duboiss/FileMint/commit/719de57aed44d9c84746d5af74f675581d746afa)
- [fix(image): always enable quality on lossy formats and remove Source badge](https://github.com/duboiss/FileMint/commit/bdba7832485cbd989719697e894df95f23d447a7)
- [fix(image): include EXIF overhead in preview estimate and avoid label flash](https://github.com/duboiss/FileMint/commit/28ca17c64aadf63d6eb938392d9dcf0bc39845f1)
- [fix(ui): hide misleading 100% slider and show matched source quality](https://github.com/duboiss/FileMint/commit/1dbdacfd52f33aa9195ac259446e2a57677ea2ae)
- [fix(tray): show profile selector only after file type is detected](https://github.com/duboiss/FileMint/commit/b26d38b523a5b1a7d33a4b664a29d142cea1722d)
- [fix(image): clear carried-over lossless flag on preset_none and fix quality badge layout](https://github.com/duboiss/FileMint/commit/2283dbf79922697267f1e986bfde442e27419570)
- [fix(image): align PNG/WebP/AVIF/metadata compression and size estimates](https://github.com/duboiss/FileMint/commit/96952cf40426c41db1c321d583db85b28ca44324)
- [fix(image): encode lossy WebP with quality via image-webp](https://github.com/duboiss/FileMint/commit/a3dbd602c7da34302966b3bd6590d457950f0d14)
- [fix(image): match source JPEG quality on rotation and warn when output grows](https://github.com/duboiss/FileMint/commit/d0423e32e23663d36ab3adf00ecada5b59b2dace)
- [fix(watermark): localize default text and allow clearing input cleanly](https://github.com/duboiss/FileMint/commit/d01c2ba4bf33a4c8d4dc5eb68efb9ae6202e7736)

### Changed

- [style: rustfmt image_processor](https://github.com/duboiss/FileMint/commit/d51a2d683d1c1178ee7ea1834294dc0395b4b8b3)
- [ci: remove dependabot configuration](https://github.com/duboiss/FileMint/commit/7c9bcd0703459b2576366d4b97a3b39e62fb9f6d)

## [1.8.0](https://github.com/duboiss/FileMint/compare/v1.7.77...v1.8.0) - 2027-01-01

### Added

- [feat(ui): redesign the FileMint workspace](https://github.com/duboiss/FileMint/commit/55ee94eea09e6682fb916769e0faf79227c8be1a)

### Fixed

- [fix(ui): align config toasts, clarify PDF batch guards, migrate tokens, and drop demo assets](https://github.com/duboiss/FileMint/commit/d1dfbd257da4dad83fdfdf4915b400ca03dbf568)

## [1.7.77](https://github.com/duboiss/FileMint/compare/v1.7.76...v1.7.77) - 2026-12-31

### Added

- [feat(batch): isolate image, PDF, and video batches with per-type cancel](https://github.com/duboiss/FileMint/commit/dc52c761eed86f1ef17c74f147a1aaf524540c48)

### Fixed

- [fix(ui): anchor config-screen toasts below preview toolbar to clear progress card](https://github.com/duboiss/FileMint/commit/e75c5ea2c8e5477e0ef13deed1c76a10222ef997)
- [fix(ui): keep open files instead of returning to home and isolate concurrent batch progress](https://github.com/duboiss/FileMint/commit/21766eb69c95d4beb8f5ab02954a6231b486198d)
- [fix(ui): show toast only when a single image finishes processing](https://github.com/duboiss/FileMint/commit/a4e5c353411cb674ff541cc49825b13e8f4e167f)

## [1.7.76](https://github.com/duboiss/FileMint/compare/v1.7.75...v1.7.76) - 2026-12-31

### Added

- [feat(updater): check for updates every 3 hours while app remains open](https://github.com/duboiss/FileMint/commit/0bc4639cfcf99cd87d8e2442d586a028e535d7a4)
- [feat(video): lock settings sidebar and show inline progress bar during encoding](https://github.com/duboiss/FileMint/commit/06e53703882e6d576bf8c505dfaacc13343f0548)
- [feat(ui): show batch spinner and percentage inside active file tab instead of header](https://github.com/duboiss/FileMint/commit/10a5fee9b979b1009977069bcccf7307d894128b)

### Fixed

- [fix(ui): position floating toast above footer Launch button](https://github.com/duboiss/FileMint/commit/bd96e49339ce27c0006de0d002be9b1b8a2a8cc7)
- [fix(ui): show toast only on batch cancel without opening fullscreen summary](https://github.com/duboiss/FileMint/commit/3d41af46ad9c3fb58f1610413e29419660104376)
- [fix(ui): show clear stopped message and amber status when batch is cancelled](https://github.com/duboiss/FileMint/commit/64b79daeef0966a2e16b397fdcacc560ef729679)

### Changed

- [refactor(ui): remove full-page BatchProgress screen and keep active tab visible](https://github.com/duboiss/FileMint/commit/007196a2eabe385c9e6de7ea438c887b25616237)

## [1.7.75](https://github.com/duboiss/FileMint/compare/v1.7.74...v1.7.75) - 2026-12-31

### Added

- [feat(video): add H.265 (HEVC), WebM (VP9), and AV1 output formats with encoder detection](https://github.com/duboiss/FileMint/commit/f3d1966567abe13aa677533ef33f4b18e09df6f0)

### Fixed

- [fix(ui): return to config screen during background batch and reopen queued files](https://github.com/duboiss/FileMint/commit/d62f592e6eb6b31cf8723f7846fbd036b587f466)

### Changed

- [chore(i18n): update home Videos card subtitle for all output codecs](https://github.com/duboiss/FileMint/commit/a4146cd230197a3dba1548c9f0ce621447d2cda7)
- [refactor(ui): remove redundant Optimize (Quality Profile) footer button](https://github.com/duboiss/FileMint/commit/bea3b4e0b5402f0966b9c05b6617576abe9cdddd)

## [1.7.74](https://github.com/duboiss/FileMint/compare/v1.7.73...v1.7.74) - 2026-12-31

### Added

- [feat(ui): keep batch counter honest and add live background batch pill](https://github.com/duboiss/FileMint/commit/daabf772d03fbf7b87ede48918a3c6d73a1af615)
- [feat(ui): add Videos card with FFmpeg required badge on home dropzone](https://github.com/duboiss/FileMint/commit/83f0a5812e65b25cc4666ec41533e03899d1d822)
- [feat(ui): replace All with Multiples checkboxes in Export PDF tab](https://github.com/duboiss/FileMint/commit/df1b2060d1ebe1f24303c509ca21188757250db8)
- [feat(ui): rename tab to Export PDF and add current/all image scope selector](https://github.com/duboiss/FileMint/commit/82bd34836715d9c31f9aeb981378ed3392e316cf)
- [feat(watermark): add full color picker and hex input](https://github.com/duboiss/FileMint/commit/5fc85cf7e481132690374651207e2d8acc4f85b2)
- [feat(watermark): unify image watermark into Rust processing pipeline](https://github.com/duboiss/FileMint/commit/1eb1142dfb37fc15bcceeaee5825f2d3cd2eafe1)
- [feat(video): add local FFmpeg MP4 (H.264) compression and Express Batch support](https://github.com/duboiss/FileMint/commit/511de461a8fb17aa588b819f0077dde2e64371e2)
- [feat(quick-drop): allow opening Express Batch without losing active session](https://github.com/duboiss/FileMint/commit/9479ae43a0b2ffc38508278c8473ad21852c624e)

### Fixed

- [fix(video): unify progress bar percentage, cap H.264 bitrate, and prevent bloat](https://github.com/duboiss/FileMint/commit/d715eab962eee9b026a8e681b54f1f6c226a0135)
- [fix(ui): shorten To PDF tab label, localize US Letter, and move output name first](https://github.com/duboiss/FileMint/commit/444da48ad48dc0ba48bd1bbc2bfe7007a9c2eaa8)
- [fix(preview): prevent image cropping and tiny collapsed split preview on resize](https://github.com/duboiss/FileMint/commit/281b073b837c2751243d13daf33a13959d4c7035)
- [fix(ui): hide active dot on Presets tab when preset is custom](https://github.com/duboiss/FileMint/commit/92e80da452d6dd06e73293eff6aa3cc98dcafa78)
- [fix(ui): hide active dot on Presets tab when preset_none is selected](https://github.com/duboiss/FileMint/commit/c20b75bcc2f02b860e148369e24d52f2d2c209ac)
- [fix(ui): remove blinking pulse animation from active tab indicator dots](https://github.com/duboiss/FileMint/commit/1b3ff4f10a5d484a244bb4adffdf106ad906ce03)
- [fix(ui,image): Escape in QuickDrop, active dots on all tabs, preview toolbar wrap, compression toggle Q=82](https://github.com/duboiss/FileMint/commit/e3db5e130ef008232ddb74f0399bdaa6dbbd03be)

### Performance

- [perf(preview): speed up AVIF preview estimation with speed 10 and 240px sample](https://github.com/duboiss/FileMint/commit/9840a2bf54e5ca2c2421a4776acfb43676ba2226)

### Changed

- [test(ui): verify Create PDF button disables when all images are unchecked](https://github.com/duboiss/FileMint/commit/ea8d18a2f86f042bfe0c8d4eb42be89e4315e073)

## [1.7.73](https://github.com/duboiss/FileMint/compare/v1.7.72...v1.7.73) - 2026-12-30

### Added

- [feat(quick-drop): add Express Batch dropzone mode for homogeneous image or PDF lots](https://github.com/duboiss/FileMint/commit/2428f6a8fba805eecfd902588b0a008b54fe915b)

### Fixed

- [fix(image): cap JPEG quality at 92 when compression is disabled to prevent file inflation](https://github.com/duboiss/FileMint/commit/c157870518af8b31002a48514c3425d3b31b7760)

### Changed

- [test: add invariant test suites for image, PDF, and store settings coherence](https://github.com/duboiss/FileMint/commit/7e0c9af58cfbf09cba1ff0e10000239d4bad0288)

## [1.7.72](https://github.com/duboiss/FileMint/compare/v1.7.71...v1.7.72) - 2026-12-28

### Fixed

- [fix(ui): reserve scrollbar gutter to prevent layout shift across tabs](https://github.com/duboiss/FileMint/commit/66cf4a3080554c8996f983c17641238d1c58be30)
- [fix(ui): unify ImageConfigPanel tabs with icons and equal sizing](https://github.com/duboiss/FileMint/commit/656c2dfdd6a6546179a4e67e63b15456cb88c996)
- [fix(ui): split PDF Security and Metadata into uniform 4x2 tabs](https://github.com/duboiss/FileMint/commit/53d302916d2964f1240c1d01d7615ba2440ac450)

## [1.7.71](https://github.com/duboiss/FileMint/compare/v1.7.70...v1.7.71) - 2026-12-28

### Changed

- [chore(dependabot): ignore incompatible typescript & plugin-react majors](https://github.com/duboiss/FileMint/commit/3c88efa41d44c46bbd037613dbe9b8d7785bd722)
- [chore(deps): upgrade 7 major npm & Cargo deps (Tailwind 4, Lucide 1, windows 0.62, oxipng 10, dirs 7, winreg 0.56)](https://github.com/duboiss/FileMint/commit/d33efc8aa758c2af145383b93a02537f63e3ca6b)

## [1.7.70](https://github.com/duboiss/FileMint/compare/v1.7.69...v1.7.70) - 2026-12-28

### Added

- [feat(pdf): add page organizer, metadata cleanup, split modules, and tests](https://github.com/duboiss/FileMint/commit/10d22c28a3f70fa56f8044ff2b0468bb27381a7f)
- [feat(pdf): add AES-256 password protection and unlock](https://github.com/duboiss/FileMint/commit/d0603a790b550ce2a7c02f85b40042f3172b95d8)
- [feat(watermark): simplify panel with configurable default text, update home & READMEs](https://github.com/duboiss/FileMint/commit/dfa8c2004144144d80ffaf4245e796c785e2a36c)

### Documentation

- [docs: expand sensitive document watermark section in all READMEs](https://github.com/duboiss/FileMint/commit/83f33c5d046f986af5b906511775581f0e1c0b28)

### Changed

- [Revert "docs: expand sensitive document watermark section in all READMEs"](https://github.com/duboiss/FileMint/commit/b83318436a6c359dbe5fb3d213d42fb236e863f0)
- [chore(copy): remove space in 100% across locales and READMEs](https://github.com/duboiss/FileMint/commit/494e172f3dd90236eb8aa4c72af42f06c749ad28)

## [1.7.69](https://github.com/duboiss/FileMint/compare/v1.7.68...v1.7.69) - 2026-12-28

### Added

- [feat(images-to-pdf): convert ordered images into multi-page PDF locally](https://github.com/duboiss/FileMint/commit/8ae967e6d93d0075153506bf72319ee08e86fe33)
- [feat(watermark): add local flattened watermark for sensitive images and PDFs](https://github.com/duboiss/FileMint/commit/8f05cf2203538268a0204169659ba03e26b93d2c)

## [1.7.68](https://github.com/duboiss/FileMint/compare/v1.7.67...v1.7.68) - 2026-12-28

### Added

- [feat(a11y): add focus trap, reduced-motion, html lang sync, and WAI-ARIA tabs](https://github.com/duboiss/FileMint/commit/9b41849d7a26a673a8e01aec6bc1299bf79a5b5f)

### Fixed

- [fix(a11y): upgrade light-mode contrast and add aria-label to form controls](https://github.com/duboiss/FileMint/commit/a7f7ac31da32a916e1768928d8766dfdf1007f5a)

### Performance

- [perf(build): lazy-load pdfjs-dist and silence final Vite chunk warning](https://github.com/duboiss/FileMint/commit/cf7bb5ed1a4b3a2ce160867b8d526ed2dc1fe534)

### Changed

- [test(ui): add React Testing Library tests for key UI flows](https://github.com/duboiss/FileMint/commit/6fe9a113c9b3ce29d35e63c370e52db18aca57c5)
- [ci: pin macOS runner to macos-15 and add Dependabot config](https://github.com/duboiss/FileMint/commit/84a2aa9e15fe314589646fd7b9e1494cc0333661)

## [1.7.67](https://github.com/duboiss/FileMint/compare/v1.7.66...v1.7.67) - 2026-12-27

### Fixed

- [fix(ui): show per-file folder icons only when outputs span multiple folders](https://github.com/duboiss/FileMint/commit/c3265081f32f88c3f3eae82eed44c385e555f1ae)

### Changed

- [ci: upgrade GitHub Actions to Node.js 24 versions (checkout v7, setup-node v7, codeql v4)](https://github.com/duboiss/FileMint/commit/dc08360ee09d386dc27dd33224d00e5571cdb8ce)

## [1.7.66](https://github.com/duboiss/FileMint/compare/v1.7.65...v1.7.66) - 2026-12-27

### Fixed

- [fix(windows): format explorer /select raw_arg properly for spaced paths](https://github.com/duboiss/FileMint/commit/59b59397f978b255378bb939c6ab83708f18e8e3)

## [1.7.65](https://github.com/duboiss/FileMint/compare/v1.7.64...v1.7.65) - 2026-12-27

### Changed

- [refactor: deduplicate SECURITY.md, add .editorconfig, split UI panels, lazy-load bundle](https://github.com/duboiss/FileMint/commit/9f252274ed435232edcf3d9ede1835ea25a8e473)

## [1.7.64](https://github.com/duboiss/FileMint/compare/v1.7.63...v1.7.64) - 2026-12-27

### Changed

- [refactor: split i18n locales, modularize store into slices, improve a11y](https://github.com/duboiss/FileMint/commit/473ea77057fc5d59e19fa5114cebbd882c626aa0)
- [test: add Vitest frontend suite, clear ESLint warnings, fix DEP0190](https://github.com/duboiss/FileMint/commit/fbc114c1e5aa50d390e9af56bceee19d850cc173)

## [1.7.63](https://github.com/duboiss/FileMint/compare/v1.7.62...v1.7.63) - 2026-12-27

### Fixed

- [fix(updater): automatically relaunch app after silent update on Windows and macOS](https://github.com/duboiss/FileMint/commit/f99d28e76c368281a46bbb75526765214c1113ef)

### Documentation

- [docs(security): add SECURITY.md vulnerability reporting and security policy](https://github.com/duboiss/FileMint/commit/0997ea44c971a9147661221a6e546ac2b0d658fd)

### Changed

- [chore(dx): add npm run release automation script and CHANGELOG.md](https://github.com/duboiss/FileMint/commit/45fc64a4c1f9062bf5077f4777b75db8576460bd)

## [1.7.62](https://github.com/duboiss/FileMint/compare/v1.7.61...v1.7.62) - 2026-12-27

### Added

- [feat(security): verify update downloads with SHA-256 checksums.txt (v1.7.62)](https://github.com/duboiss/FileMint/commit/93f840d)
- [feat(dx,ui): add ESLint (react-hooks), global ErrorBoundary and CI checks](https://github.com/duboiss/FileMint/commit/182dd96)

## [1.7.61](https://github.com/duboiss/FileMint/compare/v1.7.60...v1.7.61) - 2026-12-27

### Changed

- [ci(release): add explicit contents:write permissions and retries in prepare job](https://github.com/duboiss/FileMint/commit/d150819)
- [ci(release): create single draft release before matrix builds and clean up orphan duplicates](https://github.com/duboiss/FileMint/commit/89ae473)

### Documentation

- [docs: update READMEs (EN/FR), add ES/DE READMEs, refresh badges and screenshots](https://github.com/duboiss/FileMint/commit/abee49c)

## [1.7.60](https://github.com/duboiss/FileMint/compare/v1.7.59...v1.7.60) - 2026-12-27

### Added

- [feat(macos,ui): automate macOS DMG update swap and fix PdfPageGrid toolbar wrap (v1.7.60)](https://github.com/duboiss/FileMint/commit/a279234)

## [1.7.59](https://github.com/duboiss/FileMint/compare/v1.7.58...v1.7.59) - 2026-12-27

### Changed

- [chore(deps): update compatible npm and Cargo dependencies and fix rustfmt (v1.7.59)](https://github.com/duboiss/FileMint/commit/53bb05f)

## [1.7.58](https://github.com/duboiss/FileMint/compare/v1.7.57...v1.7.58) - 2026-12-27

### Fixed

- [fix(ui): fix black screen crash when switching PDF to split or image mode (v1.7.58)](https://github.com/duboiss/FileMint/commit/bdfcc57)

## [1.7.57](https://github.com/duboiss/FileMint/compare/v1.7.56...v1.7.57) - 2026-12-26

### Added

- [feat(i18n): add Spanish (es) and German (de) translations (v1.7.57)](https://github.com/duboiss/FileMint/commit/0e2a89d)

## [1.7.56](https://github.com/duboiss/FileMint/compare/v1.7.55...v1.7.56) - 2026-12-26

### Added

- [feat(pdf): add PDF to image conversion (JPG, JPEG, PNG, WebP) (v1.7.56)](https://github.com/duboiss/FileMint/commit/2d87f13)

## [1.7.55](https://github.com/duboiss/FileMint/compare/v1.7.54...v1.7.55) - 2026-11-13

### Fixed

- [fix(i18n): localize built-in profile names in UI and fix cargo fmt (v1.7.55)](https://github.com/duboiss/FileMint/commit/ec88cb5)

## [1.7.54](https://github.com/duboiss/FileMint/compare/v1.7.53...v1.7.54) - 2026-11-13

### Fixed

- [fix(core): comprehensive audit bug fixes across all 4 phases (v1.7.54)](https://github.com/duboiss/FileMint/commit/83fbccf)
