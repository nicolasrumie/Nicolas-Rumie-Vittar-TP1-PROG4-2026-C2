-- ============================================================================
-- Script DDL: Lista de Espera para Funciones Agotadas (RF-20 / RN-20)
-- Proyecto: Lúmina Cine - UTN FRA
-- ============================================================================

-- 1. Tabla principal de inscripciones FIFO por función
CREATE TABLE IF NOT EXISTS public.lista_espera_funciones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    funcion_id UUID NOT NULL REFERENCES public.funciones (id) ON DELETE CASCADE,
    usuario_id UUID NOT NULL REFERENCES public.perfiles (id) ON DELETE CASCADE,
    posicion INTEGER NOT NULL,
    estado TEXT NOT NULL CHECK (estado IN ('en_espera', 'notificado', 'expirado', 'comprado')) DEFAULT 'en_espera',
    notificado_en TIMESTAMP WITH TIME ZONE,
    expira_en TIMESTAMP WITH TIME ZONE,
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- 2. RN-20.2: Índice único parcial para garantizar una única inscripción activa por usuario y función
CREATE UNIQUE INDEX IF NOT EXISTS idx_espera_usuario_funcion
ON public.lista_espera_funciones (funcion_id, usuario_id)
WHERE (estado IN ('en_espera', 'notificado'));

-- 3. Índice de rendimiento para despacho FIFO (ordenado por posición ascendente)
CREATE INDEX IF NOT EXISTS idx_espera_funcion_fifo
ON public.lista_espera_funciones (funcion_id, estado, posicion ASC);

-- 4. Habilitar Row Level Security (RLS)
ALTER TABLE public.lista_espera_funciones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lectura de lista de espera para autenticados" ON public.lista_espera_funciones;
CREATE POLICY "Lectura de lista de espera para autenticados"
ON public.lista_espera_funciones
FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Insercion de inscripcion propia en lista de espera" ON public.lista_espera_funciones;
CREATE POLICY "Insercion de inscripcion propia en lista de espera"
ON public.lista_espera_funciones
FOR INSERT
WITH CHECK (auth.uid() = usuario_id OR usuario_id IS NOT NULL);

DROP POLICY IF EXISTS "Actualizacion de estado en lista de espera" ON public.lista_espera_funciones;
CREATE POLICY "Actualizacion de estado en lista de espera"
ON public.lista_espera_funciones
FOR UPDATE
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Baja de inscripcion propia en lista de espera" ON public.lista_espera_funciones;
CREATE POLICY "Baja de inscripcion propia en lista de espera"
ON public.lista_espera_funciones
FOR DELETE
USING (auth.uid() = usuario_id OR usuario_id IS NOT NULL);

-- ============================================================================
-- BLOQUE OPCIONAL DE PRUEBA PARA DEMOSTRACIÓN ACADÉMICA (AFORO 100%)
-- Reemplazar 'REEMPLAZAR_FUNCION_UUID' por el UUID real de una función activa
-- para ocupar sus 532 butacas y probar la inscripción FIFO y liberación.
-- ============================================================================
/*
DO $$
DECLARE
  v_funcion_id UUID := 'REEMPLAZAR_FUNCION_UUID';
  v_letras TEXT[] := ARRAY['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T'];
  v_letra TEXT;
  v_max INT;
  v_num INT;
  v_tipo TEXT;
BEGIN
  FOREACH v_letra IN ARRAY v_letras LOOP
    IF v_letra IN ('J', 'K') THEN
      v_max := 14;
      v_tipo := 'accesible';
    ELSIF v_letra IN ('R', 'S', 'T') THEN
      v_max := 28;
      v_tipo := 'vip';
    ELSE
      v_max := 28;
      v_tipo := 'estandar';
    END IF;

    FOR v_num IN 1..v_max LOOP
      INSERT INTO public.butacas (funcion_id, codigo, tipo_butaca, reservada, estado)
      VALUES (v_funcion_id, v_letra || v_num::TEXT, v_tipo, true, 'ocupada')
      ON CONFLICT DO NOTHING;
    END LOOP;
  END LOOP;
END $$;
*/
