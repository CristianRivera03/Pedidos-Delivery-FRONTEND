// Cocina (1.11): cola de pedidos estilo "comanda". Productos y cantidades en grande, sin precios.
// En celular, pestañas que arrancan en "Por preparar" (los listos no estorban); desde 1024 px, tres columnas.
import { Component, For, Show, createMemo, createSignal } from 'solid-js';
import type { Order, OrderStatus } from '@core/entities/order.entity';
import { nextKitchenStatus, shortOrderId } from '@core/entities/order-status';
import { minutesSince } from '@core/utils/format-date';
import { Button } from '@components/ui/Button';
import { authStore } from '@state/auth.store';
import { ordersStore } from '@state/orders.store';
import { orderService } from '@infrastructure/services';
import { actionErrorMessage, runOrderAction } from './order-actions';
import { useDesktop } from './use-desktop';

type SectionKey = 'TODO' | 'COOKING' | 'READY';

const SECTIONS: { key: SectionKey; label: string; status: OrderStatus; action: string | null }[] = [
  { key: 'TODO', label: 'Por preparar', status: 'CONFIRMADO', action: 'Preparar' },
  { key: 'COOKING', label: 'En preparación', status: 'EN_PREPARACION', action: 'Listo' },
  { key: 'READY', label: 'Listos para recoger', status: 'LISTO', action: null },
];

export const KitchenOrdersView: Component = () => {
  const desktop = useDesktop();
  const [tab, setTab] = createSignal<SectionKey>('TODO');
  const [busyId, setBusyId] = createSignal<string | null>(null);
  const [error, setError] = createSignal<{ id: string; message: string } | null>(null);

  // El más antiguo primero: se cocina por orden de llegada.
  const bySection = createMemo(() => {
    const oldestFirst = [...ordersStore.orders()].reverse();
    const map = new Map<SectionKey, Order[]>();
    for (const s of SECTIONS)
      map.set(
        s.key,
        oldestFirst.filter((o) => o.status === s.status),
      );
    return map;
  });
  const ordersOf = (key: SectionKey) => bySection().get(key) ?? [];
  const visibleSections = () => (desktop() ? SECTIONS : SECTIONS.filter((s) => s.key === tab()));

  const advance = async (order: Order) => {
    const to = nextKitchenStatus(order.status);
    const token = authStore.token();
    if (!to || !token) return;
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
    <div class="stack orders-view">
      <Show when={!desktop()}>
        <div class="orders-tabs" role="tablist" aria-label="Cola de cocina">
          <For each={SECTIONS}>
            {(s) => (
              <button
                type="button"
                role="tab"
                class="orders-tab"
                aria-selected={tab() === s.key}
                onClick={(e) => {
                  setTab(s.key);
                  e.currentTarget.scrollIntoView({
                    block: 'nearest',
                    inline: 'nearest',
                    behavior: 'smooth',
                  });
                }}
              >
                {s.label}
                <span class="orders-tab__count">{ordersOf(s.key).length}</span>
              </button>
            )}
          </For>
        </div>
      </Show>

      <div class="kitchen-board" classList={{ 'kitchen-board--columns': desktop() }}>
        <For each={visibleSections()}>
          {(section) => (
            <section
              class="kitchen-column"
              classList={{ 'kitchen-column--ready': section.key === 'READY' }}
              aria-label={section.label}
            >
              <Show when={desktop()}>
                <h2 class="orders-column__title">
                  {section.label}{' '}
                  <span class="orders-tab__count">{ordersOf(section.key).length}</span>
                </h2>
              </Show>
              <div class="kitchen-list">
                <For
                  each={ordersOf(section.key)}
                  fallback={<p class="text-muted orders-column__empty">Sin pedidos.</p>}
                >
                  {(order) => (
                    <article class="card kitchen-ticket">
                      <header class="kitchen-ticket__head">
                        <strong>{shortOrderId(order.id)}</strong>
                        <span
                          class="kitchen-ticket__age"
                          classList={{
                            'kitchen-ticket__age--late': minutesSince(order.createdAt) >= 20,
                          }}
                        >
                          hace {minutesSince(order.createdAt)} min
                        </span>
                      </header>

                      <ul class="kitchen-ticket__items">
                        <For each={order.items}>
                          {(item) => (
                            <li>
                              <span class="kitchen-ticket__qty">{item.quantity}×</span>
                              <span>{item.productName}</span>
                            </li>
                          )}
                        </For>
                      </ul>

                      <p class="kitchen-ticket__customer">{order.customer?.name ?? 'Cliente'}</p>

                      <Show when={section.key === 'READY'}>
                        <p
                          class="orders-courier"
                          classList={{ 'orders-courier--waiting': !order.deliveryUser }}
                        >
                          {order.deliveryUser
                            ? `Repartidor: ${order.deliveryUser.name}`
                            : 'Esperando repartidor'}
                        </p>
                      </Show>

                      <Show when={error()?.id === order.id}>
                        <div class="alert alert--error" role="alert">
                          {error()!.message}
                        </div>
                      </Show>

                      <Show when={section.action}>
                        <Button
                          variant={section.key === 'TODO' ? 'primary' : 'secondary'}
                          fullWidth
                          class="kitchen-ticket__action"
                          isLoading={busyId() === order.id}
                          onClick={() => void advance(order)}
                        >
                          {section.action}
                        </Button>
                      </Show>
                    </article>
                  )}
                </For>
              </div>
            </section>
          )}
        </For>
      </div>
    </div>
  );
};
