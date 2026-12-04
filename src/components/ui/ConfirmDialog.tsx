import { Component, Show, createEffect, createSignal, onCleanup } from 'solid-js';
import { Portal } from 'solid-js/web';
import { Button } from './Button';
import { ApiError } from '@core/errors/ApiError';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  /** Si lanza un error, el diálogo queda abierto y muestra el mensaje. */
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export const ConfirmDialog: Component<ConfirmDialogProps> = (props) => {
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);

  createEffect(() => {
    if (!props.open) return;
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy()) props.onClose();
    };
    document.addEventListener('keydown', onKey);
    onCleanup(() => document.removeEventListener('keydown', onKey));
  });

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await props.onConfirm();
      props.onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo completar la acción.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Show when={props.open}>
      <Portal>
        <div
          class="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy()) props.onClose();
          }}
        >
          <div
            class="modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
          >
            <div class="modal__header">
              <h2 id="confirm-dialog-title" class="confirm-dialog__title">
                {props.title}
              </h2>
            </div>
            <div class="modal__body stack">
              <p class="text-muted">{props.message}</p>
              <Show when={error()}>
                <div class="alert alert--error" role="alert">
                  {error()}
                </div>
              </Show>
            </div>
            <div class="modal__footer">
              <Button
                variant="outline"
                class="btn--touch"
                disabled={busy()}
                onClick={() => props.onClose()}
              >
                Volver
              </Button>
              <Button
                variant={props.danger ? 'danger' : 'primary'}
                class="btn--touch"
                isLoading={busy()}
                onClick={() => void confirm()}
              >
                {props.confirmLabel}
              </Button>
            </div>
          </div>
        </div>
      </Portal>
    </Show>
  );
};
