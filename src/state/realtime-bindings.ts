// Conecta realtimeStore con ordersStore, cartStore y toastStore. Se llama UNA VEZ desde App.tsx
// (contrato §12.3, §12.4, §12.5; 03_Denis_Tiempo_Real.md §5.1 punto 7 y §6.2 punto 4).
import { createEffect, on } from 'solid-js';
import { authStore } from '@state/auth.store';
import { ordersStore } from '@state/orders.store';
import { cartStore } from '@state/cart.store';
import { toastStore } from '@state/toast.store';
import { realtimeStore } from '@state/realtime.store';
import { buildToast } from '@state/realtime-toasts';
import type { Order } from '@core/entities/order.entity';

let initialized = false;

export function initRealtimeBindings(): void {
  if (initialized) return;
  initialized = true;

  const pushToastFor = (toast: ReturnType<typeof buildToast> | null) => {
    if (toast) toastStore.push(toast);
  };

  realtimeStore.on('order:created', ({ data }) => {
    const order: Order = data;
    ordersStore.applyOrder(order);
    const user = authStore.user();
    if (user) pushToastFor(buildToast('order:created', order, user, ordersStore.orders()));
  });

  realtimeStore.on('order:status-changed', ({ data }) => {
    ordersStore.applyOrder(data.order);
    const user = authStore.user();
    if (user) pushToastFor(buildToast('order:status-changed', data, user, ordersStore.orders()));
  });

  realtimeStore.on('order:assigned', ({ data }) => {
    ordersStore.applyOrder(data.order);
    const user = authStore.user();
    if (user) pushToastFor(buildToast('order:assigned', data, user, ordersStore.orders()));
  });

  realtimeStore.on('product:availability', ({ data }) => {
    const item = cartStore.items.find((i) => i.productId === data.productId);
    const wasAvailable = item?.isAvailable !== false;
    const soldOutNow = data.isAvailable === false || data.stock <= 0;
    cartStore.applyProductUpdate(data);
    if (item && wasAvailable && soldOutNow && authStore.userRole() === 'CUSTOMER') {
      toastStore.push({ kind: 'warning', title: `${item.name} se agotó` });
    }
  });

  realtimeStore.onReconnect(() => {
    void ordersStore.reload();
    if (authStore.userRole() === 'CUSTOMER' && !cartStore.isEmpty()) {
      void cartStore.refreshStock();
    }
  });

  createEffect(
    on(authStore.token, (token) => {
      if (!token) ordersStore.clear();
    }),
  );
}
