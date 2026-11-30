-- ============================================================================
-- Lumina Cine - Script de Cupones de Descuento (cupones_seed.sql)
-- ============================================================================
--
-- Propósito:
-- Poblado y actualización de cupones requeridos por las observaciones docentes:
-- 1. 'PRIMERACOMPRA': 30% de descuento exclusivo para clientes en su 1ra compra.
-- 2. 'MAS50' / 'SENIOR50': 25% de descuento para mayores de 50 años o compras > $50.000 ARS.
-- 3. Cupones de catálogo vigentes (LUMINA10, ESTRENO20, VIP50, CANDY30).
-- ============================================================================

-- 1. Asegurar existencia de la tabla cupones
CREATE TABLE IF NOT EXISTS public.cupones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo TEXT UNIQUE NOT NULL,
  descripcion TEXT NOT NULL,
  porcentaje_descuento INTEGER NOT NULL CHECK (porcentaje_descuento > 0 AND porcentaje_descuento <= 100),
  activo BOOLEAN NOT NULL DEFAULT true,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Asegurar políticas RLS de lectura pública para cupones activos
ALTER TABLE public.cupones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lectura publica cupones" ON public.cupones;
CREATE POLICY "Lectura publica cupones" 
ON public.cupones FOR SELECT 
USING (activo = true);

-- 3. Insertar o actualizar los cupones oficiales del sistema
INSERT INTO public.cupones (codigo, descripcion, porcentaje_descuento, activo)
VALUES
  ('PRIMERACOMPRA', 'Descuento 30% de Bienvenida - Primera Compra', 30, true),
  ('MAS50', 'Descuento 25% para Mayores de 50 años o compras mayores a $50.000 ARS', 25, true),
  ('SENIOR50', 'Descuento 25% para Mayores de 50 años o compras mayores a $50.000 ARS', 25, true),
  ('LUMINA10', 'Descuento 10% en tu compra general de entradas y candy', 10, true),
  ('ESTRENO20', 'Descuento 20% Especial Estrenos y Películas en Cartelera', 20, true),
  ('VIP50', 'Descuento 50% Especial Salas VIP y Funciones Platinum', 50, true),
  ('CANDY30', 'Descuento 30% en Combos y Productos de Confitería', 30, true)
ON CONFLICT (codigo) DO UPDATE 
SET 
  descripcion = EXCLUDED.descripcion,
  porcentaje_descuento = EXCLUDED.porcentaje_descuento,
  activo = EXCLUDED.activo;

-- 4. Verificar listado de cupones
SELECT id, codigo, descripcion, porcentaje_descuento, activo 
FROM public.cupones 
ORDER BY porcentaje_descuento DESC;
