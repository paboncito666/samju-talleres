import type { createSupabaseServerClient } from "@/lib/supabase/server";
import { cleanBrandName } from "./stock";

type ServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

/**
 * Devuelve el id de la marca (sin distinguir mayúsculas) y la crea si no
 * existe. Una marca vacía significa repuesto universal (null).
 */
export async function resolveBrandId(supabase: ServerClient, rawName: string): Promise<string | null> {
  const name = cleanBrandName(rawName);
  if (!name) return null;

  const find = async () => {
    const { data, error } = await supabase.from("marcas_vehiculo").select("id, nombre");
    if (error) throw error;
    return data.find((brand) => brand.nombre.toLowerCase() === name.toLowerCase())?.id ?? null;
  };

  const existing = await find();
  if (existing) return existing;

  const { data, error } = await supabase
    .from("marcas_vehiculo")
    .insert({ nombre: name })
    .select("id")
    .single();
  if (error) {
    if (error.code === "23505") {
      const created = await find();
      if (created) return created;
    }
    throw error;
  }
  return data.id;
}
