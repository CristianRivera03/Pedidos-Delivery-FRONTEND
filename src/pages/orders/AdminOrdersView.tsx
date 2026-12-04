import { Component, For, Show, createMemo, createSignal, onCleanup, onMount } from 'solid-js';
import type { Order, OrderStatus } from '@core/entities/order.entity';
import type { User } from '@core/entities/user.entity';
import {
  ASSIGNABLE_STATUSES,
  PAYMENT_METHOD_LABELS,
  canAdminCancel,
  isDeliveryBusy,
  shortOrderId,
} from '@core/entities/order-status';
import { formatMoney } from '@core/entities/cart.entity';
import { formatDateTime, formatTime, minutesSince } from '@core/utils/format-date';
import { telHref } from '@core/utils/contact-links';
import { Button } from '@components/ui/Button';
import { ConfirmDialog } from '@components/ui/ConfirmDialog';
import { authStore } from '@state/auth.store';
import { ordersStore } from '@state/orders.store';
import { orderService, userService } from '@infrastructure/services';
import { OrderStatusPill } from './components/OrderStatusPill';
import { OrderItemsList } from './components/OrderItemsList';
import { OrderTotals } from './components/OrderTotals';
import { actionErrorMessage, runOrderAction } from './order-actions';

type GroupKey = 'NEW' | 'KITCHEN' | 'READY' | 'ON_ROUTE' | 'HISTORY';

const GROUPS: { key: GroupKey; label: string; statuses: OrderStatus[] }[] = [
  { key: 'NEW', label: 'Nuevos', statuses: ['CONFIRMADO'] },
  { key: 'KITCHEN', label: 'En cocina', statuses: ['EN_PREPARACION'] },
  { key: 'READY', label: 'Listos', statuses: ['LISTO'] },
  { key: 'ON_ROUTE', label: 'En camino', statuses: ['EN_CAMINO'] },
  { key: 'HISTORY', label: 'Historial', statuses: ['ENTREGADO', 'CANCELADO', 'CREADO'] },
];
const BOARD_GROUPS = GROUPS.filter((g) => g.key !== 'HISTORY');

const ADVANCE: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  CONFIRMADO: { to: 'EN_PREPARACION', label: 'Preparar' },
  EN_PREPARACION: { to: 'LISTO', label: 'Listo' },
  LISTO: { to: 'EN_CAMINO', label: 'En camino' },
  EN_CAMINO: { to: 'ENTREGADO', label: 'Entregado' },
};

type PendingAction =
  | { kind: 'cancel'; order: Order }
  | { kind: 'deliver'; order: Order }
  | { kind: 'assign'; order: Order; courier: User };

/** true desde 1024 px: tablero en columnas; debajo, pestañas. */
function useDesktop() {
  const query = window.matchMedia('(min-width: 1024px)');
  const [desktop, setDesktop] = createSignal(query.matches);
  const onChange = (e: MediaQueryListEvent) => setDesktop(e.matches);
  query.addEventListener('change', onChange);
  onCleanup(() => query.removeEventListener('change', onChange));
  return desktop;
}

export const AdminOrdersView: Component = () => {
  const desktop = useDesktop();
  const [tab, setTab] = createSignal<GroupKey>('NEW');
  const [openId, setOpenId] = createSignal<string | null>(null);
  const [busyId, setBusyId] = createSignal<string | null>(null);
  const [cardError, setCardError] = createSignal<{ id: string; message: string } | null>(null);
  const [pending, setPending] = createSignal<PendingAction | null>(null);

  // Repartidores para "Reasignar" (respaldo). Se cargan una vez.
  const [couriers, setCouriers] = createSignal<User[]>([]);
  const [couriersError, setCouriersError] = createSignal<string | null>(null);
  const loadCouriers = async () => {
    const token = authStore.token();
    if (!token) return;
    setCouriersError(null);
    try {
      const users = await userService.getUsers(token);
      setCouriers(users.filter((u) => u.role === 'DELIVERY' && u.isActive));
    } catch (err) {
      setCouriersError(actionErrorMessage(err));
    }
  };
  onMount(() => void loadCouriers());

  const byGroup = createMemo(() => {
    const map = new Map<GroupKey, Order[]>();
    for (const g of GROUPS) map.set(g.key, []);
    for (const order of ordersStore.orders()) {
      const group = GROUPS.find((g) => g.statuses.includes(order.status));
      if (group) map.get(group.key)!.push(order);
    }
    // En las colas activas, el más antiguo primero (se atiende en orden de llegada).
    for (const g of BOARD_GROUPS) map.get(g.key)!.reverse();
    return map;
  });
  const ordersOf = (key: GroupKey) => byGroup().get(key) ?? [];

  const visibleGroups = () => {
    if (tab() === 'HISTORY') return GROUPS.filter((g) => g.key === 'HISTORY');
    return desktop() ? BOARD_GROUPS : GROUPS.filter((g) => g.key === tab());
  };

  const advance = async (order: Order) => {
    const step = ADVANCE[order.status];
    const token = authStore.token();
    if (!step || !token) return;
    if (step.to === 'ENTREGADO') {
      setPending({ kind: 'deliver', order });
      return;
    }
    setBusyId(order.id);
    setCardError(null);
    try {
      await runOrderAction(() => orderService.updateOrderStatus(order.id, step.to, token));
    } catch (err) {
      setCardError({ id: order.id, message: actionErrorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  const confirmPending = async () => {
    const action = pending();
    const token = authStore.token();
    if (!action || !token) return;
    const { order } = action;
    if (action.kind === 'cancel') {
      await runOrderAction(() => orderService.updateOrderStatus(order.id, 'CANCELADO', token));
    } else if (action.kind === 'deliver') {
      await runOrderAction(() => orderService.updateOrderStatus(order.id, 'ENTREGADO', token));
    } else {
      await runOrderAction(() => orderService.assignDelivery(order.id, action.courier.id, token));
    }
  };

  const dialog = createMemo(() => {
    const action = pending();
    if (!action) return null;
    const id = shortOrderId(action.order.id);
    switch (action.kind) {
      case 'cancel':
        return {
          title: `¿Cancelar el pedido ${id}?`,
          message: 'El stock de sus productos vuelve al inventario. No se puede deshacer.',
          confirmLabel: 'Sí, cancelar pedido',
          danger: true,
        };
      case 'deliver':
        return {
          title: `¿Marcar ${id} como entregado?`,
          message: 'Se registra la hora de entrega y, si es efectivo, el cobro.',
          confirmLabel: 'Marcar entregado',
          danger: false,
        };
      case 'assign':
        return {
          title: `¿${action.order.deliveryUserId ? 'Reasignar' : 'Asignar'} ${id}?`,
          message: `El pedido pasará a ${action.courier.name}.`,
          confirmLabel: action.order.deliveryUserId ? 'Reasignar' : 'Asignar',
          danger: false,
        };
    }
  });

  return (
    <div class="stack orders-view">
      <div class="orders-tabs" role="tablist" aria-label="Grupos de pedidos">
        <Show
          when={desktop()}
          fallback={
            <For each={GROUPS}>
              {(g) => (
                <button
                  type="button"
                  role="tab"
                  class="orders-tab"
                  aria-selected={tab() === g.key}
                  onClick={(e) => {
                    setTab(g.key);
                    // La pestaña elegida queda completa a la vista en celular.
                    e.currentTarget.scrollIntoView({
                      block: 'nearest',
                      inline: 'nearest',
                      behavior: 'smooth',
                    });
                  }}
                >
                  {g.label}
                  <span class="orders-tab__count">{ordersOf(g.key).length}</span>
                </button>
              )}
            </For>
          }
        >
          <button
            type="button"
            role="tab"
            class="orders-tab"
            aria-selected={tab() !== 'HISTORY'}
            onClick={() => setTab('NEW')}
          >
            Tablero
            <span class="orders-tab__count">
              {BOARD_GROUPS.reduce((n, g) => n + ordersOf(g.key).length, 0)}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            class="orders-tab"
            aria-selected={tab() === 'HISTORY'}
            onClick={() => setTab('HISTORY')}
          >
            Historial
            <span class="orders-tab__count">{ordersOf('HISTORY').length}</span>
          </button>
        </Show>
      </div>

      <Show when={couriersError()}>
        <div class="alert alert--error orders-alert">
          <span>No se pudo cargar la lista de repartidores: {couriersError()}</span>
          <Button
            size="sm"
            variant="outline"
            class="btn--touch"
            onClick={() => void loadCouriers()}
          >
            Reintentar
          </Button>
        </div>
      </Show>

      <div
        class="orders-board"
        classList={{ 'orders-board--columns': desktop() && tab() !== 'HISTORY' }}
      >
        <For each={visibleGroups()}>
          {(group) => (
            <section class="orders-column" aria-label={group.label}>
              <Show when={desktop() && tab() !== 'HISTORY'}>
                <h2 class="orders-column__title">
                  {group.label} <span class="orders-tab__count">{ordersOf(group.key).length}</span>
                </h2>
              </Show>
              <div class="orders-column__list">
                <For
                  each={ordersOf(group.key)}
                  fallback={<p class="text-muted orders-column__empty">Sin pedidos.</p>}
                >
                  {(order) => (
                    <AdminOrderCard
                      order={order}
                      open={openId() === order.id}
                      busy={busyId() === order.id}
                      error={cardError()?.id === order.id ? cardError()!.message : null}
                      couriers={couriers()}
                      onToggle={() => setOpenId(openId() === order.id ? null : order.id)}
                      onAdvance={() => void advance(order)}
                      onCancel={() => setPending({ kind: 'cancel', order })}
                      onAssign={(courier) => setPending({ kind: 'assign', order, courier })}
                    />
                  )}
                </For>
              </div>
            </section>
          )}
        </For>
      </div>

      <ConfirmDialog
        open={dialog() !== null}
        title={dialog()?.title ?? ''}
        message={dialog()?.message ?? ''}
        confirmLabel={dialog()?.confirmLabel ?? ''}
        danger={dialog()?.danger}
        onConfirm={confirmPending}
        onClose={() => setPending(null)}
      />
    </div>
  );
};

interface AdminOrderCardProps {
  order: Order;
  open: boolean;
  busy: boolean;
  error: string | null;
  couriers: User[];
  onToggle: () => void;
  onAdvance: () => void;
  onCancel: () => void;
  onAssign: (courier: User) => void;
}

const AdminOrderCard: Component<AdminOrderCardProps> = (props) => {
  const [selected, setSelected] = createSignal('');
  const step = () => ADVANCE[props.order.status];
  const waitingCourier = () => props.order.status === 'LISTO' && !props.order.deliveryUserId;
  const itemCount = () => props.order.items.reduce((n, i) => n + i.quantity, 0);
  const canReassign = () => ASSIGNABLE_STATUSES.includes(props.order.status);
  const selectedCourier = () => props.couriers.find((c) => c.id === selected());
  const busyCourier = (id: string) => isDeliveryBusy(ordersStore.orders(), id);

  return (
    <article class="card orders-card" classList={{ 'orders-card--open': props.open }}>
      <header class="orders-card__head">
        <div class="orders-card__id">
          <strong>{shortOrderId(props.order.id)}</strong>
          <span class="text-muted">
            {formatTime(props.order.createdAt)} · hace {minutesSince(props.order.createdAt)} min
          </span>
        </div>
        <OrderStatusPill status={props.order.status} />
      </header>

      <div class="orders-card__customer">
        <strong>{props.order.customer?.name ?? 'Cliente'}</strong>
        <Show when={props.order.customer?.phone}>
          <a class="orders-link" href={telHref(props.order.customer!.phone)}>
            {props.order.customer!.phone}
          </a>
        </Show>
      </div>

      <p class="orders-card__address">
        {props.order.deliveryAddress}
        <Show when={props.order.deliveryReferences}>
          <span class="orders-facts__note">Ref.: {props.order.deliveryReferences}</span>
        </Show>
      </p>

      <p class="orders-card__summary">
        {itemCount()} {itemCount() === 1 ? 'producto' : 'productos'} ·{' '}
        <strong>{formatMoney(props.order.total)}</strong>
      </p>

      <Show when={props.order.status !== 'ENTREGADO' && props.order.status !== 'CANCELADO'}>
        <Show
          when={props.order.deliveryUser}
          fallback={<p class="orders-courier orders-courier--waiting">Esperando repartidor</p>}
        >
          {(courier) => (
            <p class="orders-courier">
              Aceptado por <strong>{courier().name}</strong>
              <Show when={props.order.deliveryAcceptedAt}>
                {' '}
                a las {formatTime(props.order.deliveryAcceptedAt)}
              </Show>
            </p>
          )}
        </Show>
      </Show>

      <Show when={props.error}>
        <div class="alert alert--error" role="alert">
          {props.error}
        </div>
      </Show>

      <div class="orders-card__actions">
        <Show when={step()}>
          {(s) => (
            <Button
              variant={props.order.status === 'CONFIRMADO' ? 'primary' : 'secondary'}
              class="btn--touch"
              isLoading={props.busy}
              disabled={waitingCourier()}
              onClick={() => props.onAdvance()}
            >
              {s().label}
            </Button>
          )}
        </Show>
        <Show when={canAdminCancel(props.order)}>
          <Button
            variant="outline"
            class="btn--touch orders-btn-danger"
            onClick={() => props.onCancel()}
          >
            Cancelar
          </Button>
        </Show>
      </div>
      <Show when={waitingCourier()}>
        <p class="orders-card__hint">Esperando que un repartidor lo acepte</p>
      </Show>

      <button
        type="button"
        class="orders-card__toggle"
        aria-expanded={props.open}
        onClick={() => props.onToggle()}
      >
        {props.open ? 'Ocultar detalle' : 'Ver detalle'}
      </button>

      <Show when={props.open}>
        <div class="orders-card__detail stack">
          <OrderItemsList items={props.order.items} />
          <OrderTotals order={props.order} />
          <dl class="orders-facts">
            <div>
              <dt>Pago</dt>
              <dd>{PAYMENT_METHOD_LABELS[props.order.paymentMethod]}</dd>
            </div>
            <div>
              <dt>Creado</dt>
              <dd>{formatDateTime(props.order.createdAt)}</dd>
            </div>
            <div>
              <dt>Aceptado</dt>
              <dd>{formatTime(props.order.deliveryAcceptedAt)}</dd>
            </div>
            <div>
              <dt>Entregado</dt>
              <dd>{formatTime(props.order.deliveredAt)}</dd>
            </div>
            <div>
              <dt>Cobro</dt>
              <dd>
                {props.order.cashCollectedAt
                  ? `Cobrado a las ${formatTime(props.order.cashCollectedAt)}`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt>Repartidor</dt>
              <dd>
                <Show when={props.order.deliveryUser} fallback="—">
                  {(courier) => (
                    <>
                      {courier().name}
                      <Show when={courier().phone}>
                        {' · '}
                        <a class="orders-link" href={telHref(courier().phone)}>
                          {courier().phone}
                        </a>
                      </Show>
                    </>
                  )}
                </Show>
              </dd>
            </div>
          </dl>

          <Show when={canReassign()}>
            <div class="orders-reassign">
              <label class="field__label" for={`reassign-${props.order.id}`}>
                {props.order.deliveryUserId
                  ? 'Reasignar (respaldo)'
                  : 'Asignar repartidor (respaldo)'}
              </label>
              <div class="orders-reassign__row">
                <select
                  id={`reassign-${props.order.id}`}
                  class="field__control"
                  value={selected()}
                  onChange={(e) => setSelected(e.currentTarget.value)}
                >
                  <option value="">Elegir repartidor…</option>
                  <For each={props.couriers.filter((c) => c.id !== props.order.deliveryUserId)}>
                    {(c) => (
                      <option value={c.id} disabled={busyCourier(c.id)}>
                        {c.name}
                        {busyCourier(c.id) ? ' (ocupado)' : ''}
                      </option>
                    )}
                  </For>
                </select>
                <Button
                  variant="outline"
                  class="btn--touch"
                  disabled={!selectedCourier() || busyCourier(selected())}
                  onClick={() => {
                    const courier = selectedCourier();
                    if (courier) props.onAssign(courier);
                  }}
                >
                  {props.order.deliveryUserId ? 'Reasignar' : 'Asignar'}
                </Button>
              </div>
            </div>
          </Show>
        </div>
      </Show>
    </article>
  );
};
