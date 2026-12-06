// Enlaces de contacto para la vista del repartidor.

/** `tel:` sin espacios, guiones, puntos ni paréntesis; conserva el `+` inicial. */
export function telHref(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '');
  return `tel:${trimmed.startsWith('+') ? '+' : ''}${digits}`;
}

/** Búsqueda de la dirección en Google Maps (abre la app en el celular). */
export function mapsHref(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.trim())}`;
}
