import { Component } from 'solid-js';
import type { OrderStatus } from '@core/entities/order.entity';
import { ORDER_STATUS_LABELS } from '@core/entities/order-status';

const STATUS_CLASS: Record<OrderStatus, string> = {
  CREADO: 'orders-pill--creado',
  CONFIRMADO: 'orders-pill--confirmado',
  EN_PREPARACION: 'orders-pill--preparacion',
  LISTO: 'orders-pill--listo',
  EN_CAMINO: 'orders-pill--camino',
  ENTREGADO: 'orders-pill--entregado',
  CANCELADO: 'orders-pill--cancelado',
};

export const OrderStatusPill: Component<{ status: OrderStatus }> = (props) => (
  <span class={`badge orders-pill ${STATUS_CLASS[props.status]}`}>
    {ORDER_STATUS_LABELS[props.status]}
  </span>
);
