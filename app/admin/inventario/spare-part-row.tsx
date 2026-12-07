"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { getStockStatus } from "@/lib/inventario/stock";
import { getUserFacingErrorMessage } from "@/lib/errors/user-facing-message";
import { SparePartForm, type SparePartValues } from "./spare-part-form";

const currency = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

const statusStyles = {
  agotado: { label: "Agotado", className: "border-danger-line bg-danger-soft text-danger" },
  bajo: { label: "Bajo stock", className: "border-warning-line bg-warning-soft text-warning" },
  disponible: { label: "Disponible", className: "border-success-line bg-success-soft text-success" },
} as const;

export function SparePartRow({
  part,
  brandSuggestions,
}: {
  part: Required<Pick<SparePartValues, "id">> & SparePartValues;
  brandSuggestions: string[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const status = statusStyles[getStockStatus(part.cantidad, part.stock_minimo)];

  async function request(init: RequestInit) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/repuestos/${part.id}`, init);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo actualizar el repuesto.");
      router.refresh();
    } catch (cause) {
      setError(getUserFacingErrorMessage(cause, "No se pudo actualizar el repuesto."));
    } finally {
      setBusy(false);
      setConfirmDelete(false);
    }
  }

  const adjust = (ajuste: number) =>
    request({ method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ ajuste }) });

  if (editing) {
    return (
      <li className="rounded-2xl border border-line bg-background p-4">
        <SparePartForm brandSuggestions={brandSuggestions} initial={part} onDone={() => setEditing(false)} />
      </li>
    );
  }

  return (
    <li className="rounded-2xl border border-line bg-white p-4 transition hover:border-sage">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-medium text-ink">{part.nombre}</p>
          <p className="mt-0.5 text-xs text-muted">
            {part.referencia ? `Ref. ${part.referencia} · ` : ""}
            Mínimo {part.stock_minimo}
            {part.costo_unitario !== null ? ` · ${currency.format(part.costo_unitario)} c/u` : ""}
          </p>
        </div>
        <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${status.className}`}>{status.label}</span>
        <div className="flex items-center gap-1.5" aria-label={`Stock de ${part.nombre}`} role="group">
          <button aria-label="Restar una unidad" className="grid size-9 place-items-center rounded-lg border border-line text-ink transition hover:bg-mist disabled:opacity-40" disabled={busy || part.cantidad <= 0} onClick={() => adjust(-1)} type="button">
            <Minus aria-hidden="true" size={15} />
          </button>
          <span className="min-w-12 text-center text-lg font-semibold tabular-nums text-ink" aria-live="polite">{part.cantidad}</span>
          <button aria-label="Sumar una unidad" className="grid size-9 place-items-center rounded-lg border border-line text-ink transition hover:bg-mist disabled:opacity-40" disabled={busy} onClick={() => adjust(1)} type="button">
            <Plus aria-hidden="true" size={15} />
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <button aria-label={`Editar ${part.nombre}`} className="grid size-9 place-items-center rounded-lg border border-line text-muted transition hover:bg-mist hover:text-ink" disabled={busy} onClick={() => setEditing(true)} title="Editar" type="button">
            <Pencil aria-hidden="true" size={15} />
          </button>
          {confirmDelete ? (
            <span className="flex items-center gap-1.5 text-xs">
              <button className="rounded-lg border border-danger-line bg-danger-soft px-2.5 py-2 font-semibold text-danger" disabled={busy} onClick={() => request({ method: "DELETE" })} type="button">Eliminar</button>
              <button className="rounded-lg border border-line px-2.5 py-2 text-ink" disabled={busy} onClick={() => setConfirmDelete(false)} type="button">No</button>
            </span>
          ) : (
            <button aria-label={`Eliminar ${part.nombre}`} className="grid size-9 place-items-center rounded-lg border border-line text-muted transition hover:bg-danger-soft hover:text-danger" disabled={busy} onClick={() => setConfirmDelete(true)} title="Eliminar" type="button">
              <Trash2 aria-hidden="true" size={15} />
            </button>
          )}
        </div>
      </div>
      {error && <p className="mt-2 text-sm text-danger" role="alert">{error}</p>}
    </li>
  );
}
