// Métricas reales del Admin (contrato §5.4, §6.3; 03_Denis_Tiempo_Real.md §6.1).
import { Component, For, Show, createSignal, onCleanup, onMount } from 'solid-js';
import { RefreshCw, ShoppingBag, Truck, Users, Clock } from 'lucide-solid';
import type { OrderMetrics } from '@core/entities/order-metrics.entity';
import { ApiError } from '@core/errors/ApiError';
import { formatMoney } from '@core/entities/cart.entity';
import { authStore } from '@state/auth.store';
import { orderService } from '@infrastructure/services';
import { realtimeStore } from '@state/realtime.store';
import { Button } from '@components/ui/Button';
import './DashboardMetrics.css';

const RELOAD_DEBOUNCE_MS = 800;

/** Minutos a texto; `null` (sin entregas hoy) se muestra como "—". */
export const formatMetric = (minutes: number | null): string =>
  minutes === null ? '—' : `${minutes} min`;

export const DashboardMetrics: Component = () => {
  const [metrics, setMetrics] = createSignal<OrderMetrics | null>(null);
  const [loading, setLoading] = createSignal(true);
  const [error, setError] = createSignal<string | null>(null);
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;

  const load = async () => {
    const token = authStore.token();
    if (!token) return;
    setError(null);
    try {
      const data = await orderService.getMetrics(token);
      setMetrics(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudieron cargar las métricas.');
    } finally {
      setLoading(false);
    }
  };

  const scheduleReload = () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(load, RELOAD_DEBOUNCE_MS);
  };

  onMount(() => void load());
  onCleanup(() => clearTimeout(debounceTimer));

  onCleanup(realtimeStore.on('order:created', scheduleReload));
  onCleanup(realtimeStore.on('order:status-changed', scheduleReload));
  onCleanup(realtimeStore.on('order:assigned', scheduleReload));
  onCleanup(realtimeStore.onReconnect(load));

  const updatedAt = () => {
    const generatedAt = metrics()?.generatedAt;
    return generatedAt ? new Date(generatedAt).toLocaleTimeString('es-SV') : '';
  };

  return (
    <section class="metrics">
      <Show when={error()}>
        <div class="alert alert--error">
          <span>{error()}</span>
          <Button size="sm" variant="outline" onClick={() => void load()}>
            Reintentar
          </Button>
        </div>
      </Show>

      <Show
        when={!loading() && metrics()}
        fallback={
          <Show when={!error()}>
            <div class="grid-cards">
              <For each={[0, 1, 2, 3]}>{() => <div class="card metrics-card metrics-card--skeleton" />}</For>
            </div>
          </Show>
        }
      >
        {(m) => (
          <>
            <div class="grid-cards">
              <div class="card metrics-card">
                <div class="metrics-card__header">
                  <span class="metrics-card__label">Pedidos hoy</span>
                  <ShoppingBag size={18} />
                </div>
                <span class="metrics-card__value">{m().ordersToday}</span>
              </div>

              <div class="card metrics-card">
                <div class="metrics-card__header">
                  <span class="metrics-card__label">En camino</span>
                  <Truck size={18} />
                </div>
                <span class="metrics-card__value">{m().activeByStatus.EN_CAMINO}</span>
              </div>

              <div class="card metrics-card">
                <div class="metrics-card__header">
                  <span class="metrics-card__label">Clientes registrados</span>
                  <Users size={18} />
                </div>
                <span class="metrics-card__value">{m().customersTotal}</span>
              </div>

              <div class="card metrics-card">
                <div class="metrics-card__header">
                  <span class="metrics-card__label">Tiempo promedio de entrega</span>
                  <Clock size={18} />
                </div>
                <span class="metrics-card__value">{formatMetric(m().avgDeliveryMinutesToday)}</span>
              </div>
            </div>

            <div class="metrics-secondary">
              <div class="metrics-secondary__item">
                <span class="metrics-secondary__label">Confirmados</span>
                <span class="metrics-secondary__value">{m().activeByStatus.CONFIRMADO}</span>
              </div>
              <div class="metrics-secondary__item">
                <span class="metrics-secondary__label">En cocina</span>
                <span class="metrics-secondary__value">{m().activeByStatus.EN_PREPARACION}</span>
              </div>
              <div class="metrics-secondary__item">
                <span class="metrics-secondary__label">Listos</span>
                <span class="metrics-secondary__value">{m().activeByStatus.LISTO}</span>
              </div>
              <div class="metrics-secondary__item">
                <span class="metrics-secondary__label">Entregados hoy</span>
                <span class="metrics-secondary__value">{m().deliveredToday}</span>
              </div>
              <div class="metrics-secondary__item">
                <span class="metrics-secondary__label">Cancelados hoy</span>
                <span class="metrics-secondary__value">{m().cancelledToday}</span>
              </div>
              <div class="metrics-secondary__item">
                <span class="metrics-secondary__label">Ingresos hoy</span>
                <span class="metrics-secondary__value">{formatMoney(m().revenueToday)}</span>
              </div>
            </div>

            <div class="metrics-footer">
              <RefreshCw size={12} />
              Actualizado {updatedAt()}
            </div>
          </>
        )}
      </Show>
    </section>
  );
};
