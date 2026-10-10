-- ============================================================================
-- SCRIPT DE POLÍTICAS DE SEGURIDAD RLS (politicas_rls.sql) - Lumina Cine
-- ============================================================================
--
-- Propósito:
-- Habilitar Row Level Security (RLS) y permitir el acceso de lectura (SELECT)
-- público para la API anónima de Supabase en todas las tablas principales.
-- ============================================================================

-- 1. TABLA: productos_candy
ALTER TABLE public.productos_candy ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir lectura publica productos_candy" ON public.productos_candy;
CREATE POLICY "Permitir lectura publica productos_candy" 
ON public.productos_candy FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Permitir escritura productos_candy" ON public.productos_candy;
CREATE POLICY "Permitir escritura productos_candy" 
ON public.productos_candy FOR ALL 
USING (true) WITH CHECK (true);

-- 2. TABLA: peliculas
ALTER TABLE public.peliculas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir lectura publica peliculas" ON public.peliculas;
CREATE POLICY "Permitir lectura publica peliculas" 
ON public.peliculas FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Permitir escritura peliculas" ON public.peliculas;
CREATE POLICY "Permitir escritura peliculas" 
ON public.peliculas FOR ALL 
USING (true) WITH CHECK (true);

-- 3. TABLA: salas
ALTER TABLE public.salas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir lectura publica salas" ON public.salas;
CREATE POLICY "Permitir lectura publica salas" 
ON public.salas FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Permitir escritura salas" ON public.salas;
CREATE POLICY "Permitir escritura salas" 
ON public.salas FOR ALL 
USING (true) WITH CHECK (true);

-- 4. TABLA: funciones
ALTER TABLE public.funciones ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir lectura publica funciones" ON public.funciones;
CREATE POLICY "Permitir lectura publica funciones" 
ON public.funciones FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Permitir escritura funciones" ON public.funciones;
CREATE POLICY "Permitir escritura funciones" 
ON public.funciones FOR ALL 
USING (true) WITH CHECK (true);

-- 5. TABLA: cupones
ALTER TABLE public.cupones ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir lectura publica cupones" ON public.cupones;
CREATE POLICY "Permitir lectura publica cupones" 
ON public.cupones FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Permitir escritura cupones" ON public.cupones;
CREATE POLICY "Permitir escritura cupones" 
ON public.cupones FOR ALL 
USING (true) WITH CHECK (true);

-- 6. TABLA: perfiles
ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir lectura publica perfiles" ON public.perfiles;
CREATE POLICY "Permitir lectura publica perfiles" 
ON public.perfiles FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Permitir insercion perfiles" ON public.perfiles;
CREATE POLICY "Permitir insercion perfiles" 
ON public.perfiles FOR INSERT 
WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir actualizacion perfiles" ON public.perfiles;
CREATE POLICY "Permitir actualizacion perfiles" 
ON public.perfiles FOR UPDATE 
USING (true);

-- 7. TABLA: historial_puntos
ALTER TABLE public.historial_puntos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir lectura publica historial_puntos" ON public.historial_puntos;
CREATE POLICY "Permitir lectura publica historial_puntos" 
ON public.historial_puntos FOR SELECT 
USING (true);

DROP POLICY IF EXISTS "Permitir insercion historial_puntos" ON public.historial_puntos;
CREATE POLICY "Permitir insercion historial_puntos" 
ON public.historial_puntos FOR INSERT 
WITH CHECK (true);

