import Link from "next/link";
import { BrandMark } from "@/app/components/brand/brand-mark";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  FileClock,
  Gauge,
  Mail,
  UserRound,
} from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PdfExportButton } from "@/app/components/pdf-export-button";
import { PhotoUpload } from "@/app/components/ordenes/photo-upload";
import { PhotoGallery } from "@/app/components/ordenes/photo-gallery";
import { StatusControls } from "@/app/components/ordenes/status-controls";
import { RealtimeRefresher } from "@/app/components/realtime/realtime-refresher";
import { resolveVehiclePhotoUrls } from "@/lib/storage/photos";
import { isProfileRole } from "@/lib/auth/permissions";
import type { WorkOrderStatus } from "@/lib/validations/api";
import { InternalNotes } from "./internal-notes";
import { WorkItems } from "./work-items";
import { ArchiveOrderButton } from "./archive-order-button";
import { VehiclePhotoPreview } from "@/app/components/vehiculos/vehicle-photo-preview";
import { ClientNotifications, type ClientNotification } from "@/app/components/ordenes/client-notifications";
import { formatPlateForDisplay, isPlateType } from "@/lib/vehiculos/placas";

export const dynamic = "force-dynamic";

const dateFormatter = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const workTypeLabels: Record<string, string> = {
  mecanico: "Mecánico",
  electrico: "Eléctrico",
  latoneria: "Latonería",
  pintura: "Pintura",
  preventivo: "Preventivo",
  otro: "Otro",
};

const statusLabels: Record<string, string> = {
  RECIBIDO: "Recibido",
  DIAGNOSTICO: "Diagnóstico",
  PENDIENTE: "Pendiente",
  REPARACION: "En reparación",
  CALIDAD: "Control de calidad",
  LISTO: "Listo para entregar",
  ENTREGADO: "Entregado al cliente",
  CANCELADO: "Cancelado",
};

function formatDate(value: string | null) {
  return value ? dateFormatter.format(new Date(value)) : "Pendiente";
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export default async function WorkOrderDetailPage({
  params,
}: {
  params: Promise<{ ordenId: string }>;
}) {
  const { ordenId } = await params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError) throw new Error(`No se pudo validar la sesión: ${userError.message}`);
  if (!user) notFound();
  const { data: currentProfile, error: profileError } = await supabase
    .from("profiles")
    .select("rol")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) throw new Error(`No se pudo consultar el rol: ${profileError.message}`);
  if (!currentProfile || !isProfileRole(currentProfile.rol)) notFound();

  const { data: orden, error: ordenError } = await supabase
    .from("ordenes_trabajo")
    .select(
      `
        id,
        vehiculo_id,
        mecanico_id,
        recepcionista_id,
        estado,
        descripcion_trabajo,
        tipo_servicio,
        diagnostico,
        fecha_ingreso,
        fecha_estimada_entrega,
        fecha_entrega_real,
        archivada_en,
        observaciones,
        motivo_cancelacion,
        trabajos_realizados (
          id,
          descripcion,
          tipo,
          completado,
          creado_en
        ),
        fotos_vehiculo (
          id,
          url,
          etapa,
          creado_en
        ),
        historial_estados (
          id,
          estado_anterior,
          estado_nuevo,
          motivo,
          creado_en
        )
      `,
    )
    .eq("id", ordenId)
    .maybeSingle();

  if (ordenError) {
    throw new Error(`No se pudo cargar la orden: ${ordenError.message}`);
  }

  if (!orden) notFound();
  const fotosFirmadas = await resolveVehiclePhotoUrls(orden.fotos_vehiculo ?? []);
  const hasExitPhoto = (orden.fotos_vehiculo ?? []).some((photo) => photo.etapa === "salida");

  const assignedProfileIds = [
    orden.mecanico_id,
    orden.recepcionista_id,
  ].filter(
    (id): id is string => Boolean(id),
  );
  const [vehicleResult, notesResult, notificationsResult] = await Promise.all([
    supabase
      .from("vehiculos")
      .select("id, placa, tipo_placa, marca, modelo, anio, color, kilometraje, foto_url, propietario_nombre, propietario_email")
      .eq("id", orden.vehiculo_id)
      .maybeSingle(),
    supabase
      .from("notas_internas")
      .select("id, orden_id, autor_id, contenido, creado_en")
      .eq("orden_id", orden.id)
      .order("creado_en", { ascending: false }),
    supabase
      .from("notificaciones_cliente")
      .select("id, destinatario, estado, detalle, creado_en")
      .eq("orden_id", orden.id)
      .order("creado_en", { ascending: false })
      .limit(5),
  ]);
  if (notificationsResult.error) {
    console.error("No se pudieron cargar los avisos al cliente.", notificationsResult.error);
  }

  if (vehicleResult.error) {
    throw new Error(
      `No se pudo cargar el vehículo de la orden: ${vehicleResult.error.message}`,
    );
  }
  if (notesResult.error) {
    throw new Error(
      `No se pudieron cargar las notas internas: ${notesResult.error.message}`,
    );
  }
  const profileIds = Array.from(
    new Set([
      ...assignedProfileIds,
      ...(notesResult.data ?? [])
        .map((note) => note.autor_id)
        .filter((id): id is string => Boolean(id)),
    ]),
  );
  const profilesResult = profileIds.length
    ? await supabase.from("profiles").select("id, nombre").in("id", profileIds)
    : { data: [], error: null };

  if (profilesResult.error) {
    throw new Error(
      `No se pudo cargar el personal asignado: ${profilesResult.error.message}`,
    );
  }
  if (!vehicleResult.data) notFound();
  const [vehiclePhoto] = vehicleResult.data.foto_url
    ? await resolveVehiclePhotoUrls([{ url: vehicleResult.data.foto_url }])
    : [];

  const profileNames = new Map(
    (profilesResult.data ?? []).map((profile) => [profile.id, profile.nombre]),
  );
  const mechanic = orden.mecanico_id
    ? profileNames.get(orden.mecanico_id) ?? "Perfil no disponible"
    : "Sin asignar";
  const receptionist = orden.recepcionista_id
    ? profileNames.get(orden.recepcionista_id) ?? "Perfil no disponible"
    : "Sin asignar";
  const pdfDateFormatter = new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const safePlate = vehicleResult.data.placa.replace(/[^a-zA-Z0-9-]/g, "-");

  return (
    <main className="min-h-screen px-4 py-6 sm:px-8 sm:py-10">
      <RealtimeRefresher tables={["ordenes_trabajo", "historial_estados", "fotos_vehiculo"]} />
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between border-b border-line pb-5">
          <Link
            aria-label="SAMJU Talleres, inicio"
            className="flex items-center gap-3"
            href="/"
          >
            <BrandMark />
            <span>
              <span className="block text-sm font-semibold tracking-[0.12em] text-ink">
                SAMJU
              </span>
              <span className="block text-xs text-muted">Talleres</span>
            </span>
          </Link>
          <span className="hidden rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-muted sm:inline-flex">
            Plataforma interna
          </span>
        </header>

        <div className="py-7">
          <Link
            className="inline-flex items-center gap-2 text-sm font-medium text-muted transition hover:text-ink"
            href={`/historial/${orden.vehiculo_id}`}
          >
            <ArrowLeft aria-hidden="true" size={16} />
            Volver al historial del vehículo
          </Link>
        </div>

        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                <ClipboardList aria-hidden="true" size={15} />
                Detalle de orden
              </p>
              <h1 className="mt-2 font-mono text-2xl font-semibold tracking-tight text-ink">
                {orden.id.slice(0, 8).toUpperCase()}
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-mist px-3 py-1.5 text-xs font-semibold text-ink">
                {statusLabels[orden.estado] ?? orden.estado}
              </span>
              {orden.archivada_en && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900">
                  Archivada
                </span>
              )}
              <PdfExportButton
                label="Exportar resumen PDF"
                report={{
                  kind: "order",
                  fileName: `orden-${safePlate}-${orden.id
                    .slice(0, 8)
                    .toLowerCase()}.pdf`,
                  vehicle: {
                    make: vehicleResult.data.marca,
                    model: vehicleResult.data.modelo,
                    plate: vehicleResult.data.placa,
                    year: vehicleResult.data.anio?.toString() ?? "",
                    color: vehicleResult.data.color ?? "",
                    mileage:
                      vehicleResult.data.kilometraje === null
                        ? ""
                        : `${new Intl.NumberFormat("es-MX").format(
                            vehicleResult.data.kilometraje,
                          )} km`,
                  },
                  order: {
                    number: orden.id.toUpperCase(),
                    status: statusLabels[orden.estado] ?? orden.estado,
                    description: orden.descripcion_trabajo,
                    diagnosis: orden.diagnostico ?? "",
                    serviceType:
                      workTypeLabels[orden.tipo_servicio] ??
                      orden.tipo_servicio,
                    entryDate: pdfDateFormatter.format(
                      new Date(orden.fecha_ingreso),
                    ),
                    estimatedDate: formatDate(orden.fecha_estimada_entrega),
                    closingDate: orden.fecha_entrega_real
                      ? pdfDateFormatter.format(
                          new Date(orden.fecha_entrega_real),
                        )
                      : "",
                    mechanic,
                    receptionist,
                    observations: orden.observaciones ?? "",
                    cancellationReason: orden.motivo_cancelacion ?? "",
                    works: (orden.trabajos_realizados ?? []).map(
                      (trabajo) => ({
                        description: trabajo.descripcion,
                        type:
                          workTypeLabels[trabajo.tipo] ?? trabajo.tipo,
                        completed: trabajo.completado,
                        date: pdfDateFormatter.format(
                          new Date(trabajo.creado_en),
                        ),
                      }),
                    ),
                    photos: fotosFirmadas.map((foto) => ({
                      stage: foto.etapa,
                      date: pdfDateFormatter.format(new Date(foto.creado_en)),
                      url: isHttpUrl(foto.url) ? foto.url : null,
                    })),
                  },
                }}
              />
              {currentProfile.rol === "admin" && !orden.archivada_en && (
                <ArchiveOrderButton orderId={orden.id} vehicleId={orden.vehiculo_id} />
              )}
            </div>
          </div>

          <div className="mt-7 grid gap-6 border-t border-line pt-6 md:grid-cols-2">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                Vehículo
              </h2>
              <div className="mt-3 flex items-center gap-3">
                <VehiclePhotoPreview
                  className="size-16 rounded-xl border border-line"
                  photoUrl={vehiclePhoto?.url || null}
                  vehicleName={`${vehicleResult.data.marca} ${vehicleResult.data.modelo}`}
                />
                <Link
                  className="min-w-0 rounded-xl bg-mist/70 px-4 py-3 transition hover:bg-mist"
                  href={`/historial/${vehicleResult.data.id}`}
                >
                  <span className="block text-sm font-semibold text-ink">
                    {vehicleResult.data.marca} {vehicleResult.data.modelo}
                    {vehicleResult.data.anio
                      ? ` · ${vehicleResult.data.anio}`
                      : ""}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">
                    {formatPlateForDisplay(vehicleResult.data.placa, isPlateType(vehicleResult.data.tipo_placa) ? vehicleResult.data.tipo_placa : null)}
                    {vehicleResult.data.color
                      ? ` · ${vehicleResult.data.color}`
                      : ""}
                  </span>
                </Link>
              </div>
              {(vehicleResult.data.propietario_nombre || vehicleResult.data.propietario_email) && (
                <p className="mt-3 flex items-center gap-2 break-all text-xs text-muted">
                  <Mail aria-hidden="true" className="shrink-0" size={14} />
                  {[vehicleResult.data.propietario_nombre, vehicleResult.data.propietario_email].filter(Boolean).join(" · ")}
                </p>
              )}
              {vehicleResult.data.kilometraje !== null && (
                <p className="mt-3 flex items-center gap-2 text-xs text-muted">
                  <Gauge aria-hidden="true" size={14} />
                  {new Intl.NumberFormat("es-MX").format(
                    vehicleResult.data.kilometraje,
                  )}{" "}
                  km
                </p>
              )}
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                Servicio solicitado
              </h2>
              <p className="mt-3 text-sm font-semibold leading-6 text-ink">
                {orden.descripcion_trabajo}
              </p>
              <p className="mt-1 text-xs text-muted">
                {workTypeLabels[orden.tipo_servicio] ?? orden.tipo_servicio}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted">Fecha de ingreso</p>
                <p className="mt-1 flex items-center gap-2 text-sm text-ink">
                  <CalendarDays
                    aria-hidden="true"
                    className="text-muted"
                    size={15}
                  />
                  {formatDate(orden.fecha_ingreso)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">Entrega estimada</p>
                <p className="mt-1 text-sm text-ink">
                  {formatDate(orden.fecha_estimada_entrega)}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                Personal asignado
              </p>
              <div className="mt-2 space-y-1.5 text-sm text-ink">
                <p className="flex items-center gap-2">
                  <UserRound
                    aria-hidden="true"
                    className="text-muted"
                    size={15}
                  />
                  Mecánico:{" "}
                  {mechanic}
                </p>
                <p className="flex items-center gap-2">
                  <UserRound
                    aria-hidden="true"
                    className="text-muted"
                    size={15}
                  />
                  Recepcionista:{" "}
                  {receptionist}
                </p>
              </div>
            </div>

            {orden.observaciones && (
              <div className="md:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                  Observaciones de la orden
                </p>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink">
                  {orden.observaciones}
                </p>
              </div>
            )}

            {orden.motivo_cancelacion && (
              <div className="md:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                  Motivo de cancelación
                </p>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink">
                  {orden.motivo_cancelacion}
                </p>
              </div>
            )}

            {orden.diagnostico && (
              <div className="md:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                  Diagnóstico técnico
                </p>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink">
                  {orden.diagnostico}
                </p>
              </div>
            )}
          </div>
        </section>

        {orden.archivada_en && (
          <p className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
            Esta orden está archivada y se conserva como parte del historial del vehículo.
          </p>
        )}

        <section className="mt-6 grid gap-5 lg:grid-cols-2">
          {orden.archivada_en ? (
            <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              <h2 className="text-sm font-semibold text-ink">Orden archivada</h2>
              <p className="mt-1 text-sm text-muted">
                Estado al archivar: {statusLabels[orden.estado] ?? orden.estado}
              </p>
            </section>
          ) : (
            <>
              <StatusControls
                currentStatus={orden.estado as WorkOrderStatus}
                initialDiagnosis={orden.diagnostico ?? ""}
                hasExitPhoto={hasExitPhoto}
                orderId={orden.id}
                role={currentProfile.rol}
              />
              <PhotoUpload orderId={orden.id} />
            </>
          )}
        </section>
        {(orden.estado === "LISTO" || orden.estado === "ENTREGADO" || (notificationsResult.data ?? []).length > 0) && (
          <section className="mt-5">
            <ClientNotifications
              canResend={!orden.archivada_en && orden.estado === "LISTO" && (currentProfile.rol === "admin" || currentProfile.rol === "recepcionista")}
              clientEmail={vehicleResult.data.propietario_email}
              notifications={(notificationsResult.data ?? []) as ClientNotification[]}
              orderId={orden.id}
              unavailable={Boolean(notificationsResult.error)}
            />
          </section>
        )}
        <section className="mt-5">
          <WorkItems
            initialItems={orden.trabajos_realizados ?? []}
            orderId={orden.id}
            readOnly={Boolean(orden.archivada_en)}
          />
        </section>
        <section className="mt-5">
          <PhotoGallery photos={fotosFirmadas} />
        </section>

        <section className="mt-8 rounded-2xl border border-line bg-white p-5 shadow-soft">
          <h2 className="text-sm font-semibold text-ink">Historial de estados</h2>
          {(orden.historial_estados ?? []).length === 0 ? (
            <p className="mt-3 text-sm text-muted">Aún no hay cambios registrados.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {[...(orden.historial_estados ?? [])]
                .sort((a, b) => b.creado_en.localeCompare(a.creado_en))
                .map((event) => (
                  <li className="flex gap-3 border-l-2 border-line pl-4" key={event.id}>
                    <div>
                      <p className="text-sm font-medium text-ink">
                        {event.estado_anterior ? `${statusLabels[event.estado_anterior] ?? event.estado_anterior} → ` : ""}
                        {statusLabels[event.estado_nuevo] ?? event.estado_nuevo}
                      </p>
                      {event.motivo && <p className="mt-1 text-sm text-muted">{event.motivo}</p>}
                      <time className="mt-1 block text-xs text-muted" dateTime={event.creado_en}>
                        {dateTimeFormatter.format(new Date(event.creado_en))}
                      </time>
                    </div>
                  </li>
                ))}
            </ol>
          )}
        </section>

        <section className="py-8 sm:py-10">
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
              Comunicación del equipo
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
              Notas internas
            </h2>
            <p className="mt-1 text-sm text-muted">
              Actualizaciones visibles para el personal del taller.
            </p>
          </div>
          <InternalNotes
            initialNotes={(notesResult.data ?? []).map((note) => ({
              ...note,
              autor_nombre: note.autor_id
                ? profileNames.get(note.autor_id) ?? "Personal del taller"
                : "Personal del taller",
            }))}
            orderId={orden.id}
            readOnly={Boolean(orden.archivada_en)}
          />
        </section>

        <footer className="flex items-center gap-2 border-t border-line py-5 text-xs text-muted">
          <FileClock aria-hidden="true" size={14} />
          Ingreso de la orden:{" "}
          {dateTimeFormatter.format(new Date(orden.fecha_ingreso))}
        </footer>
      </div>
    </main>
  );
}
