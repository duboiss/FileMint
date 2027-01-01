import { useLayoutEffect, useRef } from 'react';

// Measure the selected label, including changes to the font or interface language.
export function useSelectionIndicator(active: string | boolean) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const nav = ref.current;
    const item = nav?.querySelector<HTMLElement>('[aria-current], [aria-pressed=true]');
    if (!nav || !item) return;
    function update() {
      if (!item || !nav) return;
      nav.style.setProperty('--indicator-x', `${item.offsetLeft}px`);
      nav.style.setProperty('--indicator-width', `${item.offsetWidth}px`);
    }
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    for (const button of nav.children) observer.observe(button);
    return () => observer.disconnect();
  }, [active]);
  return ref;
}
