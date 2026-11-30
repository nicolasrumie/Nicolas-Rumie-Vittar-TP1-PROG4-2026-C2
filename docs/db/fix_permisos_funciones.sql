-- ============================================================================
-- SCRIPT SQL: HABILITAR ESCRITURA EN TABLA 'funciones' (Lumina Cine)
-- ============================================================================
-- Propósito:
-- Desactivar Row-Level Security (RLS) en la tabla 'public.funciones' para permitir
-- que el panel de administración (/admin) pueda insertar, actualizar y eliminar
-- funciones directamente en la base de datos de Supabase sin bloqueos de permisos.
-- ============================================================================

ALTER TABLE public.funciones DISABLE ROW LEVEL SECURITY;

