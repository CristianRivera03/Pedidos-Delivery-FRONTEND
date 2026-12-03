// Acceso por rol (contrato 00_CONTRATOS §3.4 y §12.1).
// Toda decisión de mostrar u ocultar rutas o enlaces por rol pasa por canAccess.

import { Component } from 'solid-js';
import {
  LayoutDashboard,
  Store,
  ShoppingCart,
  ClipboardList,
  ToggleRight,
  Tags,
  Package,
  Users,
} from 'lucide-solid';
import { UserRole } from '@core/entities/user.entity';

export type AppRoute =
  | '/dashboard'
  | '/catalog'
  | '/cart'
  | '/orders'
  | '/availability'
  | '/categories'
  | '/products-admin'
  | '/users';

// El valor interno RESTAURANT no se renombra; en la interfaz se muestra como "Cocina"
export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrador',
  CUSTOMER: 'Cliente',
  DELIVERY: 'Repartidor',
  RESTAURANT: 'Cocina',
};

const ALL_ROLES: UserRole[] = ['ADMIN', 'CUSTOMER', 'DELIVERY', 'RESTAURANT'];

export const ROUTE_ACCESS: Record<AppRoute, UserRole[]> = {
  '/dashboard': ALL_ROLES,
  '/catalog': ['CUSTOMER', 'ADMIN'],
  '/cart': ['CUSTOMER'],
  '/orders': ALL_ROLES,
  '/availability': ['ADMIN', 'RESTAURANT'],
  '/categories': ['ADMIN'],
  '/products-admin': ['ADMIN'],
  '/users': ['ADMIN'],
};

export function canAccess(role: UserRole | null | undefined, route: AppRoute): boolean {
  if (!role) return false;
  return ROUTE_ACCESS[route].includes(role);
}

export interface NavItem {
  route: AppRoute;
  label: (role: UserRole) => string;
  icon: Component<{ size?: number }>;
}

const ORDERS_LABELS: Record<UserRole, string> = {
  CUSTOMER: 'Mis pedidos',
  RESTAURANT: 'Cocina',
  DELIVERY: 'Mis entregas',
  ADMIN: 'Pedidos',
};

// Orden: Dashboard, Catálogo, Carrito, Pedidos, Disponibilidad, Categorías, Productos, Usuarios
export const NAV_ITEMS: NavItem[] = [
  { route: '/dashboard', label: () => 'Dashboard', icon: LayoutDashboard },
  { route: '/catalog', label: () => 'Catálogo', icon: Store },
  { route: '/cart', label: () => 'Carrito', icon: ShoppingCart },
  { route: '/orders', label: (role) => ORDERS_LABELS[role], icon: ClipboardList },
  { route: '/availability', label: () => 'Disponibilidad', icon: ToggleRight },
  { route: '/categories', label: () => 'Categorías', icon: Tags },
  { route: '/products-admin', label: () => 'Productos', icon: Package },
  { route: '/users', label: () => 'Usuarios', icon: Users },
];
