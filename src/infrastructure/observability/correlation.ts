// Correlación de peticiones/eventos en el cliente (contrato §12.6, dependencia I5).
export const CORRELATION_HEADER = 'x-correlation-id';

export function newCorrelationId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `cid-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// Un identificador por carga de página: se usa en el handshake del socket para poder
// correlacionar todos los eventos recibidos durante esa sesión del navegador.
const sessionCorrelationId = newCorrelationId();

export function getSessionCorrelationId(): string {
  return sessionCorrelationId;
}

/** `console.info('[trace]', ...)` solo si `localStorage['debug:trace'] === '1'`. */
export function logTrace(kind: 'http' | 'ws', data: Record<string, unknown>): void {
  try {
    if (localStorage.getItem('debug:trace') !== '1') return;
  } catch {
    return;
  }
  console.info('[trace]', { kind, ...data });
}
