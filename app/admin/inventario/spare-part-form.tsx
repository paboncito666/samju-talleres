"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { sparePartSchema } from "@/lib/validations/api";
import { getUserFacingErrorMessage } from "@/lib/errors/user-facing-message";

export type SparePartValues = {
  id?: string;
  nombre: string;
  referencia: string | null;
  marca: string;
  cantidad: number;
  stock_minimo: number;
  costo_unitario: number | null;
};

const inputClass = "mt-1.5 w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink";

export function SparePartForm({
  brandSuggestions,
  initial,
  onDone,
}: {
  brandSuggestions: string[];
  initial?: SparePartValues;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const editing = Boolean(initial?.id);
  const listId = editing ? `marcas-${initial?.id}` : "marcas-nuevo-repuesto";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const form = event.currentTarget;
    const data = new FormData(form);
    const cost = String(data.get("costo_unitario") ?? "").trim();
    const parsed = sparePartSchema.safeParse({
      nombre: String(data.get("nombre") ?? ""),
      referencia: String(data.get("referencia") ?? ""),
      marca: String(data.get("marca") ?? ""),
      cantidad: Number(data.get("cantidad")),
      stock_minimo: Number(data.get("stock_minimo")),
      costo_unitario: cost ? Number(cost) : null,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa los datos del repuesto.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(editing ? `/api/admin/repuestos/${initial?.id}` : "/api/admin/repuestos", {
        method: editing ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo guardar el repuesto.");
      if (!editing) {
        form.reset();
        setNotice(`«${parsed.data.nombre}» se agregó al inventario.`);
      }
      router.refresh();
      onDone?.();
    } catch (cause) {
      setError(getUserFacingErrorMessage(cause, "No se pudo guardar el repuesto. Inténtalo de nuevo."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="space-y-4" noValidate onSubmit={submit}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="text-sm font-medium text-ink sm:col-span-2 lg:col-span-1">
          Repuesto *
          <input className={inputClass} defaultValue={initial?.nombre ?? ""} maxLength={120} name="nombre" placeholder="Ej. Pastillas de freno delanteras" required />
        </label>
        <label className="text-sm font-medium text-ink">
          Marca de vehículo
          <input className={inputClass} defaultValue={initial?.marca ?? ""} list={listId} maxLength={60} name="marca" placeholder="Vacío = universal" />
          <datalist id={listId}>
            {brandSuggestions.map((brand) => <option key={brand} value={brand} />)}
          </datalist>
        </label>
        <label className="text-sm font-medium text-ink">
          Referencia o código
          <input className={inputClass} defaultValue={initial?.referencia ?? ""} maxLength={60} name="referencia" placeholder="Opcional" />
        </label>
        <label className="text-sm font-medium text-ink">
          Cantidad disponible *
          <input className={inputClass} defaultValue={initial?.cantidad ?? 0} min="0" name="cantidad" required step="1" type="number" />
        </label>
        <label className="text-sm font-medium text-ink">
          Stock mínimo *
          <input className={inputClass} defaultValue={initial?.stock_minimo ?? 1} min="0" name="stock_minimo" required step="1" type="number" />
        </label>
        <label className="text-sm font-medium text-ink">
          Costo unitario (COP)
          <input className={inputClass} defaultValue={initial?.costo_unitario ?? ""} min="0" name="costo_unitario" placeholder="Opcional" step="1" type="number" />
        </label>
      </div>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      {notice && <p className="text-sm text-success" role="status">{notice}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50" disabled={busy} type="submit">
          {busy ? "Guardando..." : editing ? "Guardar cambios" : "Agregar al inventario"}
        </button>
        {onDone && (
          <button className="rounded-lg border border-line px-4 py-2.5 text-sm font-medium text-ink" disabled={busy} onClick={onDone} type="button">
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
