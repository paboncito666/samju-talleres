import { describe, expect, it } from "vitest";
import { crearFormateadorFecha, formatearFechaCorta, parseFecha } from "./fechas";

describe("fechas del taller", () => {
  it("muestra las horas en la zona horaria de Colombia aunque el servidor esté en UTC", () => {
    const formatter = crearFormateadorFecha({ hour: "numeric", minute: "2-digit", hour12: false });
    expect(formatter.format("2026-12-07T19:39:00Z")).toBe("14:39");
  });

  it("no cambia de día las columnas de solo fecha", () => {
    expect(parseFecha("2026-12-07").toISOString()).toBe("2026-12-07T12:00:00.000Z");
    expect(formatearFechaCorta("2026-12-07")).toBe("7/12/2026");
  });

  it("usa el día de Colombia para marcas de tiempo cerca de medianoche UTC", () => {
    expect(formatearFechaCorta("2026-12-08T02:00:00Z")).toBe("7/12/2026");
  });
});
