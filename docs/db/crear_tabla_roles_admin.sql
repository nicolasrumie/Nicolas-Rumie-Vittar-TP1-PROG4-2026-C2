-- ============================================================================
-- SCRIPT DDL: roles_administrativos & perfiles.rol_admin_id (RF-19 / RN-19)
-- ============================================================================

-- 1. TABLA: roles_administrativos
CREATE TABLE IF NOT EXISTS public.roles_administrativos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre TEXT NOT NULL UNIQUE,
    descripcion TEXT,
    permisos JSONB NOT NULL DEFAULT '[]'::jsonb,
    activo BOOLEAN DEFAULT true,
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- RLS seguro para roles_administrativos (R2.5)
ALTER TABLE public.roles_administrativos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir lectura y mutacion publica de roles_administrativos" ON public.roles_administrativos;
DROP POLICY IF EXISTS "Lectura de roles administrativos para usuarios autenticados" ON public.roles_administrativos;
DROP POLICY IF EXISTS "Solo administradores pueden crear roles" ON public.roles_administrativos;
DROP POLICY IF EXISTS "Solo administradores pueden modificar roles" ON public.roles_administrativos;
DROP POLICY IF EXISTS "Solo administradores pueden eliminar roles" ON public.roles_administrativos;

CREATE POLICY "Lectura de roles administrativos para usuarios autenticados"
ON public.roles_administrativos FOR SELECT TO authenticated, anon USING (true);

CREATE POLICY "Solo administradores pueden crear roles"
ON public.roles_administrativos FOR INSERT TO authenticated WITH CHECK (public.es_admin());

CREATE POLICY "Solo administradores pueden modificar roles"
ON public.roles_administrativos FOR UPDATE TO authenticated USING (public.es_admin()) WITH CHECK (public.es_admin());

CREATE POLICY "Solo administradores pueden eliminar roles"
ON public.roles_administrativos FOR DELETE TO authenticated USING (public.es_admin());

-- 2. COLUMNA EN PERFILES PARA ASIGNACIÓN DIRECTA (RN-19.2)
ALTER TABLE public.perfiles
ADD COLUMN IF NOT EXISTS rol_admin_id UUID REFERENCES public.roles_administrativos (id) ON DELETE SET NULL;

-- 3. SEMILLAS INICIALES DE ROLES DEL SISTEMA
INSERT INTO public.roles_administrativos (nombre, descripcion, permisos, activo)
VALUES 
(
    'Superadministrador',
    'Acceso total irrestricto a todos los módulos y configuración del sistema.',
    '["modulo_peliculas", "modulo_candy", "modulo_funciones", "modulo_reportes", "modulo_propuestas", "modulo_roles"]'::jsonb,
    true
),
(
    'Gerente de Operaciones',
    'Control operativo de cartelera, salas, confitería y reportes estadísticos.',
    '["modulo_peliculas", "modulo_candy", "modulo_funciones", "modulo_reportes"]'::jsonb,
    true
),
(
    'Encargado de Confitería',
    'Gestión exclusiva de productos, precios y combos del Candy Bar.',
    '["modulo_candy"]'::jsonb,
    true
),
(
    'Programador de Salas',
    'Programación de funciones de cine respetando los 30 min de limpieza.',
    '["modulo_funciones", "modulo_peliculas"]'::jsonb,
    true
),
(
    'Curador de Contenidos',
    'Revisión y dictamen de propuestas de películas enviadas por los clientes.',
    '["modulo_propuestas", "modulo_peliculas"]'::jsonb,
    true
),
(
    'Auditor Financiero',
    'Acceso de solo lectura a métricas de facturación, taquilla y ocupación.',
    '["modulo_reportes"]'::jsonb,
    true
)
ON CONFLICT (nombre) DO UPDATE
SET permisos = EXCLUDED.permisos,
    descripcion = EXCLUDED.descripcion;
