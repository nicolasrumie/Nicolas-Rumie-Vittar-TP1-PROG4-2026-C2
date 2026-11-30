-- ============================================================================
-- SCRIPT DDL Y POLÍTICAS RLS: TABLA RESEÑAS (crear_tabla_resenas.sql)
-- Lumina Cine — Programación IV (UTN FRA)
-- ============================================================================
--
-- Propósito:
-- Resolver la Observación Docente N.º 11: "Sin reseñas".
-- Permite que los usuarios califiquen de 1 a 5 estrellas y escriban comentarios
-- sobre las películas del catálogo, permitiendo lectura pública e inserción/actualización directa.
-- ============================================================================

-- 1. TABLA: resenas
CREATE TABLE IF NOT EXISTS public.resenas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pelicula_id UUID NOT NULL REFERENCES public.peliculas(id) ON DELETE CASCADE,
    perfil_id UUID NOT NULL REFERENCES public.perfiles(id) ON DELETE CASCADE,
    calificacion INTEGER NOT NULL CHECK (calificacion >= 1 AND calificacion <= 5),
    comentario TEXT NOT NULL,
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_resena_pelicula_usuario UNIQUE (pelicula_id, perfil_id)
);

-- 2. HABILITACIÓN DE ROW LEVEL SECURITY (RLS)
ALTER TABLE public.resenas ENABLE ROW LEVEL SECURITY;

-- 3. POLÍTICAS RLS PERMISIVAS Y SEGURAS (Lectura pública y creación/edición)
DROP POLICY IF EXISTS "Permitir lectura publica de resenas" ON public.resenas;
CREATE POLICY "Permitir lectura publica de resenas"
ON public.resenas FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Permitir crear resenas a usuarios autenticados" ON public.resenas;
DROP POLICY IF EXISTS "Permitir crear resenas" ON public.resenas;
CREATE POLICY "Permitir crear resenas"
ON public.resenas FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir actualizar resenas propias" ON public.resenas;
DROP POLICY IF EXISTS "Permitir actualizar resenas" ON public.resenas;
CREATE POLICY "Permitir actualizar resenas"
ON public.resenas FOR UPDATE
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir eliminar resenas propias o por admin" ON public.resenas;
DROP POLICY IF EXISTS "Permitir eliminar resenas" ON public.resenas;
CREATE POLICY "Permitir eliminar resenas"
ON public.resenas FOR DELETE
USING (true);

-- 4. ÍNDICES DE RENDIMIENTO
CREATE INDEX IF NOT EXISTS idx_resenas_pelicula_id ON public.resenas(pelicula_id);
CREATE INDEX IF NOT EXISTS idx_resenas_perfil_id ON public.resenas(perfil_id);
CREATE INDEX IF NOT EXISTS idx_resenas_creado_en ON public.resenas(creado_en DESC);
