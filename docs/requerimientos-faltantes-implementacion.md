# Requerimientos Faltantes de Implementación en Código
## Lúmina Cine 🎬🍿 — Instancia Recuperatorio del Primer Parcial (RPP 2026)

> **Documento de Especificación Operativa y Plan de Construcción en Código**  
> **Asignatura:** Programación IV — División 141 (Comisión C2) — UTN FRA  
> **Alumno:** Nicolás Rumie Vittar  
> **Objetivo:** Inventario exhaustivo y detallado de cada requerimiento funcional, regla de negocio y componente que aún debe ser programado en la aplicación web para cumplir al 100% con la entrega del RPP.

---

## 📑 Tabla de Contenidos

1. [Resumen del Estado del Proyecto](#1-resumen-del-estado-del-proyecto)
2. [Punto 1: Propuestas de Películas por Clientes (RF-18 / RN-18)](#2-punto-1-propuestas-de-películas-por-clientes-rf-18--rn-18)
3. [Punto 2: Fidelización y Canje por Catálogo Configurable (RN-08)](#3-punto-2-fidelización-y-canje-por-catálogo-configurable-rn-08)
4. [Punto 3: Centro de Notificaciones al Usuario y Push (RF-12 / RNF-09)](#4-punto-3-centro-de-notificaciones-al-usuario-y-push-rf-12--rnf-09)
5. [Punto 4: Resguardo y Devolución para Invitados por Email (RN-21.2)](#5-punto-4-resguardo-y-devolución-para-invitados-por-email-rn-212)
6. [Punto 5: Roles Administrativos Configurables con RBAC Granular (RF-19 / RN-19)](#6-punto-5-roles-administrativos-configurables-con-rbac-granular-rf-19--rn-19)
7. [Punto 6: Lista de Espera para Funciones Agotadas (RF-20 / RN-20)](#7-punto-6-lista-de-espera-para-funciones-agotadas-rf-20--rn-20)
8. [Punto 7: Cancelación Masiva de Funciones por el Cine con Rollback ACID (RF-21 / RN-21)](#8-punto-7-cancelación-masiva-de-funciones-por-el-cine-con-rollback-acid-rf-21--rn-21)
9. [Matriz de Archivos a Crear / Modificar](#9-matriz-de-archivos-a-crear--modificar)
10. [Plan de Trabajo y Orden de Ejecución Recomendado](#10-plan-de-trabajo-y-orden-de-ejecución-recomendado)

---

## 1. Resumen del Estado del Proyecto

### ✅ Lo que ya está implementado y funcionando en la app:
* **Autenticación Dual**: Inicio tradicional por correo y contraseña + inicio federado con Google (OAuth con Supabase).
* **Registro de Clientes (7 Campos Mandatorios)**: Captura reactiva de Nombre, Apellido, Email/Password, Fecha de nacimiento con `edadMinimaValidator`, Grupo y factor sanguíneo, Color de ojos y Días de vacaciones.
* **Cartelera y Butacas en Tiempo Real**: Mapa interactivo de 20x28 con filas accesibles (J y K) y VIP (R, S, T), y prevención de asiento aislado.
* **Intervalo de Limpieza de 30 Minutos**: Validación estricta que prohíbe solapamiento de funciones en la misma sala (+30 min de limpieza).
* **Preventas Parametrizables**: Detección de ventana de 7 días, cálculo automático del 30% de descuento (`precio_preventa`) y retorno al precio nominal tras estreno.
* **Control de Acceso y Candy Bar**: Escaneo de QR unificado para validación parcial o total.

---

### ⏳ Lo que falta programar en el código (Detalle a continuación):

---

## 2. Punto 1: Propuestas de Películas por Clientes (RF-18 / RN-18)

> **¿Está contemplado en la documentación?**  
> **SÍ, al 100%.** Es el primer gran requisito del RPP y se encuentra formalizado en las especificaciones (`RF-18 / RN-18`). Sin embargo, **aún no está programado en la interfaz de usuario de Angular**.

### Reglas de Negocio a Implementar:
* **RN-18.1 (Elegibilidad)**: Solo pueden proponer películas los clientes con sesión iniciada (`ACT-02`). Si un invitado ingresa a la sección, se le ofrece iniciar sesión o registrarse.
* **RN-18.2 (Propuesta Única Pendiente)**: Cada cliente puede tener como **máximo una (1) propuesta en estado `pendiente` a la vez**. Hasta que el administrador no la resuelva (`aprobada` o `rechazada`), el formulario se bloquea y muestra el estado de la propuesta activa.
* **RN-18.3 (Campos Obligatorios)**:
  * Título de la película (2 a 120 caracteres).
  * Sinopsis o Descripción general (10 a 600 caracteres).
  * Motivo o Justificación de por qué debería proyectarse (10 a 600 caracteres).
* **RN-18.4 (Flujo Administrativo con Precarga)**:
  * En el panel `/admin`, el personal con permisos revisa la bandeja de propuestas recibidas.
  * Si pulsa **"Rechazar"**: se solicita motivo opcional y se marca como rechazada.
  * Si pulsa **"Aceptar Propuesta"**: la propuesta muta a aprobada y el sistema **redirige automáticamente a la pestaña "Películas" abriendo el modal de "Crear Película" con el Título y la Sinopsis ya precargados**, evitando que el administrador deba tipear de nuevo la información.

### Componentes y Archivos a Crear / Modificar:
1. `src/app/core/models/propuesta.model.ts`: Interfaz TypeScript `PropuestaPelicula`.
2. `src/app/core/repositories/propuesta.repository.ts`: Métodos CRUD contra Supabase (`propuestas_peliculas`) con fallback en LocalStorage.
3. Formulario del Cliente: Nueva pestaña *"Sugerir Película"* en [`perfil.component.html`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/auth/perfil/perfil.component.html) o botón en [`cartelera.component.html`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/cartelera/cartelera.component.html).
4. Bandeja del Administrador: Nueva pestaña *"Propuestas de la Comunidad"* en [`admin.component.html`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/admin/admin.component.html) con acciones Rechazar y Aceptar (con precarga).

---

## 3. Punto 2: Fidelización y Canje por Catálogo Configurable (RN-08)

> **Observación Crítica Docente**: Los puntos **no deben funcionar como dinero en efectivo o descuento plano** ($1 ARS = 1 punto directo sobre el total). Deben canjearse por **artículos o entradas específicas** de un catálogo.

### Reglas de Negocio a Implementar:
* **Acumulación**: Se mantiene 1 punto por cada peso ($1 ARS) gastado en compras pagadas con dinero real.
* **Canje por Catálogo**:
  * En la base de datos y catálogo de Candy Bar, cada producto/combo tiene un campo opcional: `puntos_canje` (ej. Pochoclos Grandes = 3.500 puntos, Combo Clásico = 5.000 puntos).
  * En el panel Admin se debe poder configurar cuántos puntos cuesta canjear cada ítem.
  * En la interfaz del Candy Bar (`candy-bar.component.html`), se elimina el slider de plata y se agrega un botón:  
    `✨ Canjear por 3.500 pts`.
  * Al hacer clic, el producto se añade al carrito con **precio $0 ARS**, indicando que se debitarán 3.500 puntos al confirmar la orden.
  * Si el cliente no posee suficientes puntos, el botón de canje aparece inhabilitado indicando los puntos faltantes.

### Componentes y Archivos a Modificar:
1. [`src/app/core/services/compra.service.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/services/compra.service.ts): Quitar la lógica del descuento plano monetario por puntos; agregar la gestión de ítems canjeados por catálogo.
2. [`src/app/features/candy-bar/candy-bar.component.html`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/candy-bar/candy-bar.component.html): Reemplazar el slider por tarjetas de canje directo con puntos.
3. [`src/app/features/admin/admin.component.html`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/admin/admin.component.html): Campo numérico "Puntos para Canje" en el formulario de creación/edición de productos de confitería.

---

## 4. Punto 3: Centro de Notificaciones al Usuario y Push (RF-12 / RNF-09)

> **Problema Actual**: La app no tiene un centro de notificaciones visible para el cliente (solo existen mensajes toast efímeros en el admin).

### Reglas de Negocio a Implementar:
* **Campanita en el Header (`header.component.html`)**:
  * Icono de campana interactivo con un **badge rojo con el número de notificaciones no leídas**.
  * Al hacer clic, se abre un desplegable o modal con la lista de notificaciones ordenadas por fecha.
  * Botón para *"Marcar todas como leídas"*.
* **Los 4 Disparadores de Notificación Exigidos por el Documento**:
  1. **Recordatorio 24 horas antes**: Aviso con el nombre de la película, sala, horario y enlace al código QR.
  2. **Recordatorio 2 horas antes**: Alerta final de función próxima a comenzar.
  3. **Ingreso a Sala**: Notificación instantánea tras el escaneo exitoso del QR por el personal del cine.
  4. **Contingencias y Lista de Espera**: Aviso de cancelación técnica con saldo reintegrado o aviso de cupo disponible por 15 minutos en lista de espera.
* **RNF-09 (Web Push API / Service Worker)**: Emisión de notificaciones push del navegador para dispositivos de escritorio y móviles.

### Componentes y Archivos a Crear / Modificar:
1. `src/app/core/models/notificacion.model.ts`: Modelo TypeScript con tipos: `espera_turno`, `cancelacion_cine`, `recordatorio_24h`, `recordatorio_2h`, `ingreso_sala`.
2. `src/app/core/services/notificacion.service.ts`: Servicio reactivo para obtener, contar no leídas y marcar como leídas contra Supabase (`notificaciones_usuario`).
3. [`src/app/shared/components/header/header.component.html`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/components/header/header.component.html): Campanita interactiva con contador reactivo y panel flotante.

---

## 5. Punto 4: Resguardo y Devolución para Invitados por Email (RN-21.2)

> **Problema Actual**: Si se cancela una función, las compras de usuarios invitados (`usuario_id IS NULL`) quedan sin forma de ser reclamadas por el usuario en la interfaz.

### Reglas de Negocio a Implementar:
* Cuando el cine cancela una proyección, el crédito de las compras realizadas por invitados queda resguardado en la tabla `public.creditos_pendientes_invitados` vinculado a su `email_contacto`.
* **Redención en el Checkout / Candy Bar**:
  * En la pantalla de pago o confirmación de compra, debe existir un bloque colapsable:  
    `🎟️ ¿Tenés crédito pendiente por una función cancelada?`
  * El usuario invitado ingresa su correo electrónico y hace clic en *"Verificar Crédito"*.
  * Si existen registros en `creditos_pendientes_invitados` para ese correo con `canjeado = false`:
    * Se le informa: *"Tenés un crédito a favor de $X.XXX por cancelación técnica"*.
    * Botón *"Aplicar Crédito a esta Compra"*, descontando el importe del total a pagar y marcando el crédito como canjeado.

### Componentes y Archivos a Modificar:
1. `src/app/core/repositories/credito-invitado.repository.ts`: Métodos `verificarCreditoPorEmail(email)` y `canjearCredito(id, compraId)`.
2. [`src/app/features/candy-bar/candy-bar.component.html`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/candy-bar/candy-bar.component.html) o Paso de Checkout: Sección visual de verificación y aplicación de crédito por email para no registrados.

---

## 6. Punto 5: Roles Administrativos Configurables con RBAC Granular (RF-19 / RN-19)

### Reglas de Negocio a Implementar:
* **Matriz de 6 Módulos Independientes**:
  1. `modulo_peliculas`: Catálogo de películas, preventas y fichas técnicas.
  2. `modulo_candy`: Precios, stock y catálogo de canje de confitería.
  3. `modulo_funciones`: Programación de salas y horarios (+30 min de limpieza).
  4. `modulo_reportes`: Estadísticas financieras, ocupación y taquilla.
  5. `modulo_propuestas`: Revisión de sugerencias de películas enviadas por clientes.
  6. `modulo_roles`: Creación y asignación de roles a usuarios (exclusivo Superadmin).
* **Triple Restricción Perimetral**:
  1. **Visual**: Las pestañas no autorizadas quedan ocultas en el menú del panel admin.
  2. **Rutas (Guardián)**: Si un usuario intenta acceder por URL directa a una sección para la que no tiene permiso, `adminSectionGuard` lo redirige y muestra advertencia de permisos insuficientes.
  3. **Base de Datos**: Políticas RLS en Supabase que validan permisos en transacciones.

### Componentes y Archivos a Crear / Modificar:
1. `src/app/core/models/rol-admin.model.ts`: Modelo TypeScript `RolAdministrativo`.
2. `src/app/core/repositories/rol-admin.repository.ts`: Repositorio para ABM de roles y asignación a perfiles.
3. `src/app/core/guards/admin-section.guard.ts`: Guardián funcional de Angular para protección de rutas de administración.
4. [`src/app/features/admin/admin.component.html`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/admin/admin.component.html): Pestaña de gestión de roles y condición `@if (authService.tienePermiso('...'))` en cada pestaña.

---

## 7. Punto 6: Lista de Espera para Funciones Agotadas (RF-20 / RN-20)

### Reglas de Negocio a Implementar:
* **Detección de Aforo 100%**: Cuando todas las butacas de una función están reservadas (`butacas_disponibles == 0`).
* **Inscripción FIFO**: El botón de compra se reemplaza por *"Anotarme en Lista de Espera"*. Se guarda la inscripción en `lista_espera_funciones` asignando la posición secuencial cronológica (1, 2, 3...).
* **Turno con Reserva Exclusiva de 15 Minutos**:
  * Si un cliente cancela su entrada para esa función, la butaca **no sale a venta pública**.
  * Se notifica de inmediato al primer usuario de la fila (`posicion = 1`), asignándole `expira_en = now() + 15 min`.
  * El usuario notificado ve en su perfil y en la cartelera una cuenta regresiva: *"Tu turno expira en: 14:59 min"*.
  * Si el usuario compra dentro de ese lapso, la butaca es suya. Si pasan los 15 minutos sin comprar, su turno pasa a `expirado` y el sistema le da el turno automáticamente al segundo usuario de la fila (`posicion = 2`).
* **Visualización**:
  * En el perfil del cliente: Pestaña *"Mis Listas de Espera"* con su puesto en la fila.
  * En el panel admin: Contador de demanda (`"4 en espera"`) junto a cada función.

### Componentes y Archivos a Crear / Modificar:
1. `src/app/core/models/lista-espera.model.ts`: Modelo TypeScript `InscripcionListaEspera`.
2. `src/app/core/repositories/lista-espera.repository.ts`: Repositorio con métodos para anotarse, consultar puesto y despachar turno.
3. [`src/app/features/comprar/comprar.component.html`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/comprar/comprar.component.html): Botón condicional ante aforo 100% y temporizador de 15 minutos.
4. [`src/app/features/auth/perfil/perfil.component.html`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/auth/perfil/perfil.component.html): Pestaña de seguimiento de listas de espera.

---

## 8. Punto 7: Cancelación Masiva de Funciones por el Cine con Rollback ACID (RF-21 / RN-21)

### Reglas de Negocio a Implementar:
* **En el Panel Admin (`admin.component.html`)**:
  * Botón en la grilla de funciones: `⚠️ Cancelar Función por Incidencia Técnica`.
  * Diálogo modal solicitando el motivo técnico formal (ej. *"Avería en proyector láser"*, *"Corte del suministro eléctrico en Sala 2"*).
* **Ejecución Transaccional Atómica (RPC `cancelar_funcion_cine`)**:
  * Bloqueo serializable (`FOR UPDATE`) de todas las compras de la función.
  * **Reembolso del 100%**: Acredita tickets y artículos de Candy Bar en `saldo_credito` de los clientes registrados.
  * **Resguardo para Invitados**: Si la compra fue anónima, inserta el reintegro en `creditos_pendientes_invitados` asociado al email.
  * **Reversión de Puntos**: Devuelve los puntos canjeados al cliente y revoca los puntos acreditados por la compra cancelada.
  * **Liberación de Sala**: Elimina todas las butacas reservadas de esa función en la tabla `butacas`.
  * **Notificación Oficial con Reubicación en 1 Clic**: Envía notificación al usuario informando la contingencia con botón para elegir otra función de la misma película abonando con el crédito acreditado.
  * **Garantía ACID**: En caso de fallo en cualquier registro, se produce `ROLLBACK TOTAL` impidiendo estados inconsistentes.

### Componentes y Archivos a Modificar:
1. [`src/app/core/repositories/funcion.repository.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/repositories/funcion.repository.ts): Método `cancelarFuncionPorCine(funcionId, motivo)`.
2. [`src/app/features/admin/admin.component.html`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/admin/admin.component.html): Botón de cancelación masiva y modal de confirmación con motivo técnico.
3. [`src/app/features/auth/perfil/perfil.component.html`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/auth/perfil/perfil.component.html): Tarjeta de compra cancelada con botón directo *"🔄 Reubicarme en otra función"*.

---

## 9. Matriz de Archivos a Crear / Modificar

| Requerimiento | Archivos Nuevos a Crear | Archivos Existentes a Modificar |
| :--- | :--- | :--- |
| **1. Propuestas de Películas** | `src/app/core/models/propuesta.model.ts`<br>`src/app/core/repositories/propuesta.repository.ts` | `src/app/features/admin/admin.component.ts`<br>`src/app/features/admin/admin.component.html`<br>`src/app/features/auth/perfil/perfil.component.html` |
| **2. Puntos por Catálogo** | — | `src/app/core/services/compra.service.ts`<br>`src/app/features/candy-bar/candy-bar.component.ts`<br>`src/app/features/candy-bar/candy-bar.component.html`<br>`src/app/features/admin/admin.component.html` |
| **3. Notificaciones y Push** | `src/app/core/models/notificacion.model.ts`<br>`src/app/core/services/notificacion.service.ts` | `src/app/shared/components/header/header.component.ts`<br>`src/app/shared/components/header/header.component.html`<br>`src/app/shared/components/header/header.component.css` |
| **4. Crédito Invitados Email** | `src/app/core/repositories/credito-invitado.repository.ts` | `src/app/features/candy-bar/candy-bar.component.ts`<br>`src/app/features/candy-bar/candy-bar.component.html` |
| **5. Roles Configurables** | `src/app/core/models/rol-admin.model.ts`<br>`src/app/core/repositories/rol-admin.repository.ts`<br>`src/app/core/guards/admin-section.guard.ts` | `src/app/core/services/auth.service.ts`<br>`src/app/features/admin/admin.component.ts`<br>`src/app/features/admin/admin.component.html`<br>`src/app/app.routes.ts` |
| **6. Lista de Espera FIFO** | `src/app/core/models/lista-espera.model.ts`<br>`src/app/core/repositories/lista-espera.repository.ts` | `src/app/features/comprar/comprar.component.ts`<br>`src/app/features/comprar/comprar.component.html`<br>`src/app/features/auth/perfil/perfil.component.html`<br>`src/app/features/admin/admin.component.html` |
| **7. Cancelación Masiva ACID** | — | `src/app/core/repositories/funcion.repository.ts`<br>`src/app/features/admin/admin.component.ts`<br>`src/app/features/admin/admin.component.html`<br>`src/app/features/auth/perfil/perfil.component.html` |

---

## 10. Plan de Trabajo y Orden de Ejecución Recomendado

Para implementar cada requerimiento sin romper la aplicación y asegurando que `npm run build` se mantenga siempre en verde:

```mermaid
flowchart TD
    Paso1["Paso 1: Fidelización por Catálogo (RN-08)<br/>Eliminar slider de plata; agregar canje de productos con puntos"] --> Paso2["Paso 2: Centro de Notificaciones (RF-12)<br/>Campanita interactiva en Header con contador y panel desplegable"]
    Paso2 --> Paso3["Paso 3: Propuestas de Películas (RF-18 / RN-18)<br/>Formulario cliente + Bandeja admin con precarga de alta"]
    Paso3 --> Paso4["Paso 4: Crédito Invitados por Email (RN-21.2)<br/>Formulario en checkout para validar y aplicar saldo"]
    Paso4 --> Paso5["Paso 5: Roles Configurables RBAC (RF-19 / RN-19)<br/>ABM de roles, asignación y ocultamiento perimetral"]
    Paso5 --> Paso6["Paso 6: Lista de Espera FIFO (RF-20 / RN-20)<br/>Cola ante 0 butacas, ventana de 15 min y cuenta regresiva"]
    Paso6 --> Paso7["Paso 7: Cancelación Masiva por el Cine (RF-21 / RN-21)<br/>Botón admin, motivo técnico y ejecución atómica ACID"]
```

---
*Lúmina Cine 🎬🍿 — Plan Maestro de Requerimientos Faltantes de Implementación — UTN FRA 2026*

