import { useFileMintStore } from '../../store/useFileMintStore';
import type { ContextMenuMode } from '../../types';
import { getPlatformOS } from '../../utils/platform';
import { ChevronDown, Loader2, Monitor } from '../icons';
import { WelcomePlatform } from './WelcomePlatform';

export function PlatformSettings() {
  const { contextMenuEnabled, contextMenuMode, contextMenuLoading, setContextMenuMode, t } = useFileMintStore();
  const platform = getPlatformOS();
  if (platform !== 'windows') {
    const mac = platform === 'macos';
    return (
      <details className="fm-integration">
        <summary className="fm-preference cursor-pointer">
          <span><Monitor size={20} />{mac ? t.macOSIntegrationTitle : t.linuxIntegrationTitle}</span>
          <ChevronDown size={16} />
        </summary>
        <p className="mb-2 text-sm text-(--fm-sub)">{mac ? t.macOSIntegrationDesc : t.linuxIntegrationDesc}</p>
        <WelcomePlatform wt={t} selectedContextMenu={contextMenuMode} setSelectedContextMenu={setContextMenuMode} />
      </details>
    );
  }

  const menu = contextMenuEnabled ? contextMenuMode : 'disabled';
  return (
    <div>
      <label className="fm-preference">
        <span><Monitor size={20} />{t.contextMenuLabel}{contextMenuLoading && <Loader2 className="animate-spin" />}</span>
        <select
          aria-label={t.contextMenuWelcomeTitle}
          disabled={contextMenuLoading}
          value={menu}
          onChange={(e) => void setContextMenuMode(e.target.value as ContextMenuMode)}
          className="max-w-[52%] rounded-lg bg-(--fm-field) px-3 py-2 text-[13px]"
        >
          <option value="modern">{t.contextMenuModern}</option>
          <option value="classic">{t.contextMenuClassic}</option>
          <option value="disabled">{t.contextMenuDisabled}</option>
        </select>
      </label>
      <p className="pl-8 text-[13px] text-(--fm-sub)">
        {menu === 'modern' ? t.contextMenuModernDesc : menu === 'classic' ? t.contextMenuClassicDesc : t.contextMenuDisabledDesc}
        {menu !== 'disabled' && ` ${t.contextMenuRefreshNotice}`}
      </p>
    </div>
  );
}
