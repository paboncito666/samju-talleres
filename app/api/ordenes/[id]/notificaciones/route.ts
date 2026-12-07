import { NextResponse } from "next/server";
import { authenticateApiRequest } from "@/lib/api/auth";
import { notifyVehicleReady } from "@/lib/notificaciones/notify-ready";

type RouteContext = { params: Promise<{ id: string }> };

/** Reenvía al cliente el aviso de «Listo para entrega». */
export async function POST(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  const auth = await authenticateApiRequest(["admin", "recepcionista"]);
  if (!auth.ok) return auth.response;

  const { data: order, error } = await auth.supabase
    .from("ordenes_trabajo")
    .select("id, estado, archivada_en")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error("No se pudo leer la orden para reenviar el aviso.", error);
    return NextResponse.json({ error: "No se pudo consultar la orden." }, { status: 500 });
  }
  if (!order) return NextResponse.json({ error: "Orden no encontrada." }, { status: 404 });
  if (order.archivada_en || order.estado !== "LISTO") {
    return NextResponse.json(
      { error: "Solo se puede avisar al cliente cuando la orden está «Listo para entrega»." },
      { status: 409 },
    );
  }

  const notification = await notifyVehicleReady(auth.supabase, order.id, auth.userId);
  return NextResponse.json({ notification });
}
