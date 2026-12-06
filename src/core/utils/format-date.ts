// Fechas en hora de El Salvador, sin importar la zona horaria del dispositivo.
const TIME_ZONE = 'America/El_Salvador';
const LOCALE = 'es-SV';

const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const timeFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
});

const parse = (iso: string | null | undefined): Date | null => {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** "03/12/2026, 02:05 p. m.". Devuelve "—" si la fecha falta o no es válida. */
export function formatDateTime(iso: string | null | undefined): string {
  const date = parse(iso);
  return date ? dateTimeFormatter.format(date) : '—';
}

/** "02:05 p. m.". Devuelve "—" si la fecha falta o no es válida. */
export function formatTime(iso: string | null | undefined): string {
  const date = parse(iso);
  return date ? timeFormatter.format(date) : '—';
}

/** Minutos enteros transcurridos desde `iso` (nunca negativo). `now` se puede inyectar en tests. */
export function minutesSince(iso: string | null | undefined, now: Date = new Date()): number {
  const date = parse(iso);
  if (!date) return 0;
  return Math.max(0, Math.floor((now.getTime() - date.getTime()) / 60_000));
}

/**
 * Antigüedad legible: "hace un momento", "hace 12 min", "hace 3 h 05 min", "hace 2 días".
 * `now` se puede inyectar en tests.
 */
export function formatAge(iso: string | null | undefined, now: Date = new Date()): string {
  if (!parse(iso)) return '—';
  const minutes = minutesSince(iso, now);
  if (minutes < 1) return 'hace un momento';
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    const rest = minutes % 60;
    return rest === 0 ? `hace ${hours} h` : `hace ${hours} h ${String(rest).padStart(2, '0')} min`;
  }
  const days = Math.floor(hours / 24);
  return days === 1 ? 'hace 1 día' : `hace ${days} días`;
}

/** Hora si es de hoy (El Salvador); fecha y hora si es de otro día. */
export function formatWhen(iso: string | null | undefined, now: Date = new Date()): string {
  const date = parse(iso);
  if (!date) return '—';
  const day = (d: Date) => dateTimeFormatter.format(d).slice(0, 10);
  return day(date) === day(now) ? timeFormatter.format(date) : dateTimeFormatter.format(date);
}
