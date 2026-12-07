-- Inventario de repuestos del taller, agrupado por marca de vehículo.
-- Solo el rol admin puede consultarlo y modificarlo.

BEGIN;

CREATE TABLE IF NOT EXISTS public.marcas_vehiculo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL CHECK (length(trim(nombre)) BETWEEN 1 AND 60),
  creado_en timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_marcas_vehiculo_nombre_unico
  ON public.marcas_vehiculo (lower(trim(nombre)));

CREATE TABLE IF NOT EXISTS public.repuestos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  marca_id uuid REFERENCES public.marcas_vehiculo(id) ON DELETE RESTRICT,
  nombre text NOT NULL CHECK (length(trim(nombre)) BETWEEN 2 AND 120),
  referencia text CHECK (referencia IS NULL OR length(referencia) <= 60),
  cantidad integer NOT NULL DEFAULT 0 CHECK (cantidad >= 0),
  stock_minimo integer NOT NULL DEFAULT 0 CHECK (stock_minimo >= 0),
  costo_unitario numeric(12, 2) CHECK (costo_unitario IS NULL OR costo_unitario >= 0),
  actualizado_por uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  creado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_en timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.repuestos IS
  'Stock de repuestos. marca_id NULL significa repuesto universal o multimarca.';

CREATE INDEX IF NOT EXISTS idx_repuestos_marca_nombre
  ON public.repuestos (marca_id, nombre);

-- Función propia: algunos proyectos desplegados no tienen set_actualizado_en().
CREATE OR REPLACE FUNCTION public.repuestos_touch_actualizado_en()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.actualizado_en = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS repuestos_set_actualizado_en ON public.repuestos;
CREATE TRIGGER repuestos_set_actualizado_en
  BEFORE UPDATE ON public.repuestos
  FOR EACH ROW EXECUTE FUNCTION public.repuestos_touch_actualizado_en();

-- Ajuste atómico de existencias (+/-) que impide dejar el stock en negativo.
CREATE OR REPLACE FUNCTION public.adjust_spare_part_stock(p_repuesto_id uuid, p_delta integer)
RETURNS public.repuestos
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  updated public.repuestos;
BEGIN
  IF public.active_profile_role() IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Solo el administrador puede ajustar el inventario.'
      USING ERRCODE = '42501';
  END IF;

  UPDATE public.repuestos
  SET cantidad = cantidad + p_delta,
      actualizado_por = (SELECT auth.uid())
  WHERE id = p_repuesto_id
  RETURNING * INTO updated;

  IF updated.id IS NULL THEN
    RAISE EXCEPTION 'Repuesto no encontrado.' USING ERRCODE = 'P0002';
  END IF;
  RETURN updated;
EXCEPTION
  WHEN check_violation THEN
    RAISE EXCEPTION 'La cantidad disponible no puede quedar en negativo.'
      USING ERRCODE = '23514';
END;
$$;

REVOKE ALL ON FUNCTION public.adjust_spare_part_stock(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.adjust_spare_part_stock(uuid, integer) TO authenticated;

ALTER TABLE public.marcas_vehiculo ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repuestos ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.marcas_vehiculo, public.repuestos FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.marcas_vehiculo, public.repuestos TO authenticated;

DROP POLICY IF EXISTS "Admin gestiona marcas" ON public.marcas_vehiculo;
CREATE POLICY "Admin gestiona marcas"
  ON public.marcas_vehiculo
  FOR ALL
  TO authenticated
  USING (public.active_profile_role() = 'admin')
  WITH CHECK (public.active_profile_role() = 'admin');

DROP POLICY IF EXISTS "Admin gestiona repuestos" ON public.repuestos;
CREATE POLICY "Admin gestiona repuestos"
  ON public.repuestos
  FOR ALL
  TO authenticated
  USING (public.active_profile_role() = 'admin')
  WITH CHECK (public.active_profile_role() = 'admin');

NOTIFY pgrst, 'reload schema';

COMMIT;
