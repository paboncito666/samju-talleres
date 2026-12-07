import { formatPlateForDisplay, isPlateType } from "@/lib/vehiculos/placas";

export type ReadyEmailData = {
  ownerName: string | null;
  plate: string;
  plateType: string | null;
  make: string;
  model: string;
  orderNumber: string;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Correo que avisa al cliente que su vehículo está listo para recoger. */
export function buildReadyForPickupEmail(data: ReadyEmailData) {
  const plate = formatPlateForDisplay(
    data.plate,
    isPlateType(data.plateType) ? data.plateType : null,
  );
  const vehicle = `${data.make} ${data.model}`.trim();
  const greeting = data.ownerName?.trim() ? `Hola, ${data.ownerName.trim()}:` : "Hola:";
  const subject = `Tu vehículo ${plate} está listo para entrega · SAMJU Talleres`;
  const lines = [
    greeting,
    "",
    `Te informamos que el trabajo de tu vehículo ${vehicle} con placa ${plate} terminó y ya puedes pasar a recogerlo en SAMJU Talleres.`,
    "",
    `Número de orden: ${data.orderNumber}`,
    "",
    "Si tienes alguna pregunta, comunícate con el taller.",
    "",
    "SAMJU Talleres",
  ];
  const text = lines.join("\n");
  const html = `<!doctype html>
<html lang="es">
  <body style="margin:0;background:#f3f6f3;font-family:Arial,Helvetica,sans-serif;color:#252927">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #dce5de;border-radius:16px;overflow:hidden">
          <tr><td style="background:#23372d;color:#ffffff;padding:20px 28px;font-size:14px;font-weight:bold;letter-spacing:2px">SAMJU TALLERES</td></tr>
          <tr><td style="padding:28px">
            <p style="margin:0 0 16px;font-size:16px">${escapeHtml(greeting)}</p>
            <p style="margin:0 0 20px;font-size:16px;line-height:24px">Te informamos que el trabajo de tu vehículo <strong>${escapeHtml(vehicle)}</strong> terminó y <strong>ya puedes pasar a recogerlo</strong> en SAMJU Talleres.</p>
            <table role="presentation" cellpadding="0" cellspacing="0" style="background:#edf2ee;border-radius:12px;width:100%">
              <tr><td style="padding:14px 18px;font-size:14px;line-height:22px">
                <strong>Placa:</strong> ${escapeHtml(plate)}<br>
                <strong>Número de orden:</strong> ${escapeHtml(data.orderNumber)}
              </td></tr>
            </table>
            <p style="margin:20px 0 0;font-size:14px;line-height:22px;color:#68746d">Si tienes alguna pregunta, comunícate con el taller.</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
  return { subject, text, html };
}
