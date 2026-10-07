-- ============================================================================
-- SCRIPT DE LIMPIEZA Y VACIADO DE BASE DE DATOS (limpiar_db.sql) - Lumina Cine
-- ============================================================================
--
-- Propósito:
-- Vaciar y reiniciar el estado de todas las tablas de PostgreSQL en Supabase,
-- eliminando registros de pruebas para permitir una reinserción limpia de datos.
--
-- Tablas afectadas (según Diagrama ER):
-- 1. peliculas
-- 2. productos_candy (y candy_bar si existiese)
-- 3. funciones
-- 4. salas
-- 5. butacas
-- 6. cupones
-- 7. compras
-- 8. entradas
-- 9. detalles_compra_candy
-- 10. reseñas (o resenas)
-- 11. registros_auditoria
-- 12. perfiles
-- ============================================================================

-- Deshabilitar temporalmente restricciones de clave foránea durante la limpieza
SET session_replication_role = 'replica';

-- Vaciar de forma en cascada todas las tablas relacionales del sistema
TRUNCATE TABLE 
  public.detalles_compra_candy,
  public.entradas,
  public.compras,
  public.funciones,
  public.butacas,
  public.salas,
  public.productos_candy,
  public.peliculas,
  public.cupones,
  public.reseñas,
  public.registros_auditoria,
  public.perfiles
CASCADE;

-- Caso de respaldo si existiese la tabla legada candy_bar
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'candy_bar') THEN
    EXECUTE 'TRUNCATE TABLE public.candy_bar CASCADE';
  END IF;
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'resenas') THEN
    EXECUTE 'TRUNCATE TABLE public.resenas CASCADE';
  END IF;
END $$;

-- Restaurar el comportamiento normal de claves foráneas
SET session_replication_role = 'origin';
