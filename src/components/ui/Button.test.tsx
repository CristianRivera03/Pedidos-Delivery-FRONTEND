// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'solid-js/web';
import type { JSX } from 'solid-js';
import { Button } from './Button';

let dispose: (() => void) | undefined;

// Monta el componente en el DOM de jsdom y devuelve su contenedor.
function mount(ui: () => JSX.Element): HTMLElement {
  const container = document.createElement('div');
  document.body.appendChild(container);
  dispose = render(ui, container);
  return container;
}

function getButton(container: HTMLElement): HTMLButtonElement {
  const button = container.querySelector('button');
  if (!button) throw new Error('No se renderizó el botón');
  return button;
}

afterEach(() => {
  dispose?.();
  dispose = undefined;
  document.body.innerHTML = '';
});

describe('Button', () => {
  describe('style y class', () => {
    it('conserva el class que recibe junto a las clases del botón', () => {
      const button = getButton(mount(() => <Button class="mi-clase">Guardar</Button>));

      expect(button.classList.contains('mi-clase')).toBe(true);
      expect(button.classList.contains('btn')).toBe(true);
    });

    it('conserva el style que recibe', () => {
      const button = getButton(mount(() => <Button style={{ color: 'red' }}>Guardar</Button>));

      expect(button.style.color).toBe('red');
    });
  });

  describe('variante y tamaño', () => {
    it('usa la variante primary y el tamaño base por defecto', () => {
      const button = getButton(mount(() => <Button>Guardar</Button>));

      expect(button.classList.contains('btn--primary')).toBe(true);
      expect(button.classList.contains('btn--sm')).toBe(false);
      expect(button.classList.contains('btn--lg')).toBe(false);
    });

    it.each([
      ['primary', 'btn--primary'],
      ['secondary', 'btn--secondary'],
      ['outline', 'btn--outline'],
      ['danger', 'btn--danger'],
      ['ghost', 'btn--ghost'],
    ] as const)('la variante %s produce %s', (variant, expected) => {
      const button = getButton(mount(() => <Button variant={variant}>Acción</Button>));

      expect(button.classList.contains(expected)).toBe(true);
    });

    it.each([
      ['sm', 'btn--sm'],
      ['lg', 'btn--lg'],
    ] as const)('el tamaño %s produce %s', (size, expected) => {
      const button = getButton(mount(() => <Button size={size}>Acción</Button>));

      expect(button.classList.contains(expected)).toBe(true);
    });

    it('el tamaño md no agrega clase de tamaño (es la métrica base de .btn)', () => {
      const button = getButton(mount(() => <Button size="md">Acción</Button>));

      expect(button.classList.contains('btn--sm')).toBe(false);
      expect(button.classList.contains('btn--lg')).toBe(false);
    });

    it('fullWidth agrega btn--block', () => {
      const button = getButton(mount(() => <Button fullWidth>Acción</Button>));

      expect(button.classList.contains('btn--block')).toBe(true);
    });
  });

  describe('isLoading', () => {
    it('deshabilita el botón y pone aria-busy', () => {
      const container = mount(() => <Button isLoading>Guardar</Button>);
      const button = getButton(container);

      expect(button.disabled).toBe(true);
      expect(button.getAttribute('aria-busy')).toBe('true');
      expect(container.querySelector('.spinner')).not.toBeNull();
    });

    it('sin isLoading el botón queda habilitado y sin aria-busy', () => {
      const button = getButton(mount(() => <Button>Guardar</Button>));

      expect(button.disabled).toBe(false);
      expect(button.hasAttribute('aria-busy')).toBe(false);
    });
  });
});
