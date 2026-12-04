// Fuente única de pedidos para todas las vistas (contrato §12.3).
// Las vistas nunca guardan su propia copia: leen `orders()` y aplican las respuestas con `applyOrder`.
import { createEffect, createMemo, createRoot, createSignal } from 'solid-js';
import { createStore, reconcile } from 'solid-js/store';
import type { Order } from '@core/entities/order.entity';
import { isNewer, isOrderVisibleFor } from '@core/entities/order-status';
import { ApiError } from '@core/errors/ApiError';
import { orderService } from '@infrastructure/services';
import { authStore } from './auth.store';

const byCreatedAtDesc = (a: Order, b: Order) => Date.parse(b.createdAt) - Date.parse(a.createdAt);

export const ordersStore = createRoot(() => {
  const [state, setState] = createStore<{ list: Order[] }>({ list: [] });
  const [loading, setLoading] = createSignal(false);
  const [loadedOnce, setLoadedOnce] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);
  let pollTimer: number | undefined;
  let generation = 0; // invalida respuestas que llegan después de un clear()

  const orders = createMemo(() => [...state.list].sort(byCreatedAtDesc));

  const reload = async (): Promise<void> => {
    const token = authStore.token();
    const user = authStore.user();
    if (!token || !user) return;
    const current = generation;
    if (!loadedOnce()) setLoading(true);
    try {
      const list = await orderService.listOrders(token, { page: 1, limit: 100 });
      if (current !== generation) return;
      setState(
        'list',
        reconcile(
          list.filter((o) => isOrderVisibleFor(o, user)),
          { key: 'id' },
        ),
      );
      setError(null);
      setLoadedOnce(true);
    } catch (err) {
      if (current !== generation) return;
      // Se conserva la lista anterior: un fallo puntual no deja la pantalla vacía.
      setError(err instanceof ApiError ? err.message : 'No se pudieron cargar los pedidos.');
    } finally {
      if (current === generation) setLoading(false);
    }
  };

  /** Idempotente: reglas 1–3 del contrato §12.3. */
  const applyOrder = (order: Order): void => {
    const user = authStore.user();
    if (!user) return;
    const index = state.list.findIndex((o) => o.id === order.id);

    if (!isOrderVisibleFor(order, user)) {
      if (index !== -1) setState('list', (list) => list.filter((o) => o.id !== order.id));
      return;
    }
    if (index !== -1) {
      if (!isNewer(order, state.list[index])) return;
      setState('list', index, reconcile(order));
      return;
    }
    setState('list', (list) => [...list, order]);
  };

  // Temporal hasta D3 (tiempo real): Denis elimina startPolling/stopPolling.
  const startPolling = (ms = 15000): void => {
    if (pollTimer !== undefined) return;
    // reload() lee el token en cada tick a propósito; no necesita un scope reactivo.
    // eslint-disable-next-line solid/reactivity
    pollTimer = window.setInterval(() => void reload(), ms);
  };

  const stopPolling = (): void => {
    if (pollTimer === undefined) return;
    window.clearInterval(pollTimer);
    pollTimer = undefined;
  };

  const clear = (): void => {
    generation += 1;
    stopPolling();
    setState('list', []);
    setLoading(false);
    setLoadedOnce(false);
    setError(null);
  };

  // Al cerrar sesión (o cambiar de cuenta) no queda nada del usuario anterior.
  // Se compara contra el id inicial (leído al crear el store) para no limpiar una carga en curso.
  let lastUserId = authStore.user()?.id;
  createEffect(() => {
    const id = authStore.user()?.id;
    if (id === lastUserId) return;
    lastUserId = id;
    clear();
  });

  return { orders, loading, error, reload, applyOrder, startPolling, stopPolling, clear };
});
