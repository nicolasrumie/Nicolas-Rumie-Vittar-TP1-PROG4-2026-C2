-- ============================================================================
-- Migración DDL: Tabla de Propuestas de Películas por la Comunidad (RF-18 / RN-18)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.propuestas_peliculas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    usuario_nombre TEXT NOT NULL,
    usuario_email TEXT NOT NULL,
    titulo TEXT NOT NULL,
    sinopsis TEXT NOT NULL,
    justificacion TEXT NOT NULL,
    estado TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')),
    motivo_rechazo TEXT,
    fecha_resolucion TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Índices para búsqueda veloz
CREATE INDEX IF NOT EXISTS idx_propuestas_usuario ON public.propuestas_peliculas(usuario_id);
CREATE INDEX IF NOT EXISTS idx_propuestas_estado ON public.propuestas_peliculas(estado);

-- RLS (Row Level Security)
ALTER TABLE public.propuestas_peliculas ENABLE ROW LEVEL SECURITY;

-- Políticas de Seguridad RLS
-- 1. Los usuarios pueden consultar sus propias propuestas
DROP POLICY IF EXISTS "Usuarios ven sus propias propuestas" ON public.propuestas_peliculas;
CREATE POLICY "Usuarios ven sus propias propuestas" 
ON public.propuestas_peliculas FOR SELECT 
TO authenticated 
USING (auth.uid() = usuario_id);

-- 2. Los usuarios pueden insertar propuestas para sí mismos
DROP POLICY IF EXISTS "Usuarios crean propuestas" ON public.propuestas_peliculas;
CREATE POLICY "Usuarios crean propuestas" 
ON public.propuestas_peliculas FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid() = usuario_id);

-- 3. Los administradores y empleados pueden ver todas las propuestas
DROP POLICY IF EXISTS "Personal admin ve todas las propuestas" ON public.propuestas_peliculas;
CREATE POLICY "Personal admin ve todas las propuestas" 
ON public.propuestas_peliculas FOR SELECT 
TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.perfiles p
    WHERE p.id = auth.uid() AND p.rol IN ('admin', 'empleado')
  )
);

-- 4. Los administradores pueden actualizar el estado de las propuestas
DROP POLICY IF EXISTS "Personal admin actualiza propuestas" ON public.propuestas_peliculas;
CREATE POLICY "Personal admin actualiza propuestas" 
ON public.propuestas_peliculas FOR UPDATE 
TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.perfiles p
    WHERE p.id = auth.uid() AND p.rol = 'admin'
  )
);
