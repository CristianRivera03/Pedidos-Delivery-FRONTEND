import { Component, JSX, splitProps } from 'solid-js';
import { UserRole } from '@core/entities/user.entity';
import { ROLE_LABELS } from '@config/access';

export interface BadgeProps {
  role?: UserRole;
  variant?: 'success' | 'warning' | 'info' | 'danger' | 'neutral';
  children?: JSX.Element;
}

// Colores y tamaños viven en components.css (.badge y sus modificadores); aquí solo se elige la clase.
const ROLE_CLASS: Record<UserRole, string> = {
  ADMIN: 'badge--role-admin',
  DELIVERY: 'badge--role-delivery',
  RESTAURANT: 'badge--role-restaurant',
  CUSTOMER: 'badge--role-customer',
};

export const Badge: Component<BadgeProps> = (props) => {
  const [local] = splitProps(props, ['role', 'variant', 'children']);

  const modifier = () => {
    if (local.role) return ROLE_CLASS[local.role] ?? ROLE_CLASS.CUSTOMER;
    return `badge--${local.variant ?? 'neutral'}`;
  };

  // Las etiquetas de rol salen de ROLE_LABELS (J1), por ejemplo RESTAURANT → "Cocina".
  const roleLabel = () => (local.role ? (ROLE_LABELS[local.role] ?? ROLE_LABELS.CUSTOMER).toUpperCase() : '');

  return <span class={`badge ${modifier()}`}>{local.children || roleLabel()}</span>;
};
