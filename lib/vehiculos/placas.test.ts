import { describe, expect, it } from "vitest";
import {
  detectStandardPlateType,
  formatPlateForDisplay,
  isValidPlate,
  normalizePlate,
  sanitizePlateInput,
} from "./placas";
import { vehicleCreateSchema } from "@/lib/validations/api";

const baseVehicle = {
  marca: "Mazda",
  modelo: "2",
  anio: 2020,
  propietario_email: "Cliente@Correo.com",
};

describe("placas colombianas", () => {
  it("normaliza espacios, guiones y minúsculas", () => {
    expect(normalizePlate(" abc-123 ")).toBe("ABC123");
    expect(sanitizePlateInput("ab$c 1ñ2*3")).toBe("ABC123");
  });

  it("detecta los formatos estándar", () => {
    expect(detectStandardPlateType("ABC123")).toBe("automovil");
    expect(detectStandardPlateType("ABC12D")).toBe("motocicleta");
    expect(detectStandardPlateType("ABC12")).toBe("motocicleta_anterior");
    expect(detectStandardPlateType("123ABC")).toBe("motocarro");
    expect(detectStandardPlateType("AB1234")).toBeNull();
    expect(detectStandardPlateType("ABC1234")).toBeNull();
  });

  it("valida las placas especiales", () => {
    expect(isValidPlate("R12345", "remolque")).toBe(true);
    expect(isValidPlate("S12345", "remolque")).toBe(true);
    expect(isValidPlate("T12345", "remolque")).toBe(false);
    expect(isValidPlate("CD1234", "diplomatica")).toBe(true);
    expect(isValidPlate("ZZ1234", "diplomatica")).toBe(false);
    expect(isValidPlate("MA123456", "maquinaria")).toBe(true);
    expect(isValidPlate("MX123456", "maquinaria")).toBe(false);
  });

  it("presenta la placa con un espacio legible", () => {
    expect(formatPlateForDisplay("ABC123")).toBe("ABC 123");
    expect(formatPlateForDisplay("R12345", "remolque")).toBe("R 12345");
    expect(formatPlateForDisplay("MA123456", "maquinaria")).toBe("MA 123456");
  });
});

describe("validación del vehículo", () => {
  it("acepta una placa válida y normaliza el correo", () => {
    const parsed = vehicleCreateSchema.safeParse({ ...baseVehicle, placa: "abc 12d", tipo_placa: "motocicleta" });
    expect(parsed.success).toBe(true);
    expect(parsed.data?.placa).toBe("ABC12D");
    expect(parsed.data?.propietario_email).toBe("cliente@correo.com");
  });

  it("rechaza una placa que no coincide con su tipo", () => {
    const parsed = vehicleCreateSchema.safeParse({ ...baseVehicle, placa: "ABC12D", tipo_placa: "automovil" });
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.path).toEqual(["placa"]);
  });

  it("exige un correo válido", () => {
    expect(vehicleCreateSchema.safeParse({ ...baseVehicle, placa: "ABC123", tipo_placa: "automovil", propietario_email: "" }).success).toBe(false);
    expect(vehicleCreateSchema.safeParse({ ...baseVehicle, placa: "ABC123", tipo_placa: "automovil", propietario_email: "no-es-correo" }).success).toBe(false);
  });
});
