# Guía de Especificaciones Técnicas y Plan de Implementación — RPP
## Ampliaciones del Recuperatorio (Primer Parcial) • Lúmina Cine 🎬🍿

> **Documento de Diseño Técnico y Arquitectura para Desarrollo (Sincronizado con SRS Corregido)**  
> **Asignatura:** Programación IV (UTN FRA) — Ciclo Lectivo 2026 (Comisión C2 — División 141)  
> **Alumno:** Nicolás Rumie Vittar  
> **Fechas Clave:** TP1 Oficial: 13/10/2026 | Entrega RPP: 27/11/2026  
> **Objetivo:** Hoja de ruta exhaustiva, modular y reproducible para implementar en código las 4 ampliaciones del Recuperatorio del Primer Parcial sin fricción al retomar el proyecto.

---

## 📑 Índice de Contenidos

1. [Estrategia y Orden de Implementación](#1-estrategia-y-orden-de-implementación)
2. [Script SQL Maestro de Migración (Supabase DB) — CORREGIDO](#2-script-sql-maestro-de-migración-supabase-db---corregido)
3. [Punto 1: Propuestas de Películas por Clientes (RF-18 / RN-18)](#3-punto-1-propuestas-de-películas-por-clientes-rf-18--rn-18)
4. [Punto 2: Roles Administrativos Configurables (RF-19 / RN-19)](#4-punto-2-roles-administrativos-configurables-rf-19--rn-19)
5. [Punto 3: Lista de Espera para Funciones Agotadas (RF-20 / RN-20)](#5-punto-3-lista-de-espera-para-funciones-agotadas-rf-20--rn-20)
6. [Punto 4: Cancelación Masiva de Funciones por el Cine (RF-21 / RN-21) — CORREGIDO](#6-punto-4-cancelación-masiva-de-funciones-por-el-cine-rf-21--rn-21---corregido)
7. [Checklist de Demostración Práctica para la Defensa Oral](#7-checklist-de-demostración-práctica-para-la-defensa-oral)

---

## 1. Estrategia y Orden de Implementación

Para asegurar que el proyecto se mantenga con compilación limpia (`npm run build` en verde) y sin regresiones en las funcionalidades ya aprobadas, el desarrollo se divide en **4 Fases Secuenciales**:

```mermaid
flowchart TD
    Fase1["Fase 1: Base de Datos en Supabase<br/>(Tablas, Índices Únicos, RLS y RPC Atómica ACID con soporte de Invitados y Puntos)"] --> Fase2["Fase 2: Modelos y Repositorios en Angular<br/>(Data Access Layer desacoplada)"]
    Fase2 --> Fase3["Fase 3: Servicios y Lógica de Negocio<br/>(Signals reactivas y reglas RN-18 a RN-21)"]
    Fase3 --> Fase4["Fase 4: Componentes de Interfaz de Usuario<br/>(Modales, Pestañas Admin, Perfil y Notificaciones)"]
```

---

## 2. Script SQL Maestro de Migración (Supabase DB) — CORREGIDO

Este script debe ejecutarse en el **SQL Editor** del dashboard de Supabase (`iiaolgabbqhpnqoiaino`) antes de comenzar a escribir el código en Angular. Incluye el resguardo para usuarios invitados (`creditos_pendientes_invitados`), el catálogo configurable de fidelización, el soporte de tipos de notificación y la reversión de puntos.

```sql
-- ============================================================================
-- MIGRACIÓN INTEGRAL RPP: LUMINA CINE (CORREGIDO)
-- ============================================================================

-- 1. TABLA: propuestas_peliculas (RF-18 / RN-18)
CREATE TABLE IF NOT EXISTS public.propuestas_peliculas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cliente_id UUID NOT NULL REFERENCES public.perfiles (id) ON DELETE CASCADE,
    titulo TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    motivo TEXT NOT NULL,
    estado TEXT NOT NULL CHECK (estado IN ('pendiente', 'aprobada', 'rechazada')) DEFAULT 'pendiente',
    motivo_resolucion TEXT,
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()),
    evaluado_en TIMESTAMP WITH TIME ZONE
);

-- RN-18.2: Garantía de base de datos para máx. 1 propuesta activa/pendiente por cliente
CREATE UNIQUE INDEX IF NOT EXISTS idx_propuesta_unica_pendiente 
ON public.propuestas_peliculas (cliente_id) 
WHERE (estado = 'pendiente');

-- 2. TABLA: roles_administrativos (RF-19 / RN-19)
CREATE TABLE IF NOT EXISTS public.roles_administrativos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre TEXT NOT NULL UNIQUE,
    descripcion TEXT,
    permisos JSONB NOT NULL DEFAULT '[]'::jsonb,
    activo BOOLEAN DEFAULT true,
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- Vincular rol configurable en la tabla de perfiles
ALTER TABLE public.perfiles 
ADD COLUMN IF NOT EXISTS rol_admin_id UUID REFERENCES public.roles_administrativos (id) ON DELETE SET NULL;

-- 3. TABLA: lista_espera_funciones (RF-20 / RN-20)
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

-- RN-20.2: Solo una inscripción activa por usuario por función
CREATE UNIQUE INDEX IF NOT EXISTS idx_espera_usuario_funcion 
ON public.lista_espera_funciones (funcion_id, usuario_id) 
WHERE (estado IN ('en_espera', 'notificado'));

-- 4. TABLA: notificaciones_usuario (RF-12 / RN-12 / RPP - CORREGIDO)
CREATE TABLE IF NOT EXISTS public.notificaciones_usuario (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES public.perfiles (id) ON DELETE CASCADE,
    titulo TEXT NOT NULL,
    mensaje TEXT NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('espera_turno', 'cancelacion_cine', 'recordatorio_24h', 'recordatorio_2h', 'ingreso_sala')),
    leido BOOLEAN DEFAULT false,
    metadata JSONB DEFAULT '{}'::jsonb,
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- 5. TABLA: creditos_pendientes_invitados (RN-21.2 / Compras Anónimas - CORREGIDO)
CREATE TABLE IF NOT EXISTS public.creditos_pendientes_invitados (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    compra_id UUID NOT NULL REFERENCES public.compras (id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    monto NUMERIC(12,2) NOT NULL,
    motivo TEXT NOT NULL,
    canjeado BOOLEAN DEFAULT false,
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- 6. SOPORTE DE ESTADO DE CANCELACIÓN EN FUNCIONES
ALTER TABLE public.funciones 
ADD COLUMN IF NOT EXISTS estado TEXT DEFAULT 'activa',
ADD COLUMN IF NOT EXISTS motivo_cancelacion TEXT;

-- 7. FUNCIÓN ALMACENADA RPC ATÓMICA (ACID): cancelar_funcion_cine (RF-21 / RN-21 - CORREGIDO)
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

    -- 2. Iterar compras asociadas (registradas y anónimas) con bloqueo FOR UPDATE
    FOR r_compra IN
        SELECT DISTINCT c.id AS compra_id, c.usuario_id, c.email_contacto, c.monto_total,
                        COALESCE(c.puntos_canjeados, 0) AS puntos_canjeados,
                        COALESCE(c.puntos_acumulados, 0) AS puntos_acumulados
        FROM public.compras c
        JOIN public.entradas e ON e.compra_id = c.id
        WHERE e.funcion_id = p_funcion_id
          AND c.estado_qr != 'cancelado'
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
            -- Caso Usuario Invitado: Crédito resguardado a su email
            INSERT INTO public.creditos_pendientes_invitados (compra_id, email, monto, motivo)
            VALUES (r_compra.compra_id, r_compra.email_contacto, r_compra.monto_total, p_motivo);
        END IF;

        -- Marcar compra como cancelada (QR invalidado)
        UPDATE public.compras
        SET estado_qr = 'cancelado'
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
```

---

## 3. Punto 1: Propuestas de Películas por Clientes (RF-18 / RN-18)

### 3.1 Modelo de Datos TypeScript (`src/app/core/models/propuesta.model.ts`)
```typescript
export interface PropuestaPelicula {
  id: string;
  clienteId: string;
  clienteNombre?: string;
  clienteEmail?: string;
  titulo: string;
  descripcion: string;
  motivo: string;
  estado: 'pendiente' | 'aprobada' | 'rechazada';
  motivoResolucion?: string;
  creadoEn: string;
}
```

### 3.2 Repositorio de Datos (`src/app/core/repositories/propuesta.repository.ts`)
* `obtenerPropuestaPendiente(clienteId: string)`: Verifica si el cliente ya tiene una propuesta activa para bloquear preventivamente el formulario (RN-18.2).
* `crearPropuesta(dto)`: Inserta en `propuestas_peliculas`. Si la DB retorna error de índice único, informar: *"Ya posees una propuesta pendiente de revisión"*.
* `obtenerTodasAdmin()`: Trae todas las propuestas ordenadas por `creado_en DESC` para la bandeja del administrador.
* `actualizarEstado(id: string, estado: 'aprobada' | 'rechazada', motivo?: string)`: Modifica el estado de la propuesta.

### 3.3 Interfaz de Usuario (UI/UX)
1. **Lado Cliente:**
   * En `/cartelera` o en `/perfil` (pestaña *"Proponer Película"*): Formulario con campos Título, Sinopsis/Descripción y Justificación.
   * Si el usuario ya tiene una propuesta pendiente, el formulario se reemplaza por una tarjeta informativa que muestra la propuesta enviada y el estado *"En evaluación por el equipo de Lúmina Cine"*.
2. **Lado Administrador (`/admin`):**
   * Nueva pestaña o sección: **"Propuestas de Clientes"**.
   * Tabla con filtros (Todas / Pendientes / Aprobadas / Rechazadas).
   * Botón **"Rechazar"**: abre pequeño prompt de confirmación.
   * Botón **"Aceptar Propuesta"**:
     * Cambia el estado a `aprobada`.
     * Ejecuta:
       ```typescript
       this.peliculaForm.set({
         titulo: propuesta.titulo,
         sinopsis: propuesta.descripcion,
         duracionMinutos: 120,
         clasificacionEtaria: 'ATP',
         posterUrl: '',
         esPreventa: false,
         generos: ['Drama'],
         formatos: ['2D'],
         idiomas: ['subtitulada']
       });
       this.tabActiva.set('peliculas');
       this.modalPeliculaAbierto.set(true);
       ```
     * El administrador solo completa el póster y la duración, con los datos del usuario precargados.

---

## 4. Punto 2: Roles Administrativos Configurables (RF-19 / RN-19)

### 4.1 Definición de Módulos y Permisos
Cada rol define un array de strings `permisos` con cualquiera de las siguientes claves:
* `'modulo_peliculas'`: Permite ver y editar películas y preventas.
* `'modulo_candy'`: Permite ver y editar productos del Candy Bar.
* `'modulo_funciones'`: Permite programar horarios y salas (respetando los 30 min obligatorios de limpieza de RN-05 / RF-15).
* `'modulo_reportes'`: Permite ver métricas de recaudación y taquilla.
* `'modulo_propuestas'`: Permite gestionar sugerencias de clientes.
* `'modulo_roles'`: Permite crear nuevos roles y asignarlos a usuarios (solo Superadmin).

### 4.2 Repositorio de Roles (`src/app/core/repositories/rol-admin.repository.ts`)
* `obtenerRoles()`: Lista todos los roles existentes.
* `crearRol(nombre, descripcion, permisos: string[])`: Inserta un nuevo rol.
* `asignarRolAUsuario(usuarioId: string, rolAdminId: string | null)`: Actualiza `perfiles.rol_admin_id`.
* `obtenerUsuariosConRoles()`: Retorna lista de usuarios con su `rol_admin_id` y nombre del rol.

### 4.3 Control de Permisos en Frontend
* En `AuthService`:
  ```typescript
  tienePermisoAdmin(modulo: string): boolean {
    const usr = this.usuario();
    if (!usr || usr.rol !== 'admin') return false;
    // Si no tiene rol sectorial asignado, es Superadmin (acceso a todo)
    if (!usr.rolAdminId || !usr.permisosAdmin) return true;
    return usr.permisosAdmin.includes(modulo);
  }
  ```
* En `admin.component.html`:
  * Envolver cada botón de pestaña en:
    ```html
    @if (authService.tienePermisoAdmin('modulo_peliculas')) {
      <button (click)="setTab('peliculas')">ABM Películas</button>
    }
    @if (authService.tienePermisoAdmin('modulo_reportes')) {
      <button (click)="setTab('reportes')">Reportes & Estadísticas</button>
    }
    ```
* Guardián de ruta: `adminSectionGuard` que intercepta la navegación y bloquea si el usuario no tiene habilitado el módulo al que intenta acceder por URL directa.

---

## 5. Punto 3: Lista de Espera para Funciones Agotadas (RF-20 / RN-20)

### 5.1 Flujo Operativo y de Datos
1. **Detección de Aforo 100%:**
   * En `comprar.component.ts`: si `butacasOcupadasDB().size === totalButacasSala`, se activa el modo "Aforo Agotado".
   * El botón "Continuar al Candy Bar" se reemplaza por:  
     `📋 Anotarme en Lista de Espera`.
2. **Inscripción FIFO:**
   * Inserta en `lista_espera_funciones` calculando `posicion = (COUNT actual) + 1`.
   * Feedback visual al cliente: *"Te anotaste exitosamente. Tu posición actual es la N.º X"*.
3. **Despacho de Turno por Liberación:**
   * Cuando un usuario cancela su compra (mediante `cancelar_compra`), se liberan butacas.
   * La lógica busca al primer registro con `estado = 'en_espera'` ordenado por `posicion ASC`.
   * Actualiza dicho registro:
     * `estado = 'notificado'`
     * `notificado_en = now()`
     * `expira_en = now() + interval '15 minutes'`
   * Inserta en `notificaciones_usuario` el aviso con la alerta push/toast (`tipo = 'espera_turno'`).
4. **Temporizador de 15 Minutos:**
   * En `comprar.component.ts`, si el usuario activo es el usuario `notificado` para esa función, se le permite seleccionar la butaca liberada y se le muestra un temporizador regresivo:
     `⏰ Tu turno expira en: 14:32 min`.
   * Si pasan los 15 minutos sin comprar, su estado pasa a `expirado` y el turno avisa al siguiente usuario (`posicion = 2`).
5. **Vistas:**
   * **Perfil del Cliente (`perfil.component.html`):** Pestaña *"Mis Listas de Espera"* mostrando: Película, Sala, Fecha, Posición en cola y botón de compra activo si está notificado.
   * **Panel Admin (`admin.component.html`):** En la grilla de funciones programadas, badge con el número de usuarios en espera:  
     `👥 4 en espera`.

---

## 6. Punto 4: Cancelación Masiva de Funciones por el Cine (RF-21 / RN-21) — CORREGIDO

### 6.1 Ejecución Transaccional Atómica y Cobertura Integral
1. **En `admin.component.html` (Tabla de Funciones):**
   * Junto a cada función, botón con confirmación modal:  
     `⚠️ Cancelar Función por Incidencia Técnica`.
   * Modal solicita motivo técnico (ej. *"Falla eléctrica en proyector"*, *"Avería en aire acondicionado"*).
2. **Invocación RPC en `funcion.repository.ts`:**
   ```typescript
   async cancelarFuncionCompleta(funcionId: string, motivo: string): Promise<{ exito: boolean; comprasCanceladas?: number; reembolsado?: number }> {
     const { data, error } = await this.supabaseService.clientInstance.rpc('cancelar_funcion_cine', {
       p_funcion_id: funcionId,
       p_motivo: motivo
     });
     if (error || data?.resultado !== 'exito') {
       return { exito: false };
     }
     return {
       exito: true,
       comprasCanceladas: data.compras_canceladas,
       reembolsado: data.monto_reembolsado
     };
   }
   ```
3. **Tratamiento Dual de Clientes:**
   * **Usuarios Registrados:** El 100% se acredita en `perfiles.saldo_credito`. Los puntos canjeados se reincorporan y los acumulados preventivamente se descuentan. Reciben notificación en `notificaciones_usuario` con `tipo = 'cancelacion_cine'`.
   * **Usuarios Invitados:** El importe total queda resguardado en `creditos_pendientes_invitados` vinculado al `email_contacto` para su canje posterior.
4. **Flujo de Reubicación Asistida para el Espectador:**
   * El cliente recibe en su campana de notificaciones y en "Mis Compras":  
     `🚨 Tu función fue suspendida por problemas técnicos. Acreditamos $X.XXX en tu billetera virtual.`
   * Botón interactivo: **"🔄 Reubicarse en otra función"**.
   * Al hacer clic, navega a `/cartelera` con filtro automático de la **misma película**, y al elegir otra función el Checkout aplica por defecto el saldo crédito reembolsado para confirmar con 1 solo clic.

---

## 7. Checklist de Demostración Práctica para la Defensa Oral

Cuando defiendas el RPP ante el docente, podrás demostrar cada punto en menos de 2 minutos siguiendo este guión:

| Paso | Requerimiento | Acción a Mostrar en Vivo |
| :---: | :--- | :--- |
| **1** | **Intervalo de 30 Minutos** | En Admin, intentar programar una función que comience a menos de 30 minutos de que termine la anterior en la misma sala ➔ Mostrar bloqueo en pantalla: *"⛔ CONFLICTO EN SALA... (+ 30 min limpieza)"*. |
| **2** | **Propuestas de Películas** | Entrar como Cliente ➔ Proponer un filme ➔ Mostrar que no deja enviar otra (RN-18.2) ➔ Entrar como Admin ➔ Aceptar propuesta ➔ Mostrar modal de alta con título y sinopsis precargados automáticamente. |
| **3** | **Roles Configurables** | Crear un rol llamado "Auditor" con acceso únicamente a "Reportes" ➔ Asignarlo a un usuario de prueba ➔ Iniciar sesión con ese usuario ➔ Mostrar que solo ve la pestaña de Reportes y que las demás están ocultas y bloqueadas. |
| **4** | **Lista de Espera** | Mostrar una función con aforo 100% ➔ Anotarse con un cliente (posición 1) ➔ Cancelar una entrada previa desde otro cliente ➔ Mostrar la notificación en tiempo real con la cuenta regresiva de 15 minutos en el perfil. |
| **5** | **Cancelación Masiva ACID** | En Admin, cancelar una función con compras existentes indicando el motivo ➔ Mostrar que las butacas quedan libres de inmediato ➔ Entrar al perfil del cliente y verificar que tiene el 100% reintegrado en `saldo_credito` (entradas + candy) y el botón para reubicarse. |

---
*Lúmina Cine 🎬🍿 — Documentación Técnica de Continuidad y Entrega de Recuperatorio — UTN FRA 2026*
