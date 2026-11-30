-- ============================================================================
-- SCRIPT DE CORRECCIÓN RLS: historial_puntos y compras (fix_permisos_historial_puntos.sql)
-- Lumina Cine — Programación IV (UTN FRA)
-- ============================================================================
-- Propósito:
-- Permitir que las operaciones de inserción y lectura en 'historial_puntos'
-- y la actualización de estado en 'compras' se sincronicen directamente en la
-- base de datos Supabase PostgreSQL sin bloqueos de Row-Level Security (RLS 401).
-- ============================================================================

-- 1. Políticas permisivas para historial_puntos
ALTER TABLE public.historial_puntos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permitir lectura historial_puntos" ON public.historial_puntos;
DROP POLICY IF EXISTS "Permitir insercion historial_puntos" ON public.historial_puntos;
DROP POLICY IF EXISTS "Usuario ve su propio historial puntos" ON public.historial_puntos;
DROP POLICY IF EXISTS "Insercion historial puntos" ON public.historial_puntos;
DROP POLICY IF EXISTS "Permitir lectura publica historial_puntos" ON public.historial_puntos;

CREATE POLICY "Permitir lectura historial_puntos"
ON public.historial_puntos FOR SELECT
USING (true);

CREATE POLICY "Permitir insercion historial_puntos"
ON public.historial_puntos FOR INSERT
WITH CHECK (true);

-- 2. Políticas para actualización de estado de compras
ALTER TABLE public.compras ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Actualizacion compras empleado o admin" ON public.compras;
DROP POLICY IF EXISTS "Permitir actualizar compras" ON public.compras;

CREATE POLICY "Permitir actualizar compras"
ON public.compras FOR UPDATE
USING (true)
WITH CHECK (true);

