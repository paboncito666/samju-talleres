"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  workOrderStatuses,
  type WorkOrderStatus,
} from "@/lib/validations/api";
import { ESTADOS } from "@/lib/estados";
import { getAllowedOrderTransitions } from "@/lib/ordenes/workflow";
import type { ProfileRole } from "@/lib/auth/permissions";
import { getUserFacingErrorMessage } from "@/lib/errors/user-facing-message";

export function StatusControls({
  orderId,
  currentStatus,
  initialDiagnosis,
  hasExitPhoto,
  role,
}: {
  orderId: string;
  currentStatus: WorkOrderStatus;
  initialDiagnosis: string;
  hasExitPhoto: boolean;
  role: ProfileRole;
}) {
  const router = useRouter();
  const options = getAllowedOrderTransitions(role, currentStatus);
  const [status, setStatus] = useState<WorkOrderStatus>(
    options[0] ?? currentStatus,
  );
  const [diagnosis, setDiagnosis] = useState(initialDiagnosis);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<{ tone: "success" | "warning"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const needsDiagnosis = ["PENDIENTE", "CALIDAD", "LISTO", "ENTREGADO"].includes(status);
  const needsExitPhoto = status === "ENTREGADO" && !hasExitPhoto;

  async function save() {
    setBusy(true);
    setError("");
    setNotice(null);
    try {
      const response = await fetch(`/api/ordenes/${orderId}/estado`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          estado: status,
          diagnostico: diagnosis,
          motivo: reason,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo actualizar la orden.");
      if (result.notification) {
        setNotice(
          result.notification.status === "enviado"
            ? { tone: "success", text: `Orden actualizada. Se envió el aviso de «Listo para entrega» a ${result.notification.recipient}.` }
            : { tone: "warning", text: `Orden actualizada, pero no se envió el correo al cliente: ${result.notification.detail}` },
        );
      }
      router.refresh();
    } catch (cause) {
      setError(getUserFacingErrorMessage(cause, "No se pudo actualizar la orden. Inténtalo de nuevo."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
      <h2 className="text-sm font-semibold text-ink">Seguimiento de la orden</h2>
      {currentStatus === "LISTO" && role === "recepcionista" && (
        <p className="mt-2 text-sm leading-5 text-muted">
          El trabajo ya terminó. Marca «Entregado al cliente» solo cuando hayas devuelto el vehículo; hasta entonces, la orden sigue activa.
        </p>
      )}
      {status === "ENTREGADO" && role === "recepcionista" && (
        <p className="mt-2 text-sm leading-5 text-muted">
          El vehículo solo puede entregarse cuando no tenga otras órdenes activas. Completa o archiva las demás órdenes antes de registrar la entrega.
        </p>
      )}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <label className="text-xs font-medium text-muted">
          Próximo estado
          <select className="mt-1.5 block w-full rounded-lg border border-line px-3 py-2.5 text-sm text-ink" value={status} onChange={(event) => setStatus(event.target.value as WorkOrderStatus)}>
            <option value={currentStatus}>{ESTADOS[currentStatus].label} (actual)</option>
            {options.map((value) => <option key={value} value={value}>{ESTADOS[value].label}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-muted md:col-span-2">
          Diagnóstico técnico
          <textarea className="mt-1.5 block min-h-24 w-full rounded-lg border border-line px-3 py-2.5 text-sm text-ink" maxLength={10000} value={diagnosis} onChange={(event) => setDiagnosis(event.target.value)} placeholder="Describe la causa y el resultado de la revisión" />
        </label>
        {status === "CANCELADO" && <label className="text-xs font-medium text-muted md:col-span-2">Motivo de cancelación<textarea className="mt-1.5 block w-full rounded-lg border border-line px-3 py-2.5 text-sm text-ink" maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} /></label>}
      </div>
      {needsDiagnosis && !diagnosis.trim() && <p className="mt-3 text-xs text-muted">El diagnóstico es obligatorio antes de solicitar aprobación, control de calidad o cierre.</p>}
      {status === "LISTO" && currentStatus !== "LISTO" && (
        <p className="mt-3 rounded-lg border border-success-line bg-success-soft px-3 py-2 text-xs leading-5 text-success">
          Al guardar, el sistema enviará un correo al cliente avisándole que ya puede recoger su vehículo.
        </p>
      )}
      {needsExitPhoto && <p className="mt-3 text-xs text-muted">Sube al menos una fotografía de salida en la sección de fotografías antes de registrar la entrega al cliente.</p>}
      {error && <p className="mt-3 text-sm text-danger" role="alert">{error}</p>}
      {notice && (
        <p
          className={`mt-3 rounded-lg border px-3 py-2 text-sm ${notice.tone === "success" ? "border-success-line bg-success-soft text-success" : "border-warning-line bg-warning-soft text-warning"}`}
          role="status"
        >
          {notice.text}
        </p>
      )}
      <button className="mt-4 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50" disabled={busy || !options.length || status === currentStatus || (needsDiagnosis && !diagnosis.trim()) || needsExitPhoto || (status === "CANCELADO" && !reason.trim())} onClick={save} type="button">
        {busy ? "Guardando..." : "Actualizar orden"}
      </button>
      {workOrderStatuses.includes(currentStatus) && !options.length && (
        <p className="mt-3 text-xs text-muted">
          No tienes una transición permitida para esta orden en su estado actual.
        </p>
      )}
    </section>
  );
}
