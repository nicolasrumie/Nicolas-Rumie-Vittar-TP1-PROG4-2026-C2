-- ============================================================================
-- SCRIPT SQL: AGREGAR COLUMNA 'pesos' A 'historial_puntos'
-- Lumina Cine — Programación IV (UTN FRA)
-- ============================================================================
-- Propósito:
-- 1. Agregar la columna 'pesos' en la tabla 'public.historial_puntos' para 
--    discriminar explícitamente movimientos de puntos vs movimientos de dinero.
-- 2. Cuando se devuelve/cancela una entrada: puntos = 0 y pesos = monto reintegrado.
-- 3. Cuando se debitan puntos por cancelación: puntos = X y pesos = 0.
-- 4. Desactivar RLS para que el cliente web pueda consultar e insertar libremente.
-- ============================================================================

-- 1. AGREGAR COLUMNA 'pesos' (si no existe aún)
ALTER TABLE public.historial_puntos 
ADD COLUMN IF NOT EXISTS pesos NUMERIC(10, 2) DEFAULT 0;

-- 2. MIGRAR REGISTROS HISTÓRICOS EXISTENTES EN LA DB
-- A) Reintegros: poner puntos en 0 y asignar el importe en pesos
UPDATE public.historial_puntos
SET pesos = puntos, puntos = 0
WHERE (concepto ILIKE '%reintegro%' OR concepto ILIKE '%recarga%') AND puntos > 0;

-- B) Reintegros antiguos que tenían puntos = 0 pero tenían el importe en el texto ($XXXX ARS)
UPDATE public.historial_puntos
SET pesos = (SUBSTRING(concepto FROM '\$([0-9]+)')::NUMERIC)
WHERE concepto ~ '\$[0-9]+' AND (pesos IS NULL OR pesos = 0);

-- C) Compras normales: reflejar el valor monetario en pesos
UPDATE public.historial_puntos
SET pesos = puntos
WHERE concepto ILIKE '%compra%' AND NOT (concepto ILIKE '%reintegro%') AND NOT (concepto ILIKE '%cancelación%') AND (pesos IS NULL OR pesos = 0);

-- 3. PERMISOS Y DESACTIVACIÓN DE RLS PARA EVITAR BLOQUEOS
ALTER TABLE public.historial_puntos DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.compras DISABLE ROW LEVEL SECURITY;

-- 4. VERIFICACIÓN DE RESULTADOS
SELECT id, perfil_id, tipo, puntos, pesos, concepto, creado_en 
FROM public.historial_puntos 
ORDER BY creado_en DESC 
LIMIT 20;

