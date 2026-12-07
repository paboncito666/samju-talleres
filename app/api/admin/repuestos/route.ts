import { NextResponse } from "next/server";
import { authenticateApiRequest, readJsonBody } from "@/lib/api/auth";
import { sparePartSchema } from "@/lib/validations/api";
import { resolveBrandId } from "@/lib/inventario/brands";

export async function POST(request: Request) {
  const auth = await authenticateApiRequest(["admin"]);
  if (!auth.ok) return auth.response;

  const parsed = sparePartSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos del repuesto inválidos." },
      { status: 400 },
    );
  }

  try {
    const marcaId = await resolveBrandId(auth.supabase, parsed.data.marca);
    const { data, error } = await auth.supabase
      .from("repuestos")
      .insert({
        marca_id: marcaId,
        nombre: parsed.data.nombre,
        referencia: parsed.data.referencia || null,
        cantidad: parsed.data.cantidad,
        stock_minimo: parsed.data.stock_minimo,
        costo_unitario: parsed.data.costo_unitario,
        actualizado_por: auth.userId,
      })
      .select("id")
      .single();
    if (error) throw error;
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    console.error("No se pudo registrar el repuesto.", error);
    return NextResponse.json({ error: "No se pudo registrar el repuesto." }, { status: 500 });
  }
}
