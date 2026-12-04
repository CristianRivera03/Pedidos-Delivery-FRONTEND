// Manejo común de errores de las acciones sobre pedidos (plan J2, "Errores en todas las vistas").
import { ApiError } from '@core/errors/ApiError';
import type { Order } from '@core/entities/order.entity';
import { ordersStore } from '@state/orders.store';

export function actionErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.statusCode === 0) return 'Sin conexión con el servidor';
    return err.message;
  }
  return 'No se pudo completar la acción.';
}

/**
 * Ejecuta una acción (PATCH) y aplica el pedido que responde el servidor.
 * Ante un 409 recarga la lista, porque otro usuario cambió el pedido antes. El error se relanza
 * para que el ConfirmDialog o la vista lo muestren.
 */
export async function runOrderAction(action: () => Promise<Order>): Promise<Order> {
  try {
    const order = await action();
    ordersStore.applyOrder(order);
    return order;
  } catch (err) {
    if (err instanceof ApiError && err.statusCode === 409) void ordersStore.reload();
    throw err;
  }
}
