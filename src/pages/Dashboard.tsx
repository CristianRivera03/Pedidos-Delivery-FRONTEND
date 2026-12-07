import { Component, Show, For } from 'solid-js';
import { MainLayout } from '@components/layout/MainLayout';
import { authStore } from '@state/auth.store';
import { Badge } from '@components/ui/Badge';
import { ShoppingBag, Package, UserCircle } from 'lucide-solid';
import { A } from '@solidjs/router';
import { NAV_ITEMS, canAccess } from '@config/access';
import { DashboardMetrics } from '@components/features/dashboard/DashboardMetrics';
import './Dashboard.css';

export const Dashboard: Component = () => {
  // Accesos rápidos según el rol (contrato §12.1), sin el propio Dashboard
  const quickLinks = () =>
    NAV_ITEMS.filter((item) => item.route !== '/dashboard' && canAccess(authStore.userRole(), item.route));

  return (
    <MainLayout>
      <div class="page">
        {/* Encabezado de bienvenida */}
        <div class="page-header">
          <div>
            <div class="dashboard-welcome">
              <h1 class="page-header__title">¡Hola, {authStore.user()?.name || 'Usuario'}!</h1>

              <Badge role={authStore.user()?.role} />
            </div>

            <p class="dashboard-subtitle">
              Bienvenido al centro de mando de App Delivery con reactividad en tiempo real.
            </p>
          </div>

          {/* ACCESOS RÁPIDOS */}
          <div class="cluster">
            <For each={quickLinks()}>
              {(item, index) => {
                const Icon = item.icon;
                return (
                  <A href={item.route} class={`btn btn--touch ${index() === 0 ? 'btn--primary' : 'btn--outline'}`}>
                    <Icon size={16} />
                    <span>{item.label(authStore.userRole()!)}</span>
                  </A>
                );
              }}
            </For>
          </div>
        </div>

        {/* MÉTRICAS DEL ADMIN (en vivo, contrato §6.3) */}
        <Show when={authStore.userRole() === 'ADMIN'}>
          <DashboardMetrics />
        </Show>

        {/* DASHBOARD CUSTOMER */}
        <Show when={authStore.userRole() === 'CUSTOMER'}>
          <div class="grid-cards">
            {/* CATÁLOGO */}
            <A href="/catalog" class="card card--interactive dashboard-card">
              <div class="dashboard-card__icon">
                <ShoppingBag size={20} />
              </div>

              <h2 class="dashboard-card__title">Catálogo de Productos</h2>

              <p class="dashboard-card__text">
                Explora nuestro menú, filtra por categoría y realiza tu pedido.
              </p>
            </A>

            {/* ESTADO DE PEDIDOS */}
            <A href="/orders" class="card card--interactive dashboard-card">
              <div class="dashboard-card__icon">
                <Package size={20} />
              </div>

              <h2 class="dashboard-card__title">Estado de pedidos</h2>

              <p class="dashboard-card__text">Revisa el estado y progreso de tus pedidos.</p>
            </A>

            {/* MI PERFIL */}
            <div class="card dashboard-card">
              <div class="dashboard-card__icon">
                <UserCircle size={20} />
              </div>

              <h2 class="dashboard-card__title">Mi perfil</h2>

              <p class="dashboard-card__text">Consulta la información de tu cuenta.</p>
            </div>
          </div>
        </Show>
      </div>
    </MainLayout>
  );
};
