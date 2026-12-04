import { Component, For, Show } from 'solid-js';
import type { OrderStatus } from '@core/entities/order.entity';
import { ORDER_STATUS_LABELS } from '@core/entities/order-status';

const STEPS: OrderStatus[] = ['CONFIRMADO', 'EN_PREPARACION', 'LISTO', 'EN_CAMINO', 'ENTREGADO'];
// Etiquetas cortas: 5 pasos deben caber en una fila a 360 px.
const SHORT_LABELS: Partial<Record<OrderStatus, string>> = {
  EN_PREPARACION: 'Preparando',
  LISTO: 'Listo',
};

export const OrderTimeline: Component<{ status: OrderStatus }> = (props) => {
  const current = () => STEPS.indexOf(props.status);

  return (
    <Show
      when={props.status !== 'CANCELADO'}
      fallback={<p class="orders-timeline orders-timeline--cancelled">Pedido cancelado</p>}
    >
      <ol class="orders-timeline" aria-label="Progreso del pedido">
        <For each={STEPS}>
          {(step, i) => (
            <li
              class="orders-timeline__step"
              classList={{
                'orders-timeline__step--done': i() < current(),
                'orders-timeline__step--current': i() === current(),
              }}
              aria-current={i() === current() ? 'step' : undefined}
              title={ORDER_STATUS_LABELS[step]}
            >
              <span class="orders-timeline__dot" aria-hidden="true" />
              <span class="orders-timeline__label">
                {SHORT_LABELS[step] ?? ORDER_STATUS_LABELS[step]}
              </span>
            </li>
          )}
        </For>
      </ol>
    </Show>
  );
};
