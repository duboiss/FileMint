import { Zap } from '../../icons';
import './folder-art.css';

export function FolderArt() {
  return (
    <div className="fm-folder-art" aria-hidden="true">
      <div className="fm-folder-pocket">
        <img alt="" src="/illustrations/lake.webp" />
        <img alt="" src="/illustrations/road.webp" />
        <img alt="" src="/illustrations/mountains.webp" />
        <div className="fm-folder-flap">
          <Zap size={29} fill="currentColor" strokeWidth={1} />
        </div>
      </div>
    </div>
  );
}
