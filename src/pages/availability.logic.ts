import type { Product } from '@core/entities/product.entity';

/** Copia de la lista con `isAvailable` cambiado en un producto (actualización optimista y reversión). */
export function toggleInList<T extends Pick<Product, 'id' | 'isAvailable'>>(
  list: T[],
  id: string,
  value: boolean,
): T[] {
  return list.map((p) => (p.id === id ? { ...p, isAvailable: value } : p));
}

/** Búsqueda local, sin acentos ni mayúsculas ("pupusa" encuentra "Pupusas revueltas"). */
export function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}
