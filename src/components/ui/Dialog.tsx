import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from '../icons';
import { useFileMintStore } from '../../store/useFileMintStore';

interface DialogProps {
  title: string;
  onDismiss: () => void;
  children: ReactNode;
  compact?: boolean;
}

export function Dialog({ title, onDismiss, children, compact }: DialogProps) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  const close = useFileMintStore((state) => state.t.close);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={onDismiss}
      className={`m-auto w-full rounded-[20px] border border-(--fm-line) bg-(--fm-panel) p-6 text-(--fm-text) shadow-2xl ${compact ? 'max-w-md' : 'max-w-2xl'}`}
      {...{ closedby: 'any' }}
      onClose={(event) => { if (!event.currentTarget.open) onDismiss(); }}
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1 id={id} className="font-display text-xl font-bold tracking-tight">{title}</h1>
        <button className="fm-icon-button" aria-label={close} onClick={onDismiss}><X /></button>
      </div>
      {children}
    </dialog>
  );
}
