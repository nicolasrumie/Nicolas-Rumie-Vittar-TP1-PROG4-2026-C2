-- ============================================================================
-- SCRIPT DE FUNCIÓN RPC ATÓMICA: cancelar_compra (RN-09 / RN-12)
-- Lumina Cine — Programación IV (UTN FRA)
-- ============================================================================
--
-- Propósito:
-- Resolver la Observación Docente N.º 12:
-- "Sin cancelación / billetera por cancelación: El cliente no puede ver su
-- historial de compras en su perfil ni cancelar una entrada futura con
-- reintegro automático a su billetera virtual (saldo_credito)."
--
-- Funcionalidad Atómica ACID (SECURITY DEFINER):
-- 1. Valida que la compra exista, pertenezca al usuario y no esté cancelada o escaneada.
-- 2. Valida que la función no haya transcurrido ya.
-- 3. Pasa el estado de la compra y de su entrada QR a 'cancelada'.
-- 4. Libera las butacas asociadas en la tabla 'public.butacas'.
-- 5. Reintegra el 100% del monto total en 'public.perfiles.saldo_credito'.
-- 6. Registra el movimiento contable en 'public.historial_puntos'.
-- 7. Deduce los puntos de fidelidad otorgados preventivamente al comprar.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.cancelar_compra(
    p_compra_id UUID,
    p_usuario_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_compra RECORD;
    v_entrada RECORD;
    v_monto NUMERIC(10, 2);
    v_puntos_otorgados INT;
    v_nuevo_saldo NUMERIC(10, 2);
    v_funcion RECORD;
    v_fecha_funcion TIMESTAMP WITH TIME ZONE;
    v_butacas_liberadas INT := 0;
BEGIN
    -- 1. Verificar existencia de la compra y correspondencia con el usuario
    SELECT * INTO v_compra 
    FROM public.compras 
    WHERE id = p_compra_id 
      AND (
          usuario_id = p_usuario_id 
          OR perfil_id = p_usuario_id 
          OR p_usuario_id IS NULL
      );

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'exito', false,
            'mensaje', 'No se encontró la compra especificada o no pertenece a tu usuario.'
        );
    END IF;

    -- 2. Validar estado actual de la compra
    IF COALESCE(v_compra.estado_qr, '') = 'cancelada' OR COALESCE(v_compra.estado, '') = 'cancelada' THEN
        RETURN jsonb_build_object(
            'exito', false,
            'mensaje', 'Esta compra ya fue cancelada previamente.'
        );
    END IF;

    IF COALESCE(v_compra.estado_qr, '') = 'escaneado' THEN
        RETURN jsonb_build_object(
            'exito', false,
            'mensaje', 'No es posible cancelar una entrada que ya fue validada y escaneada en el acceso a la sala.'
        );
    END IF;

    -- 3. Validar que la función no haya comenzado ya
    SELECT f.* INTO v_funcion
    FROM public.entradas e
    JOIN public.funciones f ON f.id = e.funcion_id
    WHERE e.compra_id = p_compra_id
    LIMIT 1;

    IF FOUND THEN
        v_fecha_funcion := COALESCE(v_funcion.hora_inicio, v_funcion.fecha_hora);
        IF v_fecha_funcion IS NOT NULL AND v_fecha_funcion < NOW() THEN
            RETURN jsonb_build_object(
                'exito', false,
                'mensaje', 'No es posible cancelar reservas de funciones pasadas o en curso.'
            );
        END IF;
    END IF;

    -- 4. Marcar la compra como cancelada
    UPDATE public.compras
    SET estado_qr = 'cancelada',
        estado = 'cancelada'
    WHERE id = p_compra_id;

    -- 5. Liberar las butacas asociadas en la tabla butacas
    FOR v_entrada IN SELECT * FROM public.entradas WHERE compra_id = p_compra_id
    LOOP
        IF v_entrada.funcion_id IS NOT NULL AND v_entrada.codigo_butaca IS NOT NULL THEN
            DELETE FROM public.butacas
            WHERE funcion_id = v_entrada.funcion_id
              AND (codigo = v_entrada.codigo_butaca OR codigo = REPLACE(v_entrada.codigo_butaca, ' ', ''));
            v_butacas_liberadas := v_butacas_liberadas + 1;
        END IF;
    END LOOP;

    -- 6. Reintegro automático al monedero virtual del usuario (perfiles.saldo_credito)
    v_monto := COALESCE(v_compra.monto_total, 0);
    
    IF v_monto > 0 AND p_usuario_id IS NOT NULL THEN
        UPDATE public.perfiles
        SET saldo_credito = COALESCE(saldo_credito, 0) + v_monto
        WHERE id = p_usuario_id
        RETURNING saldo_credito INTO v_nuevo_saldo;

        -- Registrar asiento en historial_puntos para trazabilidad
        INSERT INTO public.historial_puntos (
            id,
            perfil_id,
            tipo,
            puntos,
            concepto,
            creado_en
        ) VALUES (
            gen_random_uuid(),
            p_usuario_id,
            'acreditacion',
            0,
            'Reintegro por Cancelación de Compra #' || UPPER(SUBSTRING(p_compra_id::TEXT FROM 1 FOR 8)) || ' ($' || v_monto || ' ARS)',
            NOW()
        );
    ELSE
        SELECT COALESCE(saldo_credito, 0) INTO v_nuevo_saldo FROM public.perfiles WHERE id = p_usuario_id;
    END IF;

    -- 7. Ajustar puntos de fidelidad otorgados
    v_puntos_otorgados := COALESCE(v_compra.puntos_otorgados, 0);
    IF v_puntos_otorgados > 0 AND p_usuario_id IS NOT NULL THEN
        UPDATE public.perfiles
        SET puntos = GREATEST(0, COALESCE(puntos, 0) - v_puntos_otorgados)
        WHERE id = p_usuario_id;

        INSERT INTO public.historial_puntos (
            id,
            perfil_id,
            tipo,
            puntos,
            concepto,
            creado_en
        ) VALUES (
            gen_random_uuid(),
            p_usuario_id,
            'canje',
            v_puntos_otorgados,
            'Ajuste por cancelación de compra #' || UPPER(SUBSTRING(p_compra_id::TEXT FROM 1 FOR 8)),
            NOW()
        );
    END IF;

    RETURN jsonb_build_object(
        'exito', true,
        'mensaje', '¡Compra cancelada con éxito! Se reintegraron $' || TO_CHAR(v_monto, 'FM999,999,999.00') || ' ARS a tu Billetera Virtual (Saldo Crédito).',
        'nuevo_saldo', COALESCE(v_nuevo_saldo, 0),
        'monto_reintegrado', v_monto,
        'butacas_liberadas', v_butacas_liberadas
    );
END;
$$;

