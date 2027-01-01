import { AlertCircle, ExternalLink, Loader2, RotateCcw } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';

export function UpdateAction() {
  const {
    updateInfo, updateDownloaded, updateInstalling, updateError, downloadUpdate, installAndRestart, t,
  } = useFileMintStore();

  if (!updateInfo?.has_update) return null;
  if (updateDownloaded) {
    const Icon = updateInstalling ? Loader2 : RotateCcw;
    return (
      <button
        type="button"
        className="fm-primary min-w-0 px-3 py-2 text-xs"
        disabled={updateInstalling}
        onClick={() => installAndRestart()}
        title={`${t.updateRestartToApply} (v${updateInfo.latest_version})`}
      >
        <Icon size={16} className={updateInstalling ? 'animate-spin' : ''} />
        <span className="truncate">{updateInstalling ? t.updateInstalling : t.updateRestartShort}</span>
      </button>
    );
  }
  if (!updateError && updateInfo.download_url) return null;
  const label = updateError ? t.updateRetry : t.updateAction.replace('{version}', updateInfo.latest_version);
  return (
    <button
      className="flex min-w-0 items-center gap-2 text-xs hover:underline"
      onClick={() => downloadUpdate()}
      title={updateError || t.openDownloadPage}
    >
      {updateError ? <AlertCircle className="text-red-500" /> : <ExternalLink />}
      <span className="truncate">{label}</span>
    </button>
  );
}
