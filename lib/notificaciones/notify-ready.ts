import type { createSupabaseServerClient } from "@/lib/supabase/server";
import { sendEmail, type EmailResult } from "./email";
import { buildReadyForPickupEmail } from "./listo-para-entrega";

type ServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

export type ReadyNotificationResult = EmailResult & { recipient: string | null };

/**
 * Envía al cliente el aviso de «Listo para entrega» y guarda el resultado en
 * notificaciones_cliente. Nunca lanza: un fallo de correo no revierte el
 * cambio de estado de la orden.
 */
export async function notifyVehicleReady(
  supabase: ServerClient,
  orderId: string,
  userId: string,
): Promise<ReadyNotificationResult> {
  const { data: order, error } = await supabase
    .from("ordenes_trabajo")
    .select("id, vehiculos (placa, tipo_placa, marca, modelo, propietario_nombre, propietario_email)")
    .eq("id", orderId)
    .maybeSingle();

  let result: ReadyNotificationResult;
  if (error || !order) {
    console.error("No se pudo leer la orden para avisar al cliente.", error);
    result = { status: "fallido", detail: "No se pudieron leer los datos del cliente.", recipient: null };
  } else {
    const vehicle = Array.isArray(order.vehiculos) ? order.vehiculos[0] : order.vehiculos;
    const recipient = vehicle?.propietario_email?.trim() || null;
    if (!vehicle || !recipient) {
      result = {
        status: "omitido",
        detail: "El vehículo no tiene un correo de cliente registrado.",
        recipient: null,
      };
    } else {
      const email = buildReadyForPickupEmail({
        ownerName: vehicle.propietario_nombre,
        plate: vehicle.placa,
        plateType: vehicle.tipo_placa,
        make: vehicle.marca,
        model: vehicle.modelo,
        orderNumber: order.id.slice(0, 8).toUpperCase(),
      });
      result = { ...(await sendEmail({ to: recipient, ...email })), recipient };
    }
  }

  const { error: logError } = await supabase.from("notificaciones_cliente").insert({
    orden_id: orderId,
    tipo: "listo_para_entrega",
    destinatario: result.recipient,
    estado: result.status,
    detalle: result.detail.slice(0, 500),
    enviado_por: userId,
  });
  if (logError) console.error("No se pudo registrar la notificación al cliente.", logError);

  return result;
}
