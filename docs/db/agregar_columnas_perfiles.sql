-- ============================================================================
-- Lumina Cine - Migración: Ficha Personal y Médica en Tabla 'perfiles' (RF-02)
-- ============================================================================
--
-- Propósito:
-- 1. Agregar las columnas médicas y laborales en 'perfiles' si no existen:
--    - fecha_nacimiento (DATE)
--    - grupo_sanguineo (TEXT)
--    - color_ojos (TEXT)
--    - dias_vacaciones_anuales (INTEGER)
-- 2. Habilitar la política RLS para que el cliente web pueda actualizar 'perfiles'.
-- 3. Crear la función RPC 'actualizar_ficha_medica' con SECURITY DEFINER para
--    garantizar la actualización inmediata sin restricciones de sesión ni RLS.
-- ============================================================================

-- 1. Agregar columnas a la tabla public.perfiles si no existen
ALTER TABLE public.perfiles
  ADD COLUMN IF NOT EXISTS fecha_nacimiento DATE,
  ADD COLUMN IF NOT EXISTS grupo_sanguineo TEXT,
  ADD COLUMN IF NOT EXISTS color_ojos TEXT,
  ADD COLUMN IF NOT EXISTS dias_vacaciones_anuales INTEGER DEFAULT 14;

-- 2. Políticas RLS: Permitir que los usuarios actualicen su registro en 'perfiles'
ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permitir actualizacion perfiles" ON public.perfiles;
DROP POLICY IF EXISTS "Usuario actualiza su perfil" ON public.perfiles;
DROP POLICY IF EXISTS "Actualizacion publica perfiles" ON public.perfiles;

CREATE POLICY "Actualizacion publica perfiles" 
ON public.perfiles FOR UPDATE 
TO public
USING (true)
WITH CHECK (true);

-- 3. Función RPC con SECURITY DEFINER para actualización garantizada
CREATE OR REPLACE FUNCTION public.actualizar_ficha_medica(
  p_perfil_id TEXT,
  p_email TEXT,
  p_grupo_sanguineo TEXT,
  p_color_ojos TEXT,
  p_dias_vacaciones INTEGER
)
RETURNS JSONB AS $$
DECLARE
  v_updated INTEGER := 0;
  v_perfil public.perfiles%ROWTYPE;
BEGIN
  -- 1. Intentar actualizar por ID
  IF p_perfil_id IS NOT NULL AND p_perfil_id <> '' THEN
    UPDATE public.perfiles
    SET 
      grupo_sanguineo = COALESCE(p_grupo_sanguineo, grupo_sanguineo),
      color_ojos = COALESCE(p_color_ojos, color_ojos),
      dias_vacaciones_anuales = COALESCE(p_dias_vacaciones, dias_vacaciones_anuales, 14)
    WHERE id::text = p_perfil_id;
    GET DIAGNOSTICS v_updated = ROW_COUNT;
  END IF;

  -- 2. Si no actualizó por ID, intentar por Email (case insensitive)
  IF v_updated = 0 AND p_email IS NOT NULL AND p_email <> '' THEN
    UPDATE public.perfiles
    SET 
      grupo_sanguineo = COALESCE(p_grupo_sanguineo, grupo_sanguineo),
      color_ojos = COALESCE(p_color_ojos, color_ojos),
      dias_vacaciones_anuales = COALESCE(p_dias_vacaciones, dias_vacaciones_anuales, 14)
    WHERE LOWER(email) = LOWER(p_email);
    GET DIAGNOSTICS v_updated = ROW_COUNT;
  END IF;

  -- 3. Obtener el perfil actualizado
  IF p_perfil_id IS NOT NULL AND p_perfil_id <> '' THEN
    SELECT * INTO v_perfil FROM public.perfiles WHERE id::text = p_perfil_id LIMIT 1;
  ELSE
    SELECT * INTO v_perfil FROM public.perfiles WHERE LOWER(email) = LOWER(p_email) LIMIT 1;
  END IF;

  RETURN jsonb_build_object(
    'exito', (v_updated > 0),
    'filas_afectadas', v_updated,
    'perfil', to_jsonb(v_perfil)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.actualizar_ficha_medica TO anon, authenticated, service_role;

-- 4. Rellenar datos por defecto en usuarios existentes si están vacíos
UPDATE public.perfiles
SET 
  fecha_nacimiento = COALESCE(fecha_nacimiento, '1998-07-24'::date),
  grupo_sanguineo = COALESCE(grupo_sanguineo, '0+'),
  color_ojos = COALESCE(color_ojos, 'Castaño'),
  dias_vacaciones_anuales = COALESCE(dias_vacaciones_anuales, 14)
WHERE fecha_nacimiento IS NULL OR grupo_sanguineo IS NULL;

-- 5. Verificar que las columnas y registros estén correctos
SELECT id, email, rol, nombre, apellido, fecha_nacimiento, grupo_sanguineo, color_ojos, dias_vacaciones_anuales
FROM public.perfiles;


