// Cliente Socket.IO (contrato §8.1, §12.4). No conecta solo: realtime.store decide cuándo.
import { io, Socket } from 'socket.io-client';
import { ENV } from '@config/env';
import { authStore } from '@state/auth.store';
import { getSessionCorrelationId } from '@infrastructure/observability/correlation';

export function createRealtimeSocket(): Socket {
  return io(new URL(ENV.API_BASE_URL).origin, {
    autoConnect: false,
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    transports: ['websocket', 'polling'],
    auth: (cb) => cb({ token: authStore.token(), correlationId: getSessionCorrelationId() }),
  });
}
