"use client";

import { Mail } from "lucide-react";
import { vehicleCreateSchema } from "@/lib/validations/api";
import { plateErrorMessage, type PlateType } from "@/lib/vehiculos/placas";
import { PlateField } from "./plate-field";

export interface VehicleFormValues {
  placa: string;
  tipo_placa: PlateType | null;
  marca: string;
  modelo: string;
  anio: number | null;
  color: string | null;
  kilometraje: number;
  propietario_nombre: string | null;
  propietario_telefono: string | null;
  propietario_email: string | null;
}

const inputClass = "mt-1.5 w-full rounded-lg border border-line px-3 py-2.5";

/** Campos compartidos por el registro y la edición de vehículos. */
export function VehicleFields({ vehicle }: { vehicle?: VehicleFormValues }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <PlateField defaultPlate={vehicle?.placa ?? ""} defaultType={vehicle?.tipo_placa ?? null} />
      <label className="text-sm font-medium text-ink">
        Marca *
        <input className={inputClass} defaultValue={vehicle?.marca ?? ""} maxLength={100} name="marca" required />
      </label>
      <label className="text-sm font-medium text-ink">
        Modelo *
        <input className={inputClass} defaultValue={vehicle?.modelo ?? ""} maxLength={100} name="modelo" required />
      </label>
      <label className="text-sm font-medium text-ink">
        Año *
        <input className={inputClass} defaultValue={vehicle?.anio ?? ""} max={new Date().getFullYear() + 1} min="1900" name="anio" required type="number" />
      </label>
      <label className="text-sm font-medium text-ink">
        Color
        <input className={inputClass} defaultValue={vehicle?.color ?? ""} maxLength={60} name="color" />
      </label>
      <label className="text-sm font-medium text-ink">
        Kilometraje
        <input className={inputClass} defaultValue={vehicle?.kilometraje ?? 0} min="0" name="kilometraje" step="1" type="number" />
      </label>
      <label className="text-sm font-medium text-ink">
        Nombre del propietario
        <input className={inputClass} defaultValue={vehicle?.propietario_nombre ?? ""} maxLength={160} name="propietario_nombre" />
      </label>
      <label className="text-sm font-medium text-ink">
        Teléfono de contacto
        <input className={inputClass} defaultValue={vehicle?.propietario_telefono ?? ""} maxLength={40} name="propietario_telefono" type="tel" />
      </label>
      <label className="text-sm font-medium text-ink">
        Correo electrónico del cliente *
        <span className="relative mt-1.5 block">
          <Mail aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
          <input
            autoComplete="email"
            className="w-full rounded-lg border border-line py-2.5 pl-9 pr-3"
            defaultValue={vehicle?.propietario_email ?? ""}
            maxLength={254}
            name="propietario_email"
            placeholder="cliente@correo.com"
            required
            type="email"
          />
        </span>
        <span className="mt-1 block text-xs font-normal text-muted">
          Se usa para avisar al cliente cuando el vehículo esté listo para entrega.
        </span>
      </label>
    </div>
  );
}

/** Lee el formulario y devuelve los datos validados o el primer mensaje de error. */
export function parseVehicleForm(form: HTMLFormElement) {
  const formData = new FormData(form);
  const tipoPlaca = String(formData.get("tipo_placa") ?? "");
  if (!tipoPlaca) {
    return { success: false as const, message: plateErrorMessage(null) };
  }
  const parsed = vehicleCreateSchema.safeParse({
    placa: String(formData.get("placa") ?? ""),
    tipo_placa: tipoPlaca,
    marca: String(formData.get("marca") ?? ""),
    modelo: String(formData.get("modelo") ?? ""),
    anio: Number(formData.get("anio")),
    color: String(formData.get("color") ?? ""),
    kilometraje: Number(formData.get("kilometraje") || 0),
    propietario_nombre: String(formData.get("propietario_nombre") ?? ""),
    propietario_telefono: String(formData.get("propietario_telefono") ?? ""),
    propietario_email: String(formData.get("propietario_email") ?? ""),
  });
  if (!parsed.success) {
    return {
      success: false as const,
      message: parsed.error.issues[0]?.message ?? "Revisa los datos del vehículo.",
    };
  }
  return { success: true as const, data: parsed.data };
}
