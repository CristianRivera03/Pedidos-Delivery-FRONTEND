// Espejo de OrderMetricsDto del backend (contrato §6.3).
export interface OrderMetrics {
  ordersToday: number;
  deliveredToday: number;
  cancelledToday: number;
  revenueToday: number;
  avgDeliveryMinutesToday: number | null;
  activeByStatus: { CONFIRMADO: number; EN_PREPARACION: number; LISTO: number; EN_CAMINO: number };
  customersTotal: number;
  generatedAt: string;
}
