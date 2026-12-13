'use client';

import { useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  /** While the delete is in flight: both answers wait for it to land. */
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * "Are you sure?" before anything is thrown away.
 *
 * A native `<dialog>` opened with `showModal()`: the browser already traps focus,
 * makes the page behind it inert and closes it on Escape, so none of that is
 * reimplemented here. Escape and a click on the backdrop both mean "no" — the
 * safe answer is the one that takes no aim, and it is also where focus starts.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  pending = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const t = useTranslations('admin');
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;

    if (!element) {
      return;
    }

    if (open && !element.open) {
      element.showModal();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="confirm-dialog-title"
      // Escape fires `cancel`; the parent owns `open`, so it decides.
      onCancel={(event) => {
        event.preventDefault();

        if (!pending) {
          onCancel();
        }
      }}
      // A click that lands on the dialog element itself, not its content, is a
      // click on the backdrop.
      onClick={(event) => {
        if (event.target === event.currentTarget && !pending) {
          onCancel();
        }
      }}
      className="bg-surface text-ink rounded-card backdrop:bg-ink/40 m-auto w-full max-w-sm p-0 shadow-xl"
    >
      {open ? (
        <div className="space-y-5 p-6">
          <div className="space-y-2">
            <h2 id="confirm-dialog-title" className="text-lg font-semibold">
              {title}
            </h2>
            {description ? <p className="text-ink-muted text-sm">{description}</p> : null}
          </div>

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              autoFocus
              disabled={pending}
              onClick={onCancel}
              className="border-line rounded-pill hover:border-ink border px-5 py-2 text-sm disabled:opacity-40"
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={onConfirm}
              className="bg-danger text-surface rounded-pill px-5 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-40"
            >
              {pending ? t('deleting') : confirmLabel}
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
