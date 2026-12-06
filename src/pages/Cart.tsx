import { Component, For, Show, createSignal, createUniqueId, onMount } from 'solid-js';
import { A } from '@solidjs/router';
import { Portal } from 'solid-js/web';
import { MainLayout } from '@components/layout/MainLayout';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { cartStore } from '@state/cart.store';
import { authStore } from '@state/auth.store';
import { formatMoney, ivaOf, priceWithIva } from '@core/entities/cart.entity';
import {
  isPlaceholderText,
  placeholderMessage,
  type PlaceholderField,
} from '@core/utils/placeholder-text';
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  MapPin,
  Phone,
  Banknote,
  AlertCircle,
  CheckCircle2,
  ShoppingBag,
  ArrowLeft,
} from 'lucide-solid';
import './Cart.css';

// Contrato §2.3: dirección y referencias de 5 a 255 caracteres
const MIN_LENGTH = 5;
const MAX_LENGTH = 255;

const validateDeliveryText = (
  value: string,
  field: PlaceholderField,
  tooShort: string,
  tooLong: string,
): string | null => {
  if (value.length < MIN_LENGTH) return tooShort;
  if (value.length > MAX_LENGTH) return tooLong;
  if (isPlaceholderText(value)) return placeholderMessage(field);
  return null;
};

export const CartPage: Component = () => {
  const referencesId = createUniqueId();
  const [address, setAddress] = createSignal('');
  const [references, setReferences] = createSignal('');
  const [addressError, setAddressError] = createSignal<string | null>(null);
  const [referencesError, setReferencesError] = createSignal<string | null>(null);
  // Referencias del último pedido confirmado (la pantalla de éxito las muestra)
  const [deliveredReferences, setDeliveredReferences] = createSignal('');

  const isCustomer = () => authStore.userRole() === 'CUSTOMER';

  // Revalida el carrito guardado de una sesión anterior al abrir la página (contrato §12.5).
  onMount(() => {
    if (!cartStore.isEmpty()) void cartStore.refreshStock();
  });

  const itemBlocked = (productId: string) => cartStore.blockingItems().some((i) => i.productId === productId);
  const itemBadge = (item: { isAvailable?: boolean; stock: number; quantity: number }): string | null => {
    if (item.isAvailable === false || item.stock <= 0) return 'Agotado';
    if (item.quantity > item.stock) return `Solo quedan ${item.stock}`;
    return null;
  };

  const handleCheckout = async () => {
    const addressValue = address().trim();
    const referencesValue = references().trim();

    const nextAddressError = validateDeliveryText(
      addressValue,
      'dirección',
      'La dirección de entrega debe tener al menos 5 caracteres',
      'La dirección no puede exceder 255 caracteres',
    );
    const nextReferencesError = validateDeliveryText(
      referencesValue,
      'referencias',
      'Las referencias deben tener al menos 5 caracteres',
      'Las referencias no pueden exceder 255 caracteres',
    );
    setAddressError(nextAddressError);
    setReferencesError(nextReferencesError);
    // Si algo falla no se llama al backend
    if (nextAddressError || nextReferencesError) return;

    const order = await cartStore.checkout(addressValue, referencesValue);
    if (order) {
      setDeliveredReferences(referencesValue);
      setAddress('');
      setReferences('');
    }
  };

  return (
    <MainLayout>
      <div class="page cart-page">
        {/* Encabezado */}
        <div class="page-header">
          <div>
            <div class="cart-title-row">
              <h1 class="page-header__title">Carrito de Compras</h1>
              <span class="cart-tag">RF-04 & RF-05</span>
            </div>
            <p class="cart-subtitle">Revisa tus productos, el IVA (13%) y confirma tu pedido.</p>
          </div>
          <div class="page-header__actions">
            <A href="/catalog" class="cart-link">
              <Button variant="outline" size="sm" icon={<ArrowLeft size={14} />}>
                Seguir comprando
              </Button>
            </A>
          </div>
        </div>

        {/* Confirmación de pedido (respuesta 201 del backend) */}
        <Show when={cartStore.lastOrder()}>
          {(order) => (
            <div class="cart-success animate-fade-in">
              <div class="cart-success__title">
                <CheckCircle2 size={22} />
                ¡Pedido confirmado! Estado: {order().status}
              </div>
              <div class="cart-success__body">
                <span>
                  N.º de pedido: <strong>{order().id}</strong>
                </span>
                <span>Entrega en: {order().deliveryAddress}</span>
                <Show when={deliveredReferences()}>
                  <span>Referencias: {deliveredReferences()}</span>
                </Show>
                <span>Pago: Efectivo contra entrega (al recibir el pedido)</span>
                <span>
                  Subtotal: {formatMoney(order().subtotal)} · IVA 13%: {formatMoney(order().taxAmount)} ·{' '}
                  <strong>Total: {formatMoney(order().total)}</strong>
                </span>
              </div>
              <div>
                <Button variant="outline" size="sm" onClick={() => cartStore.clearLastOrder()}>
                  Cerrar
                </Button>
              </div>
            </div>
          )}
        </Show>

        {/* Error del checkout (400 / 404 / 409 del backend) */}
        <Show when={cartStore.checkoutError()}>
          <div class="alert alert--error">
            <AlertCircle size={20} />
            <span class="cart-alert__text">{cartStore.checkoutError()}</span>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Cerrar aviso"
              onClick={() => cartStore.clearCheckoutError()}
            >
              ✕
            </Button>
          </div>
        </Show>

        {/* Carrito vacío */}
        <Show when={cartStore.isEmpty()}>
          <div class="empty-state cart-empty">
            <ShoppingBag size={48} />
            <h3 class="cart-empty__title">Tu carrito está vacío</h3>
            <p class="cart-empty__text">Agrega productos desde el catálogo.</p>
            <A href="/catalog" class="cart-link">
              <Button variant="primary" size="sm" icon={<ShoppingCart size={14} />}>
                Ir al catálogo
              </Button>
            </A>
          </div>
        </Show>

        <Show when={!cartStore.isEmpty()}>
          {/* Móvil / tablet: una tarjeta por producto */}
          <ul class="cart-list">
            <For each={cartStore.items}>
              {(item) => (
                <li class="cart-item" classList={{ 'cart-item--blocked': itemBlocked(item.productId) }}>
                  <div class="cart-thumb">
                    <Show when={item.imageUrl} fallback={<ShoppingBag size={22} />}>
                      <img class="cart-thumb__img" src={item.imageUrl!} alt={item.name} />
                    </Show>
                  </div>
                  <div class="cart-item__info">
                    <div class="cart-item__name">{item.name}</div>
                    <div class="cart-item__stock">Disponibles: {item.stock}</div>
                    <Show when={itemBadge(item)}>
                      <span class="badge badge--danger cart-item__badge">{itemBadge(item)}</span>
                    </Show>
                    <div class="cart-item__price">
                      {formatMoney(priceWithIva(item.unitPrice))}
                      <span class="cart-item__net">Sin IVA: {formatMoney(item.unitPrice)}</span>
                    </div>
                  </div>
                  <div class="cart-item__footer">
                    <div class="cart-qty">
                      <button
                        type="button"
                        class="cart-qty__btn"
                        onClick={() => cartStore.decrement(item.productId)}
                        aria-label={`Quitar una unidad de ${item.name}`}
                      >
                        <Minus size={16} />
                      </button>
                      <span class="cart-qty__value">{item.quantity}</span>
                      <button
                        type="button"
                        class="cart-qty__btn"
                        disabled={item.quantity >= item.stock}
                        onClick={() => cartStore.increment(item.productId)}
                        aria-label={`Agregar una unidad de ${item.name}`}
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                    <div class="cart-item__subtotal">
                      <span>Subtotal con IVA</span>
                      <strong>{formatMoney(cartStore.lineSubtotalWithIva(item))}</strong>
                    </div>
                    <button type="button" class="cart-remove" onClick={() => cartStore.removeItem(item.productId)}>
                      <Trash2 size={14} />
                      Quitar
                    </button>
                  </div>
                </li>
              )}
            </For>
          </ul>

          {/* Escritorio: tabla con precio sin IVA / con IVA */}
          <div class="cart-table-wrap">
            <table class="data-table cart-table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th class="cart-table__right">Precio sin IVA</th>
                  <th class="cart-table__right">IVA (13%)</th>
                  <th class="cart-table__right">Precio con IVA</th>
                  <th class="cart-table__center">Cantidad</th>
                  <th class="cart-table__right">Subtotal sin IVA</th>
                  <th class="cart-table__right">Subtotal con IVA</th>
                  <th class="cart-table__center">Quitar</th>
                </tr>
              </thead>
              <tbody>
                <For each={cartStore.items}>
                  {(item) => (
                    <tr classList={{ 'cart-item--blocked': itemBlocked(item.productId) }}>
                      <td>
                        <div class="cart-product">
                          <div class="cart-thumb">
                            <Show when={item.imageUrl} fallback={<ShoppingBag size={18} />}>
                              <img class="cart-thumb__img" src={item.imageUrl!} alt={item.name} />
                            </Show>
                          </div>
                          <div>
                            <div class="cart-table__strong">{item.name}</div>
                            <div class="cart-item__stock">Disponibles: {item.stock}</div>
                            <Show when={itemBadge(item)}>
                              <span class="badge badge--danger cart-item__badge">{itemBadge(item)}</span>
                            </Show>
                          </div>
                        </div>
                      </td>
                      <td class="cart-table__right">{formatMoney(item.unitPrice)}</td>
                      <td class="cart-table__right cart-table__muted">{formatMoney(ivaOf(item.unitPrice))}</td>
                      <td class="cart-table__right cart-table__strong">{formatMoney(priceWithIva(item.unitPrice))}</td>
                      <td>
                        <div class="cart-qty">
                          <button
                            type="button"
                            class="cart-qty__btn"
                            onClick={() => cartStore.decrement(item.productId)}
                            aria-label={`Quitar una unidad de ${item.name}`}
                          >
                            <Minus size={14} />
                          </button>
                          <span class="cart-qty__value">{item.quantity}</span>
                          <button
                            type="button"
                            class="cart-qty__btn"
                            disabled={item.quantity >= item.stock}
                            onClick={() => cartStore.increment(item.productId)}
                            aria-label={`Agregar una unidad de ${item.name}`}
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </td>
                      <td class="cart-table__right">{formatMoney(cartStore.lineSubtotal(item))}</td>
                      <td class="cart-table__right cart-table__accent">
                        {formatMoney(cartStore.lineSubtotalWithIva(item))}
                      </td>
                      <td class="cart-table__center">
                        <button
                          type="button"
                          class="cart-remove"
                          onClick={() => cartStore.removeItem(item.productId)}
                          aria-label={`Eliminar ${item.name} del carrito`}
                          title="Eliminar del carrito"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>

          {/* Productos agotados o con menos stock que lo pedido: bloquean el pago (contrato §12.5) */}
          <Show when={cartStore.blockingItems().length > 0}>
            <div class="alert alert--warning" role="alert">
              <AlertCircle size={20} />
              <div class="cart-alert__text">
                <span>
                  Algunos productos ya no están disponibles. Quítalos o ajusta la cantidad para continuar.
                </span>
                <ul class="cart-blocking-list">
                  <For each={cartStore.blockingItems()}>
                    {(item) => (
                      <li>
                        {item.name} — {itemBadge(item)}
                        <button type="button" class="cart-remove" onClick={() => cartStore.removeItem(item.productId)}>
                          Quitar
                        </button>
                      </li>
                    )}
                  </For>
                </ul>
              </div>
            </div>
          </Show>

          {/* Datos de entrega + resumen */}
          <div class="cart-checkout">
            <div class="card cart-panel">
              <h3 class="cart-panel__title">Datos de entrega</h3>

              {/* 1. Dirección exacta */}
              <Input
                label="Dirección exacta"
                placeholder="Ej.: Col. Escalón, calle 3 #45"
                value={address()}
                onInput={(e) => setAddress(e.currentTarget.value)}
                error={addressError() ?? undefined}
                icon={<MapPin size={16} />}
                maxLength={MAX_LENGTH}
              />

              {/* 2. Referencias (obligatorio, 5 a 255 caracteres) */}
              <div class="field">
                <label class="field__label" for={referencesId}>
                  Referencias
                </label>
                <textarea
                  id={referencesId}
                  class="field__control cart-references"
                  rows={2}
                  placeholder="Ej.: Portón negro frente a la tienda La Esperanza"
                  value={references()}
                  onInput={(e) => setReferences(e.currentTarget.value)}
                  aria-invalid={referencesError() ? 'true' : undefined}
                  aria-describedby={referencesError() ? `${referencesId}-error` : undefined}
                />
                <Show when={referencesError()}>
                  <span id={`${referencesId}-error`} class="field__error">
                    {referencesError()}
                  </span>
                </Show>
              </div>

              {/* 3. Teléfono de contacto (solo lectura) */}
              <div class="cart-contact">
                <div class="cart-contact__main">
                  <Phone size={16} />
                  <span>
                    Te llamaremos al <strong>{authStore.user()?.phone}</strong>
                  </span>
                </div>
                <span class="cart-contact__note">
                  ¿No es tu número? Actualízalo en tu perfil o avisa al restaurante
                </span>
              </div>

              {/* 4. Método de pago único: efectivo contra entrega (pasarelas de tarjeta excluidas) */}
              <div>
                <span class="cart-payment__label">Método de pago</span>
                <div class="cart-payment__box">
                  <Banknote size={20} />
                  <div class="cart-payment__text">
                    <div class="cart-payment__name">Efectivo contra entrega</div>
                    <div class="cart-payment__hint">
                      Pagas al repartidor cuando recibes tu pedido. Pagos con tarjeta no disponibles.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Resumen de totales */}
            <div class="card cart-panel cart-summary">
              <h3 class="cart-panel__title">Resumen del pedido</h3>
              <div class="cart-summary__row">
                <span>Unidades</span>
                <span>{cartStore.totals().itemsCount}</span>
              </div>
              <div class="cart-summary__row">
                <span>Subtotal (sin IVA)</span>
                <span>{formatMoney(cartStore.totals().subtotal)}</span>
              </div>
              <div class="cart-summary__row">
                <span>IVA (13%)</span>
                <span>{formatMoney(cartStore.totals().taxAmount)}</span>
              </div>
              <div class="cart-summary__total">
                <span>Total (con IVA)</span>
                <span class="cart-summary__total-value">{formatMoney(cartStore.totals().total)}</span>
              </div>

              <Show when={!isCustomer()}>
                <div class="cart-summary__role">Solo usuarios con rol CLIENTE pueden confirmar pedidos.</div>
              </Show>

              <div class="cart-summary__confirm">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  isLoading={cartStore.isSubmitting()}
                  disabled={!isCustomer() || cartStore.isEmpty() || cartStore.blockingItems().length > 0}
                  onClick={handleCheckout}
                  icon={<ShoppingCart size={18} />}
                >
                  Confirmar pedido
                </Button>
              </div>
              <Button variant="ghost" size="sm" onClick={() => cartStore.clear()} icon={<Trash2 size={14} />}>
                Vaciar carrito
              </Button>
            </div>
          </div>

          {/* Móvil: barra fija con el total y el botón de confirmar. Va en <body> con Portal porque <main>
              conserva un transform (animate-fade-in) y eso rompe position: fixed. */}
          <Portal>
            <div class="cart-checkout-bar">
              <div class="cart-checkout-bar__total">
                <span>Total (con IVA)</span>
                <span class="cart-checkout-bar__amount">{formatMoney(cartStore.totals().total)}</span>
              </div>
              <Button
                variant="primary"
                isLoading={cartStore.isSubmitting()}
                disabled={!isCustomer() || cartStore.isEmpty() || cartStore.blockingItems().length > 0}
                onClick={handleCheckout}
                icon={<ShoppingCart size={18} />}
              >
                Confirmar pedido
              </Button>
            </div>
          </Portal>
        </Show>
      </div>
    </MainLayout>
  );
};