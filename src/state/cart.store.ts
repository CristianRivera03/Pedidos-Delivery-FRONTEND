import { createEffect, createMemo, createRoot, createSignal, on, untrack } from 'solid-js';
import { createStore, produce, reconcile } from 'solid-js/store';
import { isSoldOut, Product } from '@core/entities/product.entity';
import { CartItem, CartTotals, IVA_RATE, round2 } from '@core/entities/cart.entity';
import { CheckoutDTO, Order, PaymentMethod } from '@core/entities/order.entity';
import { ApiError } from '@core/errors/ApiError';
import { orderService, productService } from '@infrastructure/services';
import { authStore } from '@state/auth.store';

// RF-04: Carrito reactivo en el cliente (persistido en localStorage POR USUARIO)
// RF-05: Checkout -> POST /orders

// Cada usuario tiene su propio carrito guardado: delivery_cart_<userId>
const cartKey = (userId: string): string => `delivery_cart_${userId}`;

// Único método de pago habilitado: efectivo contra entrega (pasarelas de tarjeta excluidas)
export const PAYMENT_METHOD: PaymentMethod = 'CASH';

const loadCart = (userId: string | null): CartItem[] => {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(cartKey(userId));
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
};

const saveCart = (userId: string | null, items: CartItem[]) => {
  if (!userId) return;
  localStorage.setItem(cartKey(userId), JSON.stringify(items));
};

// createRoot evita el warning de "computations created outside a root" en los memos globales
const cartStore = createRoot(() => {
  // Usuario dueño del carrito (null = nadie con sesión iniciada)
  const userId = createMemo(() => authStore.user()?.id ?? null);

  const [items, setItems] = createStore<CartItem[]>(loadCart(untrack(userId)));
  const [isSubmitting, setIsSubmitting] = createSignal(false);
  const [checkoutError, setCheckoutError] = createSignal<string | null>(null);
  const [lastOrder, setLastOrder] = createSignal<Order | null>(null);

  const persist = () => saveCart(userId(), items.map((i) => ({ ...i })));

  // Al cerrar sesión el carrito se oculta (queda guardado); al iniciar sesión se carga el de ese usuario
  createEffect(
    on(
      userId,
      (id) => {
        setItems(reconcile(loadCart(id)));
        setCheckoutError(null);
        setLastOrder(null);
      },
      { defer: true },
    ),
  );

  // ---------- Cálculos reactivos (se recalculan solos al cambiar el carrito) ----------
  const lineSubtotal = (item: CartItem): number => round2(item.unitPrice * item.quantity);
  const lineSubtotalWithIva = (item: CartItem): number => round2(lineSubtotal(item) * (1 + IVA_RATE));

  const totals = createMemo<CartTotals>(() => {
    const itemsCount = items.reduce((acc, i) => acc + i.quantity, 0);
    // Mismo cálculo que Order.create() del backend
    const subtotal = round2(items.reduce((acc, i) => acc + lineSubtotal(i), 0));
    const taxAmount = round2(subtotal * IVA_RATE);
    const total = round2(subtotal + taxAmount);
    return { itemsCount, subtotal, taxAmount, total };
  });

  const isEmpty = createMemo(() => items.length === 0);

  /** Ítems no disponibles o con cantidad por encima del stock real (contrato §12.5). */
  const blockingItems = createMemo(() =>
    items.filter((i) => i.isAvailable === false || i.quantity > i.stock || i.stock <= 0),
  );

  // ---------- Acciones ----------
  const getQuantity = (productId: string): number =>
    items.find((i) => i.productId === productId)?.quantity ?? 0;

  /** Agrega 1 unidad (o `qty`). Devuelve false si está agotado o se supera el stock. */
  const addItem = (product: Product, qty = 1): boolean => {
    if (isSoldOut(product)) return false;
    const current = getQuantity(product.id);
    if (current + qty > product.stock) return false;

    if (current > 0) {
      setItems(
        (i) => i.productId === product.id,
        produce((i) => {
          i.quantity += qty;
          i.stock = product.stock;
          i.unitPrice = Number(product.price);
        }),
      );
    } else {
      setItems(items.length, {
        productId: product.id,
        name: product.name,
        imageUrl: product.imageUrl ?? null,
        unitPrice: Number(product.price),
        quantity: qty,
        stock: product.stock,
      });
    }
    persist();
    return true;
  };

  /** Cambia la cantidad; si llega a 0 se elimina la línea. */
  const updateQuantity = (productId: string, quantity: number): void => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setItems(
      (i) => i.productId === productId,
      produce((i) => {
        i.quantity = Math.min(Math.floor(quantity), i.stock);
      }),
    );
    persist();
  };

  const increment = (productId: string) => updateQuantity(productId, getQuantity(productId) + 1);
  const decrement = (productId: string) => updateQuantity(productId, getQuantity(productId) - 1);

  const removeItem = (productId: string): void => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
    persist();
  };

  const clear = (): void => {
    setItems([]);
    const id = userId();
    if (id) localStorage.removeItem(cartKey(id));
  };

  /**
   * Vuelve a consultar el stock real de cada producto del carrito y ajusta las cantidades.
   * Se usa cuando el backend responde 409 (otro cliente compró primero) o al reconectar (D4).
   */
  const refreshStock = async (): Promise<void> => {
    const current = items.map((i) => ({ ...i }));
    for (const item of current) {
      try {
        const product = await productService.getProductById(item.productId);
        if (!product.isActive) {
          removeItem(item.productId); // Inactivo: sigue saliendo del carrito, como antes
          continue;
        }
        // Agotado (manual o por stock 0): se MARCA, no se borra, para que Cart.tsx lo bloquee (D4)
        setItems(
          (i) => i.productId === item.productId,
          produce((i) => {
            i.stock = product.stock;
            i.unitPrice = Number(product.price);
            i.isAvailable = isSoldOut(product) ? false : undefined;
          }),
        );
      } catch {
        removeItem(item.productId); // El producto ya no existe (404)
      }
    }
    persist();
  };

  /** `product:availability` en vivo: actualiza el ítem si está en el carrito (contrato §12.5). */
  const applyProductUpdate = (u: { productId: string; isAvailable: boolean; stock: number }): void => {
    if (!items.some((i) => i.productId === u.productId)) return;
    setItems(
      (i) => i.productId === u.productId,
      produce((i) => {
        i.isAvailable = u.isAvailable ? undefined : false;
        i.stock = u.stock;
      }),
    );
    persist();
  };

  /** RNF-08 (cliente): mensaje según el tipo de error del Envelope Pattern */
  const handleCheckoutError = async (err: unknown): Promise<string> => {
    if (!(err instanceof ApiError)) {
      return err instanceof Error ? err.message : 'No se pudo procesar el pedido';
    }
    switch (err.statusCode) {
      case 409: // Stock insuficiente / concurrencia
        await refreshStock();
        return `${err.message}. Actualizamos tu carrito con el stock disponible; revisa las cantidades.`;
      case 404:
        await refreshStock();
        return 'Uno de los productos ya no está disponible. Lo quitamos de tu carrito.';
      case 400:
        return `Datos inválidos: ${err.message}`;
      case 401:
        authStore.logout();
        return 'Tu sesión expiró. Inicia sesión nuevamente.';
      case 403:
        return 'Tu rol no tiene permiso para realizar pedidos (solo CLIENTE).';
      case 0:
        return err.message;
      default: // 500 infraestructura
        return 'Error del servidor: el pedido no se procesó y no se descontó inventario. Intenta de nuevo.';
    }
  };

  // ---------- RF-05: Checkout ----------
    const checkout = async (deliveryAddress: string, deliveryReferences: string): Promise<Order | null> => {
    const token = authStore.token();
    if (!token) {
      setCheckoutError('Debes iniciar sesión para confirmar el pedido.');
      return null;
    }
    if (items.length === 0) {
      setCheckoutError('El carrito está vacío.');
      return null;
    }

    const dto: CheckoutDTO = {
      paymentMethod: PAYMENT_METHOD,
      deliveryAddress: deliveryAddress.trim(),
      deliveryReferences: deliveryReferences.trim(),
      items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    };

    setIsSubmitting(true);
    setCheckoutError(null);
    try {
      const order = await orderService.checkout(dto, token);
      setLastOrder(order);
      clear(); // Solo se vacía si el backend confirmó (201)
      return order;
    } catch (err: unknown) {
      setCheckoutError(await handleCheckoutError(err));
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    // estado
    items,
    totals,
    isEmpty,
    blockingItems,
    isSubmitting,
    checkoutError,
    lastOrder,
    // helpers
    lineSubtotal,
    lineSubtotalWithIva,
    getQuantity,
    // acciones
    addItem,
    updateQuantity,
    increment,
    decrement,
    removeItem,
    clear,
    checkout,
    refreshStock,
    applyProductUpdate,
    clearCheckoutError: () => setCheckoutError(null),
    clearLastOrder: () => setLastOrder(null),
  };
});

export { cartStore };