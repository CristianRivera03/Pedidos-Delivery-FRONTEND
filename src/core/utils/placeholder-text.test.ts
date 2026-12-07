import { describe, expect, it } from 'vitest';
import { isPlaceholderText, isPlaceholderPhone } from './placeholder-text';

describe('Validación de datos de checkout y usuarios', () => {
  it.each(['test', 'asdf', 'prueba', 'N/A', 'aaaa', '--'])('rechaza %s', (value) => {
    expect(isPlaceholderText(value)).toBe(true);
  });
  it.each(['María López', 'Colonia Escalón', 'Portón negro frente a la tienda'])('acepta %s', (value) => {
    expect(isPlaceholderText(value)).toBe(false);
  });
  it.each(['00000000', '12345678', '87654321'])('rechaza teléfono %s', (value) => {
    expect(isPlaceholderPhone(value)).toBe(true);
  });
  it('acepta un teléfono con dígitos variados', () => {
    expect(isPlaceholderPhone('70123459')).toBe(false);
  });
});
