-- ============================================================================
-- SCRIPT SQL PARA POBLAR Y TESTEAR TODAS LAS ACTIVIDADES DEL RECUPERATORIO (RPP)
-- Compatible 100% con el esquema actual de Supabase (Lúmina Cine)
-- ============================================================================

-- 1. Ajustes compatibles de esquema y tablas complementarias del RPP
ALTER TABLE public.compras DROP CONSTRAINT IF EXISTS compras_estado_qr_check;
ALTER TABLE public.compras ADD CONSTRAINT compras_estado_qr_check
  CHECK (estado_qr = ANY (ARRAY['valido'::text, 'escaneado'::text, 'cancelada'::text]));

ALTER TABLE public.productos_candy
  ADD COLUMN IF NOT EXISTS puntos_canje integer;

ALTER TABLE public.funciones
  ADD COLUMN IF NOT EXISTS estado text DEFAULT 'activa',
  ADD COLUMN IF NOT EXISTS motivo_cancelacion text;

CREATE TABLE IF NOT EXISTS public.roles_administrativos (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  nombre text NOT NULL UNIQUE,
  descripcion text DEFAULT '',
  permisos text[] NOT NULL DEFAULT '{}',
  activo boolean NOT NULL DEFAULT true,
  creado_en timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT roles_administrativos_pkey PRIMARY KEY (id)
);

ALTER TABLE public.perfiles
  ADD COLUMN IF NOT EXISTS rol_admin_id uuid REFERENCES public.roles_administrativos(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.creditos_pendientes_invitados (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  compra_id uuid REFERENCES public.compras(id) ON DELETE SET NULL,
  funcion_id uuid REFERENCES public.funciones(id) ON DELETE SET NULL,
  pelicula_titulo text,
  email text NOT NULL,
  monto numeric NOT NULL DEFAULT 0,
  motivo text NOT NULL DEFAULT 'Cancelación técnica de función',
  canjeado boolean NOT NULL DEFAULT false,
  fecha_canje timestamp with time zone,
  compra_canje_id uuid,
  creado_en timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT creditos_pendientes_invitados_pkey PRIMARY KEY (id)
);

-- Unificar FKs contra public.perfiles(id) igual que compras, resenas y lista_espera_funciones
ALTER TABLE public.notificaciones_usuario DROP CONSTRAINT IF EXISTS notificaciones_usuario_usuario_id_fkey;
ALTER TABLE public.notificaciones_usuario ADD CONSTRAINT notificaciones_usuario_usuario_id_fkey
  FOREIGN KEY (usuario_id) REFERENCES public.perfiles(id) ON DELETE CASCADE;

ALTER TABLE public.propuestas_peliculas DROP CONSTRAINT IF EXISTS propuestas_peliculas_usuario_id_fkey;
ALTER TABLE public.propuestas_peliculas ADD CONSTRAINT propuestas_peliculas_usuario_id_fkey
  FOREIGN KEY (usuario_id) REFERENCES public.perfiles(id) ON DELETE CASCADE;

-- Habilitar permisos para que Angular lea/escriba directo en Supabase sin bloqueos RLS
ALTER TABLE public.notificaciones_usuario DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.propuestas_peliculas DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.lista_espera_funciones DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles_administrativos DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.creditos_pendientes_invitados DISABLE ROW LEVEL SECURITY;

GRANT ALL ON TABLE public.notificaciones_usuario TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.propuestas_peliculas TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.lista_espera_funciones TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.roles_administrativos TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.creditos_pendientes_invitados TO anon, authenticated, service_role;

-- ============================================================================
-- 2. ACTIVIDAD RPP 1: CATÁLOGO DE CANJE POR PUNTOS EN CANDY BAR (RN-08)
-- ============================================================================
UPDATE public.productos_candy
SET puntos_canje = GREATEST(1500, ROUND(precio * 0.65 / 100) * 100)
WHERE puntos_canje IS NULL;

-- Asegurar saldo y puntos suficientes en cliente@lumina.com para probar canjes y compras
UPDATE public.perfiles
SET puntos = 18500, saldo_credito = 42000, nombre = 'Sofía', apellido = 'Valenzuela'
WHERE email = 'cliente@lumina.com';

-- ============================================================================
-- 3. ACTIVIDAD RPP 5: ROLES ADMINISTRATIVOS GRANULARES Y ASIGNACIÓN (RF-19 / RN-19)
-- ============================================================================
INSERT INTO public.roles_administrativos (id, nombre, descripcion, permisos, activo)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'Superadministrador', 'Acceso total irrestricto a los 6 módulos del sistema.', ARRAY['modulo_peliculas','modulo_candy','modulo_funciones','modulo_reportes','modulo_propuestas','modulo_roles'], true),
  ('11111111-1111-4111-8111-111111111102', 'Gerente de Operaciones', 'Control operativo de cartelera, confitería, funciones y métricas.', ARRAY['modulo_peliculas','modulo_candy','modulo_funciones','modulo_reportes'], true),
  ('11111111-1111-4111-8111-111111111103', 'Encargado de Confitería', 'Gestión exclusiva de productos, combos y canjes del Candy Bar.', ARRAY['modulo_candy'], true),
  ('11111111-1111-4111-8111-111111111104', 'Programador de Salas', 'Programación de funciones respetando los 30 min de limpieza.', ARRAY['modulo_funciones','modulo_peliculas'], true),
  ('11111111-1111-4111-8111-111111111105', 'Curador de Contenidos', 'Evaluación y dictamen de propuestas de películas de la comunidad.', ARRAY['modulo_propuestas','modulo_peliculas'], true),
  ('11111111-1111-4111-8111-111111111106', 'Auditor Financiero', 'Acceso exclusivo a reportes estadísticos de recaudación y ocupación.', ARRAY['modulo_reportes'], true)
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO public.perfiles (email, nombre, apellido, rol, rol_admin_id, puntos, saldo_credito)
VALUES
  ('gerencia@lumina.com', 'Julián', 'Ferreyra', 'admin', '11111111-1111-4111-8111-111111111102', 0, 0),
  ('confiteria@lumina.com', 'Camila', 'Duarte', 'admin', '11111111-1111-4111-8111-111111111103', 0, 0),
  ('programacion@lumina.com', 'Valentina', 'Ríos', 'admin', '11111111-1111-4111-8111-111111111104', 0, 0),
  ('curaduria@lumina.com', 'Agustina', 'Paz', 'admin', '11111111-1111-4111-8111-111111111105', 0, 0),
  ('auditoria@lumina.com', 'Federico', 'Morales', 'admin', '11111111-1111-4111-8111-111111111106', 0, 0)
ON CONFLICT (email) DO UPDATE
SET rol = EXCLUDED.rol,
    rol_admin_id = EXCLUDED.rol_admin_id;

UPDATE public.perfiles
SET rol_admin_id = '11111111-1111-4111-8111-111111111101'
WHERE email = 'admin@lumina.com';

-- ============================================================================
-- 4. POBLADO DINÁMICO DE PROPUESTAS, LISTA DE ESPERA, NOTIFICACIONES Y CANCELACIÓN TÉCNICA
-- ============================================================================
DO $$
DECLARE
  v_sofi_id uuid;
  v_admin_id uuid;
  v_cli1_id uuid;
  v_cli2_id uuid;
  v_cli3_id uuid;
  v_cli4_id uuid;
  v_fn_agotada1 uuid;
  v_fn_agotada2 uuid;
  v_fn_turno uuid;
  v_fn_falla_tecnica uuid;
  v_peli_id uuid;
  v_sala_id uuid;
  v_compra_canc_id uuid := 'b7000000-0000-4000-8000-000000000091';
  v_compra_tec1_id uuid := 'b7000000-0000-4000-8000-000000000092';
  v_compra_tec2_id uuid := 'b7000000-0000-4000-8000-000000000093';
BEGIN
  -- Obtener IDs reales de perfiles existentes
  SELECT id INTO v_sofi_id FROM public.perfiles WHERE email = 'cliente@lumina.com' LIMIT 1;
  SELECT id INTO v_admin_id FROM public.perfiles WHERE email = 'admin@lumina.com' LIMIT 1;
  SELECT id INTO v_cli1_id FROM public.perfiles WHERE rol = 'cliente' AND email <> 'cliente@lumina.com' ORDER BY creado_en ASC LIMIT 1 OFFSET 0;
  SELECT id INTO v_cli2_id FROM public.perfiles WHERE rol = 'cliente' AND email <> 'cliente@lumina.com' ORDER BY creado_en ASC LIMIT 1 OFFSET 1;
  SELECT id INTO v_cli3_id FROM public.perfiles WHERE rol = 'cliente' AND email <> 'cliente@lumina.com' ORDER BY creado_en ASC LIMIT 1 OFFSET 2;
  SELECT id INTO v_cli4_id FROM public.perfiles WHERE rol = 'cliente' AND email <> 'cliente@lumina.com' ORDER BY creado_en ASC LIMIT 1 OFFSET 3;

  -- Obtener las próximas funciones futuras reales
  SELECT id, pelicula_id, sala_id INTO v_fn_agotada1, v_peli_id, v_sala_id
  FROM public.funciones WHERE hora_inicio > now() ORDER BY hora_inicio ASC LIMIT 1 OFFSET 0;

  SELECT id INTO v_fn_agotada2
  FROM public.funciones WHERE hora_inicio > now() ORDER BY hora_inicio ASC LIMIT 1 OFFSET 1;

  SELECT id INTO v_fn_turno
  FROM public.funciones WHERE hora_inicio > now() ORDER BY hora_inicio ASC LIMIT 1 OFFSET 2;

  SELECT id INTO v_fn_falla_tecnica
  FROM public.funciones WHERE hora_inicio > now() ORDER BY hora_inicio ASC LIMIT 1 OFFSET 3;

  -- --------------------------------------------------------------------------
  -- A. PROPUESTAS DE PELÍCULAS DE LA COMUNIDAD (RF-18 / RN-18)
  -- 4 pendientes para evaluar en Admin + 1 aprobada y 1 rechazada en cliente@lumina.com
  -- --------------------------------------------------------------------------
  IF v_cli1_id IS NOT NULL THEN
    INSERT INTO public.propuestas_peliculas (id, usuario_id, usuario_nombre, usuario_email, titulo, sinopsis, justificacion, estado, motivo_rechazo, created_at, fecha_resolucion)
    VALUES
      ('f8000000-0000-4000-8000-000000000001', v_cli1_id, 'Anibal Moreno', 'anibal@gmail.com', 'Interstellar (Reestreno 10.º Aniversario IMAX)', 'Un grupo de astronautas viaja a través de un agujero de gusano en el espacio en busca de un nuevo hogar para la humanidad.', 'Merece proyectarse con sonido envolvente y pantalla gigante; agotaría entradas en funciones nocturnas.', 'pendiente', NULL, now() - interval '2 hours', NULL),
      ('f8000000-0000-4000-8000-000000000002', COALESCE(v_cli2_id, v_cli1_id), 'Nicolas Rumie', 'nicolasrumievittar@gmail.com', 'Nueve Reinas (Restauración Digital 4K)', 'Dos estafadores en Buenos Aires se cruzan con el negocio millonario de una plancha de estampillas raras.', 'Clásico indiscutido del cine argentino ideal para el ciclo especial de fin de semana.', 'pendiente', NULL, now() - interval '6 hours', NULL),
      ('f8000000-0000-4000-8000-000000000003', COALESCE(v_cli3_id, v_cli1_id), 'Nano Quiroga', 'nano@gmail.com', 'El Viaje de Chihiro (Ciclo Studio Ghibli)', 'Chihiro se adentra en un mundo mágico gobernado por espíritus donde deberá rescatar a sus padres.', 'Gran convocatoria tanto para público familiar de tarde como funciones subtituladas.', 'pendiente', NULL, now() - interval '18 hours', NULL),
      ('f8000000-0000-4000-8000-000000000004', COALESCE(v_cli4_id, v_cli1_id), 'Juan Koko', 'juann@gmail.com', 'Mad Max: Fury Road (Edición Inmersiva 4D/5D)', 'En un páramo postapocalíptico, Max e Imperator Furiosa huyen de un tirano en un camión blindado.', 'Las salas inmersivas con movimiento y viento están hechas a medida para esta película.', 'pendiente', NULL, now() - interval '28 hours', NULL)
    ON CONFLICT (id) DO NOTHING;
  END IF;

  IF v_sofi_id IS NOT NULL THEN
    INSERT INTO public.propuestas_peliculas (id, usuario_id, usuario_nombre, usuario_email, titulo, sinopsis, justificacion, estado, motivo_rechazo, created_at, fecha_resolucion)
    VALUES
      ('f8000000-0000-4000-8000-000000000005', v_sofi_id, 'Sofía Valenzuela', 'cliente@lumina.com', 'El Secreto de sus Ojos (Edición Aniversario)', 'Un empleado judicial retirado escribe una novela sobre un crimen sin resolver de 1974.', 'Ganadora del Oscar y muy pedida por toda la comunidad del cine.', 'aprobada', NULL, now() - interval '4 days', now() - interval '2 days'),
      ('f8000000-0000-4000-8000-000000000006', v_sofi_id, 'Sofía Valenzuela', 'cliente@lumina.com', 'Akira (1988 - Remasterización 4K)', 'En Neo-Tokyo en 2019, un joven motociclista desarrolla habilidades telequinéticas tras un experimento secreto.', 'Obra de culto de la animación japonesa con banda sonora espectacular.', 'rechazada', 'Los derechos regionales DCP se encuentran reservados hasta la próxima temporada.', now() - interval '7 days', now() - interval '5 days')
    ON CONFLICT (id) DO NOTHING;
  END IF;

  -- --------------------------------------------------------------------------
  -- B. LISTA DE ESPERA FIFO Y TURNO EXCLUSIVO DE 15 MINUTOS (RF-20 / RN-20)
  -- --------------------------------------------------------------------------
  IF v_fn_agotada1 IS NOT NULL AND v_cli1_id IS NOT NULL THEN
    INSERT INTO public.lista_espera_funciones (id, funcion_id, usuario_id, posicion, estado, creado_en)
    VALUES
      ('e5000000-0000-4000-8000-000000000001', v_fn_agotada1, v_cli1_id, 1, 'en_espera', now() - interval '50 minutes'),
      ('e5000000-0000-4000-8000-000000000002', v_fn_agotada1, COALESCE(v_cli2_id, v_cli1_id), 2, 'en_espera', now() - interval '38 minutes'),
      ('e5000000-0000-4000-8000-000000000003', v_fn_agotada1, COALESCE(v_cli3_id, v_cli1_id), 3, 'en_espera', now() - interval '24 minutes'),
      ('e5000000-0000-4000-8000-000000000004', v_fn_agotada1, COALESCE(v_cli4_id, v_cli1_id), 4, 'en_espera', now() - interval '11 minutes')
    ON CONFLICT (id) DO NOTHING;
  END IF;

  IF v_fn_agotada2 IS NOT NULL AND v_sofi_id IS NOT NULL AND v_cli1_id IS NOT NULL THEN
    INSERT INTO public.lista_espera_funciones (id, funcion_id, usuario_id, posicion, estado, creado_en)
    VALUES
      ('e5000000-0000-4000-8000-000000000005', v_fn_agotada2, v_cli1_id, 1, 'en_espera', now() - interval '65 minutes'),
      ('e5000000-0000-4000-8000-000000000006', v_fn_agotada2, v_sofi_id, 2, 'en_espera', now() - interval '42 minutes'),
      ('e5000000-0000-4000-8000-000000000007', v_fn_agotada2, COALESCE(v_cli2_id, v_cli1_id), 3, 'en_espera', now() - interval '19 minutes')
    ON CONFLICT (id) DO NOTHING;
  END IF;

  IF v_fn_turno IS NOT NULL AND v_sofi_id IS NOT NULL THEN
    INSERT INTO public.lista_espera_funciones (id, funcion_id, usuario_id, posicion, estado, notificado_en, expira_en, creado_en)
    VALUES
      ('e5000000-0000-4000-8000-000000000008', v_fn_turno, v_sofi_id, 1, 'notificado', now(), now() + interval '15 minutes', now() - interval '80 minutes')
    ON CONFLICT (id) DO UPDATE
    SET estado = 'notificado',
        notificado_en = now(),
        expira_en = now() + interval '15 minutes';
  END IF;

  -- --------------------------------------------------------------------------
  -- C. ESCENARIO DE CANCELACIÓN TÉCNICA DEL CINE Y REUBICACIÓN (RF-21 / RN-21)
  -- 1) Compra ya cancelada en cliente@lumina.com (muestra botón "Reubicarme")
  -- 2) Compras activas en la 4.ª función futura para cancelar la sala en vivo desde /admin
  -- --------------------------------------------------------------------------
  IF v_sofi_id IS NOT NULL AND v_fn_turno IS NOT NULL THEN
    INSERT INTO public.compras (id, usuario_id, monto_total, medio_pago, codigo_qr, estado_qr, puntos_otorgados)
    VALUES (v_compra_canc_id, v_sofi_id, 19000, 'MercadoPago / Tarjeta', 'LUMINA-QR-CANCEL01', 'cancelada', 19000)
    ON CONFLICT (codigo_qr) DO NOTHING;

    INSERT INTO public.entradas (id, compra_id, funcion_id, precio, codigo_butaca)
    VALUES
      ('e9000000-0000-4000-8000-000000000001', v_compra_canc_id, v_fn_turno, 9500, 'M18'),
      ('e9000000-0000-4000-8000-000000000002', v_compra_canc_id, v_fn_turno, 9500, 'M19')
    ON CONFLICT (id) DO NOTHING;
  END IF;

  IF v_fn_falla_tecnica IS NOT NULL AND v_sofi_id IS NOT NULL AND v_cli1_id IS NOT NULL THEN
    INSERT INTO public.compras (id, usuario_id, monto_total, medio_pago, codigo_qr, estado_qr, puntos_otorgados)
    VALUES
      (v_compra_tec1_id, v_sofi_id, 22000, 'MercadoPago / Tarjeta', 'LUMINA-QR-TECNICA1', 'valido', 22000),
      (v_compra_tec2_id, v_cli1_id, 19000, 'Billetera Virtual', 'LUMINA-QR-TECNICA2', 'valido', 19000)
    ON CONFLICT (codigo_qr) DO NOTHING;

    INSERT INTO public.entradas (id, compra_id, funcion_id, precio, codigo_butaca)
    VALUES
      ('e9000000-0000-4000-8000-000000000003', v_compra_tec1_id, v_fn_falla_tecnica, 11000, 'K5'),
      ('e9000000-0000-4000-8000-000000000004', v_compra_tec1_id, v_fn_falla_tecnica, 11000, 'K6'),
      ('e9000000-0000-4000-8000-000000000005', v_compra_tec2_id, v_fn_falla_tecnica, 9500, 'L10'),
      ('e9000000-0000-4000-8000-000000000006', v_compra_tec2_id, v_fn_falla_tecnica, 9500, 'L11')
    ON CONFLICT (id) DO NOTHING;
  END IF;

  -- --------------------------------------------------------------------------
  -- D. NOTIFICACIONES DE LOS 5 TIPOS DEL ESQUEMA (RF-12 / RNF-09)
  -- --------------------------------------------------------------------------
  IF v_sofi_id IS NOT NULL THEN
    INSERT INTO public.notificaciones_usuario (id, usuario_id, tipo, titulo, mensaje, leida, enlace, datos_adicionales, created_at)
    VALUES
      ('d4000000-0000-4000-8000-000000000001', v_sofi_id, 'espera_turno', '🎟️ ¡Turno habilitado por 15 min!', 'Se liberaron butacas en tu función en espera. Tenés 15 minutos de prioridad exclusiva para completar tu compra.', false, '/comprar/' || v_fn_turno::text, jsonb_build_object('funcionId', v_fn_turno), now() - interval '1 minute'),
      ('d4000000-0000-4000-8000-000000000002', v_sofi_id, 'recordatorio_2h', '⏰ ¡Tu función comienza pronto!', 'Recordá presentar tu código LUMINA-QR-AGOTADA1 al ingresar a la sala y retirar tu combo en el Candy Bar.', false, '/perfil?tab=compras', jsonb_build_object('codigoQr', 'LUMINA-QR-AGOTADA1'), now() - interval '25 minutes'),
      ('d4000000-0000-4000-8000-000000000003', v_sofi_id, 'recordatorio_24h', '📅 Mañana tenés función reservada', 'Tus entradas ya están listas para visualizar o descargar en PDF desde Mis Compras.', false, '/perfil?tab=compras', NULL, now() - interval '3 hours'),
      ('d4000000-0000-4000-8000-000000000004', v_sofi_id, 'ingreso_sala', '✅ Ingreso validado en puerta', 'Tu entrada LUMINA-QR-USADO99 fue escaneada correctamente en el acceso de sala.', true, '/perfil?tab=compras', NULL, now() - interval '1 day'),
      ('d4000000-0000-4000-8000-000000000005', v_sofi_id, 'cancelacion_cine', '⚠️ Función suspendida — Reintegro 100% acreditado', 'Acreditamos $19.000 ARS en tu Billetera Virtual por inconvenientes técnicos en sala. Tocá aquí para reubicarte.', false, '/cartelera?peliculaId=' || COALESCE(v_peli_id::text, ''), jsonb_build_object('peliculaId', v_peli_id, 'funcionId', v_fn_turno), now() - interval '2 days')
    ON CONFLICT (id) DO NOTHING;
  END IF;

  IF v_admin_id IS NOT NULL THEN
    INSERT INTO public.notificaciones_usuario (id, usuario_id, tipo, titulo, mensaje, leida, enlace, created_at)
    VALUES
      ('d4000000-0000-4000-8000-000000000006', v_admin_id, 'espera_turno', '📈 Alta demanda: 4 clientes en Lista de Espera', 'La primera función futura alcanzó el 100% de aforo y acumula 4 clientes en espera.', false, '/admin?tab=funciones', now() - interval '10 minutes')
    ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;

-- ============================================================================
-- 5. CRÉDITOS PENDIENTES DE INVITADOS POR SUSPENSIÓN TÉCNICA (RN-21.2)
-- ============================================================================
INSERT INTO public.creditos_pendientes_invitados (id, email, monto, motivo, pelicula_titulo, canjeado)
VALUES
  ('c9000000-0000-4000-8000-000000000001', 'invitado@lumina.com', 19000, 'Suspensión técnica de proyector láser en Sala 2', 'Función Nocturna 3D', false),
  ('c9000000-0000-4000-8000-000000000002', 'juan.perez@gmail.com', 14500, 'Mantenimiento eléctrico de emergencia — Reintegro 100% (RN-21.2)', 'Estreno Cartelera', false)
ON CONFLICT (id) DO NOTHING;

-- Recargar caché de esquema de PostgREST para impacto inmediato en la app
NOTIFY pgrst, 'reload schema';
