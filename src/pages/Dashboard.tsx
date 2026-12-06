import { Component, Show, For } from 'solid-js';
import { MainLayout } from '@components/layout/MainLayout';
import { authStore } from '@state/auth.store';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { ShoppingBag, Package, UserCircle } from 'lucide-solid';
import { A } from '@solidjs/router';
import { NAV_ITEMS, canAccess } from '@config/access';
import { DashboardMetrics } from '@components/features/dashboard/DashboardMetrics';

export const Dashboard: Component = () => {
  // Accesos rápidos según el rol (contrato §12.1), sin el propio Dashboard
  const quickLinks = () =>
    NAV_ITEMS.filter((item) => item.route !== '/dashboard' && canAccess(authStore.userRole(), item.route));

  return (
    <MainLayout>
      <div
        style={{
          display: 'flex',
          'flex-direction': 'column',
          gap: '32px',
        }}
      >
        {/* Welcome Header */}
        <div
          style={{
            display: 'flex',
            'align-items': 'center',
            'justify-content': 'space-between',
            'flex-wrap': 'wrap',
            gap: '16px',
          }}
        >
          <div>
            <div
              style={{
                display: 'flex',
                'align-items': 'center',
                gap: '10px',
              }}
            >
              <h1
                style={{
                  'font-size': '28px',
                  'font-weight': '800',
                  color: 'var(--app-white)',
                  margin: '0',
                }}
              >
                ¡Hola, {authStore.user()?.name || 'Usuario'}!
              </h1>

              <Badge role={authStore.user()?.role} />
            </div>

            <p
              style={{
                color: 'var(--text-secondary)',
                'font-size': '14px',
                'margin-top': '4px',
              }}
            >
              Bienvenido al centro de mando de App Delivery con reactividad en
              tiempo real.
            </p>
          </div>

          {/* BOTONES PRINCIPALES */}
          <div
            style={{
              display: 'flex',
              gap: '12px',
              'flex-wrap': 'wrap',
            }}
          >
            <For each={quickLinks()}>
              {(item, index) => {
                const Icon = item.icon;
                return (
                  <A href={item.route} style={{ 'text-decoration': 'none' }}>
                    <Button variant={index() === 0 ? 'primary' : 'outline'} icon={<Icon size={16} />}>
                      {item.label(authStore.userRole()!)}
                    </Button>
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
          <div
            style={{
              display: 'grid',
              'grid-template-columns':
                'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '20px',
            }}
          >
            {/* CATÁLOGO */}
            <A href="/catalog" style={{ 'text-decoration': 'none' }}>
              <div
                style={{
                  'background-color': 'var(--app-dark-100)',
                  border: '1px solid var(--border-color)',
                  'border-radius': 'var(--radius-lg)',
                  padding: '24px',
                  display: 'flex',
                  'flex-direction': 'column',
                  gap: '14px',
                  cursor: 'pointer',
                  transition: 'var(--transition-fast)',
                }}
              >
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    'border-radius': 'var(--radius-pill)',
                    'background-color': 'var(--app-green-light)',
                    color: 'var(--app-green)',
                    display: 'flex',
                    'align-items': 'center',
                    'justify-content': 'center',
                  }}
                >
                  <ShoppingBag size={20} />
                </div>

                <h2
                  style={{
                    color: 'var(--app-white)',
                    'font-size': '18px',
                    margin: '0',
                  }}
                >
                  Catálogo de Productos
                </h2>

                <p
                  style={{
                    color: 'var(--text-secondary)',
                    'font-size': '14px',
                    margin: '0',
                  }}
                >
                  Explora nuestro menú, filtra por categoría y realiza tu
                  pedido.
                </p>
              </div>
            </A>

            {/* ESTADO DE PEDIDOS */}
            <A href="/orders" style={{ 'text-decoration': 'none' }}>
              <div
                style={{
                  'background-color': 'var(--app-dark-100)',
                  border: '1px solid var(--border-color)',
                  'border-radius': 'var(--radius-lg)',
                  padding: '24px',
                  display: 'flex',
                  'flex-direction': 'column',
                  gap: '14px',
                  cursor: 'pointer',
                  transition: 'var(--transition-fast)',
                }}
              >
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    'border-radius': 'var(--radius-pill)',
                    'background-color': 'var(--app-green-light)',
                    color: 'var(--app-green)',
                    display: 'flex',
                    'align-items': 'center',
                    'justify-content': 'center',
                  }}
                >
                  <Package size={20} />
                </div>

                <h2
                  style={{
                    color: 'var(--app-white)',
                    'font-size': '18px',
                    margin: '0',
                  }}
                >
                  Estado de pedidos
                </h2>

                <p
                  style={{
                    color: 'var(--text-secondary)',
                    'font-size': '14px',
                    margin: '0',
                  }}
                >
                  Revisa el estado y progreso de tus pedidos.
                </p>
              </div>
            </A>

            {/* MI PERFIL */}
            <div
              style={{
                'background-color': 'var(--app-dark-100)',
                border: '1px solid var(--border-color)',
                'border-radius': 'var(--radius-lg)',
                padding: '24px',
                display: 'flex',
                'flex-direction': 'column',
                gap: '14px',
              }}
            >
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  'border-radius': 'var(--radius-pill)',
                  'background-color': 'var(--app-green-light)',
                  color: 'var(--app-green)',
                  display: 'flex',
                  'align-items': 'center',
                  'justify-content': 'center',
                }}
              >
                <UserCircle size={20} />
              </div>

              <h2
                style={{
                  color: 'var(--app-white)',
                  'font-size': '18px',
                  margin: '0',
                }}
              >
                Mi perfil
              </h2>

              <p
                style={{
                  color: 'var(--text-secondary)',
                  'font-size': '14px',
                  margin: '0',
                }}
              >
                Consulta la información de tu cuenta.
              </p>
            </div>
          </div>
        </Show>
      </div>
    </MainLayout>
  );
};