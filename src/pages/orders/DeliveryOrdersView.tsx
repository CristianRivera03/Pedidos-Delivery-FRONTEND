// Repartidor (1.12 y 1.15): bolsa de pedidos con "Aceptar" y "Mi entrega".
// Sin teléfono del cliente mientras el pedido está en la bolsa (contrato §3.2). Diseñada para una mano a 360 px.
import { Component, For, Show, createMemo, createSignal } from 'solid-js';
import { MapPin, Phone } from 'lucide-solid';
import type { Order, OrderStatus } from '@core/entities/order.entity';
import {
  canDeliveryAccept,
  isDeliveryBusy,
  isInDeliveryPool,
  shortOrderId,
} from '@core/entities/order-status';
import { formatMoney } from '@core/entities/cart.entity';
import { formatTime, minutesSince } from '@core/utils/format-date';
import { mapsHref, telHref } from '@core/utils/contact-links';
import { ApiError } from '@core/errors/ApiError';
import { Button } from '@components/ui/Button';
import { ConfirmDialog } from '@components/ui/ConfirmDialog';
import { authStore } from '@state/auth.store';
import { ordersStore } from '@state/orders.store';
import { orderService } from '@infrastructure/services';
import { OrderStatusPill } from './components/OrderStatusPill';
import { OrderItemsList } from './components/OrderItemsList';
import { actionErrorMessage, runOrderAction } from './order-actions';
import { DeliveryTab, initialDeliveryTab } from './delivery-tabs';

const MINE_SECTIONS: { label: string; statuses: OrderStatus[] }[] = [
  { label: 'En ruta', statuses: ['EN_CAMINO'] },
  { label: 'Para recoger', statuses: ['LISTO'] },
  { label: 'Esperando a cocina', statuses: ['CONFIRMADO', 'EN_PREPARACION'] },
];

const itemCount = (o: Order) => o.items.reduce((n, i) => n + i.quantity, 0);
const oldestFirst = (a: Order, b: Order) => Date.parse(a.createdAt) - Date.parse(b.createdAt);

export const DeliveryOrdersView: Component = () => {
  const user = () => authStore.user();
  // El store ya está cargado cuando esta vista se monta (OrdersPage espera la primera carga).
  const [tab, setTab] = createSignal<DeliveryTab>(
    initialDeliveryTab(ordersStore.orders(), user()?.id ?? ''),
  );
  const [busyId, setBusyId] = createSignal<string | null>(null);
  const [notice, setNotice] = createSignal<{ id: string; message: string } | null>(null);
  const [toDeliver, setToDeliver] = createSignal<Order | null>(null);
  const [showDelivered, setShowDelivered] = createSignal(false);

  const pool = createMemo(() => ordersStore.orders().filter(isInDeliveryPool).sort(oldestFirst));
  const mine = createMemo(() =>
    ordersStore.orders().filter((o) => o.deliveryUserId === user()?.id),
  );
  const delivered = createMemo(() => mine().filter((o) => o.status === 'ENTREGADO'));
  const activeMine = createMemo(() =>
    mine().filter((o) => o.status !== 'ENTREGADO' && o.status !== 'CANCELADO'),
  );
  const busy = () => isDeliveryBusy(ordersStore.orders(), user()?.id ?? '');

  const accept = async (order: Order) => {
    const token = authStore.token();
    if (!token) return;
    setBusyId(order.id);
    setNotice(null);
    try {
      await runOrderAction(() => orderService.acceptOrder(order.id, token));
      setTab('mine');
    } catch (err) {
      // 409 "Otro repartidor ya tomó este pedido": runOrderAction ya recargó la lista y el pedido sale de la bolsa.
      const taken =
        err instanceof ApiError &&
        err.statusCode === 409 &&
        err.message.includes('Otro repartidor');
      setNotice({
        id: order.id,
        message: taken ? 'Otro repartidor lo tomó primero' : actionErrorMessage(err),
      });
    } finally {
      setBusyId(null);
    }
  };

  const startRoute = async (order: Order) => {
    const token = authStore.token();
    if (!token) return;
    setBusyId(order.id);
    setNotice(null);
    try {
      await runOrderAction(() => orderService.updateOrderStatus(order.id, 'EN_CAMINO', token));
    } catch (err) {
      setNotice({ id: order.id, message: actionErrorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelivered = async () => {
    const order = toDeliver();
    const token = authStore.token();
    if (!order || !token) return;
    await runOrderAction(() => orderService.updateOrderStatus(order.id, 'ENTREGADO', token));
  };

  const switchTab = (next: DeliveryTab, e: MouseEvent & { currentTarget: HTMLButtonElement }) => {
    setTab(next);
    setNotice(null);
    e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  };

  return (
    <div class="stack orders-view">
      <div class="orders-tabs delivery-tabs" role="tablist" aria-label="Pedidos del repartidor">
        <button
          type="button"
          role="tab"
          class="orders-tab"
          aria-selected={tab() === 'pool'}
          onClick={(e) => switchTab('pool', e)}
        >
          Disponibles <span class="orders-tab__count">{pool().length}</span>
        </button>
        <button
          type="button"
          role="tab"
          class="orders-tab"
          aria-selected={tab() === 'mine'}
          onClick={(e) => switchTab('mine', e)}
        >
          Mi entrega <span class="orders-tab__count">{activeMine().length}</span>
        </button>
      </div>

      {/* Aviso de un pedido que ya no está en la lista (otro lo aceptó). */}
      <Show when={notice() && !ordersStore.orders().some((o) => o.id === notice()!.id)}>
        <div class="alert alert--warning" role="status">
          {notice()!.message}
        </div>
      </Show>

      <Show when={tab() === 'pool'}>
        <Show when={busy()}>
          <div class="alert alert--info">Termina tu entrega actual para aceptar otro pedido.</div>
        </Show>
        <div class="delivery-list">
          <For
            each={pool()}
            fallback={
              <p class="card empty-state text-muted">No hay pedidos disponibles por ahora.</p>
            }
          >
            {(order) => (
              <article class="card orders-card delivery-card">
                <header class="orders-card__head">
                  <div class="orders-card__id">
                    <strong>{shortOrderId(order.id)}</strong>
                    <span class="text-muted">hace {minutesSince(order.createdAt)} min</span>
                  </div>
                  <OrderStatusPill status={order.status} />
                </header>
                <p class="delivery-card__address">
                  <MapPin size={16} aria-hidden="true" />
                  <span>
                    {order.deliveryAddress}
                    <Show when={order.deliveryReferences}>
                      <span class="orders-facts__note">Ref.: {order.deliveryReferences}</span>
                    </Show>
                  </span>
                </p>
                <p class="orders-card__summary">
                  {itemCount(order)} {itemCount(order) === 1 ? 'producto' : 'productos'} · Cobrar{' '}
                  <strong class="delivery-card__amount">{formatMoney(order.total)}</strong>
                </p>
                <Show when={notice()?.id === order.id}>
                  <div class="alert alert--error" role="alert">
                    {notice()!.message}
                  </div>
                </Show>
                <Button
                  fullWidth
                  class="btn--touch"
                  isLoading={busyId() === order.id}
                  disabled={!user() || !canDeliveryAccept(order, user()!, ordersStore.orders())}
                  onClick={() => void accept(order)}
                >
                  {busy() ? 'Termina tu entrega actual' : 'Aceptar pedido'}
                </Button>
              </article>
            )}
          </For>
        </div>
      </Show>

      <Show when={tab() === 'mine'}>
        <Show
          when={activeMine().length > 0}
          fallback={
            <div class="card empty-state">
              <p class="text-muted">No tienes una entrega en curso.</p>
              <Button variant="outline" class="btn--touch" onClick={(e) => switchTab('pool', e)}>
                Ver pedidos disponibles
              </Button>
            </div>
          }
        >
          <For each={MINE_SECTIONS}>
            {(section) => (
              <For each={activeMine().filter((o) => section.statuses.includes(o.status))}>
                {(order) => (
                  <article class="card orders-card delivery-card delivery-card--mine">
                    <header class="orders-card__head">
                      <div class="orders-card__id">
                        <span class="delivery-card__section">{section.label}</span>
                        <strong>{shortOrderId(order.id)}</strong>
                      </div>
                      <OrderStatusPill status={order.status} />
                    </header>

                    <div class="delivery-card__charge">
                      <span>
                        {order.paymentMethod === 'CASH'
                          ? 'Cobrar en efectivo'
                          : 'Pagado con tarjeta'}
                      </span>
                      <strong>{formatMoney(order.total)}</strong>
                    </div>

                    <div class="delivery-card__customer">
                      <strong>{order.customer?.name ?? 'Cliente'}</strong>
                      <span class="text-muted">{order.customer?.phone}</span>
                    </div>

                    <p class="delivery-card__address">
                      <MapPin size={16} aria-hidden="true" />
                      <span>
                        {order.deliveryAddress}
                        <Show when={order.deliveryReferences}>
                          <span class="orders-facts__note">Ref.: {order.deliveryReferences}</span>
                        </Show>
                      </span>
                    </p>

                    <div class="delivery-card__contact">
                      <Show when={order.customer?.phone}>
                        <a
                          class="btn btn--outline btn--touch"
                          href={telHref(order.customer!.phone)}
                        >
                          <Phone size={16} aria-hidden="true" /> Llamar
                        </a>
                      </Show>
                      <a
                        class="btn btn--outline btn--touch"
                        href={mapsHref(order.deliveryAddress)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MapPin size={16} aria-hidden="true" /> Abrir en Maps
                      </a>
                    </div>

                    <OrderItemsList items={order.items} showPrices={false} />

                    <Show when={notice()?.id === order.id}>
                      <div class="alert alert--error" role="alert">
                        {notice()!.message}
                      </div>
                    </Show>

                    <div class="delivery-card__primary">
                      <Show
                        when={order.status === 'CONFIRMADO' || order.status === 'EN_PREPARACION'}
                      >
                        <p class="delivery-card__waiting">Cocina lo está preparando</p>
                      </Show>
                      <Show when={order.status === 'LISTO'}>
                        <Button
                          fullWidth
                          class="btn--touch"
                          isLoading={busyId() === order.id}
                          onClick={() => void startRoute(order)}
                        >
                          Iniciar ruta
                        </Button>
                      </Show>
                      <Show when={order.status === 'EN_CAMINO'}>
                        <Button fullWidth class="btn--touch" onClick={() => setToDeliver(order)}>
                          Marcar entregado
                        </Button>
                      </Show>
                    </div>
                  </article>
                )}
              </For>
            )}
          </For>
        </Show>

        <Show when={delivered().length > 0}>
          <section class="section">
            <button
              type="button"
              class="orders-card__toggle"
              aria-expanded={showDelivered()}
              onClick={() => setShowDelivered(!showDelivered())}
            >
              {showDelivered() ? 'Ocultar' : 'Ver'} entregados ({delivered().length})
            </button>
            <Show when={showDelivered()}>
              <ul class="delivery-done">
                <For each={delivered()}>
                  {(order) => (
                    <li class="delivery-done__row">
                      <span>{shortOrderId(order.id)}</span>
                      <span class="text-muted">{formatTime(order.deliveredAt)}</span>
                      <strong>{formatMoney(order.total)}</strong>
                    </li>
                  )}
                </For>
              </ul>
            </Show>
          </section>
        </Show>
      </Show>

      <ConfirmDialog
        open={toDeliver() !== null}
        title="¿Marcar como entregado?"
        message={
          toDeliver()?.paymentMethod === 'CASH'
            ? `¿Entregaste el pedido y cobraste ${formatMoney(toDeliver()!.total)} en efectivo?`
            : '¿Entregaste el pedido al cliente?'
        }
        confirmLabel="Sí, entregado"
        onConfirm={confirmDelivered}
        onClose={() => setToDeliver(null)}
      />
    </div>
  );
};
