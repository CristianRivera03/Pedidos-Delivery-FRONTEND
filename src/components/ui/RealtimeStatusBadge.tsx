import { Component, createMemo } from 'solid-js';
import { realtimeStore } from '@state/realtime.store';
import './RealtimeStatusBadge.css';

const LABELS = {
  connected: 'En vivo',
  connecting: 'Conectando…',
  reconnecting: 'Reconectando…',
  disconnected: 'Sin conexión',
} as const;

export const RealtimeStatusBadge: Component = () => {
  const label = createMemo(() => LABELS[realtimeStore.status()]);

  return (
    <span class={`realtime-status realtime-status--${realtimeStore.status()}`}>
      <span class="realtime-status__dot" aria-hidden="true" />
      {label()}
    </span>
  );
};
