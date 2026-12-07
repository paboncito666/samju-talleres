import { describe, expect, it } from "vitest";
import { cleanBrandName, getStockStatus } from "./stock";

describe("inventario", () => {
  it("clasifica el estado del stock", () => {
    expect(getStockStatus(0, 2)).toBe("agotado");
    expect(getStockStatus(2, 2)).toBe("bajo");
    expect(getStockStatus(3, 2)).toBe("disponible");
    expect(getStockStatus(1, 0)).toBe("disponible");
  });

  it("limpia el nombre de la marca", () => {
    expect(cleanBrandName("  Mercedes   Benz ")).toBe("Mercedes Benz");
  });
});
