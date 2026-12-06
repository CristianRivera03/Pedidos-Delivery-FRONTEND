// Tipos espejo del sobre y eventos de Socket.IO del backend (contrato §8.3 y §8.4).
import type { Order, OrderStatus } from '@core/entities/order.entity';

export type RealtimeEventName =
  | 'order:created'
  | 'order:status-changed'
  | 'order:assigned'
  | 'product:availability';

export interface RealtimeEnvelope<T> {
  event: RealtimeEventName;
  data: T;
  meta: { correlationId: string; emittedAt: string };
}

export interface ProductAvailabilityPayload {
  productId: string;
  isAvailable: boolean;
  stock: number;
}

export interface RealtimePayloads {
  'order:created': Order;
  'order:status-changed': { order: Order; previousStatus: OrderStatus };
  'order:assigned': {
    order: Order;
    previousDeliveryUserId: string | null;
    acceptedBy: 'DELIVERY' | 'ADMIN';
  };
  'product:availability': ProductAvailabilityPayload;
}
