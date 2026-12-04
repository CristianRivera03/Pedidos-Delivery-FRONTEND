import { Component, For, Show } from 'solid-js';
import type { OrderItem } from '@core/entities/order.entity';
import { formatMoney } from '@core/entities/cart.entity';

export const OrderItemsList: Component<{ items: OrderItem[]; showPrices?: boolean }> = (props) => (
  <ul class="orders-items">
    <For each={props.items}>
      {(item) => (
        <li class="orders-items__row">
          <span class="orders-items__qty">{item.quantity} ×</span>
          <span class="orders-items__name">{item.productName}</span>
          <Show when={props.showPrices !== false}>
            <span class="orders-items__price">{formatMoney(item.subtotal)}</span>
          </Show>
        </li>
      )}
    </For>
  </ul>
);
