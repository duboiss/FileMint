import { useEffect, useRef } from 'react';

// Keep pointer updates out of React. Only the decorative stack moves, never the drop target.
export function useStackMotion() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stack = ref.current;
    const zone = stack?.parentElement;
    if (!stack || !zone || !window.matchMedia) return;
    const motion = window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
    let frame = 0;

    const reset = () => {
      cancelAnimationFrame(frame);
      stack.style.removeProperty('--tilt-x');
      stack.style.removeProperty('--tilt-y');
    };
    const move = (event: PointerEvent) => {
      if (!motion.matches || event.pointerType === 'touch') return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const bounds = zone.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - .5;
        const y = (event.clientY - bounds.top) / bounds.height - .5;
        stack.style.setProperty('--tilt-x', `${x * 16}px`);
        stack.style.setProperty('--tilt-y', `${y * 12}px`);
      });
    };

    zone.addEventListener('pointermove', move);
    zone.addEventListener('pointerleave', reset);
    motion.addEventListener('change', reset);
    return () => {
      reset();
      zone.removeEventListener('pointermove', move);
      zone.removeEventListener('pointerleave', reset);
      motion.removeEventListener('change', reset);
    };
  }, []);
  return ref;
}
