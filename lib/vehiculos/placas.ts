/**
 * Formatos de placa admitidos para vehículos registrados en Colombia.
 *
 * Fuentes consultadas (diciembre de 2026):
 * - Ley 769 de 2002, arts. 43 a 45: placa única nacional; el Ministerio de
 *   Transporte asigna series y rangos.
 * - Resolución 1068 de 2015 (Mintransporte), art. 4: maquinaria agrícola,
 *   industrial y de construcción autopropulsada usa MA, MI o MC seguido de
 *   seis dígitos.
 * - Resoluciones 1690 de 2015 y 6705 de 2019 (Mintransporte): placas de
 *   servicio diplomático, consular, misiones especiales, organismos
 *   internacionales y personal administrativo y técnico.
 * - Composición de vehículos, motocicletas, motocarros y remolques según la
 *   práctica del RUNT y los organismos de tránsito: ABC123, ABC12D (y el
 *   formato anterior ABC12), 123ABC y R12345/S12345.
 *
 * Las placas se guardan sin espacios ni guiones y en mayúsculas.
 */

export const plateTypes = [
  "automovil",
  "motocicleta",
  "motocicleta_anterior",
  "motocarro",
  "remolque",
  "diplomatica",
  "maquinaria",
] as const;

export type PlateType = (typeof plateTypes)[number];

export const standardPlateTypes = [
  "automovil",
  "motocicleta",
  "motocicleta_anterior",
  "motocarro",
] as const satisfies readonly PlateType[];

export const specialPlateTypes = [
  "remolque",
  "diplomatica",
  "maquinaria",
] as const satisfies readonly PlateType[];

export type PlateFormat = {
  label: string;
  example: string;
  description: string;
  pattern: RegExp;
  maxLength: number;
};

export const plateFormats: Record<PlateType, PlateFormat> = {
  automovil: {
    label: "Automóvil, camioneta, bus o camión",
    example: "ABC123",
    description: "3 letras y 3 números",
    pattern: /^[A-Z]{3}[0-9]{3}$/,
    maxLength: 6,
  },
  motocicleta: {
    label: "Motocicleta",
    example: "ABC12D",
    description: "3 letras, 2 números y 1 letra",
    pattern: /^[A-Z]{3}[0-9]{2}[A-Z]$/,
    maxLength: 6,
  },
  motocicleta_anterior: {
    label: "Motocicleta (formato anterior)",
    example: "ABC12",
    description: "3 letras y 2 números",
    pattern: /^[A-Z]{3}[0-9]{2}$/,
    maxLength: 5,
  },
  motocarro: {
    label: "Motocarro o mototriciclo",
    example: "123ABC",
    description: "3 números y 3 letras",
    pattern: /^[0-9]{3}[A-Z]{3}$/,
    maxLength: 6,
  },
  remolque: {
    label: "Remolque o semirremolque",
    example: "R12345",
    description: "R (remolque) o S (semirremolque) y 5 números",
    pattern: /^[RS][0-9]{5}$/,
    maxLength: 6,
  },
  diplomatica: {
    label: "Diplomática, consular o de misión",
    example: "CD1234",
    description: "2 letras y 4 números; la primera letra es C, D, M, O o A",
    pattern: /^[CDMOA][A-Z][0-9]{4}$/,
    maxLength: 6,
  },
  maquinaria: {
    label: "Maquinaria agrícola, industrial o de construcción",
    example: "MA123456",
    description: "MA, MI o MC y 6 números",
    pattern: /^M[AIC][0-9]{6}$/,
    maxLength: 8,
  },
};

export function isPlateType(value: unknown): value is PlateType {
  return typeof value === "string" && (plateTypes as readonly string[]).includes(value);
}

export function isSpecialPlateType(value: PlateType): boolean {
  return (specialPlateTypes as readonly string[]).includes(value);
}

/** Convierte a mayúsculas y elimina espacios, guiones y puntos. */
export function normalizePlate(value: string): string {
  return value.trim().toUpperCase().replace(/[\s.\-_]/g, "");
}

/** Mantiene solo letras A-Z y dígitos mientras la persona escribe. */
export function sanitizePlateInput(value: string, maxLength = 8): string {
  return normalizePlate(value).replace(/[^A-Z0-9]/g, "").slice(0, maxLength);
}

export function isValidPlate(plate: string, type: PlateType): boolean {
  return plateFormats[type].pattern.test(plate);
}

/** Identifica el formato estándar que corresponde a una placa normalizada. */
export function detectStandardPlateType(plate: string): PlateType | null {
  return (
    standardPlateTypes.find((type) => plateFormats[type].pattern.test(plate)) ??
    null
  );
}

export function plateErrorMessage(type: PlateType | null): string {
  if (!type) {
    return "La placa no coincide con un formato colombiano: usa ABC123 (vehículo), ABC12D o ABC12 (moto) o 123ABC (motocarro). Para remolques, diplomáticas o maquinaria marca «Placa especial».";
  }
  const format = plateFormats[type];
  return `La placa de tipo «${format.label}» debe tener ${format.description} (ejemplo: ${format.example}).`;
}

/** Presentación legible: ABC 123, ABC 12D, R 12345, CD 1234, MA 123456. */
export function formatPlateForDisplay(plate: string, type?: PlateType | null): string {
  const value = normalizePlate(plate);
  switch (type ?? detectStandardPlateType(value)) {
    case "automovil":
    case "motocicleta":
    case "motocicleta_anterior":
    case "motocarro":
      return `${value.slice(0, 3)} ${value.slice(3)}`;
    case "remolque":
      return `${value.slice(0, 1)} ${value.slice(1)}`;
    case "diplomatica":
    case "maquinaria":
      return `${value.slice(0, 2)} ${value.slice(2)}`;
    default:
      return plate;
  }
}
