"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getUserFacingErrorMessage } from "@/lib/errors/user-facing-message";
import { parseVehicleForm, VehicleFields, type VehicleFormValues } from "./vehicle-fields";

export interface EditableVehicle extends VehicleFormValues {
  id: string;
}

export function VehicleEditForm({ vehicle }: { vehicle: EditableVehicle }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const missingData = !vehicle.propietario_email || !vehicle.tipo_placa;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const parsed = parseVehicleForm(event.currentTarget);
    if (!parsed.success) {
      setError(parsed.message);
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(`/api/vehiculos/${vehicle.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo actualizar el vehículo.");
      setNotice("Los datos del vehículo se actualizaron.");
      setEditing(false);
      router.refresh();
    } catch (cause) {
      setError(getUserFacingErrorMessage(cause, "No se pudo actualizar el vehículo. Inténtalo de nuevo."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink">Datos del vehículo</h2>
        {!editing && (
          <button
            className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-ink"
            onClick={() => { setError(""); setNotice(""); setEditing(true); }}
            type="button"
          >
            Editar datos
          </button>
        )}
      </div>
      {!editing && missingData && (
        <p className="mt-3 rounded-lg border border-warning-line bg-warning-soft px-3 py-2 text-sm text-warning" role="status">
          Este vehículo se registró antes de la validación de placas y del correo obligatorio. Pulsa «Editar datos» para completar el tipo de placa y el correo del cliente.
        </p>
      )}
      {notice && <p className="mt-3 text-sm text-success" role="status">{notice}</p>}
      {editing && (
        <form className="mt-4 space-y-4" noValidate onSubmit={submit}>
          <VehicleFields vehicle={vehicle} />
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          <div className="flex flex-wrap gap-3">
            <button className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50" disabled={busy} type="submit">
              {busy ? "Guardando..." : "Guardar cambios"}
            </button>
            <button className="rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink" disabled={busy} onClick={() => setEditing(false)} type="button">
              Cancelar
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
