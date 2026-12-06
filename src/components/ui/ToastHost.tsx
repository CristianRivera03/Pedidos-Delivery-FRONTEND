import { Component, For, Show } from 'solid-js';
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-solid';
import { toastStore, type ToastKind } from '@state/toast.store';
import './ToastHost.css';

const ICONS: Record<ToastKind, Component<{ size?: number }>> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertCircle,
};

export const ToastHost: Component = () => {
  return (
    <div class="toast-host" role="status" aria-live="polite">
      <For each={toastStore.toasts()}>
        {(toast) => {
          const Icon = ICONS[toast.kind];
          return (
            <div class={`toast-item toast-item--${toast.kind}`}>
              <Icon size={18} />
              <div class="toast-item__body">
                <span class="toast-item__title">{toast.title}</span>
                <Show when={toast.message}>
                  <span class="toast-item__message">{toast.message}</span>
                </Show>
              </div>
              <button
                type="button"
                class="toast-item__close"
                aria-label="Cerrar aviso"
                onClick={() => toastStore.dismiss(toast.id)}
              >
                <X size={14} />
              </button>
            </div>
          );
        }}
      </For>
    </div>
  );
};
