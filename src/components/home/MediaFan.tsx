import { useStackMotion } from '../../hooks/useStackMotion';
import { Play } from '../icons';

export function MediaFan() {
  const stack = useStackMotion();
  return (
    <div ref={stack} className="media-fan" aria-hidden="true">
      <div className="cover-paper">
        <strong>Alps<span>.</span></strong>
        <small>GUIDE · 06</small>
        <img alt="" src="/illustrations/road.webp" />
        <b>PDF</b>
      </div>
      <div className="cover-film">
        <img alt="" src="/illustrations/lake.webp" />
        <span><Play size={17} fill="currentColor" /></span>
      </div>
      <div className="cover-photo">
        <img alt="" src="/illustrations/mountains.webp" {...{ fetchpriority: 'high' }} />
      </div>
    </div>
  );
}
