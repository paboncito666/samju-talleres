"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getUserFacingErrorMessage } from "@/lib/errors/user-facing-message";
import { parseVehicleForm, VehicleFields } from "./vehicle-fields";

export function VehicleRegistrationForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const parsed = parseVehicleForm(event.currentTarget);
    if (!parsed.success) {
      setError(parsed.message);
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/vehiculos", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo registrar el vehículo.");
      router.push(`/ordenes/nueva?vehiculoId=${encodeURIComponent(result.data.id)}`);
      router.refresh();
    } catch (cause) {
      setError(getUserFacingErrorMessage(cause, "No se pudo registrar el vehículo. Inténtalo de nuevo."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-7">
      <VehicleFields />
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50" disabled={busy} type="submit">
          {busy ? "Guardando..." : "Guardar y abrir orden"}
        </button>
        <Link className="rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink" href="/vehiculos">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
