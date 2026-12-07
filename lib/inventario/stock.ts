export type StockStatus = "agotado" | "bajo" | "disponible";

/** Agotado con 0 unidades; bajo cuando la cantidad llega al stock mínimo. */
export function getStockStatus(cantidad: number, stockMinimo: number): StockStatus {
  if (cantidad <= 0) return "agotado";
  if (cantidad <= stockMinimo) return "bajo";
  return "disponible";
}

/** Limpia el nombre de una marca: sin espacios repetidos ni en los extremos. */
export function cleanBrandName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export const UNIVERSAL_BRAND_LABEL = "Universal / multimarca";
