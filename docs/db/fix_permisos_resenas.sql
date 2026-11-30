-- ============================================================================
-- SCRIPT DE CORRECCIÓN RLS PARA RESEÑAS (fix_permisos_resenas.sql)
-- Lumina Cine — Programación IV (UTN FRA)
-- ============================================================================
-- Ejecutar en el SQL Editor de Supabase para que las políticas RLS permitan
-- insertar y actualizar reseñas sin colisionar con sesiones demo o auth.uid().
-- ============================================================================

-- 1. Asegurar la tabla resenas y su restricción única
CREATE TABLE IF NOT EXISTS public.resenas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pelicula_id UUID NOT NULL REFERENCES public.peliculas(id) ON DELETE CASCADE,
    perfil_id UUID NOT NULL REFERENCES public.perfiles(id) ON DELETE CASCADE,
    calificacion INTEGER NOT NULL CHECK (calificacion >= 1 AND calificacion <= 5),
    comentario TEXT NOT NULL,
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_resena_pelicula_usuario UNIQUE (pelicula_id, perfil_id)
);

ALTER TABLE public.resenas ENABLE ROW LEVEL SECURITY;

-- 2. Eliminar políticas restrictivas previas
DROP POLICY IF EXISTS "Permitir lectura publica de resenas" ON public.resenas;
DROP POLICY IF EXISTS "Permitir crear resenas a usuarios autenticados" ON public.resenas;
DROP POLICY IF EXISTS "Permitir crear resenas" ON public.resenas;
DROP POLICY IF EXISTS "Permitir actualizar resenas propias" ON public.resenas;
DROP POLICY IF EXISTS "Permitir actualizar resenas" ON public.resenas;
DROP POLICY IF EXISTS "Permitir eliminar resenas propias o por admin" ON public.resenas;
DROP POLICY IF EXISTS "Permitir eliminar resenas" ON public.resenas;

-- 3. Crear políticas permisivas válidas para la aplicación
CREATE POLICY "Permitir lectura publica de resenas"
ON public.resenas FOR SELECT
USING (true);

CREATE POLICY "Permitir crear resenas"
ON public.resenas FOR INSERT
WITH CHECK (true);

CREATE POLICY "Permitir actualizar resenas"
ON public.resenas FOR UPDATE
USING (true)
WITH CHECK (true);

CREATE POLICY "Permitir eliminar resenas"
ON public.resenas FOR DELETE
USING (true);

-- 4. Limpiar cualquier reseña semilla de prueba previa
DELETE FROM public.resenas 
WHERE comentario LIKE '%calidad audiovisual%' 
   OR comentario LIKE '%obra de arte absoluta%'
   OR id::text LIKE 'semilla-%';

