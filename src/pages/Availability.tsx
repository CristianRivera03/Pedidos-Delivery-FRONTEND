// Disponibilidad de productos (1.7 / 1.11): Cocina y Admin marcan "Agotado" sin tocar el stock.
import { Component, For, Show, createMemo, createSignal, onCleanup, onMount } from 'solid-js';
import { realtimeStore } from '@state/realtime.store';
import { Search } from 'lucide-solid';
import { MainLayout } from '@components/layout/MainLayout';
import { Input } from '@components/ui/Input';
import { Button } from '@components/ui/Button';
import type { Product } from '@core/entities/product.entity';
import type { Category } from '@core/entities/category.entity';
import { ApiError } from '@core/errors/ApiError';
import { authStore } from '@state/auth.store';
import { categoryService, productService } from '@infrastructure/services';
import { normalizeText, toggleInList } from './availability.logic';
import './availability.css';

const errorText = (err: unknown) =>
  err instanceof ApiError
    ? err.statusCode === 0
      ? 'Sin conexión con el servidor'
      : err.message
    : 'No se pudo completar la acción.';

export const Availability: Component = () => {
  const [products, setProducts] = createSignal<Product[]>([]);
  const [categories, setCategories] = createSignal<Category[]>([]);
  const [loading, setLoading] = createSignal(true);
  const [loadError, setLoadError] = createSignal<string | null>(null);
  const [rowError, setRowError] = createSignal<{ id: string; message: string } | null>(null);
  const [pendingIds, setPendingIds] = createSignal<Set<string>>(new Set());
  const [query, setQuery] = createSignal('');

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [productPage, categoryList] = await Promise.all([
        productService.getProducts({ all: true, activeOnly: true }),
        categoryService.getCategories({ activeOnly: true }),
      ]);
      setProducts(productPage.items.filter((p) => p.isActive));
      setCategories(categoryList);
    } catch (err) {
      setLoadError(errorText(err));
    } finally {
      setLoading(false);
    }
  };
  onMount(() => void load());

  // Tiempo real: sincroniza dos sesiones de Cocina/Admin viendo esta pantalla a la vez.
  onCleanup(
    realtimeStore.on('product:availability', ({ data }) =>
      setProducts((list) =>
        list.map((p) =>
          p.id === data.productId ? { ...p, isAvailable: data.isAvailable, stock: data.stock } : p,
        ),
      ),
    ),
  );
  onCleanup(realtimeStore.onReconnect(() => void load()));

  const soldOutCount = createMemo(() => products().filter((p) => p.isAvailable === false).length);

  const groups = createMemo(() => {
    const q = normalizeText(query());
    const names = new Map(categories().map((c) => [c.id, c.name]));
    const filtered = products()
      .filter((p) => !q || normalizeText(p.name).includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
    const byCategory = new Map<string, Product[]>();
    for (const p of filtered) {
      const name = names.get(p.categoryId) ?? 'Sin categoría';
      byCategory.set(name, [...(byCategory.get(name) ?? []), p]);
    }
    return [...byCategory.entries()].sort(([a], [b]) => a.localeCompare(b, 'es'));
  });

  const setPending = (id: string, on: boolean) =>
    setPendingIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  // Optimista: cambia en pantalla, llama al servidor y revierte si falla.
  const toggle = async (product: Product) => {
    const token = authStore.token();
    if (!token || pendingIds().has(product.id)) return;
    const next = product.isAvailable === false;
    setRowError(null);
    setProducts((list) => toggleInList(list, product.id, next));
    setPending(product.id, true);
    try {
      const saved = await productService.setAvailability(product.id, next, token);
      setProducts((list) => list.map((p) => (p.id === saved.id ? { ...p, ...saved } : p)));
    } catch (err) {
      setProducts((list) => toggleInList(list, product.id, !next));
      setRowError({ id: product.id, message: errorText(err) });
    } finally {
      setPending(product.id, false);
    }
  };

  return (
    <MainLayout>
      <div class="page availability-page">
        <header class="page-header">
          <div class="stack availability-heading">
            <h1 class="page-header__title">Disponibilidad</h1>
            <p class="text-muted">Marca un producto como agotado sin cambiar su stock.</p>
          </div>
          <Show when={!loading() && !loadError()}>
            <span
              class="badge"
              classList={{
                'badge--danger': soldOutCount() > 0,
                'badge--success': soldOutCount() === 0,
              }}
            >
              {soldOutCount()} {soldOutCount() === 1 ? 'agotado' : 'agotados'}
            </span>
          </Show>
        </header>

        <Input
          type="search"
          placeholder="Buscar producto…"
          aria-label="Buscar producto"
          icon={<Search size={18} />}
          value={query()}
          onInput={(e) => setQuery(e.currentTarget.value)}
        />

        <Show when={loadError()}>
          <div class="alert alert--error availability-alert" role="alert">
            <span>{loadError()}</span>
            <Button size="sm" variant="outline" class="btn--touch" onClick={() => void load()}>
              Reintentar
            </Button>
          </div>
        </Show>

        <Show
          when={!loading()}
          fallback={
            <div class="empty-state">
              <span class="spinner" aria-hidden="true" />
              <p class="text-muted">Cargando productos…</p>
            </div>
          }
        >
          <Show when={!loadError() && groups().length === 0}>
            <p class="card empty-state text-muted">
              {query() ? 'Ningún producto coincide con la búsqueda.' : 'No hay productos activos.'}
            </p>
          </Show>

          <For each={groups()}>
            {([category, list]) => (
              <section class="section availability-group">
                <h2 class="availability-group__title">{category}</h2>
                <ul class="card availability-list">
                  <For each={list}>
                    {(product) => {
                      const available = () => product.isAvailable !== false;
                      return (
                        <li class="availability-row">
                          <div class="availability-row__info">
                            <span class="availability-row__name">{product.name}</span>
                            <span class="text-muted availability-row__stock">
                              Stock: {product.stock}
                              {product.stock <= 0 ? ' · sin existencias' : ''}
                            </span>
                            <Show when={rowError()?.id === product.id}>
                              <span class="field__error" role="alert">
                                {rowError()!.message}
                              </span>
                            </Show>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            class="availability-switch"
                            aria-checked={available()}
                            aria-label={`${product.name}: ${available() ? 'disponible' : 'agotado'}`}
                            aria-busy={pendingIds().has(product.id) ? 'true' : undefined}
                            onClick={() => void toggle(product)}
                          >
                            <span class="availability-switch__track" aria-hidden="true">
                              <span class="availability-switch__thumb" />
                            </span>
                            <span class="availability-switch__label">
                              {available() ? 'Disponible' : 'Agotado'}
                            </span>
                          </button>
                        </li>
                      );
                    }}
                  </For>
                </ul>
              </section>
            )}
          </For>
        </Show>
      </div>
    </MainLayout>
  );
};
