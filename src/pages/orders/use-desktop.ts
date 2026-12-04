import { createSignal, onCleanup } from 'solid-js';

/** true desde 1024 px (tablero en columnas); debajo, pestañas. Mismo breakpoint que el CSS (§12.7). */
export function useDesktop() {
  const query = window.matchMedia('(min-width: 1024px)');
  const [desktop, setDesktop] = createSignal(query.matches);
  const onChange = (e: MediaQueryListEvent) => setDesktop(e.matches);
  query.addEventListener('change', onChange);
  onCleanup(() => query.removeEventListener('change', onChange));
  return desktop;
}
