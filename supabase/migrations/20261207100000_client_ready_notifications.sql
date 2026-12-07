-- Registro de los correos que avisan al cliente que su vehículo está listo
-- para entrega. El envío lo realiza la API de Next.js mediante SMTP; esta
-- tabla conserva el resultado de cada intento para consultarlo y reenviarlo.

BEGIN;

CREATE TABLE IF NOT EXISTS public.notificaciones_cliente (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  orden_id uuid NOT NULL REFERENCES public.ordenes_trabajo(id) ON DELETE CASCADE,
  tipo text NOT NULL DEFAULT 'listo_para_entrega'
    CHECK (tipo IN ('listo_para_entrega')),
  destinatario text,
  estado text NOT NULL CHECK (estado IN ('enviado', 'fallido', 'omitido')),
  detalle text CHECK (detalle IS NULL OR length(detalle) <= 500),
  enviado_por uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  creado_en timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.notificaciones_cliente IS
  'Intentos de aviso por correo al cliente. estado: enviado, fallido (error SMTP) u omitido (sin correo o SMTP sin configurar).';

CREATE INDEX IF NOT EXISTS idx_notificaciones_orden_fecha
  ON public.notificaciones_cliente (orden_id, creado_en DESC);

ALTER TABLE public.notificaciones_cliente ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.notificaciones_cliente FROM anon;
GRANT SELECT, INSERT ON public.notificaciones_cliente TO authenticated;

DROP POLICY IF EXISTS "Personal lee notificaciones" ON public.notificaciones_cliente;
CREATE POLICY "Personal lee notificaciones"
  ON public.notificaciones_cliente
  FOR SELECT
  TO authenticated
  USING (public.can_access_order(orden_id));

DROP POLICY IF EXISTS "Admin y recepcion registran notificaciones" ON public.notificaciones_cliente;
CREATE POLICY "Admin y recepcion registran notificaciones"
  ON public.notificaciones_cliente
  FOR INSERT
  TO authenticated
  WITH CHECK (
    enviado_por = (SELECT auth.uid())
    AND public.active_profile_role() IN ('admin', 'recepcionista')
    AND public.can_access_order(orden_id)
  );

NOTIFY pgrst, 'reload schema';

COMMIT;
