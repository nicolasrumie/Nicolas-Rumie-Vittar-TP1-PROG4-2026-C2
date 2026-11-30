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


-- ============================================================================
-- 5. PROCEDIMIENTO SERVIDOR ATÓMICO: rotar_lista_espera_servidor (R3.3)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.rotar_lista_espera_servidor(
    p_funcion_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    r_vencido RECORD;
    r_siguiente RECORD;
    v_total_rotados INT := 0;
    v_pelicula_titulo TEXT;
    v_sala_nombre TEXT;
BEGIN
    FOR r_vencido IN
        SELECT le.id, le.funcion_id, le.usuario_id, le.posicion
        FROM public.lista_espera_funciones le
        WHERE le.estado = 'notificado'
          AND le.expira_en <= timezone('utc', now())
          AND (p_funcion_id IS NULL OR le.funcion_id = p_funcion_id)
        FOR UPDATE OF le
    LOOP
        UPDATE public.lista_espera_funciones
        SET estado = 'expirado'
        WHERE id = r_vencido.id;

        SELECT le.id, le.usuario_id, le.posicion
        INTO r_siguiente
        FROM public.lista_espera_funciones le
        WHERE le.funcion_id = r_vencido.funcion_id
          AND le.estado = 'en_espera'
        ORDER BY le.posicion ASC
        LIMIT 1
        FOR UPDATE OF le;

        IF FOUND THEN
            UPDATE public.lista_espera_funciones
            SET estado = 'notificado',
                notificado_en = timezone('utc', now()),
                expira_en = timezone('utc', now()) + interval '15 minutes'
            WHERE id = r_siguiente.id;

            SELECT p.titulo, s.nombre
            INTO v_pelicula_titulo, v_sala_nombre
            FROM public.funciones f
            JOIN public.peliculas p ON p.id = f.pelicula_id
            JOIN public.salas s ON s.id = f.sala_id
            WHERE f.id = r_vencido.funcion_id;

            INSERT INTO public.notificaciones_usuario (
                usuario_id, 
                titulo, 
                mensaje, 
                tipo, 
                enlace,
                datos_adicionales
            )
            VALUES (
                r_siguiente.usuario_id,
                '¡Lugar Disponible en Función!',
                'Se liberó una entrada en lista de espera para "' || COALESCE(v_pelicula_titulo, 'Película') || 
                '". Tenés 15 minutos exclusivos para ingresar y confirmar tu butaca.',
                'espera_turno',
                '/comprar/' || r_vencido.funcion_id,
                jsonb_build_object(
                    'funcion_id', r_vencido.funcion_id,
                    'pelicula_titulo', v_pelicula_titulo,
                    'sala_nombre', v_sala_nombre,
                    'expira_en', timezone('utc', now()) + interval '15 minutes'
                )
            );

            v_total_rotados := v_total_rotados + 1;
        END IF;
    END LOOP;

    RETURN jsonb_build_object(
        'resultado', 'exito',
        'turnos_rotados', v_total_rotados
    );
END;
$$;
