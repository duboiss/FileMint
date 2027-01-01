import { invoke } from '@tauri-apps/api/core';
import type { FileItem } from '../types';

interface FileMetadata {
  path: string;
  name: string;
  size_bytes: number;
  file_type: FileItem['fileType'];
  format: string;
  width?: number;
  height?: number;
  has_gps?: boolean;
  has_exif?: boolean;
}

export async function getFileMetadata(paths: string[]): Promise<FileItem[]> {
  const metadata = await invoke<FileMetadata[]>('get_files_metadata', { paths });
  return metadata.map((file) => ({
    path: file.path,
    name: file.name,
    sizeBytes: file.size_bytes,
    fileType: file.file_type,
    format: file.format,
    width: file.width,
    height: file.height,
    hasGps: file.has_gps ?? false,
    hasExif: file.has_exif ?? false,
  }));
}
