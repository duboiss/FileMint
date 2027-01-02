import type { BatchSummary } from '../../types';

export const MAX_TRAY_HISTORY = 15;
const TRAY_HISTORY_STORAGE_KEY = 'filemint_tray_history';

export type TrayHistoryFileType = 'image' | 'pdf' | 'video';

export interface TrayHistoryEntry {
  id: string;
  fileName: string;
  outputPath: string;
  originalSize: number;
  finalSize: number;
  savedBytes: number;
  completedAt: number;
  fileType: TrayHistoryFileType;
}

export function inferTrayFileType(fileName: string): TrayHistoryFileType {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf')) return 'pdf';
  if (/\.(mp4|mov|mkv|webm|avi|m4v)$/.test(lower)) return 'video';
  return 'image';
}

function sanitizeEntry(raw: unknown): TrayHistoryEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const fileName = typeof obj.fileName === 'string' ? obj.fileName.trim() : '';
  const outputPath = typeof obj.outputPath === 'string' ? obj.outputPath.trim() : '';
  if (!fileName || !outputPath) return null;
  const originalSize = typeof obj.originalSize === 'number' && Number.isFinite(obj.originalSize)
    ? Math.max(0, obj.originalSize) : 0;
  const finalSize = typeof obj.finalSize === 'number' && Number.isFinite(obj.finalSize)
    ? Math.max(0, obj.finalSize) : 0;
  const savedBytes = typeof obj.savedBytes === 'number' && Number.isFinite(obj.savedBytes)
    ? obj.savedBytes : originalSize - finalSize;
  const completedAt = typeof obj.completedAt === 'number' && Number.isFinite(obj.completedAt)
    ? obj.completedAt : Date.now();
  const fileType: TrayHistoryFileType =
    obj.fileType === 'pdf' || obj.fileType === 'video' || obj.fileType === 'image'
      ? obj.fileType
      : inferTrayFileType(fileName);
  const id = typeof obj.id === 'string' && obj.id ? obj.id : `${outputPath}:${completedAt}`;
  return { id, fileName, outputPath, originalSize, finalSize, savedBytes, completedAt, fileType };
}

export function loadTrayHistory(): TrayHistoryEntry[] {
  try {
    const raw = localStorage.getItem(TRAY_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const entries: TrayHistoryEntry[] = [];
    for (const item of parsed) {
      const clean = sanitizeEntry(item);
      if (clean) entries.push(clean);
      if (entries.length >= MAX_TRAY_HISTORY) break;
    }
    return entries;
  } catch {
    return [];
  }
}

export function saveTrayHistory(entries: TrayHistoryEntry[]): void {
  try {
    localStorage.setItem(
      TRAY_HISTORY_STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_TRAY_HISTORY)),
    );
  } catch {}
}

export function clearTrayHistoryStorage(): void {
  try {
    localStorage.removeItem(TRAY_HISTORY_STORAGE_KEY);
  } catch {}
}

export function appendTrayHistory(
  current: TrayHistoryEntry[],
  summary: BatchSummary,
  now: number = Date.now(),
): TrayHistoryEntry[] {
  const incoming: TrayHistoryEntry[] = [];
  for (let i = 0; i < summary.items.length; i++) {
    const item = summary.items[i];
    if (!item.success || !item.output_path) continue;
    const outputName = item.output_path.split(/[\\/]/).pop() || item.file_name;
    incoming.push({
      id: `${item.output_path}:${now}:${i}`,
      fileName: outputName,
      outputPath: item.output_path,
      originalSize: item.original_size,
      finalSize: item.final_size,
      savedBytes: item.original_size - item.final_size,
      completedAt: now,
      fileType: inferTrayFileType(outputName),
    });
  }
  if (incoming.length === 0) return current;
  const incomingPaths = new Set(incoming.map((e) => e.outputPath));
  const merged = [...incoming.reverse(), ...current.filter((e) => !incomingPaths.has(e.outputPath))];
  return merged.slice(0, MAX_TRAY_HISTORY);
}
