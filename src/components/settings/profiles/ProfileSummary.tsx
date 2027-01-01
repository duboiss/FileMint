import { transformSummary } from '../../ActionConfig/image/summary';
import { formatResizeSummary, useFileMintStore } from '../../../store/useFileMintStore';
import type { ImageTransformOptions } from '../../../types';

export function ProfileSummary({ options }: { options: ImageTransformOptions }) {
  const t = useFileMintStore((state) => state.t);
  const format = options.format === 'Original' ? t.configOriginal
    : options.format === 'Webp' ? 'WebP' : options.format.toUpperCase();
  const details = [
    formatResizeSummary(options),
    options.compress === false ? t.noCompression : options.target_size_kb
      ? `≤ ${options.target_size_kb} ${t.kbUnit}` : `Q${options.quality}`,
    transformSummary(options, t),
    options.metadata_policy === 'RemoveGps' ? t.noGpsSummary :
      options.metadata_policy === 'RemoveAll' ? t.noExifSummary : '',
  ];

  return (
    <span className="fm-profile-summary">
      <b>{format}</b> · {details.filter(Boolean).join(' · ')}
    </span>
  );
}
