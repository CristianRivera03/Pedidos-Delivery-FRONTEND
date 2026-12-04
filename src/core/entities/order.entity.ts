// Entidades de pedido: espejo del OrderDto del backend (contrato §2.1 y §6.1).

export type OrderStatus =
  | 'CREADO' // transitorio: solo durante un checkout con tarjeta
  | 'CONFIRMADO' // pago contra entrega; entra a la bolsa de repartidores
  | 'EN_PREPARACION'
  | 'LISTO'
  | 'EN_CAMINO'
  | 'ENTREGADO'
  | 'CANCELADO';

export type PaymentMethod = 'CARD' | 'CASH';

/** Cliente o repartidor del pedido. */
export interface OrderParty {
  id: string;
  name: string;
  phone: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: string;
  userId: string;
  customer: OrderParty | null;
  deliveryUserId: string | null;
  deliveryUser: OrderParty | null;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  deliveryAddress: string;
  deliveryReferences: string | null;
  items: OrderItem[];
  subtotal: number;
  taxAmount: number;
  total: number;
  cashCollectedAt: string | null;
  deliveredAt: string | null;
  deliveryAcceptedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// Body que espera POST /orders
export interface CheckoutDTO {
  paymentMethod: PaymentMethod;
  deliveryAddress: string;
  /** Obligatorio en el backend (5–255). Opcional aquí hasta que M3 agregue el campo al checkout. */
  deliveryReferences?: string;
  items: { productId: string; quantity: number }[];
}
