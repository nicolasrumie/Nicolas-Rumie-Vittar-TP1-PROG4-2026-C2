-- ============================================================================
-- SCRIPT DE SEGURIDAD RLS: Blindaje de Roles y Auto-asignación (R2.5)
-- Cátedra: Programación IV - UTN FRA
-- ============================================================================

-- 1. FUNCIÓN DE SEGURIDAD: Verificar si el usuario autenticado es Administrador
CREATE OR REPLACE FUNCTION public.es_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.perfiles
        WHERE id = auth.uid()
          AND rol = 'admin'
    );
$$;

-- 2. BLINDAJE DE TABLA: roles_administrativos
-- Habilitar RLS obligatorio
ALTER TABLE public.roles_administrativos ENABLE ROW LEVEL SECURITY;

-- Limpiar políticas anteriores permisivas
DROP POLICY IF EXISTS "Permitir lectura y mutacion publica de roles_administrativos" ON public.roles_administrativos;
DROP POLICY IF EXISTS "Lectura publica roles_administrativos" ON public.roles_administrativos;
DROP POLICY IF EXISTS "Solo admin muta roles_administrativos" ON public.roles_administrativos;
DROP POLICY IF EXISTS "Lectura de roles administrativos para usuarios autenticados" ON public.roles_administrativos;
DROP POLICY IF EXISTS "Solo administradores pueden crear roles" ON public.roles_administrativos;
DROP POLICY IF EXISTS "Solo administradores pueden modificar roles" ON public.roles_administrativos;
DROP POLICY IF EXISTS "Solo administradores pueden eliminar roles" ON public.roles_administrativos;

-- LECTURA: Usuarios autenticados y anónimos pueden consultar los roles disponibles
CREATE POLICY "Lectura de roles administrativos para usuarios autenticados"
ON public.roles_administrativos
FOR SELECT
TO authenticated, anon
USING (true);

-- MUTACIÓN (INSERT): Únicamente Administradores legítimos
CREATE POLICY "Solo administradores pueden crear roles"
ON public.roles_administrativos
FOR INSERT
TO authenticated
WITH CHECK (public.es_admin());

-- MUTACIÓN (UPDATE): Únicamente Administradores legítimos
CREATE POLICY "Solo administradores pueden modificar roles"
ON public.roles_administrativos
FOR UPDATE
TO authenticated
USING (public.es_admin())
WITH CHECK (public.es_admin());

-- MUTACIÓN (DELETE): Únicamente Administradores legítimos
CREATE POLICY "Solo administradores pueden eliminar roles"
ON public.roles_administrativos
FOR DELETE
TO authenticated
USING (public.es_admin());


-- 3. BLINDAJE DE TABLA: perfiles (Impedir Auto-asignación de Roles R2.5)
ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;

-- Limpiar políticas permisivas previas
DROP POLICY IF EXISTS "Actualizacion publica perfiles" ON public.perfiles;
DROP POLICY IF EXISTS "Permitir actualizacion perfiles" ON public.perfiles;
DROP POLICY IF EXISTS "Usuario actualiza su perfil" ON public.perfiles;

-- LECTURA: Todos pueden consultar perfiles públicos necesarios para la cartelera y administración
DROP POLICY IF EXISTS "Lectura publica de perfiles" ON public.perfiles;
CREATE POLICY "Lectura publica de perfiles"
ON public.perfiles
FOR SELECT
TO authenticated, anon
USING (true);

-- INSERCIÓN: Al registrarse crea su propio perfil con rol cliente por defecto
DROP POLICY IF EXISTS "Usuario inserta su propio perfil" ON public.perfiles;
CREATE POLICY "Usuario inserta su propio perfil"
ON public.perfiles
FOR INSERT
TO authenticated, anon
WITH CHECK (
    (auth.uid() = id OR auth.uid() IS NULL)
    AND (rol = 'cliente' OR rol IS NULL OR public.es_admin())
);

-- ACTUALIZACIÓN: Un usuario puede actualizar sus datos o el admin puede actualizar cualquiera
CREATE POLICY "Usuario o admin actualiza perfil"
ON public.perfiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id OR public.es_admin())
WITH CHECK (auth.uid() = id OR public.es_admin());


-- 4. TRIGGER DE INTEGRIDAD CRÍTICA (R2.5): Bloquear terminantemente la auto-asignación de roles
-- Si un usuario intenta modificar 'rol' o 'rol_admin_id' y NO es Administrador, PostgreSQL aborta
CREATE OR REPLACE FUNCTION public.proteger_autoasignacion_roles()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Verificar si se intentó alterar el rol base o el rol administrativo sectorial
    IF (NEW.rol IS DISTINCT FROM OLD.rol OR NEW.rol_admin_id IS DISTINCT FROM OLD.rol_admin_id) THEN
        -- Si quien ejecuta no es Administrador verificado en la base de datos, abortar con error de seguridad
        IF NOT public.es_admin() THEN
            RAISE EXCEPTION 'ACCESO DENEGADO (R2.5): Solo los usuarios con rol de administrador pueden modificar privilegios o asignar roles.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_proteger_autoasignacion_roles ON public.perfiles;
CREATE TRIGGER trg_proteger_autoasignacion_roles
BEFORE UPDATE ON public.perfiles
FOR EACH ROW
EXECUTE FUNCTION public.proteger_autoasignacion_roles();
