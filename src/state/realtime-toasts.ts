// Función pura que decide qué aviso mostrar para cada evento de tiempo real (contrato §8.4,
// 03_Denis_Tiempo_Real.md §5.1 punto 6). Separada de toast.store para poder testearla sin sockets.
import type { Order } from '@core/entities/order.entity';
import { ORDER_STATUS_LABELS, isDeliveryBusy } from '@core/entities/order-status';
import { shortOrderId } from '@core/entities/order-status';
import { formatMoney } from '@core/entities/cart.entity';
import type { User } from '@core/entities/user.entity';
import type { RealtimeEventName, RealtimePayloads } from '@core/realtime/events';
import type { ToastInput } from './toast.store';

type Viewer = Pick<User, 'id' | 'role'>;

export function buildToast<E extends RealtimeEventName>(
  event: E,
  payload: RealtimePayloads[E],
  user: Viewer,
  orders: Order[] = [],
): ToastInput | null {
  switch (event) {
    case 'order:created':
      return buildOrderCreatedToast(payload as RealtimePayloads['order:created'], user, orders);
    case 'order:status-changed':
      return buildOrderStatusChangedToast(payload as RealtimePayloads['order:status-changed'], user);
    case 'order:assigned':
      return buildOrderAssignedToast(payload as RealtimePayloads['order:assigned'], user);
    default:
      return null;
  }
}

function buildOrderCreatedToast(order: Order, user: Viewer, orders: Order[]): ToastInput | null {
  if (user.role === 'ADMIN' || user.role === 'RESTAURANT') {
    return {
      kind: 'info',
      title: `Nuevo pedido ${shortOrderId(order.id)}`,
      message: formatMoney(order.total),
    };
  }
  if (user.role === 'DELIVERY') {
    if (isDeliveryBusy(orders, user.id)) return null;
    return { kind: 'info', title: `Nuevo pedido disponible ${shortOrderId(order.id)}` };
  }
  return null;
}

function buildOrderStatusChangedToast(
  payload: RealtimePayloads['order:status-changed'],
  user: Viewer,
): ToastInput | null {
  const { order } = payload;
  if (user.role === 'CUSTOMER' && order.userId === user.id) {
    return {
      kind: 'info',
      title: `Tu pedido ${shortOrderId(order.id)}: ${ORDER_STATUS_LABELS[order.status]}`,
    };
  }
  if (order.status === 'CANCELADO') {
    if (user.role === 'DELIVERY' && order.deliveryUserId === user.id) {
      return { kind: 'warning', title: `Pedido ${shortOrderId(order.id)} cancelado` };
    }
    if (user.role === 'RESTAURANT') {
      return { kind: 'warning', title: `Pedido ${shortOrderId(order.id)} cancelado` };
    }
  }
  if (order.status === 'ENTREGADO' && user.role === 'ADMIN') {
    return { kind: 'success', title: `Pedido ${shortOrderId(order.id)} entregado` };
  }
  return null;
}

function buildOrderAssignedToast(
  payload: RealtimePayloads['order:assigned'],
  user: Viewer,
): ToastInput | null {
  const { order, previousDeliveryUserId, acceptedBy } = payload;

  if (acceptedBy === 'DELIVERY') {
    if (user.role === 'DELIVERY' && order.deliveryUserId === user.id) return null;
    if (user.role === 'ADMIN') {
      const name = order.deliveryUser?.name ?? 'Un repartidor';
      return { kind: 'info', title: `${name} aceptó el pedido ${shortOrderId(order.id)}` };
    }
    if (user.role === 'CUSTOMER' && order.userId === user.id) {
      const name = order.deliveryUser?.name ?? 'El repartidor';
      return {
        kind: 'info',
        title: `Pedido ${shortOrderId(order.id)}: repartidor ${name} en camino pronto`,
      };
    }
    return null;
  }

  // acceptedBy === 'ADMIN'
  if (user.role === 'DELIVERY' && order.deliveryUserId === user.id) {
    return { kind: 'info', title: `Te asignaron el pedido ${shortOrderId(order.id)}` };
  }
  if (user.role === 'DELIVERY' && previousDeliveryUserId === user.id) {
    return { kind: 'warning', title: `El pedido ${shortOrderId(order.id)} fue reasignado` };
  }
  return null;
}
