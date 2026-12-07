import Link from "next/link";
import { AlertTriangle, Boxes, CarFront, PackageOpen, PackagePlus, Search, Tags } from "lucide-react";
import { PageHero, PageHeroStat } from "@/app/components/ui/page-hero";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cleanBrandName, getStockStatus, UNIVERSAL_BRAND_LABEL } from "@/lib/inventario/stock";
import { cleanSearchText } from "@/lib/vehiculos/search";
import { SparePartForm } from "./spare-part-form";
import { SparePartRow } from "./spare-part-row";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventario de repuestos" };

type PageProps = {
  searchParams: Promise<{ q?: string; marca?: string; stock?: string }>;
};

type Brand = { id: string; nombre: string };

export default async function InventoryPage({ searchParams }: PageProps) {
  const filters = await searchParams;
  const supabase = await createSupabaseServerClient();
  const [partsResult, brandsResult, vehicleBrandsResult] = await Promise.all([
    supabase
      .from("repuestos")
      .select("id, nombre, referencia, cantidad, stock_minimo, costo_unitario, marca_id")
      .order("nombre"),
    supabase.from("marcas_vehiculo").select("id, nombre").order("nombre"),
    supabase.from("vehiculos").select("marca").limit(1000),
  ]);
  if (partsResult.error || brandsResult.error) {
    console.error("No se pudo cargar el inventario.", partsResult.error ?? brandsResult.error);
    throw new Error("No se pudo cargar el inventario de repuestos. Verifica que la migración del inventario esté aplicada en Supabase.");
  }

  const brands: Brand[] = brandsResult.data;
  const brandNames = new Map(brands.map((brand) => [brand.id, brand.nombre]));
  const suggestions = Array.from(
    new Map(
      [...brands.map((brand) => brand.nombre), ...(vehicleBrandsResult.data ?? []).map((row) => cleanBrandName(row.marca ?? ""))]
        .filter(Boolean)
        .map((name) => [name.toLowerCase(), name] as const),
    ).values(),
  ).sort((a, b) => a.localeCompare(b, "es"));

  const allParts = partsResult.data;
  const query = cleanSearchText(filters.q).toLowerCase();
  const brandFilter = filters.marca ?? "";
  const lowOnly = filters.stock === "bajo";
  const visible = allParts.filter((part) => {
    if (brandFilter === "universal" ? part.marca_id !== null : brandFilter && part.marca_id !== brandFilter) return false;
    if (lowOnly && getStockStatus(part.cantidad, part.stock_minimo) === "disponible") return false;
    if (query && ![part.nombre, part.referencia ?? ""].some((value) => value.toLowerCase().includes(query))) return false;
    return true;
  });

  const groups = new Map<string, typeof visible>();
  for (const part of visible) {
    const key = part.marca_id ?? "universal";
    groups.set(key, [...(groups.get(key) ?? []), part]);
  }
  const orderedGroups = Array.from(groups.entries()).sort(([a], [b]) => {
    if (a === "universal") return 1;
    if (b === "universal") return -1;
    return (brandNames.get(a) ?? "").localeCompare(brandNames.get(b) ?? "", "es");
  });

  const totalUnits = allParts.reduce((sum, part) => sum + part.cantidad, 0);
  const lowCount = allParts.filter((part) => getStockStatus(part.cantidad, part.stock_minimo) !== "disponible").length;
  const hasFilters = Boolean(query || brandFilter || lowOnly);

  return (
    <main className="admin-stagger space-y-7">
      <PageHero
        description="Consulta las existencias de repuestos agrupadas por la marca de vehículo a la que corresponden y ajusta el stock cuando entren o salgan piezas."
        eyebrow="Administración"
        icon={Boxes}
        title="Inventario de repuestos"
      >
        <PageHeroStat icon={Tags} label="Repuestos registrados" value={allParts.length} />
        <PageHeroStat icon={PackageOpen} label="Unidades en stock" value={totalUnits} />
        <PageHeroStat icon={AlertTriangle} label="Bajo stock o agotados" value={lowCount} />
      </PageHero>

      <details className="admin-reveal group rounded-3xl border border-line bg-white p-5 shadow-soft sm:p-6" open={allParts.length === 0}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
          <span className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-mist text-ink"><PackagePlus aria-hidden="true" size={19} /></span>
            <span>
              <span className="block font-semibold text-ink">Agregar repuesto</span>
              <span className="block text-xs text-muted">Escribe la marca del vehículo o déjala vacía si sirve para cualquier marca.</span>
            </span>
          </span>
          <span className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted group-open:hidden">Abrir</span>
        </summary>
        <div className="mt-5 border-t border-line pt-5">
          <SparePartForm brandSuggestions={suggestions} />
        </div>
      </details>

      <form className="admin-reveal grid gap-3 rounded-3xl border border-line bg-white p-4 shadow-soft sm:grid-cols-[minmax(0,1fr)_14rem_auto_auto] sm:items-end sm:p-5">
        <label className="text-xs font-medium text-muted">
          Buscar repuesto
          <span className="relative mt-1.5 block">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" size={15} />
            <input className="w-full rounded-xl border border-line bg-background py-2.5 pl-9 pr-3 text-sm text-ink" defaultValue={filters.q} name="q" placeholder="Nombre o referencia" />
          </span>
        </label>
        <label className="text-xs font-medium text-muted">
          Marca de vehículo
          <select className="mt-1.5 w-full rounded-xl border border-line bg-background px-3 py-2.5 text-sm text-ink" defaultValue={brandFilter} name="marca">
            <option value="">Todas las marcas</option>
            {brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.nombre}</option>)}
            <option value="universal">{UNIVERSAL_BRAND_LABEL}</option>
          </select>
        </label>
        <label className="inline-flex items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-sm text-ink">
          <input className="size-4" defaultChecked={lowOnly} name="stock" type="checkbox" value="bajo" />
          Solo bajo stock
        </label>
        <div className="flex gap-2">
          <button className="rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white" type="submit">Filtrar</button>
          {hasFilters && <Link className="rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-ink" href="/admin/inventario">Limpiar</Link>}
        </div>
      </form>

      {orderedGroups.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line bg-white px-6 py-12 text-center shadow-soft">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-mist text-muted"><Boxes aria-hidden="true" className="size-6" /></span>
          <h2 className="mt-4 font-semibold text-ink">{hasFilters ? "No hay repuestos con esos filtros" : "El inventario está vacío"}</h2>
          <p className="mt-1 text-sm text-muted">{hasFilters ? "Prueba con otra marca o limpia los filtros." : "Usa «Agregar repuesto» para registrar las primeras existencias."}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {orderedGroups.map(([key, parts]) => {
            const name = key === "universal" ? UNIVERSAL_BRAND_LABEL : brandNames.get(key) ?? "Marca";
            const units = parts.reduce((sum, part) => sum + part.cantidad, 0);
            const low = parts.filter((part) => getStockStatus(part.cantidad, part.stock_minimo) !== "disponible").length;
            return (
              <section aria-labelledby={`marca-${key}`} className="admin-reveal space-y-3" key={key}>
                <div className="flex flex-wrap items-end justify-between gap-2 px-1">
                  <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-ink" id={`marca-${key}`}>
                    <CarFront aria-hidden="true" className="text-muted" size={18} />
                    {name}
                  </h2>
                  <p className="text-xs text-muted">
                    {parts.length} {parts.length === 1 ? "repuesto" : "repuestos"} · {units} {units === 1 ? "unidad" : "unidades"}
                    {low > 0 && <span className="ml-2 rounded-full border border-warning-line bg-warning-soft px-2 py-0.5 font-semibold text-warning">{low} por reponer</span>}
                  </p>
                </div>
                <ul className="space-y-2">
                  {parts.map((part) => (
                    <SparePartRow
                      brandSuggestions={suggestions}
                      key={part.id}
                      part={{
                        id: part.id,
                        nombre: part.nombre,
                        referencia: part.referencia,
                        marca: part.marca_id ? brandNames.get(part.marca_id) ?? "" : "",
                        cantidad: part.cantidad,
                        stock_minimo: part.stock_minimo,
                        costo_unitario: part.costo_unitario === null ? null : Number(part.costo_unitario),
                      }}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
