
export const CORRELATION_HEADER = 'x-correlation-id';

let sessionCorrelationId: string | undefined;

export function newCorrelationId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const value = Math.floor(Math.random() * 16);
    return (char === 'x' ? value : (value & 3) | 8).toString(16);
  });
}

export function getSessionCorrelationId(): string {
  return (sessionCorrelationId ??= newCorrelationId());
}

export function logTrace(
  kind: 'http' | 'ws',
  data: Record<string, unknown>
): void {
  try {
    if (globalThis.localStorage?.getItem('debug:trace') === '1') {
      // eslint-disable-next-line no-console
      console.info('[trace]', { ...data, kind });
    }
  } catch {
    // La observabilidad no debe interrumpir la aplicación.
  }
}
