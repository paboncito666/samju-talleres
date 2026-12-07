-- Placas colombianas validadas y correo obligatorio del cliente.
--
-- * Agrega vehiculos.tipo_placa y vehiculos.propietario_email.
-- * Normaliza las placas existentes (mayúsculas, sin espacios ni guiones)
--   cuando no genera un duplicado, e infiere su tipo si coincide con un
--   formato reconocido.
-- * Un trigger valida el formato de la placa según su tipo y exige el correo
--   del cliente en cada vehículo nuevo. Los registros anteriores que no
--   cumplan el formato se conservan; la validación se aplica cuando se
--   modifica su placa, su tipo de placa o su correo.

BEGIN;

ALTER TABLE public.vehiculos
  ADD COLUMN IF NOT EXISTS tipo_placa text,
  ADD COLUMN IF NOT EXISTS propietario_email text;

ALTER TABLE public.vehiculos
  DROP CONSTRAINT IF EXISTS vehiculos_tipo_placa_check;
ALTER TABLE public.vehiculos
  ADD CONSTRAINT vehiculos_tipo_placa_check CHECK (
    tipo_placa IS NULL OR tipo_placa IN (
      'automovil', 'motocicleta', 'motocicleta_anterior', 'motocarro',
      'remolque', 'diplomatica', 'maquinaria'
    )
  );

COMMENT ON COLUMN public.vehiculos.tipo_placa IS
  'Formato de placa: automovil (ABC123), motocicleta (ABC12D), motocicleta_anterior (ABC12), motocarro (123ABC), remolque (R12345/S12345), diplomatica (CD1234), maquinaria (MA123456). NULL en registros anteriores sin verificar.';
COMMENT ON COLUMN public.vehiculos.propietario_email IS
  'Correo del cliente para avisarle que su vehículo está listo para entrega. Obligatorio en vehículos nuevos.';

CREATE OR REPLACE FUNCTION public.normalize_vehicle_plate(p_plate text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT upper(regexp_replace(coalesce(p_plate, ''), '[[:space:].\-_]', '', 'g'))
$$;

CREATE OR REPLACE FUNCTION public.plate_matches_type(p_plate text, p_type text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE p_type
    WHEN 'automovil' THEN p_plate ~ '^[A-Z]{3}[0-9]{3}$'
    WHEN 'motocicleta' THEN p_plate ~ '^[A-Z]{3}[0-9]{2}[A-Z]$'
    WHEN 'motocicleta_anterior' THEN p_plate ~ '^[A-Z]{3}[0-9]{2}$'
    WHEN 'motocarro' THEN p_plate ~ '^[0-9]{3}[A-Z]{3}$'
    WHEN 'remolque' THEN p_plate ~ '^[RS][0-9]{5}$'
    WHEN 'diplomatica' THEN p_plate ~ '^[CDMOA][A-Z][0-9]{4}$'
    WHEN 'maquinaria' THEN p_plate ~ '^M[AIC][0-9]{6}$'
    ELSE false
  END
$$;

-- Normaliza las placas existentes cuando la versión normalizada no choca con
-- otra placa registrada.
UPDATE public.vehiculos AS v
SET placa = public.normalize_vehicle_plate(v.placa)
WHERE v.placa <> public.normalize_vehicle_plate(v.placa)
  AND NOT EXISTS (
    SELECT 1
    FROM public.vehiculos AS other
    WHERE other.id <> v.id
      AND public.normalize_vehicle_plate(other.placa) = public.normalize_vehicle_plate(v.placa)
  );

-- Infiere el tipo de los formatos estándar en los registros existentes.
UPDATE public.vehiculos
SET tipo_placa = CASE
  WHEN placa ~ '^[A-Z]{3}[0-9]{3}$' THEN 'automovil'
  WHEN placa ~ '^[A-Z]{3}[0-9]{2}[A-Z]$' THEN 'motocicleta'
  WHEN placa ~ '^[A-Z]{3}[0-9]{2}$' THEN 'motocicleta_anterior'
  WHEN placa ~ '^[0-9]{3}[A-Z]{3}$' THEN 'motocarro'
  ELSE NULL
END
WHERE tipo_placa IS NULL;

CREATE OR REPLACE FUNCTION public.validate_vehicle_registration()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT'
    OR NEW.placa IS DISTINCT FROM OLD.placa
    OR NEW.tipo_placa IS DISTINCT FROM OLD.tipo_placa THEN
    NEW.placa := public.normalize_vehicle_plate(NEW.placa);
    IF NEW.tipo_placa IS NULL THEN
      RAISE EXCEPTION 'Selecciona el tipo de placa del vehículo.'
        USING ERRCODE = '23514';
    END IF;
    IF NOT public.plate_matches_type(NEW.placa, NEW.tipo_placa) THEN
      RAISE EXCEPTION 'La placa no tiene un formato válido para el tipo seleccionado.'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  IF TG_OP = 'INSERT'
    OR NEW.propietario_email IS DISTINCT FROM OLD.propietario_email THEN
    NEW.propietario_email := lower(trim(NEW.propietario_email));
    IF NULLIF(NEW.propietario_email, '') IS NULL THEN
      RAISE EXCEPTION 'El correo electrónico del cliente es obligatorio.'
        USING ERRCODE = '23514';
    END IF;
    IF NEW.propietario_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
      OR length(NEW.propietario_email) > 254 THEN
      RAISE EXCEPTION 'El correo electrónico del cliente no es válido.'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS vehiculos_validate_registration ON public.vehiculos;
CREATE TRIGGER vehiculos_validate_registration
  BEFORE INSERT OR UPDATE OF placa, tipo_placa, propietario_email
  ON public.vehiculos
  FOR EACH ROW EXECUTE FUNCTION public.validate_vehicle_registration();

-- Informa las placas que quedaron sin un formato reconocido para corregirlas
-- desde la ficha del vehículo.
DO $$
DECLARE
  pending integer;
BEGIN
  SELECT count(*) INTO pending FROM public.vehiculos WHERE tipo_placa IS NULL;
  IF pending > 0 THEN
    RAISE NOTICE '% vehículo(s) conservan una placa sin formato reconocido. Corrígelos desde Vehículos → ficha → Editar datos.', pending;
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';

COMMIT;
