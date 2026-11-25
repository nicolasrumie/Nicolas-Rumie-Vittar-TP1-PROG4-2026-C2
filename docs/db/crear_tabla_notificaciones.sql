-- ============================================================================
-- Migración DDL: Tabla de Notificaciones al Usuario (RF-12 / RNF-09)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.notificaciones_usuario (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL CHECK (tipo IN ('recordatorio_24h', 'recordatorio_2h', 'ingreso_sala', 'cancelacion_cine', 'espera_turno')),
    titulo TEXT NOT NULL,
    mensaje TEXT NOT NULL,
    leida BOOLEAN NOT NULL DEFAULT false,
    enlace TEXT,
    datos_adicionales JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Índices para búsqueda veloz
CREATE INDEX IF NOT EXISTS idx_notif_usuario ON public.notificaciones_usuario(usuario_id);
CREATE INDEX IF NOT EXISTS idx_notif_leida ON public.notificaciones_usuario(leida);
CREATE INDEX IF NOT EXISTS idx_notif_created_at ON public.notificaciones_usuario(created_at DESC);

-- RLS (Row Level Security)
ALTER TABLE public.notificaciones_usuario ENABLE ROW LEVEL SECURITY;

-- Políticas de Seguridad RLS
-- 1. Los usuarios pueden consultar sus propias notificaciones
DROP POLICY IF EXISTS "Usuarios ven sus notificaciones" ON public.notificaciones_usuario;
CREATE POLICY "Usuarios ven sus notificaciones" 
ON public.notificaciones_usuario FOR SELECT 
TO authenticated 
USING (auth.uid() = usuario_id);

-- 2. Los usuarios o el sistema pueden insertar notificaciones
DROP POLICY IF EXISTS "Insercion de notificaciones" ON public.notificaciones_usuario;
CREATE POLICY "Insercion de notificaciones" 
ON public.notificaciones_usuario FOR INSERT 
TO authenticated 
WITH CHECK (true);

-- 3. Los usuarios pueden actualizar el estado de lectura de sus notificaciones
DROP POLICY IF EXISTS "Usuarios actualizan sus notificaciones" ON public.notificaciones_usuario;
CREATE POLICY "Usuarios actualizan sus notificaciones" 
ON public.notificaciones_usuario FOR UPDATE 
TO authenticated 
USING (auth.uid() = usuario_id);

-- 4. Los usuarios pueden eliminar sus notificaciones
DROP POLICY IF EXISTS "Usuarios eliminan sus notificaciones" ON public.notificaciones_usuario;
CREATE POLICY "Usuarios eliminan sus notificaciones" 
ON public.notificaciones_usuario FOR DELETE 
TO authenticated 
USING (auth.uid() = usuario_id);
