/**
 * Utilidades de fecha compartidas.
 *
 * El servidor (Vercel) corre en UTC, así que todo formateo de fechas debe fijar
 * la zona horaria del taller para que las horas coincidan con las de Colombia.
 */
export const ZONA_HORARIA_TALLER = "America/Bogota";
export const LOCALE_TALLER = "es-CO";

const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Convierte un valor de la base de datos en Date. Las columnas `date`
 * (AAAA-MM-DD) se interpretan al mediodía UTC para que no cambien de día al
 * mostrarse en la zona horaria del taller.
 */
export function parseFecha(value: string | Date): Date {
  if (value instanceof Date) return value;
  return SOLO_FECHA.test(value) ? new Date(`${value}T12:00:00Z`) : new Date(value);
}

export function crearFormateadorFecha(options: Intl.DateTimeFormatOptions) {
  const formatter = new Intl.DateTimeFormat(LOCALE_TALLER, {
    ...options,
    timeZone: ZONA_HORARIA_TALLER,
  });
  return {
    format: (value: string | Date) => formatter.format(parseFecha(value)),
  };
}

const fechaCorta = crearFormateadorFecha({ day: "numeric", month: "numeric", year: "numeric" });

/** Fecha corta (p. ej. 7/12/2026) en la zona horaria del taller. */
export function formatearFechaCorta(value: string | Date) {
  return fechaCorta.format(value);
}
