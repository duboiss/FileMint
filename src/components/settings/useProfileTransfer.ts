import { useState, useRef } from 'react';
import {
  useFileMintStore, createProfilesExportJson, validateAndSanitizeProfiles, isTauriEnv,
} from '../../store/useFileMintStore';
import { save as saveDialog } from '@tauri-apps/plugin-dialog';
import { writeTextFile } from '@tauri-apps/plugin-fs';
import type { CustomProfile } from '../../types';

export function useProfileTransfer() {
  const { customProfiles, importCustomProfiles, t } = useFileMintStore();
  const [pendingImportProfiles, setPendingImportProfiles] = useState<CustomProfile[] | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const handleExport = async () => {
    const jsonString = createProfilesExportJson(customProfiles);
    const fileName = `filemint-profiles-${new Date().toISOString().slice(0, 10)}.json`;

    let savedViaTauri = false;
    try {
      const filePath = await saveDialog({
        defaultPath: fileName,
        filters: [{ name: 'JSON (*.json)', extensions: ['json'] }],
      });
      if (filePath) {
        await writeTextFile(filePath, jsonString);
        savedViaTauri = true;
      } else {
        return;
      }
    } catch {
      // Fallback for non-Tauri or scope restrictions
    }

    if (!savedViaTauri && !isTauriEnv()) {
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }

    setToastMessage(t.exportSuccess);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleTriggerImport = () => {
    setErrorMessage(null);
    setToastMessage(null);
    fileInputRef.current?.click();
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const valid = validateAndSanitizeProfiles(parsed);
      if (!valid || valid.length === 0) {
        setErrorMessage(t.importErrorNoValidProfiles);
        setTimeout(() => setErrorMessage(null), 4000);
        return;
      }
      setPendingImportProfiles(valid);
    } catch {
      setErrorMessage(t.importErrorInvalidJson);
      setTimeout(() => setErrorMessage(null), 4000);
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImportProfiles) return;
    const success = importCustomProfiles(pendingImportProfiles);
    setPendingImportProfiles(null);
    if (success) {
      setToastMessage(t.importSuccess);
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  return {
    pendingImportProfiles, setPendingImportProfiles, handleConfirmImport,
    profileProps: {
      onExport: handleExport, onTriggerImport: handleTriggerImport,
      fileInputRef, onFileInputChange: handleFileInputChange, toastMessage, errorMessage,
    },
  };
}
