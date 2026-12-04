import type { Order } from '@core/entities/order.entity';
import { ACTIVE_STATUSES } from '@core/entities/order-status';

export type DeliveryTab = 'pool' | 'mine';

/** Abre "Mi entrega" si el repartidor tiene un pedido activo; si no, "Disponibles". */
export function initialDeliveryTab(orders: Order[], userId: string): DeliveryTab {
  return orders.some((o) => o.deliveryUserId === userId && ACTIVE_STATUSES.includes(o.status))
    ? 'mine'
    : 'pool';
}
