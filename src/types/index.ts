export type FileType = 'image' | 'pdf' | 'video' | 'unknown';

export type ImageConfigTab = 'presets' | 'manipulate' | 'resize' | 'compress' | 'convert' | 'watermark' | 'to_pdf';
export type ImagePreset = string;
export type MetadataPolicy = 'KeepAll' | 'RemoveGps' | 'RemoveAll';

export interface CustomProfile {
  id: string;
  name: string;
  options: ImageTransformOptions;
  createdAt: number;
}

export interface FileItem {
  path: string;
  name: string;
  sizeBytes: number;
  fileType: FileType;
  format: string;
  width?: number;
  height?: number;
  hasGps?: boolean;
  hasExif?: boolean;
}

export type ResizeMode =
  | { type: 'None' }
  | { type: 'Percentage'; percent: number }
  | { type: 'Exact'; width: number; height: number }
  | { type: 'MaxBounds'; maxWidth: number; maxHeight: number };

export type OutputFormat = 'Original' | 'Jpeg' | 'Png' | 'Webp' | 'Avif';

export type ColorFilter = 'none' | 'grayscale' | 'sepia' | 'invert' | 'binarize';

export interface ImageWatermarkOptions {
  text: string;
  mode: WatermarkMode;
  opacity: number; // 10 - 80
  font_size: number; // 12 - 64 (relative scale factor)
  angle: number; // -60 to 60 deg
  spacing: number; // 60 - 200 percent
  color: string; // hex color
}

export interface ImageTransformOptions {
  resize_mode: {
    None?: null;
    Percentage?: { percent: number };
    Exact?: { width: number; height: number };
    MaxBounds?: { max_width: number; max_height: number };
  };
  maintain_aspect_ratio: boolean;
  do_not_upscale: boolean;
  format: OutputFormat;
  quality: number; // 1 - 100
  lossless: boolean;
  rotation: number; // 0, 90, 180, 270
  flip_horizontal: boolean;
  flip_vertical: boolean;
  grayscale: boolean;
  color_filter?: ColorFilter;
  metadata_policy: MetadataPolicy;
  compress?: boolean;
  target_size_kb?: number | null;
  watermark?: ImageWatermarkOptions | null;
}

export type PdfProfile = 'Readable' | 'Balanced' | 'Compact';

export interface PdfCompressionOptions {
  profile: PdfProfile;
  optimize_structure: boolean;
  recompress_images: boolean;
  target_size_kb?: number | null;
}

export interface PdfCustomProfile {
  id: string;
  name: string;
  options: PdfCompressionOptions;
  createdAt: number;
}

export type PdfToolMode =
  | 'compress'
  | 'merge'
  | 'split'
  | 'organize'
  | 'to_image'
  | 'watermark'
  | 'security'
  | 'metadata';
export type PdfSplitAction = 'single_pdf' | 'separate_pdfs';
export type PdfImageFormat = 'jpg' | 'jpeg' | 'png' | 'webp';

export type WatermarkMode = 'tiled' | 'center';
export type WatermarkImageFormat = 'jpg' | 'png' | 'webp';

export interface WatermarkOptions {
  text: string;
  mode: WatermarkMode;
  opacity: number; // 10 - 80
  fontSize: number; // 12 - 64 (relative scale factor)
  angle: number; // -60 to 60 deg
  spacing: number; // 60 - 200 percent
  color: string; // hex color
  pdfDpi: number; // 150 | 200
  imageFormat: WatermarkImageFormat;
  imageQuality: number; // 10 - 100
}

export interface PdfToImageOptions {
  format: PdfImageFormat;
  dpi: number; // 72 | 150 | 200 | 300
  quality: number; // 1 - 100
  lossless: boolean;
  transparent_bg: boolean;
}

export interface PdfPageImageResult {
  output_path: string;
  file_name: string;
  size_bytes: number;
}

export type ImagesToPdfPageSize = 'a4' | 'letter' | 'fit_image';
export type ImagesToPdfOrientation = 'auto' | 'portrait' | 'landscape';

export interface ImagesToPdfOptions {
  page_size: ImagesToPdfPageSize;
  orientation: ImagesToPdfOrientation;
  margin_pt: number;
  jpeg_quality: number;
  output_name: string;
}

export type PdfSecurityAction = 'protect' | 'unlock';
export type PdfSecurityTabMode = 'password' | 'metadata';

export type QuickDropFileType = 'image' | 'pdf' | 'video';
export type QuickDropPdfAction = PdfProfile | 'metadata_strip' | 'watermark' | (string & {});

export type VideoOutputFormat = 'mp4_h264' | 'mp4_h265' | 'webm_vp9' | 'mp4_av1';
export type VideoProfile = 'high' | 'balanced' | 'compact';
export type VideoMaxResolution = 'original' | 'p1080' | 'p720' | 'p480';

export interface VideoCompressionOptions {
  output_format: VideoOutputFormat;
  profile: VideoProfile;
  max_resolution: VideoMaxResolution;
  strip_audio: boolean;
  strip_metadata: boolean;
}

export interface FfmpegStatus {
  available: boolean;
  ffmpeg_path: string | null;
  ffprobe_path: string | null;
  version: string | null;
  source: string | null;
  encoders?: string[];
}

export interface VideoInfo {
  path: string;
  duration_secs: number;
  width: number;
  height: number;
  codec: string;
  fps: number | null;
  has_audio: boolean;
  file_size_bytes: number;
  thumbnail_data_url: string | null;
}

export interface PdfSecurityOptions {
  action: PdfSecurityAction;
  password: string;
  confirmPassword: string;
  allow_print: boolean;
  allow_copy: boolean;
  allow_modify: boolean;
}

export interface PdfOrganizePageItem {
  /** Unique client key to preserve identity across drag/reorder/duplicate. */
  id: string;
  /** 1-based original page number in the source PDF. */
  page_number: number;
  /** Accumulated relative rotation in degrees (normalized mod 360). */
  rotation_delta: number;
  /** Soft-deleted flag so users can undo deletions before saving. */
  deleted: boolean;
  /** Optional path of an inserted external PDF; undefined means the active PDF. */
  source_path?: string;
  /** Short filename displayed for pages inserted from another PDF. */
  source_name?: string;
}

export interface PdfMetadataField {
  key: string;
  value: string;
}

export interface PdfMetadataSummary {
  is_encrypted: boolean;
  info_fields: PdfMetadataField[];
  has_xmp_metadata: boolean;
  thumbnail_count: number;
  annotation_count: number;
}

export interface PdfMetadataStripOptions {
  strip_info: boolean;
  strip_xmp: boolean;
  strip_thumbnails: boolean;
  strip_annotations: boolean;
}

export interface PdfDocumentInfo {
  path: string;
  total_pages: number;
  file_size_bytes: number;
}

export interface PdfPreviewResponse {
  original_page_pdf_base64: string;
  compressed_page_pdf_base64: string;
  original_bytes: number;
  estimated_bytes: number;
  saved_percentage: number;
  total_pages: number;
}

export type DestinationMode =
  | 'FileMintSubfolder'
  | 'SameAsOriginal'
  | { Custom: string };

export interface DestinationConfig {
  mode: DestinationMode;
  custom_suffix: string | null;
  naming_pattern?: string | null;
  overwrite_existing: boolean;
  subfolder_name?: string | null;
}

export interface PreviewResult {
  data_url: string;
  original_data_url?: string | null;
  original_width: number;
  original_height: number;
  new_width: number;
  new_height: number;
  original_bytes: number;
  estimated_bytes: number;
  saved_percentage: number;
  transparency_loss_warning: boolean;
  effective_quality?: number | null;
}

export interface ProgressEventPayload {
  current_index: number;
  total_items: number;
  current_file: string;
  success: boolean;
  error_message: string | null;
  saved_bytes: number;
  file_progress?: number | null;
}

export interface ItemSummary {
  file_name: string;
  original_size: number;
  final_size: number;
  success: boolean;
  error: string | null;
  output_path: string | null;
}

export interface BatchSummary {
  total_items: number;
  success_count: number;
  failure_count: number;
  total_original_bytes: number;
  total_final_bytes: number;
  total_saved_bytes: number;
  items: ItemSummary[];
  cancelled: boolean;
  operation?:
    | 'optimize'
    | 'pdf_to_image'
    | 'watermark'
    | 'images_to_pdf'
    | 'pdf_security'
    | 'pdf_organize'
    | 'pdf_metadata';
}

export interface UpdateInfo {
  has_update: boolean;
  latest_version: string;
  release_notes_url: string;
  download_url?: string | null;
  asset_name?: string | null;
  asset_size?: number | null;
  sha256?: string | null;
  is_downloaded?: boolean;
}

export interface UpdateProgressPayload {
  downloaded_bytes: number;
  total_bytes: number;
  percent: number;
}

export type ContextMenuMode = 'disabled' | 'modern' | 'classic';

export interface ContextMenuStatus {
  enabled: boolean;
  mode: ContextMenuMode;
}

export type ThemeMode = 'system' | 'light' | 'dark';

export interface WatchFolderRule {
  id: string;
  name?: string;
  enabled: boolean;
  watch_path: string;
  output_path: string | null;
  delete_source: boolean;
  profile_id?: string | null;
  image_options?: ImageTransformOptions | null;
  pdf_profile_id?: string | null;
  pdf_options?: PdfCompressionOptions | null;
  video_profile_id?: string | null;
  video_options?: VideoCompressionOptions | null;
  ffmpeg_path?: string | null;
}

export interface WatchFolderConfig {
  rules?: WatchFolderRule[];
  enabled: boolean;
  watch_path: string;
  output_path: string | null;
  delete_source: boolean;
  image_options?: ImageTransformOptions | null;
  pdf_profile_id?: string | null;
  pdf_options?: PdfCompressionOptions | null;
  video_profile_id?: string | null;
  video_options?: VideoCompressionOptions | null;
  ffmpeg_path?: string | null;
  profile_id?: string | null;
}

export interface WatchProcessedEvent {
  rule_id?: string | null;
  file_name: string;
  input_path: string;
  output_path: string;
  original_bytes: number;
  final_bytes: number;
  saved_bytes: number;
  success: boolean;
  error?: string | null;
}

export interface AppConfig {
  language?: string | null;
  theme?: string | null;
  context_menu_mode?: string | null;
  naming_pattern?: string | null;
  subfolder_name?: string | null;
  default_dest_mode?: string | null;
  custom_folder?: string | null;
  default_tab?: string | null;
  default_preset?: string | null;
  update_check?: boolean | null;
  auto_switch_to_file?: boolean | null;
  lifetime_saved_bytes?: number | null;
  lifetime_files_count?: number | null;
  custom_profiles?: CustomProfile[] | null;
  watch_folders?: WatchFolderRule[] | null;
  ffmpeg_path?: string | null;
  tray_enabled?: boolean | null;
  tray_auto_start?: boolean | null;
  minimize_to_tray_on_close?: boolean | null;
  tray_shortcut?: string | null;
  tray_image_profile?: string | null;
  tray_pdf_profile?: string | null;
  tray_video_profile?: string | null;
  custom_pdf_profiles?: PdfCustomProfile[] | null;
}

export interface AppToast {
  id: string;
  title: string;
  description?: string;
  type?: 'success' | 'info' | 'warning' | 'error';
}
