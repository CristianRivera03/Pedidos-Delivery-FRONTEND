import { Component, JSX, splitProps, Show } from 'solid-js';

export interface ButtonProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  fullWidth?: boolean;
  icon?: JSX.Element;
}

export const Button: Component<ButtonProps> = (props) => {
  const [local, rest] = splitProps(props, [
    'variant',
    'size',
    'isLoading',
    'fullWidth',
    'icon',
    'children',
    'class',
    'disabled',
  ]);

  // "md" is the base .btn metrics, so only sm and lg add a size class (the contract has no .btn--md).
  const classes = () =>
    [
      'btn',
      `btn--${local.variant ?? 'primary'}`,
      local.size === 'sm' || local.size === 'lg' ? `btn--${local.size}` : '',
      local.fullWidth ? 'btn--block' : '',
      local.class ?? '',
    ]
      .filter(Boolean)
      .join(' ');

  // {...rest} carries `style` (and any other attribute) through untouched; our props go after it.
  return (
    <button
      {...rest}
      class={classes()}
      disabled={local.disabled || local.isLoading}
      aria-busy={local.isLoading ? 'true' : undefined}
    >
      <Show when={local.isLoading}>
        <span class="spinner" aria-hidden="true" />
      </Show>
      <Show when={!local.isLoading && local.icon}>
        <span>{local.icon}</span>
      </Show>
      <span>{local.children}</span>
    </button>
  );
};
