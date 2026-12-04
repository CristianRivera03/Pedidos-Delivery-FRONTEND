import { Component, For, Show, createMemo, createSignal } from 'solid-js';
import { A } from '@solidjs/router';
import { ShoppingBag } from 'lucide-solid';
import type { Order } from '@core/entities/order.entity';
import {
  ACTIVE_STATUSES,
  PAYMENT_METHOD_LABELS,
  canCustomerCancel,
  shortOrderId,
} from '@core/entities/order-status';
import { formatMoney } from '@core/entities/cart.entity';
import { formatDateTime, formatTime } from '@core/utils/format-date';
import { telHref } from '@core/utils/contact-links';
import { Button } from '@components/ui/Button';
import { ConfirmDialog } from '@components/ui/ConfirmDialog';
import { authStore } from '@state/auth.store';
import { ordersStore } from '@state/orders.store';
import { orderService } from '@infrastructure/services';
import { OrderStatusPill } from './components/OrderStatusPill';
import { OrderTimeline } from './components/OrderTimeline';
import { OrderItemsList } from './components/OrderItemsList';
import { runOrderAction } from './order-actions';

const CustomerOrderCard: Component<{ order: Order; onCancel: (order: Order) => void }> = (
  props,
) => {
  const user = () => authStore.user();

  return (
    <article class="card orders-card">
      <header class="orders-card__head">
        <div class="orders-card__id">
          <strong>{shortOrderId(props.order.id)}</strong>
          <span class="text-muted">{formatDateTime(props.order.createdAt)}</span>
        </div>
        <OrderStatusPill status={props.order.status} />
      </header>

      <OrderTimeline status={props.order.status} />

      <OrderItemsList items={props.order.items} />

      <dl class="orders-facts">
        <div>
          <dt>Total</dt>
          <dd class="orders-facts__strong">{formatMoney(props.order.total)}</dd>
        </div>
        <div>
          <dt>Pago</dt>
          <dd>{PAYMENT_METHOD_LABELS[props.order.paymentMethod]}</dd>
        </div>
        <div class="orders-facts__wide">
          <dt>Entrega en</dt>
          <dd>
            {props.order.deliveryAddress}
            <Show when={props.order.deliveryReferences}>
              <span class="orders-facts__note">Ref.: {props.order.deliveryReferences}</span>
            </Show>
          </dd>
        </div>
      </dl>

      <Show when={props.order.status !== 'CANCELADO' && props.order.status !== 'ENTREGADO'}>
        <Show
          when={props.order.deliveryUser}
          fallback={<p class="orders-courier orders-courier--waiting">Buscando repartidor…</p>}
        >
          {(courier) => (
            <p class="orders-courier">
              Tu repartidor: <strong>{courier().name}</strong>
              <Show when={courier().phone}>
                {' · '}
                <a class="orders-link" href={telHref(courier().phone)}>
                  {courier().phone}
                </a>
              </Show>
              <Show when={props.order.deliveryAcceptedAt}>
                <span class="text-muted">
                  {' '}
                  · aceptó a las {formatTime(props.order.deliveryAcceptedAt)}
                </span>
              </Show>
            </p>
          )}
        </Show>
      </Show>

      <Show when={props.order.status === 'ENTREGADO'}>
        <p class="orders-courier">Entregado a las {formatTime(props.order.deliveredAt)}</p>
      </Show>

      <Show when={user() && canCustomerCancel(props.order, user()!)}>
        <div class="orders-card__actions">
          <Button
            variant="outline"
            class="btn--touch orders-btn-danger"
            onClick={() => props.onCancel(props.order)}
          >
            Cancelar pedido
          </Button>
        </div>
      </Show>
    </article>
  );
};

export const CustomerOrdersView: Component = () => {
  const [toCancel, setToCancel] = createSignal<Order | null>(null);

  const active = createMemo(() =>
    ordersStore.orders().filter((o) => ACTIVE_STATUSES.includes(o.status)),
  );
  const history = createMemo(() =>
    ordersStore.orders().filter((o) => !ACTIVE_STATUSES.includes(o.status)),
  );

  const cancel = async () => {
    const order = toCancel();
    const token = authStore.token();
    if (!order || !token) return;
    await runOrderAction(() => orderService.updateOrderStatus(order.id, 'CANCELADO', token));
  };

  return (
    <div class="stack orders-view">
      <Show
        when={ordersStore.orders().length > 0}
        fallback={
          <div class="card empty-state">
            <ShoppingBag size={36} />
            <p>Todavía no tienes pedidos.</p>
            <A href="/catalog" class="btn btn--primary btn--touch">
              Ver el catálogo
            </A>
          </div>
        }
      >
        <section class="section">
          <h2 class="orders-section-title">Activos ({active().length})</h2>
          <Show
            when={active().length > 0}
            fallback={<p class="text-muted">No tienes pedidos en curso.</p>}
          >
            <div class="orders-grid">
              <For each={active()}>
                {(order) => <CustomerOrderCard order={order} onCancel={setToCancel} />}
              </For>
            </div>
          </Show>
        </section>

        <Show when={history().length > 0}>
          <section class="section">
            <h2 class="orders-section-title">Historial ({history().length})</h2>
            <div class="orders-grid">
              <For each={history()}>
                {(order) => <CustomerOrderCard order={order} onCancel={setToCancel} />}
              </For>
            </div>
          </section>
        </Show>
      </Show>

      <ConfirmDialog
        open={toCancel() !== null}
        title={`¿Cancelar el pedido ${toCancel() ? shortOrderId(toCancel()!.id) : ''}?`}
        message="Solo puedes cancelar mientras el pedido está confirmado. Después ya no se puede deshacer."
        confirmLabel="Sí, cancelar pedido"
        danger
        onConfirm={cancel}
        onClose={() => setToCancel(null)}
      />
    </div>
  );
};
