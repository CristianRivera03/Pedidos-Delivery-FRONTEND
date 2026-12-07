import { ParentComponent, Show, createEffect, onCleanup } from 'solid-js';
import { Portal } from 'solid-js/web';
import { X } from 'lucide-solid';
import type { OrderStatus } from '@core/entities/order.entity';
import { OrderStatusPill } from './OrderStatusPill';

interface OrderDetailModalProps {
  open: boolean;
  title: string;
  status: OrderStatus;
  onClose: () => void;
}

// Detalle de un pedido en un modal: a pantalla completa en celular y centrado desde 640 px.
// Se cierra con Escape, al tocar el fondo o con el botón de cerrar.
export const OrderDetailModal: ParentComponent<OrderDetailModalProps> = (props) => {
  let closeRef: HTMLButtonElement | undefined;

  createEffect(() => {
    if (!props.open) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') props.onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('orders-scroll-lock');
    queueMicrotask(() => closeRef?.focus());
    onCleanup(() => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('orders-scroll-lock');
      previous?.focus?.();
    });
  });

  return (
    <Show when={props.open}>
      <Portal>
        <div
          class="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) props.onClose();
          }}
        >
          <div class="modal orders-modal" role="dialog" aria-modal="true" aria-label={props.title}>
            <div class="modal__header">
              <div class="orders-modal__title">
                <h2>{props.title}</h2>
                <OrderStatusPill status={props.status} />
              </div>
              <button
                ref={closeRef}
                type="button"
                class="orders-modal__close"
                aria-label="Cerrar detalle"
                onClick={() => props.onClose()}
              >
                <X size={22} />
              </button>
            </div>
            <div class="modal__body">{props.children}</div>
          </div>
        </div>
      </Portal>
    </Show>
  );
};
