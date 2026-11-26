import { useEffect, useId, useRef, type PointerEvent, type ReactNode } from 'react';

interface ModalProps {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  /** Pinned below the scrolling body, so the main action is always in view. */
  footer?: ReactNode;
}

/** How far the sheet must be dragged down before letting go closes it. */
const DISMISS_PX = 90;

/**
 * A bottom sheet on a native <dialog>: focus trapping, Escape to close, and an inert
 * background for free. Drag the header down to dismiss it.
 */
export function Modal({ title, open, onClose, children, className, footer }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ y0: number; dy: number } | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.style.transform = '';
      dialog.showModal?.();
      // showModal focuses the first focusable element; prefer an explicit default action.
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
      dialog.querySelector('.modal-body')?.scrollTo(0, 0);
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const onPointerDown = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    drag.current = { y0: e.clientY, dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    ref.current?.classList.add('dragging');
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!drag.current || !ref.current) return;
    drag.current.dy = Math.max(0, e.clientY - drag.current.y0);
    ref.current.style.transform = `translateY(${drag.current.dy}px)`;
  };
  const onPointerEnd = () => {
    const d = drag.current;
    drag.current = null;
    const dialog = ref.current;
    if (!d || !dialog) return;
    dialog.classList.remove('dragging');
    if (d.dy > DISMISS_PX) onClose();
    else dialog.style.transform = '';
  };

  return (
    <dialog
      ref={ref}
      className={`modal ${className ?? ''}`}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // Clicking the backdrop (the dialog element itself) closes it.
        if (e.target === ref.current) onClose();
      }}
    >
      {open ? (
        <>
          <div className="modal-header" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}>
            <span className="grab" aria-hidden="true" />
            <h2 id={titleId}>{title}</h2>
            <button type="button" className="push small" onClick={onClose}>
              Close
            </button>
          </div>
          <div className="modal-body">{children}</div>
          {footer ? <div className="modal-footer">{footer}</div> : null}
        </>
      ) : null}
    </dialog>
  );
}
