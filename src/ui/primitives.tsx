import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { X } from 'lucide-react';

/* ------------------------------------------------------------------------------------------------ */
/*                                            IconButton                                             */
/* ------------------------------------------------------------------------------------------------ */

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  active?: boolean;
  children: ReactNode;
}

export function IconButton({ label, active, className = '', children, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      className={`icon-btn${active ? ' is-active' : ''} ${className}`}
      aria-label={label}
      aria-pressed={active}
      title={label}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------------------------------------ */
/*                                              Dialog                                               */
/* ------------------------------------------------------------------------------------------------ */

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  width?: number;
  children: ReactNode;
  footer?: ReactNode;
}

/** Modal dialog built on the native `<dialog>` element. */
export function Dialog({ open, onClose, title, width = 520, children, footer }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="dialog"
      style={{ width }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {open && (
        <div className="dialog-inner">
          <header className="dialog-header">
            <h2>{title}</h2>
            <IconButton label="Fechar" onClick={onClose}>
              <X size={16} />
            </IconButton>
          </header>
          <div className="dialog-body">{children}</div>
          {footer && <footer className="dialog-footer">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}

/* ------------------------------------------------------------------------------------------------ */
/*                                              Popover                                              */
/* ------------------------------------------------------------------------------------------------ */

interface PopoverProps {
  /** Content of the trigger button. */
  trigger: ReactNode;
  label: string;
  children: ReactNode | ((close: () => void) => ReactNode);
  className?: string;
  triggerClassName?: string;
  placement?: 'bottom' | 'top';
  align?: 'start' | 'center' | 'end';
}

/** A trigger button with an anchored panel that closes on outside click or Escape. */
export function Popover({
  trigger, label, children, className = '', triggerClassName = '', placement = 'bottom', align = 'center',
}: PopoverProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="popover-anchor" ref={wrapRef}>
      <button
        type="button"
        className={`icon-btn${open ? ' is-open' : ''} ${triggerClassName}`}
        aria-label={label}
        aria-expanded={open}
        title={label}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
      >
        {trigger}
      </button>
      {open && (
        <div className={`popover popover-${placement} popover-${align} ${className}`} role="dialog" aria-label={label}>
          {typeof children === 'function' ? children(close) : children}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------ */
/*                                           FloatingPanel                                           */
/* ------------------------------------------------------------------------------------------------ */

interface FloatingPanelProps {
  title: string;
  onClose: () => void;
  initial?: { x: number; y: number };
  width?: number;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Draggable, non-modal window for auxiliary tools (calculators, references…). */
export function FloatingPanel({ title, onClose, initial, width, actions, children, className = '' }: FloatingPanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(initial ?? { x: 96, y: 96 });

  // Keep the panel inside the window.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const maxX = window.innerWidth - el.offsetWidth - 8;
    const maxY = window.innerHeight - el.offsetHeight - 8;
    if (pos.x > maxX || pos.y > maxY) setPos({ x: Math.max(8, Math.min(pos.x, maxX)), y: Math.max(8, Math.min(pos.y, maxY)) });
  }, [pos.x, pos.y]);

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const start = { x: e.clientX - pos.x, y: e.clientY - pos.y };
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => setPos({ x: ev.clientX - start.x, y: Math.max(0, ev.clientY - start.y) });
    const up = () => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
  };

  const style: CSSProperties = { left: pos.x, top: pos.y, width };
  return (
    <section ref={ref} className={`floating-panel ${className}`} style={style} aria-label={title}>
      <header className="floating-panel-header" onPointerDown={onPointerDown}>
        <span className="floating-panel-title">{title}</span>
        <div className="floating-panel-actions">
          {actions}
          <IconButton label="Fechar" onClick={onClose}>
            <X size={14} />
          </IconButton>
        </div>
      </header>
      <div className="floating-panel-body">{children}</div>
    </section>
  );
}
