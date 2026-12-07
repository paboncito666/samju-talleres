import { normalizePlate } from "@/lib/vehiculos/placas";

/** Limpia el texto de búsqueda para usarlo en filtros PostgREST. */
export function cleanSearchText(value: string | null | undefined, maxLength = 80): string {
  return (value ?? "").trim().slice(0, maxLength).replace(/[%_,()*]/g, "");
}

/**
 * Filtro `or` para buscar vehículos por placa o propietario. La placa se
 * compara sin espacios ni guiones, porque así se guarda desde la validación
 * de placas colombianas («ABC 123» y «abc-123» encuentran «ABC123»).
 */
export function vehicleSearchFilter(text: string): string {
  const plate = normalizePlate(text).replace(/[^A-Z0-9]/g, "") || text;
  return `placa.ilike.%${plate}%,propietario_nombre.ilike.%${text}%`;
}
