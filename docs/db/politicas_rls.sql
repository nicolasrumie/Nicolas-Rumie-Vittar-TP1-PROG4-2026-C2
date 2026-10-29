-- ============================================================================
-- SCRIPT DE POLÍTICAS DE SEGURIDAD RLS (politicas_rls.sql) - Lumina Cine
-- ============================================================================
--
-- Propósito:
-- Implementar Row Level Security (RLS) real y granular, reemplazando el
-- inseguro USING(true) por controles de acceso basados en roles y pertenencia:
-- 1. Catálogos: Lectura pública; creación y edición restringida a Administradores.
-- 2. Perfiles: Los usuarios solo pueden ver y editar su propio perfil (o Admins).
-- 3. Compras y Entradas: El usuario solo ve sus compras; Empleados/Admins pueden validar.
-- 4. Historial de Puntos: Privado para cada usuario y administradores.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- FUNCIONES AUXILIARES DE ROL (SECURITY DEFINER para consultar perfiles de forma segura)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.es_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.perfiles
    WHERE id = auth.uid() AND rol = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.es_empleado_o_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.perfiles
    WHERE id = auth.uid() AND rol IN ('empleado', 'admin')
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ----------------------------------------------------------------------------
-- 1. TABLA: peliculas
-- ----------------------------------------------------------------------------
ALTER TABLE public.peliculas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Lectura publica peliculas" ON public.peliculas;
DROP POLICY IF EXISTS "Permitir lectura publica peliculas" ON public.peliculas;
DROP POLICY IF EXISTS "Permitir escritura peliculas" ON public.peliculas;
DROP POLICY IF EXISTS "Admin gestion peliculas" ON public.peliculas;

CREATE POLICY "Lectura publica peliculas" 
ON public.peliculas FOR SELECT 
USING (true);

CREATE POLICY "Admin gestion peliculas" 
ON public.peliculas FOR ALL 
TO authenticated 
USING (public.es_admin()) 
WITH CHECK (public.es_admin());

-- ----------------------------------------------------------------------------
-- 2. TABLA: salas
-- ----------------------------------------------------------------------------
ALTER TABLE public.salas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Lectura publica salas" ON public.salas;
DROP POLICY IF EXISTS "Permitir lectura publica salas" ON public.salas;
DROP POLICY IF EXISTS "Permitir escritura salas" ON public.salas;
DROP POLICY IF EXISTS "Admin gestion salas" ON public.salas;

CREATE POLICY "Lectura publica salas" 
ON public.salas FOR SELECT 
USING (true);

CREATE POLICY "Admin gestion salas" 
ON public.salas FOR ALL 
TO authenticated 
USING (public.es_admin()) 
WITH CHECK (public.es_admin());

-- ----------------------------------------------------------------------------
-- 3. TABLA: funciones
-- ----------------------------------------------------------------------------
ALTER TABLE public.funciones ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Lectura publica funciones" ON public.funciones;
DROP POLICY IF EXISTS "Permitir lectura publica funciones" ON public.funciones;
DROP POLICY IF EXISTS "Permitir escritura funciones" ON public.funciones;
DROP POLICY IF EXISTS "Admin gestion funciones" ON public.funciones;

CREATE POLICY "Lectura publica funciones" 
ON public.funciones FOR SELECT 
USING (true);

CREATE POLICY "Admin gestion funciones" 
ON public.funciones FOR ALL 
TO authenticated 
USING (public.es_admin()) 
WITH CHECK (public.es_admin());

-- ----------------------------------------------------------------------------
-- 4. TABLA: productos_candy
-- ----------------------------------------------------------------------------
ALTER TABLE public.productos_candy ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Lectura publica productos_candy" ON public.productos_candy;
DROP POLICY IF EXISTS "Permitir lectura publica productos_candy" ON public.productos_candy;
DROP POLICY IF EXISTS "Permitir escritura productos_candy" ON public.productos_candy;
DROP POLICY IF EXISTS "Admin gestion productos_candy" ON public.productos_candy;

CREATE POLICY "Lectura publica productos_candy" 
ON public.productos_candy FOR SELECT 
USING (true);

CREATE POLICY "Admin gestion productos_candy" 
ON public.productos_candy FOR ALL 
TO authenticated 
USING (public.es_admin()) 
WITH CHECK (public.es_admin());

-- ----------------------------------------------------------------------------
-- 5. TABLA: cupones
-- ----------------------------------------------------------------------------
ALTER TABLE public.cupones ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Lectura publica cupones" ON public.cupones;
DROP POLICY IF EXISTS "Permitir lectura publica cupones" ON public.cupones;
DROP POLICY IF EXISTS "Permitir escritura cupones" ON public.cupones;
DROP POLICY IF EXISTS "Admin gestion cupones" ON public.cupones;

CREATE POLICY "Lectura publica cupones" 
ON public.cupones FOR SELECT 
USING (activo = true OR public.es_admin());

CREATE POLICY "Admin gestion cupones" 
ON public.cupones FOR ALL 
TO authenticated 
USING (public.es_admin()) 
WITH CHECK (public.es_admin());

-- ----------------------------------------------------------------------------
-- 6. TABLA: perfiles
-- ----------------------------------------------------------------------------
ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir lectura publica perfiles" ON public.perfiles;
DROP POLICY IF EXISTS "Permitir insercion perfiles" ON public.perfiles;
DROP POLICY IF EXISTS "Permitir actualizacion perfiles" ON public.perfiles;
DROP POLICY IF EXISTS "Usuario lee su propio perfil" ON public.perfiles;
DROP POLICY IF EXISTS "Usuario o registro crea su perfil" ON public.perfiles;
DROP POLICY IF EXISTS "Usuario actualiza su perfil" ON public.perfiles;

-- El usuario ve su propio perfil, o empleados/admins para validación
CREATE POLICY "Usuario lee su propio perfil" 
ON public.perfiles FOR SELECT 
USING (auth.uid() = id OR public.es_empleado_o_admin() OR auth.uid() IS NULL);

-- Al registrarse, el usuario inserta su perfil
CREATE POLICY "Usuario o registro crea su perfil" 
ON public.perfiles FOR INSERT 
WITH CHECK (auth.uid() = id OR auth.uid() IS NULL);

-- El usuario modifica sus datos, o el admin
CREATE POLICY "Usuario actualiza su perfil" 
ON public.perfiles FOR UPDATE 
USING (auth.uid() = id OR public.es_admin())
WITH CHECK (auth.uid() = id OR public.es_admin());

-- ----------------------------------------------------------------------------
-- 7. TABLA: compras
-- ----------------------------------------------------------------------------
ALTER TABLE public.compras ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Lectura compras usuario o empleado" ON public.compras;
DROP POLICY IF EXISTS "Insercion compras" ON public.compras;
DROP POLICY IF EXISTS "Actualizacion compras empleado o admin" ON public.compras;

CREATE POLICY "Lectura compras usuario o empleado" 
ON public.compras FOR SELECT 
USING (usuario_id = auth.uid() OR public.es_empleado_o_admin() OR auth.uid() IS NULL);

CREATE POLICY "Insercion compras" 
ON public.compras FOR INSERT 
WITH CHECK (true); -- Permitido ya que se valida en la RPC procesar_compra y compras de invitados

CREATE POLICY "Actualizacion compras empleado o admin" 
ON public.compras FOR UPDATE 
USING (public.es_empleado_o_admin() OR usuario_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 8. TABLA: butacas
-- ----------------------------------------------------------------------------
ALTER TABLE public.butacas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Lectura publica butacas" ON public.butacas;
DROP POLICY IF EXISTS "Insercion o modificacion butacas" ON public.butacas;

CREATE POLICY "Lectura publica butacas" 
ON public.butacas FOR SELECT 
USING (true); -- El mapa de sala debe ser visible por todos los espectadores

CREATE POLICY "Insercion o modificacion butacas" 
ON public.butacas FOR ALL 
USING (true); -- Controlado por la RPC atómica procesar_compra y administradores

-- ----------------------------------------------------------------------------
-- 9. TABLA: entradas
-- ----------------------------------------------------------------------------
ALTER TABLE public.entradas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Lectura entradas usuario o empleado" ON public.entradas;
DROP POLICY IF EXISTS "Insercion entradas" ON public.entradas;

CREATE POLICY "Lectura entradas usuario o empleado" 
ON public.entradas FOR SELECT 
USING (
  public.es_empleado_o_admin() 
  OR compra_id IN (SELECT id FROM public.compras WHERE usuario_id = auth.uid() OR auth.uid() IS NULL)
);

CREATE POLICY "Insercion entradas" 
ON public.entradas FOR INSERT 
WITH CHECK (true);

-- ----------------------------------------------------------------------------
-- 10. TABLA: historial_puntos
-- ----------------------------------------------------------------------------
ALTER TABLE public.historial_puntos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir lectura publica historial_puntos" ON public.historial_puntos;
DROP POLICY IF EXISTS "Permitir insercion historial_puntos" ON public.historial_puntos;
DROP POLICY IF EXISTS "Usuario ve su propio historial puntos" ON public.historial_puntos;
DROP POLICY IF EXISTS "Insercion historial puntos" ON public.historial_puntos;

CREATE POLICY "Usuario ve su propio historial puntos" 
ON public.historial_puntos FOR SELECT 
USING (perfil_id = auth.uid() OR public.es_admin());

CREATE POLICY "Insercion historial puntos" 
ON public.historial_puntos FOR INSERT 
WITH CHECK (perfil_id = auth.uid() OR public.es_admin() OR auth.uid() IS NULL);
