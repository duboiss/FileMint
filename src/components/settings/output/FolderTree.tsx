import { useFileMintStore } from '../../../store/useFileMintStore';
import type { DestinationMode } from '../../../types';
import { FileCheck, FileText, Folder, FolderOpen } from '../../icons';

interface FolderTreeProps {
  mode: DestinationMode;
  subfolder: string;
}

export function FolderTree({ mode, subfolder }: FolderTreeProps) {
  const t = useFileMintStore((state) => state.t);
  const custom = typeof mode === 'object';
  const folder = custom ? mode.Custom.split(/[\\/]/).filter(Boolean).pop() || mode.Custom : subfolder;
  const result = <li className="fm-tree-result"><FileCheck size={17} />{t.previewResultLabel}</li>;
  const destination = (
    <li className="fm-tree-result">
      <FolderOpen size={18} /><span title={folder}>{folder}</span>
      <ul>{result}</ul>
    </li>
  );

  return (
    <div className="fm-folder-tree" aria-hidden="true">
      <ul key={custom ? 'custom' : mode} className="animate-fadeIn">
        <li>
          <Folder size={18} />{t.sourceFile}
          <ul>
            <li><FileText size={17} />{t.previewOriginal}</li>
            {mode === 'FileMintSubfolder' && destination}
            {mode === 'SameAsOriginal' && result}
          </ul>
        </li>
        {custom && destination}
      </ul>
    </div>
  );
}
