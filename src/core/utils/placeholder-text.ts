// Regla de datos verídicos (contrato §2.5). Es la misma regla que aplica el backend
// (src/application/utils/placeholder-text.util.ts); aquí solo da el aviso inmediato en el formulario.

export type PlaceholderField = 'nombre' | 'teléfono' | 'dirección' | 'referencias';

// Palabras que, como palabra completa, delatan un texto de prueba. "n/a" va aparte porque lleva "/".
const PLACEHOLDER_WORDS: ReadonlySet<string> = new Set([
  'test',
  'testing',
  'prueba',
  'pruebas',
  'asdf',
  'qwerty',
  'lorem',
  'ipsum',
  'xxx',
  'null',
  'undefined',
]);

// Sin lookbehind a propósito: un literal con lookbehind rompe la carga del script en Safari < 16.4.
const NOT_APPLICABLE = /(?:^|[^\p{L}\p{N}])n\/a(?![\p{L}\p{N}])/u;

// Quita espacios de los extremos, pasa a minúsculas, quita tildes y colapsa espacios.
function normalize(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replace(/\s+/g, ' ');
}

/** Nombres, direcciones y referencias. Un texto vacío también cuenta como relleno (menos de 3 letras). */
export function isPlaceholderText(value: string): boolean {
  const text = normalize(value);

  // Menos de 3 letras: "a1", "--", "....".
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  if (letters < 3) return true;

  // Un mismo carácter repetido: "aaaa". Aquí ya hay al menos 3 caracteres.
  const chars = Array.from(text);
  if (chars.every((char) => char === chars[0])) return true;

  // Palabra completa de la lista: "Test User", "asdf asdf", "calle prueba 1", "N/A".
  if (NOT_APPLICABLE.test(text)) return true;
  return text.split(/[^\p{L}\p{N}]+/u).some((word) => PLACEHOLDER_WORDS.has(word));
}

/** Teléfonos: todos los dígitos iguales, o 12345678 / 87654321. Un valor sin dígitos no se juzga aquí. */
export function isPlaceholderPhone(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  if (digits.length === 0) return false;
  return /^(\d)\1*$/.test(digits) || digits === '12345678' || digits === '87654321';
}

/** Mensaje exacto del contrato §2.5 (el mismo que devuelve el backend con 400 ValidationError). */
export function placeholderMessage(field: PlaceholderField): string {
  return `Ingresa datos reales: el campo '${field}' parece un texto de prueba`;
}
