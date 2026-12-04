// Reglas de pedidos compartidas por todas las vistas (contrato §2.2, §3.1, §3.2 y §12.2).
// Reflejan las del backend: el servidor es quien decide, esto solo evita mostrar acciones imposibles.
import type { User } from './user.entity';
import type { Order, OrderStatus } from './order.entity';

type Viewer = Pick<User, 'id' | 'role'>;

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  CREADO: 'Creado',
  CONFIRMADO: 'Confirmado',
  EN_PREPARACION: 'En preparación',
  LISTO: 'Listo para recoger',
  EN_CAMINO: 'En camino',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado',
};

export const PAYMENT_METHOD_LABELS = {
  CASH: 'Efectivo contra entrega',
  CARD: 'Tarjeta',
} as const;

export const KITCHEN_STATUSES: OrderStatus[] = ['CONFIRMADO', 'EN_PREPARACION', 'LISTO'];
export const ASSIGNABLE_STATUSES: OrderStatus[] = ['CONFIRMADO', 'EN_PREPARACION', 'LISTO'];
export const CUSTOMER_CANCELLABLE_STATUSES: OrderStatus[] = ['CONFIRMADO'];
export const ACTIVE_STATUSES: OrderStatus[] = [
  'CONFIRMADO',
  'EN_PREPARACION',
  'LISTO',
  'EN_CAMINO',
];
export const DELIVERY_POOL_STATUSES: OrderStatus[] = ['CONFIRMADO', 'EN_PREPARACION', 'LISTO'];
const ADMIN_CANCELLABLE_STATUSES: OrderStatus[] = [
  'CREADO',
  'CONFIRMADO',
  'EN_PREPARACION',
  'LISTO',
];

/** Sin repartidor y en un estado que los repartidores pueden aceptar. */
export function isInDeliveryPool(order: Order): boolean {
  return order.deliveryUserId === null && DELIVERY_POOL_STATUSES.includes(order.status);
}

/** El repartidor ya lleva un pedido en curso (uno a la vez). */
export function isDeliveryBusy(orders: Order[], deliveryUserId: string): boolean {
  return orders.some(
    (o) => o.deliveryUserId === deliveryUserId && ACTIVE_STATUSES.includes(o.status),
  );
}

export function canDeliveryAccept(order: Order, user: Viewer, orders: Order[]): boolean {
  return user.role === 'DELIVERY' && isInDeliveryPool(order) && !isDeliveryBusy(orders, user.id);
}

/** La misma regla de visibilidad que aplica GET /orders (§3.2). */
export function isOrderVisibleFor(order: Order, user: Viewer): boolean {
  switch (user.role) {
    case 'ADMIN':
      return true;
    case 'CUSTOMER':
      return order.userId === user.id;
    case 'DELIVERY':
      return order.deliveryUserId === user.id || isInDeliveryPool(order);
    case 'RESTAURANT':
      return KITCHEN_STATUSES.includes(order.status);
    default:
      return false;
  }
}

export function canCustomerCancel(order: Order, user: Viewer): boolean {
  return (
    user.role === 'CUSTOMER' &&
    order.userId === user.id &&
    CUSTOMER_CANCELLABLE_STATUSES.includes(order.status)
  );
}

export function canAdminCancel(order: Order): boolean {
  return ADMIN_CANCELLABLE_STATUSES.includes(order.status);
}

export function nextKitchenStatus(status: OrderStatus): 'EN_PREPARACION' | 'LISTO' | null {
  if (status === 'CONFIRMADO') return 'EN_PREPARACION';
  if (status === 'EN_PREPARACION') return 'LISTO';
  return null;
}

export function nextDeliveryStatus(status: OrderStatus): 'EN_CAMINO' | 'ENTREGADO' | null {
  if (status === 'LISTO') return 'EN_CAMINO';
  if (status === 'EN_CAMINO') return 'ENTREGADO';
  return null;
}

/** `a` es igual o más reciente que `b` (sirve para ignorar eventos fuera de orden). */
export function isNewer(a: Order, b: Order): boolean {
  return Date.parse(a.updatedAt) >= Date.parse(b.updatedAt);
}

/** "#1A2B3C4D": los primeros 8 caracteres del id, en mayúsculas. */
export function shortOrderId(id: string): string {
  return `#${id.slice(0, 8).toUpperCase()}`;
}
