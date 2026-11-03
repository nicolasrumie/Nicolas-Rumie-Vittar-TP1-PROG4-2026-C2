# Guía de Especificaciones Técnicas y Plan de Implementación — RPP
## Ampliaciones del Recuperatorio (Primer Parcial) • Lúmina Cine 🎬🍿

> **Documento de Diseño Técnico y Arquitectura para Desarrollo**  
> **Asignatura:** Programación IV (UTN FRA) — Ciclo Lectivo 2026 (Comisión C2)  
> **Alumno:** Nicolás Rumie Vittar  
> **Objetivo:** Hoja de ruta exhaustiva, modular y reproducible para implementar en código las 4 ampliaciones del Recuperatorio del Primer Parcial sin fricción al retomar el proyecto.

---

## 📑 Índice de Contenidos

1. [Estrategia y Orden de Implementación](#1-estrategia-y-orden-de-implementación)
2. [Script SQL Maestro de Migración (Supabase DB)](#2-script-sql-maestro-de-migración-supabase-db)
3. [Punto 1: Propuestas de Películas por Clientes (RF-18 / RN-18)](#3-punto-1-propuestas-de-películas-por-clientes-rf-18--rn-18)
4. [Punto 2: Roles Administrativos Configurables (RF-19 / RN-19)](#4-punto-2-roles-administrativos-configurables-rf-19--rn-19)
5. [Punto 3: Lista de Espera para Funciones Agotadas (RF-20 / RN-20)](#5-punto-3-lista-de-espera-para-funciones-agotadas-rf-20--rn-20)
6. [Punto 4: Cancelación Masiva de Funciones por el Cine (RF-21 / RN-21)](#6-punto-4-cancelación-masiva-de-funciones-por-el-cine-rf-21--rn-21)
7. [Checklist de Demostración Práctica para la Defensa Oral](#7-checklist-de-demostración-práctica-para-la-defensa-oral)

---

## 1. Estrategia y Orden de Implementación

Para asegurar que el proyecto se mantenga con compilación limpia (`npm run build` en verde) y sin regresiones en las funcionalidades ya aprobadas, el desarrollo se divide en **4 Fases Secuenciales**:

```mermaid
flowchart TD
    Fase1["Fase 1: Base de Datos en Supabase<br/>(Tablas, Índices Únicos, RLS y RPC Atómica)"] --> Fase2["Fase 2: Modelos y Repositorios en Angular<br/>(Data Access Layer desacoplada)"]
    Fase2 --> Fase3["Fase 3: Servicios y Lógica de Negocio<br/>(Signals reactivas y reglas RN-18 a RN-21)"]
    Fase3 --> Fase4["Fase 4: Componentes de Interfaz de Usuario<br/>(Modales, Pestañas Admin, Perfil y Notificaciones)"]
```

---

## 2. Script SQL Maestro de Migración (Supabase DB)

Este script debe ejecutarse en el **SQL Editor** del dashboard de Supabase (`iiaolgabbqhpnqoiaino`) antes de comenzar a escribir el código en Angular.

```sql
-- ============================================================================
-- MIGRACIÓN INTEGRAL RPP: LUMINA CINE
-- ============================================================================

-- 1. TABLA: propuestas_peliculas (RF-18 / RN-18)
CREATE TABLE IF NOT EXISTS public.propuestas_peliculas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cliente_id UUID NOT NULL REFERENCES public.perfiles(id) ON DELETE CASCADE,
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
ADD COLUMN IF NOT EXISTS rol_admin_id UUID REFERENCES public.roles_administrativos(id) ON DELETE SET NULL;

-- 3. TABLA: lista_espera_funciones (RF-20 / RN-20)
CREATE TABLE IF NOT EXISTS public.lista_espera_funciones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    funcion_id UUID NOT NULL REFERENCES public.funciones(id) ON DELETE CASCADE,
    usuario_id UUID NOT NULL REFERENCES public.perfiles(id) ON DELETE CASCADE,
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

-- 4. TABLA: notificaciones_usuario (Comunicación Post-Cancelación y Turnos de Compra)
CREATE TABLE IF NOT EXISTS public.notificaciones_usuario (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID NOT NULL REFERENCES public.perfiles(id) ON DELETE CASCADE,
    titulo TEXT NOT NULL,
    mensaje TEXT NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('espera', 'cancelacion_cine', 'sistema', 'credito')),
    leida BOOLEAN DEFAULT false,
    metadata JSONB DEFAULT '{}'::jsonb,
    creada_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- Soportar estado de cancelación en funciones
ALTER TABLE public.funciones 
ADD COLUMN IF NOT EXISTS estado TEXT DEFAULT 'activa',
ADD COLUMN IF NOT EXISTS motivo_cancelacion TEXT;

-- 5. FUNCIÓN ALMACENADA RPC ATÓMICA (ACID): cancelar_funcion_cine (RF-21 / RN-21)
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
    -- Validar existencia
    SELECT f.pelicula_id, p.titulo INTO v_pelicula_id, v_pelicula_titulo
    FROM public.funciones f
    JOIN public.peliculas p ON p.id = f.pelicula_id
    WHERE f.id = p_funcion_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'La función solicitada no existe.';
    END IF;

    -- Iterar compras asociadas bloqueándolas para aislamiento serializable
    FOR r_compra IN
        SELECT DISTINCT c.id AS compra_id, c.usuario_id, c.monto_total
        FROM public.compras c
        JOIN public.entradas e ON e.compra_id = c.id
        WHERE e.funcion_id = p_funcion_id
          AND c.estado_qr != 'cancelado'
          AND c.usuario_id IS NOT NULL
        FOR UPDATE OF c
    LOOP
        -- Reembolso del 100% (Entradas + Candy Bar si lo hubiera)
        UPDATE public.perfiles
        SET saldo_credito = COALESCE(saldo_credito, 0) + r_compra.monto_total
        WHERE id = r_compra.usuario_id;

        -- Marcar compra como cancelada
        UPDATE public.compras
        SET estado_qr = 'cancelado'
        WHERE id = r_compra.compra_id;

        -- Notificar con metadata para reubicación asistida
        INSERT INTO public.notificaciones_usuario (usuario_id, titulo, mensaje, tipo, metadata)
        VALUES (
            r_compra.usuario_id,
            'Función Cancelada por Incidencias Técnicas',
            'La función de "' || v_pelicula_titulo || '" fue cancelada por: ' || p_motivo || '. Acreditamos $' || r_compra.monto_total || ' en tu billetera virtual para que puedas reubicarte.',
            'cancelacion_cine',
            jsonb_build_object(
                'funcion_id', p_funcion_id,
                'pelicula_id', v_pelicula_id,
                'reembolso', r_compra.monto_total
            )
        );

        v_total_afectados := v_total_afectados + 1;
        v_total_reembolsado := v_total_reembolsado + r_compra.monto_total;
    END LOOP;

    -- Liberar butacas físicas ocupadas
    DELETE FROM public.butacas
    WHERE funcion_id = p_funcion_id;

    -- Marcar función como cancelada
    UPDATE public.funciones
    SET estado = 'cancelada',
        motivo_cancelacion = p_motivo
    WHERE id = p_funcion_id;

    RETURN jsonb_build_object(
        'exito', true,
        'funcion_id', p_funcion_id,
        'usuarios_afectados', v_total_afectados,
        'monto_total_reembolsado', v_total_reembolsado
    );
EXCEPTION
    WHEN OTHERS THEN
        -- En caso de fallo en cualquier registro, se aborta la transacción completa (ACID)
        RAISE EXCEPTION 'Falla en la cancelación atómica: %', SQLERRM;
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
* `'modulo_funciones'`: Permite programar horarios y salas.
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
   * Inserta en `notificaciones_usuario` el aviso con la alerta push/toast.
4. **Temporizador de 15 Minutos:**
   * En `comprar.component.ts`, si el usuario activo es el usuario `notificado` para esa función, se le permite seleccionar la butaca liberada y se le muestra un temporizador regresivo:
     `⏰ Tu turno expira en: 14:32 min`.
   * Si pasan los 15 minutos sin comprar, su estado pasa a `expirado` y el turno avisa al siguiente usuario (`posicion = 2`).
5. **Vistas:**
   * **Perfil del Cliente (`perfil.component.html`):** Pestaña *"Mis Listas de Espera"* mostrando: Película, Sala, Fecha, Posición en cola y botón de compra activo si está notificado.
   * **Panel Admin (`admin.component.html`):** En la grilla de funciones programadas, badge con el número de usuarios en espera:  
     `👥 4 en espera`.

---

## 6. Punto 4: Cancelación Masiva de Funciones por el Cine (RF-21 / RN-21)

### 6.1 Ejecución Transaccional Atómica
1. **En `admin.component.html` (Tabla de Funciones):**
   * Junto a cada función, botón con confirmación modal:  
     `⚠️ Cancelar Función por Incidencia Técnica`.
   * Modal solicita motivo técnico (ej. *"Falla eléctrica en proyector"*, *"Avería en aire acondicionado"*).
2. **Invocación RPC en `funcion.repository.ts`:**
   ```typescript
   async cancelarFuncionCompleta(funcionId: string, motivo: string): Promise<{ exito: boolean; afectados?: number; reembolsado?: number }> {
     const { data, error } = await this.supabaseService.clientInstance.rpc('cancelar_funcion_cine', {
       p_funcion_id: funcionId,
       p_motivo: motivo
     });
     if (error || !data?.exito) return { exito: false };
     return { exito: true, afectados: data.usuarios_afectados, reembolsado: data.monto_total_reembolsado };
   }
   ```
3. **Flujo de Reubicación Asistida para el Espectador:**
   * El cliente recibe en su campana de notificaciones y en "Mis Compras":  
     `🚨 Tu función fue suspendida por problemas técnicos. Acreditamos $X.XXX en tu billetera virtual.`
   * Botón interactivo: **"🔄 Reubicarse en otra función"**.
   * Al hacer clic, navega a `/cartelera` con filtro automático de la **misma película**, y al elegir otra función el Checkout aplica por defecto el saldo crédito reembolsado para confirmar con 1 solo clic.

---

## 7. Checklist de Demostración Práctica para la Defensa Oral

Cuando defiendas el RPP ante el docente, podrás demostrar cada punto en menos de 2 minutos siguiendo este guión:

| Paso | Requerimiento | Acción a Mostrar en Vivo |
| :---: | :--- | :--- |
| **1** | **Propuestas de Películas** | Entrar como Cliente ➔ Proponer un filme ➔ Mostrar que no deja enviar otra (RN-18.2) ➔ Entrar como Admin ➔ Aceptar propuesta ➔ Mostrar modal de alta con título y sinopsis precargados automáticamente. |
| **2** | **Roles Configurables** | Crear un rol llamado "Auditor" con acceso únicamente a "Reportes" ➔ Asignarlo a un usuario de prueba ➔ Iniciar sesión con ese usuario ➔ Mostrar que solo ve la pestaña de Reportes y que las demás están ocultas y bloqueadas. |
| **3** | **Lista de Espera** | Mostrar una función con aforo 100% ➔ Anotarse con un cliente (posición 1) ➔ Cancelar una entrada previa desde otro cliente ➔ Mostrar la notificación en tiempo real con la cuenta regresiva de 15 minutos en el perfil. |
| **4** | **Cancelación Masiva ACID** | En Admin, cancelar una función con compras existentes indicando el motivo ➔ Mostrar que las butacas quedan libres de inmediato ➔ Entrar al perfil del cliente y verificar que tiene el 100% reintegrado en `saldo_credito` (entradas + candy) y el botón para reubicarse. |

---
*Lúmina Cine 🎬🍿 — Documentación Técnica de Continuidad y Entrega de Recuperatorio*
