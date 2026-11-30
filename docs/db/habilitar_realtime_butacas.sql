-- ============================================================================
-- Lumina Cine - Habilitar Replicación Supabase Realtime (postgres_changes)
-- ============================================================================
--
-- Propósito:
-- Permitir que las tablas 'entradas' y 'butacas' emitan eventos 'postgres_changes'
-- a los clientes conectados cuando una compra se confirma en la base de datos.
--
-- NOTA IMPORTANTE:
-- El bloqueo en vivo durante la selección de butacas (Presence y Broadcast) funciona
-- automáticamente a través de WebSockets sin requerir ninguna configuración en DB.
-- Este script es para que las butacas confirmadas (ocupadas permanentemente)
-- también se pinten en tiempo real en los navegadores de otros usuarios sin F5.
-- ============================================================================

DO $$
BEGIN
  -- Agregar tabla 'entradas' a la publicación de realtime si aún no está
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'entradas'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE entradas;
  END IF;

  -- Agregar tabla 'butacas' a la publicación de realtime si aún no está
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'butacas'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE butacas;
  END IF;
END $$;
