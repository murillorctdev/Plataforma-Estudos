'use client';

import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { IconX } from '@tabler/icons-react';
import { IconButton } from './Button';
import { ICON, cx } from './icon';

interface ModalContextValue {
  actions: { close: () => void };
  meta: { titleId: string; descriptionId: string };
}
const ModalContext = createContext<ModalContextValue | null>(null);
function useModal() {
  const ctx = useContext(ModalContext);
  if (!ctx) throw new Error('Modal.* precisa estar dentro de <Modal>');
  return ctx;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type ModalProps = {
  open: boolean;
  /** Chamado por Esc, clique fora e Modal.Close. */
  onClose: () => void;
  children: ReactNode;
  className?: string;
};

/**
 * Diálogo modal: foco preso dentro, Esc fecha, devolve o foco a quem abriu,
 * trava a rolagem da página. Herda o tema do lugar onde foi declarado.
 */
function ModalRoot({ open, onClose, children, className }: ModalProps) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const [theme, setTheme] = useState<string | undefined>();
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return;
    const scope = anchorRef.current?.closest('[data-theme]');
    const t = scope && scope !== document.documentElement ? scope.getAttribute('data-theme') ?? undefined : undefined;
    setTheme(t);

    const opener = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    const focusInside = () => {
      const dialog = dialogRef.current;
      if (!dialog || dialog.contains(document.activeElement)) return;
      const first = dialog.querySelector<HTMLElement>('[data-autofocus]') ?? dialog.querySelector<HTMLElement>(FOCUSABLE);
      (first ?? dialog).focus();
    };
    // O portal já está no DOM quando o efeito roda; o timeout cobre o caso de o
    // diálogo montar um tique depois (tema herdado re-renderiza o backdrop).
    focusInside();
    const timer = window.setTimeout(focusInside, 0);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (!items.length) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (!dialogRef.current.contains(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, [open]);

  return (
    <>
      <span ref={anchorRef} hidden />
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <ModalContext.Provider value={{ actions: { close: onClose }, meta: { titleId, descriptionId } }}>
            <div
              className="ui-modal-backdrop"
              data-theme={theme}
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
              }}
            >
              <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={descriptionId}
                tabIndex={-1}
                className={cx('ui-modal', className)}
              >
                {children}
              </div>
            </div>
          </ModalContext.Provider>,
          document.body,
        )}
    </>
  );
}

function ModalHeader({ children }: { children: ReactNode }) {
  return <div className="ui-modal-header">{children}</div>;
}

function ModalTitle({ children, className }: { children: ReactNode; className?: string }) {
  const { meta } = useModal();
  return (
    <h2 id={meta.titleId} className={cx('ui-modal-title', className)}>
      {children}
    </h2>
  );
}

function ModalDescription({ children }: { children: ReactNode }) {
  const { meta } = useModal();
  return (
    <p id={meta.descriptionId} className="ui-modal-description">
      {children}
    </p>
  );
}

function ModalBody({ children }: { children: ReactNode }) {
  return <div className="ui-card-body">{children}</div>;
}

function ModalFooter({ children }: { children: ReactNode }) {
  return <div className="ui-modal-footer">{children}</div>;
}

/** Botão de fechar (X) do cabeçalho. */
function ModalClose({ label = 'Fechar' }: { label?: string }) {
  const { actions } = useModal();
  return <IconButton aria-label={label} icon={<IconX {...ICON} />} onClick={actions.close} />;
}

export const Modal = Object.assign(ModalRoot, {
  Header: ModalHeader,
  Title: ModalTitle,
  Description: ModalDescription,
  Body: ModalBody,
  Footer: ModalFooter,
  Close: ModalClose,
});
