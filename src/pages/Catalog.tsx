import { Component, createSignal, onCleanup, onMount, For, Show } from 'solid-js';
import { realtimeStore } from '@state/realtime.store';
import { MainLayout } from '@components/layout/MainLayout';
import { Product, PaginationMeta, isSoldOut } from '@core/entities/product.entity';
import { Category } from '@core/entities/category.entity';
import { productService, categoryService } from '@infrastructure/services';
import { A } from '@solidjs/router';
import { Portal } from 'solid-js/web';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { cartStore } from '@state/cart.store';
import { authStore } from '@state/auth.store';
import { canAccess } from '@config/access';
import { formatMoney, priceWithIva } from '@core/entities/cart.entity';
import { Search, ShoppingBag, ChevronLeft, ChevronRight, RefreshCw, Tag, AlertCircle, CheckCircle2, ShoppingCart } from 'lucide-solid';
import './Catalog.css';

// Espera antes de pedir al servidor mientras el usuario sigue escribiendo en el buscador
const SEARCH_DEBOUNCE_MS = 300;

export const Catalog: Component = () => {
  const [products, setProducts] = createSignal<Product[]>([]);
  const [categories, setCategories] = createSignal<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = createSignal<string>('');
  const [searchQuery, setSearchQuery] = createSignal<string>('');
  const [page, setPage] = createSignal<number>(1);
  const [limit] = createSignal<number>(8);
  const [pagination, setPagination] = createSignal<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = createSignal<boolean>(false);
  const [error, setError] = createSignal<string | null>(null);
  const [notification, setNotification] = createSignal<string | null>(null);

  let searchTimer: ReturnType<typeof setTimeout> | undefined;

  const fetchCategories = async () => {
    try {
      const data = await categoryService.getCategories({ activeOnly: true });
      setCategories(data);
    } catch (err: unknown) {
      console.error('Error al cargar categorías:', err);
    }
  };

  const fetchProducts = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await productService.getProducts({
        categoryId: selectedCategory() || undefined,
        search: searchQuery() || undefined,
        activeOnly: true,
        page: page(),
        limit: limit(),
      });
      setProducts(res.items);
      setPagination(res.pagination || null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al cargar el catálogo de productos';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  onMount(() => {
    fetchCategories();
    fetchProducts();
  });

  // Tiempo real: refleja cambios de disponibilidad/stock sin recargar (contrato §12.4).
  onCleanup(
    realtimeStore.on('product:availability', ({ data }) =>
      setProducts((list) =>
        list.map((p) =>
          p.id === data.productId ? { ...p, isAvailable: data.isAvailable, stock: data.stock } : p,
        ),
      ),
    ),
  );
  onCleanup(realtimeStore.onReconnect(() => fetchProducts()));

  const handleCategorySelect = (catId: string) => {
    clearTimeout(searchTimer); // cancela una búsqueda pendiente: evita una petición doble
    setSelectedCategory(catId);
    setPage(1);
    fetchProducts();
  };

  // El texto se actualiza en cada tecla, pero la petición espera 300 ms sin teclear
  const handleSearchInput = (val: string) => {
    setSearchQuery(val);
    setPage(1);
    clearTimeout(searchTimer);
    searchTimer = setTimeout(fetchProducts, SEARCH_DEBOUNCE_MS);
  };

  const handlePrevPage = () => {
    if (page() > 1) {
      clearTimeout(searchTimer);
      setPage(page() - 1);
      fetchProducts();
    }
  };

  const handleNextPage = () => {
    if (pagination() && pagination()!.hasNextPage) {
      clearTimeout(searchTimer);
      setPage(page() + 1);
      fetchProducts();
    }
  };

  // RF-04: agregar al carrito reactivo (respeta el stock disponible)
  const handleAddToCart = (product: Product) => {
    if (isSoldOut(product)) return;
    const added = cartStore.addItem(product, 1);
    setNotification(
      added
        ? `¡"${product.name}" añadido al carrito!`
        : `No hay más stock disponible de "${product.name}" (máx. ${product.stock}).`,
    );
    setTimeout(() => setNotification(null), 3000);
  };

  const getCategoryName = (catId: string) => {
    const found = categories().find((c) => c.id === catId);
    return found ? found.name : 'Categoría';
  };

  // Solo quien puede usar el carrito (CUSTOMER) puede comprar; ADMIN ve el catálogo en solo lectura
  const canBuy = () => canAccess(authStore.userRole(), '/cart');

  // Misma píldora en dos sitios: en el encabezado (>= 1024px) y fija abajo (móvil). La fija se monta en
  // <body> con Portal: <main> conserva un transform (animate-fade-in) y eso rompe position: fixed.
  const cartPill = (variant: 'header' | 'fixed') => (
    <A href="/cart" class={`catalog-cart-pill catalog-cart-pill--${variant}`}>
      <ShoppingCart size={18} class="catalog-cart-pill__icon" />

      <span>Carrito: </span>

      <span class="catalog-cart-pill__count">{cartStore.totals().itemsCount}</span>

      <span class="catalog-cart-pill__total">· {formatMoney(cartStore.totals().total)}</span>
    </A>
  );

  return (
    <MainLayout>
      <div class="page" classList={{ 'catalog-page--has-cart': canBuy() }}>
        {/* Header section */}
        <div class="page-header">
          <div>
            <div class="catalog-title-row">
              <h1 class="page-header__title">Catálogo de Productos</h1>
              <span class="catalog-tag">RF-03 & RF-09</span>
            </div>
            <p class="catalog-subtitle">Explora y filtra nuestro menú en tiempo real con stock actualizado.</p>
            <Show when={!canBuy()}>
              <p class="catalog-admin-note">Vista de administrador: solo los clientes pueden comprar.</p>
            </Show>
          </div>

          <div class="page-header__actions">
            <Show when={canBuy()}>{cartPill('header')}</Show>

            <Button variant="outline" size="sm" onClick={() => fetchProducts()} icon={<RefreshCw size={14} />}>
              Actualizar
            </Button>
          </div>
        </div>

        {/* Floating Notification */}
        <Show when={notification()}>
          <div class="alert alert--success animate-fade-in">
            <CheckCircle2 size={18} />
            <span>{notification()}</span>
          </div>
        </Show>

        {/* Search & Category Filter Section */}
        <div class="catalog-filters">
          {/* Search Bar */}
          <Input
            type="text"
            placeholder="Buscar productos por nombre..."
            value={searchQuery()}
            onInput={(e) => handleSearchInput(e.currentTarget.value)}
            icon={<Search size={18} />}
          />

          {/* Category Chips (el scroll es interno, no de la página) */}
          <div class="catalog-chips">
            <span class="catalog-chips__label">
              <Tag size={14} /> Categorías:
            </span>
            <button
              type="button"
              class="catalog-chip"
              classList={{ 'catalog-chip--active': selectedCategory() === '' }}
              onClick={() => handleCategorySelect('')}
            >
              Todas
            </button>
            <For each={categories()}>
              {(cat) => (
                <button
                  type="button"
                  class="catalog-chip"
                  classList={{ 'catalog-chip--active': selectedCategory() === cat.id }}
                  onClick={() => handleCategorySelect(cat.id)}
                >
                  {cat.name}
                </button>
              )}
            </For>
          </div>
        </div>

        {/* Error Alert */}
        <Show when={error()}>
          <div class="alert alert--error">
            <AlertCircle size={20} />
            <span>{error()}</span>
          </div>
        </Show>

        {/* Loading State */}
        <Show when={isLoading()}>
          <div class="catalog-loading">
            <RefreshCw size={24} class="catalog-spin" />
            <span>Cargando catálogo...</span>
          </div>
        </Show>

        {/* Product Grid */}
        <Show when={!isLoading() && products().length > 0}>
          <div class="catalog-grid">
            <For each={products()}>
              {(prod) => (
                <div class="card card--interactive catalog-card">
                  {/* Product Image / Placeholder */}
                  <div class="catalog-card__media">
                    <Show
                      when={prod.imageUrl}
                      fallback={
                        <div class="catalog-card__placeholder">
                          <ShoppingBag size={40} />
                          <span>Sin imagen</span>
                        </div>
                      }
                    >
                      <img
                        class="catalog-card__img"
                        src={prod.imageUrl!}
                        alt={prod.name}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </Show>

                    {/* Stock Status Badge */}
                    <div class="catalog-card__badge">
                      <Show
                        when={!isSoldOut(prod)}
                        fallback={<span class="catalog-badge catalog-badge--soldout">Agotado</span>}
                      >
                        <span class="catalog-badge catalog-badge--stock">Stock: {prod.stock} un.</span>
                      </Show>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div class="catalog-card__body">
                    <div>
                      <span class="catalog-card__category">{getCategoryName(prod.categoryId)}</span>
                      <h3 class="catalog-card__title">{prod.name}</h3>
                      <p class="catalog-card__desc">{prod.description || 'Sin descripción detallada.'}</p>
                    </div>

                    {/* Price and Action */}
                    <div class="catalog-card__footer">
                      <div>
                        <span class="catalog-card__price-label">Precio con IVA</span>
                        <span class="catalog-card__price">{formatMoney(priceWithIva(prod.price))}</span>
                        <span class="catalog-card__price-net">Sin IVA: {formatMoney(Number(prod.price))}</span>
                      </div>

                      <Show when={canBuy()}>
                        <Button
                          variant={!isSoldOut(prod) ? 'primary' : 'outline'}
                          size="sm"
                          disabled={isSoldOut(prod)}
                          onClick={() => handleAddToCart(prod)}
                          icon={<ShoppingCart size={15} />}
                        >
                          {!isSoldOut(prod) ? 'Agregar' : 'Agotado'}
                        </Button>
                      </Show>
                    </div>
                  </div>
                </div>
              )}
            </For>
          </div>
        </Show>

        {/* Empty State */}
        <Show when={!isLoading() && products().length === 0}>
          <div class="empty-state catalog-empty">
            <ShoppingBag size={48} />
            <h3 class="catalog-empty__title">No se encontraron productos</h3>
            <p class="catalog-empty__text">Intenta cambiando la categoría o borrando la búsqueda.</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                clearTimeout(searchTimer);
                setSelectedCategory('');
                setSearchQuery('');
                setPage(1);
                fetchProducts();
              }}
            >
              Restablecer Filtros
            </Button>
          </div>
        </Show>

        {/* Pagination Bar */}
        <Show when={pagination() && pagination()!.totalPages > 1}>
          <div class="catalog-pagination">
            <span class="catalog-pagination__info">
              Página <strong>{pagination()?.page}</strong> de <strong>{pagination()?.totalPages}</strong> (
              {pagination()?.totalItems} productos en total)
            </span>

            <div class="catalog-pagination__actions">
              <Button
                variant="outline"
                size="sm"
                class="btn--touch"
                disabled={!pagination()?.hasPreviousPage}
                onClick={handlePrevPage}
                icon={<ChevronLeft size={16} />}
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                class="btn--touch"
                disabled={!pagination()?.hasNextPage}
                onClick={handleNextPage}
                icon={<ChevronRight size={16} />}
              >
                Siguiente
              </Button>
            </div>
          </div>
        </Show>
      </div>

      <Show when={canBuy()}>
        <Portal>{cartPill('fixed')}</Portal>
      </Show>
    </MainLayout>
  );
};
