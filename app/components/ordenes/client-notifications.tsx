"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MailCheck, MailWarning, MailX, Send } from "lucide-react";
import { getUserFacingErrorMessage } from "@/lib/errors/user-facing-message";
import { crearFormateadorFecha } from "@/lib/fechas";

export type ClientNotification = {
  id: string;
  destinatario: string | null;
  estado: "enviado" | "fallido" | "omitido";
  detalle: string | null;
  creado_en: string;
};

const dateTimeFormatter = crearFormateadorFecha({
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const statusDetails = {
  enviado: { label: "Enviado", Icon: MailCheck, className: "border-success-line bg-success-soft text-success" },
  fallido: { label: "Falló", Icon: MailX, className: "border-danger-line bg-danger-soft text-danger" },
  omitido: { label: "No enviado", Icon: MailWarning, className: "border-warning-line bg-warning-soft text-warning" },
} as const;

export function ClientNotifications({
  orderId,
  clientEmail,
  notifications,
  canResend,
  unavailable = false,
}: {
  orderId: string;
  clientEmail: string | null;
  notifications: ClientNotification[];
  canResend: boolean;
  unavailable?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function resend() {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch(`/api/ordenes/${orderId}/notificaciones`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo reenviar el aviso.");
      if (result.notification?.status === "enviado") {
        setMessage(`Aviso reenviado a ${result.notification.recipient}.`);
      } else {
        setError(result.notification?.detail ?? "No se pudo enviar el correo.");
      }
      router.refresh();
    } catch (cause) {
      setError(getUserFacingErrorMessage(cause, "No se pudo reenviar el aviso. Inténtalo de nuevo."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Aviso al cliente por correo</h2>
          <p className="mt-1 text-xs leading-5 text-muted">
            Se envía automáticamente cuando la orden pasa a «Listo para entrega».
            {clientEmail ? ` Destinatario: ${clientEmail}.` : " El vehículo no tiene correo registrado; complétalo desde la ficha del vehículo."}
          </p>
        </div>
        {canResend && (
          <button
            className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-medium text-ink transition hover:bg-mist disabled:opacity-50"
            disabled={busy || !clientEmail}
            onClick={resend}
            type="button"
          >
            <Send aria-hidden="true" size={15} />
            {busy ? "Enviando..." : "Reenviar aviso"}
          </button>
        )}
      </div>
      {unavailable ? (
        <p className="mt-4 text-sm text-muted">El registro de avisos no está disponible. Aplica las migraciones pendientes de Supabase.</p>
      ) : notifications.length === 0 ? (
        <p className="mt-4 text-sm text-muted">Todavía no se ha enviado ningún aviso para esta orden.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {notifications.map((notification) => {
            const details = statusDetails[notification.estado];
            return (
              <li className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 text-sm ${details.className}`} key={notification.id}>
                <details.Icon aria-hidden="true" className="mt-0.5 shrink-0" size={16} />
                <span className="min-w-0">
                  <span className="block font-semibold">
                    {details.label}
                    {notification.destinatario ? ` · ${notification.destinatario}` : ""}
                  </span>
                  {notification.detalle && <span className="block text-xs opacity-90">{notification.detalle}</span>}
                  <time className="block text-xs opacity-80" dateTime={notification.creado_en}>
                    {dateTimeFormatter.format(notification.creado_en)}
                  </time>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {message && <p className="mt-3 text-sm text-success" role="status">{message}</p>}
      {error && <p className="mt-3 text-sm text-danger" role="alert">{error}</p>}
    </section>
  );
}
