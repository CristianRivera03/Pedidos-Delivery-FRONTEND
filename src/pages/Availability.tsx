import { Component } from 'solid-js';
import { MainLayout } from '@components/layout/MainLayout';

// Marcador de la ruta /availability (ADMIN y Cocina). La pantalla real llega en el PR J3.
export const Availability: Component = () => {
  return (
    <MainLayout>
      <div style={{ display: 'flex', 'flex-direction': 'column', gap: '8px' }}>
        <h1 style={{ 'font-size': '28px', 'font-weight': '800', color: 'var(--app-white)', margin: '0' }}>
          Disponibilidad de productos
        </h1>
        <p style={{ color: 'var(--text-secondary)', 'font-size': '14px', margin: '0' }}>
          Disponibilidad de productos — próximamente.
        </p>
      </div>
    </MainLayout>
  );
};
