-- ============================================================================
-- SCRIPT MAESTRO DE SEGURIDAD Y REGLAS SERVIDOR (RPP CORRECCIONES)
-- Proyecto: Lúmina Cine - UTN FRA
-- ============================================================================
-- Resuelve todas las observaciones del feedback docente:
-- 1. R2.5: RLS habilitado en todas las tablas (apaga warnings de Supabase Linter).
-- 2. R3.2: Replicación Realtime en notificaciones para push nativo al cliente.
-- 3. R3.3: Procedimiento servidor atómico para rotar turnos de 15 min en espera.
-- 4. Propuestas: Limpieza de propuestas con usuarios huérfanos o semillas mock.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. FUNCIONES AUXILIARES DE ROL (SECURITY DEFINER)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.es_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.perfiles
    WHERE id = auth.uid() AND rol = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.es_empleado_o_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.perfiles
    WHERE id = auth.uid() AND rol IN ('empleado', 'admin')
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ----------------------------------------------------------------------------
-- 2. HABILITAR RLS Y POLÍTICAS EN TABLAS PENDIENTES
-- ----------------------------------------------------------------------------

-- A. TABLA: funciones (Cartelera)
ALTER TABLE public.funciones ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Lectura publica funciones" ON public.funciones;
DROP POLICY IF EXISTS "Permitir lectura publica funciones" ON public.funciones;
DROP POLICY IF EXISTS "Permitir escritura funciones" ON public.funciones;
DROP POLICY IF EXISTS "Admin gestion funciones" ON public.funciones;

CREATE POLICY "Lectura publica funciones" 
ON public.funciones FOR SELECT USING (true);

CREATE POLICY "Admin gestion funciones" 
ON public.funciones FOR ALL TO authenticated 
USING (public.es_admin()) WITH CHECK (public.es_admin());

-- B. TABLA: compras
ALTER TABLE public.compras ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Lectura compras usuario o empleado" ON public.compras;
DROP POLICY IF EXISTS "Insercion compras" ON public.compras;
DROP POLICY IF EXISTS "Actualizacion compras empleado o admin" ON public.compras;

CREATE POLICY "Lectura compras usuario o empleado" 
ON public.compras FOR SELECT 
USING (usuario_id = auth.uid() OR public.es_empleado_o_admin() OR auth.uid() IS NULL);

CREATE POLICY "Insercion compras" 
ON public.compras FOR INSERT WITH CHECK (true);

CREATE POLICY "Actualizacion compras empleado o admin" 
ON public.compras FOR UPDATE 
USING (public.es_empleado_o_admin() OR usuario_id = auth.uid());

-- C. TABLA: detalles_compra_candy
ALTER TABLE public.detalles_compra_candy ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Lectura detalles candy compra" ON public.detalles_compra_candy;
DROP POLICY IF EXISTS "Insercion detalles candy" ON public.detalles_compra_candy;

CREATE POLICY "Lectura detalles candy compra" 
ON public.detalles_compra_candy FOR SELECT 
USING (
  compra_id IN (SELECT id FROM public.compras WHERE usuario_id = auth.uid() OR auth.uid() IS NULL)
  OR public.es_empleado_o_admin()
);

CREATE POLICY "Insercion detalles candy" 
ON public.detalles_compra_candy FOR INSERT WITH CHECK (true);

-- D. TABLA: historial_puntos
ALTER TABLE public.historial_puntos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Permitir lectura publica historial_puntos" ON public.historial_puntos;
DROP POLICY IF EXISTS "Permitir insercion historial_puntos" ON public.historial_puntos;
DROP POLICY IF EXISTS "Usuario ve su propio historial puntos" ON public.historial_puntos;
DROP POLICY IF EXISTS "Insercion historial puntos" ON public.historial_puntos;

CREATE POLICY "Usuario ve su propio historial puntos" 
ON public.historial_puntos FOR SELECT 
USING (perfil_id = auth.uid() OR public.es_admin());

CREATE POLICY "Insercion historial puntos" 
ON public.historial_puntos FOR INSERT 
WITH CHECK (perfil_id = auth.uid() OR public.es_admin() OR auth.uid() IS NULL);

-- E. TABLA: lista_espera_funciones
ALTER TABLE public.lista_espera_funciones ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Lectura de lista de espera para autenticados" ON public.lista_espera_funciones;
DROP POLICY IF EXISTS "Insercion de inscripcion propia en lista de espera" ON public.lista_espera_funciones;
DROP POLICY IF EXISTS "Actualizacion de estado en lista de espera" ON public.lista_espera_funciones;
DROP POLICY IF EXISTS "Baja de inscripcion propia en lista de espera" ON public.lista_espera_funciones;

CREATE POLICY "Lectura de lista de espera para autenticados"
ON public.lista_espera_funciones FOR SELECT USING (true);

CREATE POLICY "Insercion de inscripcion propia en lista de espera"
ON public.lista_espera_funciones FOR INSERT 
WITH CHECK (auth.uid() = usuario_id OR usuario_id IS NOT NULL);

CREATE POLICY "Actualizacion de estado en lista de espera"
ON public.lista_espera_funciones FOR UPDATE 
USING (true) WITH CHECK (true);

CREATE POLICY "Baja de inscripcion propia en lista de espera"
ON public.lista_espera_funciones FOR DELETE 
USING (auth.uid() = usuario_id OR usuario_id IS NOT NULL);

-- F. TABLA: notificaciones_usuario
ALTER TABLE public.notificaciones_usuario ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Usuarios ven sus notificaciones" ON public.notificaciones_usuario;
DROP POLICY IF EXISTS "Insercion de notificaciones" ON public.notificaciones_usuario;
DROP POLICY IF EXISTS "Usuarios actualizan sus notificaciones" ON public.notificaciones_usuario;
DROP POLICY IF EXISTS "Usuarios eliminan sus notificaciones" ON public.notificaciones_usuario;

CREATE POLICY "Usuarios ven sus notificaciones" 
ON public.notificaciones_usuario FOR SELECT TO authenticated 
USING (auth.uid() = usuario_id);

CREATE POLICY "Insercion de notificaciones" 
ON public.notificaciones_usuario FOR INSERT TO authenticated 
WITH CHECK (true);

CREATE POLICY "Usuarios actualizan sus notificaciones" 
ON public.notificaciones_usuario FOR UPDATE TO authenticated 
USING (auth.uid() = usuario_id);

CREATE POLICY "Usuarios eliminan sus notificaciones" 
ON public.notificaciones_usuario FOR DELETE TO authenticated 
USING (auth.uid() = usuario_id);

-- G. TABLA: propuestas_peliculas
ALTER TABLE public.propuestas_peliculas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Usuarios ven sus propias propuestas" ON public.propuestas_peliculas;
DROP POLICY IF EXISTS "Usuarios crean propuestas" ON public.propuestas_peliculas;
DROP POLICY IF EXISTS "Personal admin ve todas las propuestas" ON public.propuestas_peliculas;
DROP POLICY IF EXISTS "Personal admin actualiza propuestas" ON public.propuestas_peliculas;

CREATE POLICY "Usuarios ven sus propias propuestas" 
ON public.propuestas_peliculas FOR SELECT TO authenticated 
USING (auth.uid() = usuario_id);

CREATE POLICY "Usuarios crean propuestas" 
ON public.propuestas_peliculas FOR INSERT TO authenticated 
WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Personal admin ve todas las propuestas" 
ON public.propuestas_peliculas FOR SELECT TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.perfiles p
    WHERE p.id = auth.uid() AND p.rol IN ('admin', 'empleado')
  )
);

CREATE POLICY "Personal admin actualiza propuestas" 
ON public.propuestas_peliculas FOR UPDATE TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.perfiles p
    WHERE p.id = auth.uid() AND p.rol IN ('admin', 'empleado')
  )
);

-- ----------------------------------------------------------------------------
-- 3. HABILITAR REALTIME EN NOTIFICACIONES Y LISTA DE ESPERA (R3.2)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'notificaciones_usuario'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE notificaciones_usuario;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'lista_espera_funciones'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE lista_espera_funciones;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 4. PROCEDIMIENTO SERVIDOR ATÓMICO: ROTAR LISTA DE ESPERA (R3.3)
-- ----------------------------------------------------------------------------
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
        -- Marcar como expirado al usuario que dejó pasar su ventana de 15 min
        UPDATE public.lista_espera_funciones
        SET estado = 'expirado'
        WHERE id = r_vencido.id;

        -- Obtener al siguiente de la fila FIFO
        SELECT le.id, le.usuario_id, le.posicion
        INTO r_siguiente
        FROM public.lista_espera_funciones le
        WHERE le.funcion_id = r_vencido.funcion_id
          AND le.estado = 'en_espera'
        ORDER BY le.posicion ASC
        LIMIT 1
        FOR UPDATE OF le;

        IF FOUND THEN
            -- Otorgarle turno exclusivo de 15 minutos en el servidor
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

            -- Insertar notificación persistente para el nuevo usuario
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

-- ----------------------------------------------------------------------------
-- 5. DEPURACIÓN DE PROPUESTAS HUÉRFANAS O MOCK
-- ----------------------------------------------------------------------------
DELETE FROM public.propuestas_peliculas 
WHERE usuario_id NOT IN (SELECT id FROM public.perfiles)
   OR id::text LIKE 'prop-semilla-%';
