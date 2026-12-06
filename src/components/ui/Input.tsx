import { Component, JSX, splitProps, Show, createUniqueId } from 'solid-js';

export interface InputProps extends JSX.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: JSX.Element;
  helperText?: string;
}

export const Input: Component<InputProps> = (props) => {
  const [local, rest] = splitProps(props, ['label', 'error', 'icon', 'helperText', 'class', 'id']);

  // Generated once per instance. The old code built a new random id on every call, so the
  // label's `for` and the input's `id` never matched. An explicit `id` prop still wins.
  const generatedId = createUniqueId();
  const inputId = () => local.id ?? generatedId;
  const errorId = () => `${inputId()}-error`;
  const helpId = () => `${inputId()}-help`;

  const describedBy = () => {
    if (local.error) return errorId();
    if (local.helperText) return helpId();
    return undefined;
  };

  // DOM order matters for .field: label, icon, control, error / help.
  return (
    <div class="field">
      <Show when={local.label}>
        <label class="field__label" for={inputId()}>
          {local.label}
        </label>
      </Show>

      <Show when={local.icon}>
        <div class="field__icon" aria-hidden="true">
          {local.icon}
        </div>
      </Show>

      <input
        {...rest}
        id={inputId()}
        class={local.class ? `field__control ${local.class}` : 'field__control'}
        aria-invalid={local.error ? 'true' : undefined}
        aria-describedby={describedBy()}
      />

      <Show when={local.error}>
        <span id={errorId()} class="field__error">
          {local.error}
        </span>
      </Show>
      <Show when={!local.error && local.helperText}>
        <span id={helpId()} class="field__help">
          {local.helperText}
        </span>
      </Show>
    </div>
  );
};
