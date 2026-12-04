import { Component } from 'solid-js';
import type { Order } from '@core/entities/order.entity';
import { formatMoney } from '@core/entities/cart.entity';

export const OrderTotals: Component<{ order: Order }> = (props) => (
  <dl class="orders-totals">
    <div>
      <dt>Subtotal</dt>
      <dd>{formatMoney(props.order.subtotal)}</dd>
    </div>
    <div>
      <dt>IVA (13 %)</dt>
      <dd>{formatMoney(props.order.taxAmount)}</dd>
    </div>
    <div class="orders-totals__total">
      <dt>Total</dt>
      <dd>{formatMoney(props.order.total)}</dd>
    </div>
  </dl>
);
