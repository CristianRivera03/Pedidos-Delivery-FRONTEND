import { CheckoutDTO, Order, OrderStatus } from '@core/entities/order.entity';
import { OrderMetrics } from '@core/entities/order-metrics.entity';

export interface IOrderService {
  checkout(dto: CheckoutDTO, token: string): Promise<Order>;

  getOrderById(id: string, token: string): Promise<Order>;

  listOrders(
    token: string,
    params?: {
      status?: OrderStatus;
      page?: number;
      limit?: number;
    },
  ): Promise<Order[]>;

  updateOrderStatus(id: string, status: OrderStatus, token: string): Promise<Order>;

  /** PATCH /orders/:id/accept: el repartidor toma un pedido de la bolsa. */
  acceptOrder(id: string, token: string): Promise<Order>;

  /** PATCH /orders/:id/assign: el Admin reasigna (respaldo). */
  assignDelivery(id: string, deliveryUserId: string, token: string): Promise<Order>;

  /** GET /orders/metrics (ADMIN). */
  getMetrics(token: string): Promise<OrderMetrics>;
}
