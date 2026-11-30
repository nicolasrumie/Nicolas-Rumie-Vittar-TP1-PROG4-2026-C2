-- ============================================================================
-- SCRIPT DDL: creditos_pendientes_invitados & cancelar_funcion_cine (RF-21 / RN-21)
-- ============================================================================

-- 1. TABLA: creditos_pendientes_invitados (RN-21.2)
CREATE TABLE IF NOT EXISTS public.creditos_pendientes_invitados (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    compra_id UUID REFERENCES public.compras (id) ON DELETE SET NULL,
    email TEXT NOT NULL,
    monto NUMERIC(12,2) NOT NULL,
    motivo TEXT NOT NULL,
    canjeado BOOLEAN DEFAULT false,
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()),
    fecha_canje TIMESTAMP WITH TIME ZONE,
    compra_canje_id UUID REFERENCES public.compras (id) ON DELETE SET NULL
);

-- Habilitar RLS permisivo
ALTER TABLE public.creditos_pendientes_invitados ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir lectura y mutacion publica de creditos invitados" ON public.creditos_pendientes_invitados;
CREATE POLICY "Permitir lectura y mutacion publica de creditos invitados"
ON public.creditos_pendientes_invitados FOR ALL USING (true) WITH CHECK (true);

-- 2. SOPORTE DE ESTADO EN TABLA DE FUNCIONES
ALTER TABLE public.funciones 
ADD COLUMN IF NOT EXISTS estado TEXT DEFAULT 'activa',
ADD COLUMN IF NOT EXISTS motivo_cancelacion TEXT;

-- 3. FUNCIÓN RPC ATÓMICA TRANSACCIONAL: cancelar_funcion_cine
CREATE OR REPLACE FUNCTION public.cancelar_funcion_cine(
    p_funcion_id UUID,
    p_motivo TEXT DEFAULT 'Inconvenientes técnicos en sala de proyección'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    r_compra RECORD;
    v_total_afectados INT := 0;
    v_total_reembolsado NUMERIC(12,2) := 0.00;
    v_pelicula_id UUID;
    v_pelicula_titulo TEXT;
BEGIN
    -- 1. Validar existencia de la función
    SELECT f.pelicula_id, p.titulo INTO v_pelicula_id, v_pelicula_titulo
    FROM public.funciones f
    JOIN public.peliculas p ON p.id = f.pelicula_id
    WHERE f.id = p_funcion_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'La función con ID % no existe.', p_funcion_id;
    END IF;

    -- 2. Iterar compras asociadas (registradas y anónimas) con bloqueo pesimista atómico (SIN DISTINCT)
    FOR r_compra IN
        SELECT c.id AS compra_id, 
               c.usuario_id, 
               c.email_contacto, 
               c.monto_total,
               COALESCE(c.puntos_canjeados, 0) AS puntos_canjeados,
               COALESCE(c.puntos_acumulados, 0) AS puntos_acumulados
        FROM public.compras c
        WHERE c.id IN (
            SELECT e.compra_id 
            FROM public.entradas e 
            WHERE e.funcion_id = p_funcion_id
        )
        AND c.estado_qr != 'cancelado'
        AND c.estado_qr != 'cancelada'
        FOR UPDATE OF c
    LOOP
        IF r_compra.usuario_id IS NOT NULL THEN
            -- Caso Usuario Registrado: 100% a saldo crédito y reajuste/devolución de puntos
            UPDATE public.perfiles
            SET saldo_credito = COALESCE(saldo_credito, 0) + r_compra.monto_total,
                puntos_fidelidad = GREATEST(0, COALESCE(puntos_fidelidad, 0) + r_compra.puntos_canjeados - r_compra.puntos_acumulados)
            WHERE id = r_compra.usuario_id;

            -- Registro de notificación oficial con metadata de reubicación
            INSERT INTO public.notificaciones_usuario (usuario_id, titulo, mensaje, tipo, metadata)
            VALUES (
                r_compra.usuario_id,
                'Función Cancelada por Incidencias Técnicas',
                'La función de "' || v_pelicula_titulo || '" fue suspendida por: ' || p_motivo ||
                '. Hemos acreditado $' || r_compra.monto_total || ' en tu billetera virtual.',
                'cancelacion_cine',
                jsonb_build_object('funcion_id', p_funcion_id, 'pelicula_id', v_pelicula_id)
            );
        ELSE
            -- Caso Usuario Invitado: Crédito resguardado a su email (RN-21.2)
            INSERT INTO public.creditos_pendientes_invitados (compra_id, email, monto, motivo)
            VALUES (r_compra.compra_id, COALESCE(r_compra.email_contacto, 'invitado@cine.com'), r_compra.monto_total, p_motivo);
        END IF;

        -- Marcar compra como cancelada (QR invalidado)
        UPDATE public.compras
        SET estado_qr = 'cancelada'
        WHERE id = r_compra.compra_id;

        v_total_afectados := v_total_afectados + 1;
        v_total_reembolsado := v_total_reembolsado + r_compra.monto_total;
    END LOOP;

    -- 3. Liberación de butacas físicas de la sala
    DELETE FROM public.butacas
    WHERE funcion_id = p_funcion_id;

    -- 4. Marcar función como cancelada
    UPDATE public.funciones
    SET estado = 'cancelada',
        motivo_cancelacion = p_motivo
    WHERE id = p_funcion_id;

    RETURN jsonb_build_object(
        'resultado', 'exito',
        'compras_canceladas', v_total_afectados,
        'monto_reembolsado', v_total_reembolsado,
        'funcion_id', p_funcion_id
    );
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Falla en transacción de cancelación masiva: %', SQLERRM;
END;
$$;
