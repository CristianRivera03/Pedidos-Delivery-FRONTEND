// TEMPORAL (hasta J3): vista mínima para Cocina y Repartidor sobre el modelo nuevo.
// J3 la reemplaza por KitchenOrdersView y DeliveryOrdersView (bolsa y "Aceptar").
import { Component, For, Show, createSignal } from 'solid-js';
import type { Order, OrderStatus } from '@core/entities/order.entity';
import {
  ORDER_STATUS_LABELS,
  nextDeliveryStatus,
  nextKitchenStatus,
  shortOrderId,
} from '@core/entities/order-status';
import { formatMoney } from '@core/entities/cart.entity';
import { formatTime } from '@core/utils/format-date';
import { telHref } from '@core/utils/contact-links';
import { Button } from '@components/ui/Button';
import { authStore } from '@state/auth.store';
import { ordersStore } from '@state/orders.store';
import { orderService } from '@infrastructure/services';
import { OrderStatusPill } from './components/OrderStatusPill';
import { OrderItemsList } from './components/OrderItemsList';
import { actionErrorMessage, runOrderAction } from './order-actions';

export const LegacyOrdersView: Component = () => {
  const [busyId, setBusyId] = createSignal<string | null>(null);
  const [error, setError] = createSignal<{ id: string; message: string } | null>(null);
  const user = () => authStore.user();

  const nextFor = (order: Order): OrderStatus | null => {
    const u = user();
    if (!u) return null;
    if (u.role === 'RESTAURANT') return nextKitchenStatus(order.status);
    if (u.role === 'DELIVERY' && order.deliveryUserId === u.id)
      return nextDeliveryStatus(order.status);
    return null;
  };

  const advance = async (order: Order, to: OrderStatus) => {
    const token = authStore.token();
    if (!token) return;
    setBusyId(order.id);
    setError(null);
    try {
      await runOrderAction(() => orderService.updateOrderStatus(order.id, to, token));
    } catch (err) {
      setError({ id: order.id, message: actionErrorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div class="orders-grid">
      <For
        each={ordersStore.orders()}
        fallback={<p class="text-muted">No hay pedidos por ahora.</p>}
      >
        {(order) => (
          <article class="card orders-card">
            <header class="orders-card__head">
              <div class="orders-card__id">
                <strong>{shortOrderId(order.id)}</strong>
                <span class="text-muted">{formatTime(order.createdAt)}</span>
              </div>
              <OrderStatusPill status={order.status} />
            </header>
            <OrderItemsList items={order.items} showPrices={false} />
            <p class="orders-card__address">{order.deliveryAddress}</p>
            <Show when={order.deliveryUserId === user()?.id && order.customer}>
              {(customer) => (
                <p class="orders-card__customer">
                  <strong>{customer().name}</strong>
                  <a class="orders-link" href={telHref(customer().phone)}>
                    {customer().phone}
                  </a>
                </p>
              )}
            </Show>
            <p class="orders-card__summary">
              Total: <strong>{formatMoney(order.total)}</strong>
            </p>
            <Show when={error()?.id === order.id}>
              <div class="alert alert--error">{error()!.message}</div>
            </Show>
            <Show when={nextFor(order)}>
              {(to) => (
                <div class="orders-card__actions">
                  <Button
                    class="btn--touch"
                    isLoading={busyId() === order.id}
                    onClick={() => void advance(order, to())}
                  >
                    {ORDER_STATUS_LABELS[to()]}
                  </Button>
                </div>
              )}
            </Show>
          </article>
        )}
      </For>
    </div>
  );
};
