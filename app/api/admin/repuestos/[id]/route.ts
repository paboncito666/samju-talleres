import { NextResponse } from "next/server";
import { authenticateApiRequest, readJsonBody } from "@/lib/api/auth";
import { sparePartUpdateSchema } from "@/lib/validations/api";
import { resolveBrandId } from "@/lib/inventario/brands";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const { id } = await params;
  const auth = await authenticateApiRequest(["admin"]);
  if (!auth.ok) return auth.response;

  const parsed = sparePartUpdateSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos del repuesto inválidos." },
      { status: 400 },
    );
  }

  if ("ajuste" in parsed.data) {
    const { data, error } = await auth.supabase
      .rpc("adjust_spare_part_stock", { p_repuesto_id: id, p_delta: parsed.data.ajuste })
      .single();
    if (error) {
      if (error.code === "23514") {
        return NextResponse.json({ error: "La cantidad disponible no puede quedar en negativo." }, { status: 409 });
      }
      if (error.code === "P0002") {
        return NextResponse.json({ error: "Repuesto no encontrado." }, { status: 404 });
      }
      console.error("No se pudo ajustar el stock.", error);
      return NextResponse.json({ error: "No se pudo ajustar el stock." }, { status: 500 });
    }
    return NextResponse.json({ data });
  }

  try {
    const marcaId = await resolveBrandId(auth.supabase, parsed.data.marca);
    const { data, error } = await auth.supabase
      .from("repuestos")
      .update({
        marca_id: marcaId,
        nombre: parsed.data.nombre,
        referencia: parsed.data.referencia || null,
        cantidad: parsed.data.cantidad,
        stock_minimo: parsed.data.stock_minimo,
        costo_unitario: parsed.data.costo_unitario,
        actualizado_por: auth.userId,
      })
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Repuesto no encontrado." }, { status: 404 });
    return NextResponse.json({ data });
  } catch (error) {
    console.error("No se pudo actualizar el repuesto.", error);
    return NextResponse.json({ error: "No se pudo actualizar el repuesto." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  const auth = await authenticateApiRequest(["admin"]);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("repuestos")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("No se pudo eliminar el repuesto.", error);
    return NextResponse.json({ error: "No se pudo eliminar el repuesto." }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "Repuesto no encontrado." }, { status: 404 });
  return NextResponse.json({ data });
}
