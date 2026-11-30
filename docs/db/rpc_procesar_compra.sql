-- ============================================================================
-- SCRIPT DE FUNCIÓN RPC ATÓMICA TRANSACCIONAL: procesar_compra (RN-11)
-- Lumina Cine - Programación IV (UTN FRA)
-- ============================================================================
--
-- Propósito:
-- Implementar la regla de negocio RN-11 y requerimiento transaccional ACID:
-- Ejecutar en una ÚNICA transacción atómica en el motor PostgreSQL:
-- 1. Verificación de colisiones de butacas (bloqueo contra doble compra simultánea).
-- 2. Validación de saldo en Billetera Virtual (saldo_credito) o Puntos de Fidelidad.
-- 3. Inserción de la compra maestra (compras).
-- 4. Inserción de las butacas reservadas (butacas).
-- 5. Inserción de las entradas detalladas (entradas).
-- 6. Inserción del consumo de Candy Bar (detalles_compra_candy).
-- 7. Deducción y/o acreditación contable de Puntos (historial_puntos y perfiles).
-- ============================================================================

CREATE OR REPLACE FUNCTION public.procesar_compra(
    p_usuario_id UUID DEFAULT NULL,
    p_funcion_id UUID DEFAULT NULL,
    p_sala_id UUID DEFAULT NULL,
    p_monto_total NUMERIC DEFAULT 0,
    p_medio_pago TEXT DEFAULT 'Tarjeta',
    p_codigo_qr TEXT DEFAULT NULL,
    p_puntos_otorgados INT DEFAULT 0,
    p_puntos_usados INT DEFAULT 0,
    p_butacas JSONB DEFAULT '[]'::jsonb,
    p_items_candy JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_compra_id UUID;
    v_codigo_qr TEXT;
    v_butaca RECORD;
    v_item RECORD;
    v_saldo_actual NUMERIC(10, 2);
    v_puntos_actuales INT;
    v_es_billetera BOOLEAN;
    v_tipo_butaca TEXT;
BEGIN
    -- 0. Generar código QR si no se proveyó
    v_codigo_qr := COALESCE(p_codigo_qr, 'LUMINA-QR-' || UPPER(SUBSTRING(MD5(RANDOM()::TEXT) FROM 1 FOR 8)));

    -- 1. CONTROL DE CONCURRENCIA Y PREVENCIÓN DE COLISIONES (RN-11):
    -- Si alguna butaca ya está ocupada o reservada para esta función, abortar la transacción inmediatamente.
    FOR v_butaca IN SELECT * FROM jsonb_to_recordset(p_butacas) AS x(codigo TEXT, tipo TEXT, precio NUMERIC)
    LOOP
        IF EXISTS (
            SELECT 1 
            FROM public.butacas
            WHERE funcion_id = p_funcion_id
              AND codigo = v_butaca.codigo
              AND (reservada = true OR estado = 'ocupada')
        ) THEN
            RAISE EXCEPTION 'LA_BUTACA_%_YA_ESTA_OCUPADA', v_butaca.codigo;
        END IF;
    END LOOP;

    -- 2. VALIDACIÓN FINANCIERA: Billetera Virtual (saldo_credito)
    v_es_billetera := (p_medio_pago ILIKE '%billetera%');
    IF v_es_billetera AND p_usuario_id IS NOT NULL AND p_monto_total > 0 THEN
        SELECT saldo_credito INTO v_saldo_actual 
        FROM public.perfiles 
        WHERE id = p_usuario_id 
        FOR UPDATE; -- Bloqueo pesimista para evitar sobregiro concurrente

        IF v_saldo_actual IS NULL OR v_saldo_actual < p_monto_total THEN
            RAISE EXCEPTION 'SALDO_INSUFICIENTE_EN_BILLETERA';
        END IF;

        -- Descontar el importe abonado con saldo crédito
        UPDATE public.perfiles 
        SET saldo_credito = saldo_credito - p_monto_total
        WHERE id = p_usuario_id;
    END IF;

    -- 3. VALIDACIÓN FINANCIERA: Canje de Puntos de Fidelidad (RN-08)
    IF p_puntos_usados > 0 AND p_usuario_id IS NOT NULL THEN
        SELECT puntos INTO v_puntos_actuales 
        FROM public.perfiles 
        WHERE id = p_usuario_id 
        FOR UPDATE;

        IF v_puntos_actuales IS NULL OR v_puntos_actuales < p_puntos_usados THEN
            RAISE EXCEPTION 'PUNTOS_INSUFICIENTES_PARA_CANJE';
        END IF;

        -- Descontar los puntos canjeados
        UPDATE public.perfiles
        SET puntos = puntos - p_puntos_usados
        WHERE id = p_usuario_id;

        -- Asentar el libro contable de auditoría de puntos
        INSERT INTO public.historial_puntos (perfil_id, tipo, puntos, concepto)
        VALUES (p_usuario_id, 'canje', p_puntos_usados, 'Canje en Compra de Entradas y/o Candy');
    END IF;

    -- 4. INSERTAR REGISTRO MAESTRO DE COMPRA (compras)
    INSERT INTO public.compras (
        usuario_id, 
        monto_total, 
        medio_pago, 
        codigo_qr, 
        estado_qr, 
        puntos_otorgados
    ) VALUES (
        p_usuario_id, 
        p_monto_total, 
        p_medio_pago, 
        v_codigo_qr, 
        'valido', 
        p_puntos_otorgados
    ) RETURNING id INTO v_compra_id;

    -- 5. INSERTAR BUTACAS Y ENTRADAS EN UN SOLO PASO
    FOR v_butaca IN SELECT * FROM jsonb_to_recordset(p_butacas) AS x(codigo TEXT, tipo TEXT, precio NUMERIC)
    LOOP
        v_tipo_butaca := COALESCE(v_butaca.tipo, 'estandar');

        -- Insertar asiento ocupado
        INSERT INTO public.butacas (
            codigo, 
            tipo_butaca, 
            reservada, 
            estado, 
            usuario_id, 
            funcion_id
        ) VALUES (
            v_butaca.codigo, 
            v_tipo_butaca, 
            true, 
            'ocupada', 
            p_usuario_id, 
            p_funcion_id
        );

        -- Insertar ticket / entrada
        INSERT INTO public.entradas (
            codigo_butaca, 
            precio, 
            compra_id, 
            funcion_id
        ) VALUES (
            v_butaca.codigo, 
            COALESCE(v_butaca.precio, 0), 
            v_compra_id, 
            p_funcion_id
        );
    END LOOP;

    -- 6. INSERTAR ARTÍCULOS DE CONFITERÍA (Candy Bar)
    IF p_items_candy IS NOT NULL AND jsonb_array_length(p_items_candy) > 0 THEN
        FOR v_item IN SELECT * FROM jsonb_to_recordset(p_items_candy) AS y(productoId UUID, cantidad INT, precioUnitario NUMERIC)
        LOOP
            INSERT INTO public.detalles_compra_candy (
                compra_id, 
                producto_id, 
                cantidad, 
                precio_unitario
            ) VALUES (
                v_compra_id, 
                v_item.productoId, 
                COALESCE(v_item.cantidad, 1), 
                COALESCE(v_item.precioUnitario, 0)
            );
        END LOOP;
    END IF;

    -- 7. ACREDITACIÓN DE NUEVOS PUNTOS POR PAGO EFECTIVO/TARJETA (RN-08: 1 ARS = 1 Punto)
    IF p_puntos_otorgados > 0 AND p_usuario_id IS NOT NULL THEN
        UPDATE public.perfiles
        SET puntos = puntos + p_puntos_otorgados
        WHERE id = p_usuario_id;

        INSERT INTO public.historial_puntos (perfil_id, tipo, puntos, concepto)
        VALUES (p_usuario_id, 'acreditacion', p_puntos_otorgados, 'Puntos acreditados por compra #' || SUBSTRING(v_compra_id::TEXT FROM 1 FOR 8));
    END IF;

    -- 8. RETORNAR RESULTADO CONSOLIDADO EXITOSO
    RETURN jsonb_build_object(
        'exito', true,
        'compra_id', v_compra_id,
        'codigo_qr', v_codigo_qr,
        'mensaje', 'Transacción atómica completada con éxito bajo RN-11'
    );

EXCEPTION
    WHEN OTHERS THEN
        -- Ante cualquier error o conflicto, PostgreSQL garantiza rollback total
        RETURN jsonb_build_object(
            'exito', false,
            'error', SQLERRM,
            'codigo_error', SQLSTATE
        );
END;
$$;
