import { z } from "zod";
import {
  isValidPlate,
  normalizePlate,
  plateErrorMessage,
  plateTypes,
} from "@/lib/vehiculos/placas";

const currentYear = new Date().getFullYear();
const workTypes = [
  "mecanico",
  "electrico",
  "latoneria",
  "pintura",
  "preventivo",
  "otro",
] as const;

export const vehicleCreateSchema = z
  .object({
    placa: z
      .string({ error: "Escribe la placa del vehículo." })
      .transform(normalizePlate)
      .pipe(z.string().min(1, "Escribe la placa del vehículo.").max(8, "La placa no puede superar los 8 caracteres.")),
    tipo_placa: z.enum(plateTypes, { error: "Selecciona el tipo de placa." }),
    marca: z.string().trim().min(1, "Escribe la marca del vehículo.").max(100),
    modelo: z.string().trim().min(1, "Escribe el modelo del vehículo.").max(100),
    anio: z.number({ error: "Escribe un año válido." }).int().min(1900, "Escribe un año válido.").max(currentYear + 1, "Escribe un año válido."),
    color: z.string().trim().max(60).optional().default(""),
    kilometraje: z.number().int().nonnegative("El kilometraje no puede ser negativo.").optional().default(0),
    propietario_nombre: z.string().trim().max(160).optional().default(""),
    propietario_telefono: z.string().trim().max(40).optional().default(""),
    propietario_email: z
      .string({ error: "Escribe el correo electrónico del cliente." })
      .trim()
      .toLowerCase()
      .min(1, "Escribe el correo electrónico del cliente.")
      .max(254, "El correo electrónico es demasiado largo.")
      .pipe(z.email("Escribe un correo electrónico válido para el cliente.")),
  })
  .strict()
  .superRefine((value, context) => {
    if (!isValidPlate(value.placa, value.tipo_placa)) {
      context.addIssue({
        code: "custom",
        path: ["placa"],
        message: plateErrorMessage(value.tipo_placa),
      });
    }
  });

export const vehicleUpdateSchema = vehicleCreateSchema;

export const workOrderCreateSchema = z
  .object({
    vehiculo_id: z.string().uuid(),
    mecanico_id: z.string().uuid().nullable().optional(),
    descripcion_trabajo: z.string().trim().min(1).max(10_000),
    tipo_servicio: z.enum(workTypes),
    fecha_estimada_entrega: z.string().date().nullable().optional(),
  })
  .strict();

export const workItemCreateSchema = z
  .object({
    descripcion: z.string().trim().min(1).max(2_000),
    tipo: z.enum(workTypes),
  })
  .strict();

export const workItemUpdateSchema = workItemCreateSchema
  .partial()
  .extend({ completado: z.boolean().optional() })
  .strict()
  .refine((value) => Object.keys(value).length > 0);

export const staffInvitationSchema = z
  .object({
    nombre: z.string().trim().min(2).max(80),
    email: z.string().trim().email().max(254),
    rol: z.enum(["mecanico", "recepcionista"]),
  })
  .strict();

export const workOrderStatuses = [
  "RECIBIDO",
  "DIAGNOSTICO",
  "PENDIENTE",
  "REPARACION",
  "CALIDAD",
  "LISTO",
  "ENTREGADO",
  "CANCELADO",
] as const;

export type WorkOrderStatus = (typeof workOrderStatuses)[number];

export const workOrderStatusSchema = z
  .object({
    estado: z.enum(workOrderStatuses),
    motivo: z.string().trim().max(500).optional(),
    diagnostico: z.string().trim().max(10_000).optional(),
  })
  .strict();

export const workOrderStatusTransitions: Record<
  WorkOrderStatus,
  readonly WorkOrderStatus[]
> = {
  RECIBIDO: ["DIAGNOSTICO"],
  DIAGNOSTICO: ["PENDIENTE", "REPARACION"],
  PENDIENTE: ["REPARACION", "CANCELADO"],
  REPARACION: ["CALIDAD"],
  CALIDAD: ["REPARACION", "LISTO", "CANCELADO"],
  LISTO: ["ENTREGADO"],
  ENTREGADO: [],
  CANCELADO: [],
};

export const sparePartSchema = z
  .object({
    nombre: z.string().trim().min(2, "Escribe el nombre del repuesto.").max(120, "El nombre no puede superar los 120 caracteres."),
    referencia: z.string().trim().max(60, "La referencia no puede superar los 60 caracteres.").optional().default(""),
    marca: z.string().trim().max(60, "La marca no puede superar los 60 caracteres.").optional().default(""),
    cantidad: z.number({ error: "Escribe la cantidad disponible." }).int("La cantidad debe ser un número entero.").min(0, "La cantidad no puede ser negativa.").max(100_000),
    stock_minimo: z.number({ error: "Escribe el stock mínimo." }).int("El stock mínimo debe ser un número entero.").min(0, "El stock mínimo no puede ser negativo.").max(100_000),
    costo_unitario: z.number().min(0, "El costo no puede ser negativo.").max(1_000_000_000).nullable().optional().default(null),
  })
  .strict();

export const sparePartUpdateSchema = z
  .union([
    sparePartSchema,
    z.object({ ajuste: z.number().int().min(-100_000).max(100_000).refine((value) => value !== 0) }).strict(),
  ]);
