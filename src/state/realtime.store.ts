// Cliente de tiempo real compartido por todas las vistas (contrato §12.4).
// Un único socket; las vistas se suscriben con `on`/`onReconnect` y limpian con onCleanup.
import { createEffect, createRoot, createSignal, on } from 'solid-js';
import { createRealtimeSocket } from '@infrastructure/realtime/socket.client';
import { authStore } from '@state/auth.store';
import { logTrace } from '@infrastructure/observability/correlation';
import type { RealtimeEnvelope, RealtimeEventName, RealtimePayloads } from '@core/realtime/events';

export type RealtimeStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

type Handler<E extends RealtimeEventName> = (env: RealtimeEnvelope<RealtimePayloads[E]>) => void;

export const realtimeStore = createRoot(() => {
  const socket = createRealtimeSocket();
  const [status, setStatus] = createSignal<RealtimeStatus>('disconnected');

  const handlers = new Map<RealtimeEventName, Set<Handler<RealtimeEventName>>>();
  const reconnectHandlers = new Set<() => void>();
  let hasConnectedBefore = false;

  const dispatch = (event: RealtimeEventName, env: RealtimeEnvelope<unknown>) => {
    const set = handlers.get(event);
    if (!set) return;
    for (const handler of set) {
      try {
        handler(env as RealtimeEnvelope<RealtimePayloads[RealtimeEventName]>);
      } catch (err) {
        console.error('realtime.handler_failed', { event, error: err });
      }
    }
  };

  socket.onAny((event: RealtimeEventName, env: RealtimeEnvelope<unknown>) => {
    logTrace('ws', { event, correlationId: env?.meta?.correlationId });
    dispatch(event, env);
  });

  socket.on('connect', () => {
    setStatus('connected');
    if (hasConnectedBefore) {
      for (const handler of reconnectHandlers) {
        try {
          handler();
        } catch (err) {
          console.error('realtime.reconnect_handler_failed', err);
        }
      }
    }
    hasConnectedBefore = true;
  });

  socket.on('disconnect', (reason: string) => {
    setStatus(reason === 'io client disconnect' ? 'disconnected' : 'reconnecting');
  });

  socket.on('connect_error', (err: Error) => {
    if (err.message === 'UNAUTHORIZED') {
      authStore.logout();
      setStatus('disconnected');
      return;
    }
    setStatus('reconnecting');
  });

  createEffect(
    on(authStore.token, (token) => {
      if (token) {
        setStatus('connecting');
        socket.connect();
      } else {
        socket.disconnect();
        setStatus('disconnected');
      }
    }),
  );

  window.addEventListener('online', () => {
    if (!socket.connected && authStore.token()) socket.connect();
  });

  const on_ = <E extends RealtimeEventName>(event: E, handler: Handler<E>): (() => void) => {
    let set = handlers.get(event);
    if (!set) {
      set = new Set();
      handlers.set(event, set);
    }
    set.add(handler as Handler<RealtimeEventName>);
    return () => set!.delete(handler as Handler<RealtimeEventName>);
  };

  const onReconnect = (handler: () => void): (() => void) => {
    reconnectHandlers.add(handler);
    return () => reconnectHandlers.delete(handler);
  };

  return { status, on: on_, onReconnect };
});
