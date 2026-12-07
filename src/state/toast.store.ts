// Avisos efímeros del tiempo real (contrato §12.4, PR D3). Máximo 4 visibles.
import { createRoot, createSignal } from 'solid-js';

export type ToastKind = 'info' | 'success' | 'warning' | 'error';

export interface ToastInput {
  kind: ToastKind;
  title: string;
  message?: string;
  ttlMs?: number;
}

export interface Toast extends ToastInput {
  id: string;
}

const MAX_VISIBLE = 4;

export const toastStore = createRoot(() => {
  const [toasts, setToasts] = createSignal<Toast[]>([]);
  let nextId = 0;

  const dismiss = (id: string): void => {
    setToasts((list) => list.filter((t) => t.id !== id));
  };

  const push = (input: ToastInput): void => {
    const id = `toast-${++nextId}`;
    const toast: Toast = { ttlMs: 5000, ...input, id };
    setToasts((list) => [...list, toast].slice(-MAX_VISIBLE));
    if (toast.ttlMs && toast.ttlMs > 0) {
      setTimeout(() => dismiss(id), toast.ttlMs);
    }
  };

  return { toasts, push, dismiss };
});
