// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'solid-js/web';
import type { JSX } from 'solid-js';
import { Input } from './Input';

let dispose: (() => void) | undefined;

// Monta el componente en el DOM de jsdom y devuelve su contenedor.
function mount(ui: () => JSX.Element): HTMLElement {
  const container = document.createElement('div');
  document.body.appendChild(container);
  dispose = render(ui, container);
  return container;
}

function getInput(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector('input');
  if (!input) throw new Error('No se renderizó el input');
  return input;
}

afterEach(() => {
  dispose?.();
  dispose = undefined;
  document.body.innerHTML = '';
});

describe('Input', () => {
  describe('label', () => {
    it('el label queda asociado al input (lo que getByLabelText necesita)', () => {
      const container = mount(() => <Input label="Correo electrónico" />);
      const input = getInput(container);
      const label = container.querySelector('label');

      expect(label).not.toBeNull();
      expect(input.id).not.toBe('');
      expect(label!.htmlFor).toBe(input.id);
      expect(input.labels?.[0]).toBe(label);
    });

    it('un id explícito se respeta y el label apunta a él', () => {
      const container = mount(() => <Input id="correo" label="Correo electrónico" />);
      const input = getInput(container);

      expect(input.id).toBe('correo');
      expect(container.querySelector('label')!.htmlFor).toBe('correo');
    });

    it('dos inputs sin id reciben ids distintos', () => {
      const container = mount(() => (
        <>
          <Input label="Nombre" />
          <Input label="Teléfono" />
        </>
      ));
      const [first, second] = Array.from(container.querySelectorAll('input'));

      expect(first.id).not.toBe(second.id);
    });
  });

  describe('aria-invalid', () => {
    it('está presente cuando hay error y el mensaje queda enlazado', () => {
      const container = mount(() => <Input label="Nombre" error="Campo requerido" />);
      const input = getInput(container);

      expect(input.getAttribute('aria-invalid')).toBe('true');

      const describedBy = input.getAttribute('aria-describedby');
      expect(describedBy).not.toBeNull();
      expect(container.querySelector(`[id="${describedBy}"]`)?.textContent).toBe('Campo requerido');
    });

    it('no aparece cuando no hay error', () => {
      const input = getInput(mount(() => <Input label="Nombre" />));

      expect(input.hasAttribute('aria-invalid')).toBe(false);
    });
  });
});
