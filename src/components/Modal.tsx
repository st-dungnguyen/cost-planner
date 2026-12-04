import { useEffect, useRef, useState, type ReactNode } from 'react';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}

/** Matches the `.modal.closing` animation in styles.css (plus a little slack). */
const CLOSE_MS = 170;

/**
 * Native <dialog> with an exit animation: ✕, backdrop click, Esc and any child button
 * marked `data-close` play the closing animation before `onClose` unmounts it.
 */
export function Modal({ title, onClose, children, wide }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [closing, setClosing] = useState(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  useEffect(() => {
    if (!closing) return;
    const t = window.setTimeout(() => onCloseRef.current(), CLOSE_MS);
    return () => window.clearTimeout(t);
  }, [closing]);

  const requestClose = () => setClosing(true);

  return (
    <dialog
      ref={ref}
      className={`modal${wide ? ' wide' : ''}${closing ? ' closing' : ''}`}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onClick={(e) => {
        const target = e.target as HTMLElement;
        if (target === ref.current || target.closest('[data-close]')) requestClose();
      }}
    >
      <div className="modal-body">
        <header className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" data-close aria-label="Đóng">
            ✕
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
