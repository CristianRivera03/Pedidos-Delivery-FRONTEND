import { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { MainLayout } from '@components/layout/MainLayout';
import { Button } from '@components/ui/Button';
import { authStore } from '@state/auth.store';
import { ROLE_LABELS } from '@config/access';
import { ShieldAlert, Home } from 'lucide-solid';

// Se muestra cuando un usuario con sesión entra por URL a una ruta que su rol no permite (contrato §3.4)
export const NotAuthorized: Component = () => {
  const roleLabel = () => {
    const role = authStore.userRole();
    return role ? ROLE_LABELS[role] : 'desconocido';
  };

  return (
    <MainLayout>
      <div
        style={{
          display: 'flex',
          'flex-direction': 'column',
          'align-items': 'center',
          'justify-content': 'center',
          'text-align': 'center',
          gap: '12px',
          padding: '48px 16px',
        }}
      >
        <div style={{ color: 'var(--app-warning)' }}>
          <ShieldAlert size={48} />
        </div>
        <h1 style={{ 'font-size': '28px', 'font-weight': '800', color: 'var(--app-white)', margin: '0' }}>
          Acceso restringido
        </h1>
        <p style={{ color: 'var(--text-secondary)', 'font-size': '15px', margin: '0 0 12px 0' }}>
          Tu rol ({roleLabel()}) no tiene acceso a esta sección.
        </p>
        <A href="/dashboard" style={{ 'text-decoration': 'none' }}>
          <Button variant="primary" icon={<Home size={16} />}>
            Volver al Dashboard
          </Button>
        </A>
      </div>
    </MainLayout>
  );
};
