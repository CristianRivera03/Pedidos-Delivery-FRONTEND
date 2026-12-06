import { Component, Match, Show, Switch, onCleanup, onMount } from 'solid-js';
import { RefreshCw } from 'lucide-solid';
import { MainLayout } from '@components/layout/MainLayout';
import { Button } from '@components/ui/Button';
import { NAV_ITEMS } from '@config/access';
import { authStore } from '@state/auth.store';
import { ordersStore } from '@state/orders.store';
import { CustomerOrdersView } from './CustomerOrdersView';
import { AdminOrdersView } from './AdminOrdersView';
import { KitchenOrdersView } from './KitchenOrdersView';
import { DeliveryOrdersView } from './DeliveryOrdersView';
import './orders.css';

const ordersNav = NAV_ITEMS.find((item) => item.route === '/orders')!;

export const OrdersPage: Component = () => {
  const role = () => authStore.userRole();
  const title = () => (role() ? ordersNav.label(role()!) : 'Pedidos');

  onMount(() => {
    void ordersStore.reload();
    ordersStore.startPolling();
  });
  onCleanup(() => ordersStore.stopPolling());

  return (
    <MainLayout>
      <div class="page orders-page">
        <header class="page-header">
          <h1 class="page-header__title">{title()}</h1>
          <div class="page-header__actions">
            <Button
              variant="outline"
              size="sm"
              class="btn--touch"
              icon={<RefreshCw size={16} />}
              onClick={() => void ordersStore.reload()}
            >
              Actualizar
            </Button>
          </div>
        </header>

        <Show when={ordersStore.error()}>
          <div class="alert alert--error" role="alert">
            {ordersStore.error()}
          </div>
        </Show>

        <Show
          when={!ordersStore.loading()}
          fallback={
            <div class="empty-state">
              <span class="spinner" aria-hidden="true" />
              <p class="text-muted">Cargando pedidos…</p>
            </div>
          }
        >
          <Switch>
            <Match when={role() === 'CUSTOMER'}>
              <CustomerOrdersView />
            </Match>
            <Match when={role() === 'ADMIN'}>
              <AdminOrdersView />
            </Match>
            <Match when={role() === 'RESTAURANT'}>
              <KitchenOrdersView />
            </Match>
            <Match when={role() === 'DELIVERY'}>
              <DeliveryOrdersView />
            </Match>
          </Switch>
        </Show>
      </div>
    </MainLayout>
  );
};
