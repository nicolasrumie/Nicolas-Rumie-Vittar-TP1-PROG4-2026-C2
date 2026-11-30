componentes# Guía de Arquitectura, Funcionamiento y Catálogo de Archivos — Lumina Cine 🎬🍿

> **Proyecto:** Lumina Cine — Plataforma Web de Gestión y Venta Cinematográfica  
> **Cátedra:** Programación IV (Ciclo Lectivo 2026 - Comisión C2) — UTN FRA  
> **Alumno:** Nicolás Rumie Vittar  
> **Propósito:** Documento de fundamentación exhaustiva que explica qué hace cada archivo del sistema, cómo interactúan entre sí, qué decisiones de programación guiaron su construcción y cómo se despliega el flujo operativo paso a paso.

---

## 📑 Índice General
1. [Visión General del Negocio y Reglas Implementadas](#1-visión-general-del-negocio-y-reglas-implementadas)
2. [Decisiones de Programación y Justificación de Arquitectura](#2-decisiones-de-programación-y-justificación-de-arquitectura)
3. [Catálogo Exhaustivo de Archivos: Qué Hace Cada Uno y Cómo se Relacionan](#3-catálogo-exhaustivo-de-archivos-qué-hace-cada-uno-y-cómo-se-relacionan)
   - [3.1 Raíz y Configuración de la Aplicación](#31-raíz-y-configuración-de-la-aplicación)
   - [3.2 Capa Core: Modelos, Repositorios y Servicios Reactivos](#32-capa-core-modelos-repositorios-y-servicios-reactivos)
   - [3.3 Capa Features: Módulos de Usuario y Pantallas](#33-capa-features-módulos-de-usuario-y-pantallas)
   - [3.4 Capa Shared: Componentes Globales, Pipes, Directivas y Validadores](#34-capa-shared-componentes-globales-pipes-directivas-y-validadores)
   - [3.5 Scripts y Entornos de Ejecución](#35-scripts-y-entornos-de-ejecución)
4. [Flujos Operativos Paso a Paso: Traceo de Código en Vivo](#4-flujos-operativos-paso-a-paso-traceo-de-código-en-vivo)
   - [Flujo 1: Proceso de Compra y Emisión de QR (Cliente / Invitado)](#flujo-1-proceso-de-compra-y-emisión-de-qr-cliente--invitado)
   - [Flujo 2: Validación Física y Despacho en Sala/Candy (Operador / Empleado)](#flujo-2-validación-física-y-despacho-en-salacandy-operador--empleado)
   - [Flujo 3: Administración y Mantenimiento de Catálogos (Administrador)](#flujo-3-administración-y-mantenimiento-de-catálogos-administrador)
5. [Diagrama de Interconexión y Dependencias](#5-diagrama-de-interconexión-y-dependencias)

---

## 1. Visión General del Negocio y Reglas Implementadas

Lumina Cine resuelve de punta a punta la operación de un complejo multicine comercial. El sistema soporta 4 roles de usuario (`invitado`, `cliente`, `empleado`, `admin`) y cumple de forma estricta las 9 Reglas de Negocio fijadas en las especificaciones del trabajo práctico:

* **RN-01 (Restricción Etaria Estricta):** Clasificación oficial del INCAA (`ATP`, `+13`, `+16`, `+18`). El sistema emite advertencias visuales obligatorias (*"Menor con obligación de concurrir acompañado de un adulto responsable"*) y valida la edad del comprador.
* **RN-02 (Grilla Geométrica Estándar):** Grilla de 20 filas (letras A a T) distribuidas en bloques izquierdo (1-4), central (5-24) y derecho (25-28).
* **RN-03 (Accesibilidad Motriz):** Filas J y K con espacios físicos ampliados y tarifa estándar para espectadores con movilidad reducida.
* **RN-04 (Butacas VIP):** Filas R, S y T con butacas premium y recargo fijo de +$3.000 ARS sobre el precio base de la función.
* **RN-05 (Preventas Comerciales):** Identificación visual de estrenos en preventa y precios promocionales anticipados.
* **RN-06 (Prevención de Butaca Aislada):** Algoritmo algorítmico que impide confirmar compras que dejen un único asiento desocupado entre reservas o contra una pared.
* **RN-07 (Candy Bar y Combos):** Catálogo gastronómico independiente con stock en tiempo real y consumo disociable de la sala.
* **RN-08 (Programa Lúmina Fidelity):** Cada $1 ARS abonado otorga 1 punto de fidelidad. Los puntos se canjean a razón de 1 punto = $1 ARS de descuento.
* **RN-09 (Billetera Virtual):** Saldo crédito en cuenta para compras directas sin comisiones bancarias.

---

## 2. Decisiones de Programación y Justificación de Arquitectura

El diseño del software se fundamenta en decisiones técnicas orientadas al rendimiento, desacoplamiento y mantenibilidad:

```text
┌─────────────────────────────────────────────────────────────────┐
│               1. CAPA DE PRESENTACIÓN (FEATURES)               │
│         Componentes Standalone (Vistas HTML + Control Flow)     │
└────────────────────────────────┬────────────────────────────────┘
                                 │ consume Signals
┌────────────────────────────────▼────────────────────────────────┐
│             2. CAPA DE SERVICIOS Y ESTADO REACTIVO              │
│       Signals (signal, computed) • Orquestación de Negocio       │
└────────────────────────────────┬────────────────────────────────┘
                                 │ invoca
┌────────────────────────────────▼────────────────────────────────┐
│             3. CAPA DE ACCESO A DATOS (REPOSITORIOS)             │
│   Patrón Repository • Encapsulamiento del SDK de Supabase        │
└────────────────────────────────┬────────────────────────────────┘
                                 │ PostgREST / SQL
┌────────────────────────────────▼────────────────────────────────┐
│             4. CAPA DE PERSISTENCIA (SUPABASE POSTGRES)         │
│          Base Relacional en 3FN • Row Level Security (RLS)      │
└─────────────────────────────────────────────────────────────────┘
```

### 2.1 ¿Por qué Angular Standalone Components y no NgModules?
* **Eliminación de boilerplate:** Ya no existen archivos `*.module.ts` intermedios. Cada componente declara en su propiedad `imports: [...]` únicamente lo que su template necesita.
* **Tree-shaking superior y menor bundle:** El compilador de Angular descarta código no utilizado, logrando que el bundle descargado por el navegador sea mínimo.
* **Lazy Loading directo:** En `app.routes.ts`, cada vista se carga bajo demanda mediante `loadComponent: () => import(...)`.

### 2.2 ¿Por qué Angular Signals y no depender exclusivamente de RxJS?
* **Reactividad granular y sin fugas:** Con `signal()` y `computed()`, el Change Detection de Angular sabe exactamente qué elemento del DOM actualizar sin recorrer todo el árbol y sin depender de `Zone.js` (arquitectura Zoneless).
* **Eliminación de suscripciones manuales:** Se erradica la necesidad de `Subscription`, `takeUntilDestroyed` o directivas `async` en el HTML para el estado local.
* **Valores derivados sincrónicos:** El cálculo de totales, puntos acumulados y descuentos se modela con `computed()`, garantizando actualizaciones en microsegundos y cálculos libres de inconsistencias.

### 2.3 ¿Por qué el Nuevo Control Flow (`@if`, `@for`, `@switch`, `@let`)?
* **Mejor rendimiento y DX:** Sintaxis nativa integrada al compilador de plantillas, sin necesidad de importar `CommonModule` en cada componente.
* **Tracking obligatorio:** `@for (item of items; track item.id)` exige un identificador único, lo que permite a Angular reutilizar los nodos del DOM existentes al filtrar o reordenar listas.

### 2.4 ¿Por qué el Patrón Repository?
* **Desacoplamiento del proveedor:** Si en el futuro se reemplaza Supabase por Firebase, Node.js o una API REST propietaria, **los componentes y servicios no se modifican**. Solo se reescribe el método interno del repositorio correspondiente.
* **Facilidad de testing:** Permite realizar pruebas unitarias inyectando mocks de los repositorios sin requerir conexión a internet ni a la base de datos real.

### 2.5 ¿Por qué Supabase (PostgreSQL Relacional) y no NoSQL?
* **Consistencia ACID e Integridad Referencial:** En un sistema de reservas cinematográficas es inaceptable que una butaca se reserve dos veces para la misma función. Las claves foráneas (`FOREIGN KEY`) y constraints de PostgreSQL garantizan que no existan entradas huérfanas ni duplicadas.
* **Row Level Security (RLS):** Las reglas de acceso viven dentro del motor SQL, protegiendo las tablas aunque la clave `anonKey` del frontend sea pública.

### 2.6 ¿Por qué Vanilla CSS con Variables de Diseño (`styles.css`)?
* **Cero dependencias pesadas:** Evita frameworks como Tailwind o Bootstrap que sobrecargan el bundle final y limitan la personalización fina.
* **Tokens de diseño:** Variables centralizadas en `:root` (`--bg-cinema-dark`, `--color-accessible`, `--color-vip`) garantizan coherencia estética y cumplimiento estricto de accesibilidad **WCAG AAA**.

---

## 3. Catálogo Exhaustivo de Archivos: Qué Hace Cada Uno y Cómo se Relacionan

A continuación se detalla la función técnica y de negocio de cada archivo en `src/app`:

### 3.1 Raíz y Configuración de la Aplicación

* [`src/app/app.component.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/app.component.ts)  
  * **Rol:** Componente raíz (Shell) de la aplicación.
  * **Qué hace:** Declara el selector `app-root` e importa `RouterOutlet`.
  * **Relación:** Aloja el cascarón donde el enrutador inserta dinámicamente cada vista.
* [`src/app/app.component.html`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/app.component.html)  
  * **Rol:** Template principal.
  * **Qué hace:** Renderiza el elemento `<router-outlet />` donde se instancian las páginas según la URL activa.
* [`src/app/app.config.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/app.config.ts)  
  * **Rol:** Proveedor de servicios y configuración global de la aplicación (sustituye a `app.module.ts`).
  * **Qué hace:** Configura `provideRouter(routes, withComponentInputBinding())` y providers para el entorno web.
  * **Relación:** Pone a disposición de toda la aplicación el enrutador y la inyección de dependencias.
* [`src/app/app.routes.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/app.routes.ts)  
  * **Rol:** Tabla maestra de enrutamiento y control de acceso por roles.
  * **Qué hace:** Define todas las rutas (`cartelera`, `comprar/:funcionId`, `candy-bar`, `perfil`, `empleado`, `admin`, `auth/login`, `auth/register`, `unauthorized`) configuradas con Lazy Loading (`loadComponent`).
  * **Relación:** Protege rutas privadas usando `authGuard` y `roleGuard`.

---

### 3.2 Capa Core: Modelos, Repositorios y Servicios Reactivos

#### 🛡️ Guardianes de Rutas (`core/guards/`)
* [`src/app/core/guards/auth.guard.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/guards/auth.guard.ts)  
  * **Rol:** Guardián funcional de autenticación (`CanActivateFn`).
  * **Qué hace:** Consulta `authService.estaAutenticado()`. Si el usuario no inició sesión, lo redirige a `/auth/login` guardando la URL intentada como query param.
  * **Relación:** Protege la ruta `/perfil`.
* [`src/app/core/guards/role.guard.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/guards/role.guard.ts)  
  * **Rol:** Guardián funcional de autorización basado en roles (`roleGuard(rolesPermitidos)`).
  * **Qué hace:** Verifica que el rol del usuario autenticado (`authService.rol()`) coincida con los permisos requeridos. Si no tiene autorización, redirige a `/unauthorized`.
  * **Relación:** Protege `/admin` (rol `admin`) y `/empleado` (roles `empleado` y `admin`).

#### 📐 Modelos de Dominio (`core/models/`)
* [`src/app/core/models/database.types.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/models/database.types.ts)  
  * **Rol:** Contratos de tipado TypeScript estrictos correspondientes a las tablas de Supabase.
  * **Qué hace:** Define tipos para `PeliculaRow`, `FuncionRow`, `CompraRow`, `EntradaRow`, `ProductoCandyRow`, `PerfilRow`, `CuponRow` y enums de dominio (`RolUsuario`, `ClasificacionEtaria`, `EstadoQr`).
  * **Relación:** Es el contrato de tipado importado por repositorios y servicios.
* [`src/app/core/models/user.model.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/models/user.model.ts)  
  * **Rol:** Interfaz de dominio del usuario en sesión (`UsuarioSesion`).
  * **Qué hace:** Modela la identidad del usuario: `id`, `email`, `nombre`, `apellido`, `rol`, `puntosFidelidad`, `saldoCredito`.
  * **Relación:** Consumido por `AuthService` para la gestión reactiva del perfil.

#### 🗄️ Repositorios de Acceso a Datos (`core/repositories/`)
* [`src/app/core/repositories/supabase.service.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/services/supabase.service.ts)  
  * **Rol:** Conector Singleton con la base de datos Supabase.
  * **Qué hace:** Inicializa `createClient` utilizando `supabaseUrl` y `supabaseAnonKey` provistas por el environment.
  * **Relación:** Todos los repositorios inyectan este servicio para ejecutar consultas a PostgreSQL.
* [`src/app/core/repositories/pelicula.repository.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/repositories/pelicula.repository.ts)  
  * **Rol:** Capa de datos para la entidad `peliculas`.
  * **Qué hace:** Ejecuta operaciones `SELECT`, `INSERT`, `UPDATE` y `DELETE` sobre la tabla `public.peliculas`.
  * **Relación:** Invocado por `PeliculaService` y por el panel `AdminComponent`.
* [`src/app/core/repositories/funcion.repository.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/repositories/funcion.repository.ts)  
  * **Rol:** Capa de datos para `funciones` y `salas`.
  * **Qué hace:** Obtiene las proyecciones asociando salas y películas (`SELECT ... JOIN salas`), inserta nuevas funciones y calcula horarios de finalización.
  * **Relación:** Invocado por `PeliculaService`, `CompraService` y `AdminComponent`.
* [`src/app/core/repositories/compra.repository.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/repositories/compra.repository.ts)  
  * **Rol:** Capa de datos transaccional de compras y reservas de asientos.
  * **Qué hace:** Registra compras completas, persiste las butacas reservadas en `public.butacas`, genera los ítems de `entradas`, asienta el consumo del Candy Bar y consulta el estado de tickets mediante código QR.
  * **Relación:** Invocado por `CompraService` al finalizar el checkout y por `EmpleadoComponent` para validar accesos físicos.
* [`src/app/core/repositories/candy.repository.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/repositories/candy.repository.ts)  
  * **Rol:** Capa de datos para el catálogo de confitería (`productos_candy`).
  * **Qué hace:** Obtiene productos activos, actualiza stock y permite altas/bajas de combos.
  * **Relación:** Invocado por `CandyService` y `AdminComponent`.
* [`src/app/core/repositories/cupon.repository.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/repositories/cupon.repository.ts)  
  * **Rol:** Capa de datos para validación de cupones de descuento.
  * **Qué hace:** Consulta la tabla `public.cupones` verificando vigencia, porcentaje de descuento y estado activo.
  * **Relación:** Invocado por `CompraService` al aplicar códigos promocionales en el checkout.
* [`src/app/core/repositories/usuario.repository.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/repositories/usuario.repository.ts)  
  * **Rol:** Capa de datos para la tabla `public.perfiles` y el historial de fidelización.
  * **Qué hace:** Lee perfiles de usuario, actualiza saldos de billetera virtual (`saldo_credito`) y asienta canjes o sumas de puntos en `historial_puntos`.
  * **Relación:** Invocado por `AuthService`, `CompraService` y `PerfilComponent`.

#### ⚡ Servicios de Lógica de Negocio y Estado Reactivo (`core/services/`)
* [`src/app/core/services/auth.service.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/services/auth.service.ts)  
  * **Rol:** Gestor del estado reactivo de autenticación y sesión de usuario.
  * **Qué hace:** Mantiene los signals `usuario`, `estaAutenticado` y `rolActual`. Administra `iniciarSesion`, `registrarse`, `cerrarSesion` y escucha cambios de sesión con `onAuthStateChange`.
  * **Relación:** Es el corazón de seguridad consumido por los guards, el `HeaderComponent`, el `PerfilComponent` y el checkout.
* [`src/app/core/services/pelicula.service.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/services/pelicula.service.ts)  
  * **Rol:** Gestor reactivo del catálogo de películas y cartelera.
  * **Qué hace:** Expone el signal `peliculas()` y computados reactivos para aplicar filtros multi-criterio (género, formato, idioma, búsqueda por texto).
  * **Relación:** Alimentado por `PeliculaRepository` y consumido por `CarteleraComponent`.
* [`src/app/core/services/candy.service.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/services/candy.service.ts)  
  * **Rol:** Gestor del carrito de compras del Candy Bar.
  * **Qué hace:** Mantiene el signal `carrito()`, calcula `totalCarritoArs()` y `totalUnidadesCarrito()` de forma sincrónica, y gestiona el incremento/decremento de productos.
  * **Relación:** Consumido por `CandyBarComponent` y conectado con `CompraService` para consolidar el monto final a abonar.
* [`src/app/core/services/compra.service.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/services/compra.service.ts)  
  * **Rol:** Orquestador principal del proceso de compra multicanal.
  * **Qué hace:**
    1. Mantiene signals de la sesión de compra: `funcionActiva`, `peliculaActiva`, `butacasSeleccionadas`.
    2. Consolida subtotales con `computed()`: entradas + confitería - descuentos de cupones - canje de puntos.
    3. Controla los modales: `modalConfirmacionAbierto()` y `resumenCompraExitosa()`.
    4. Ejecuta la transacción ACID a través de `compraRepository.registrarCompra()`, descontando saldo de billetera si corresponde y generando el código QR unificado.
  * **Relación:** Vincula `ComprarComponent` (butacas) con `CandyBarComponent` (confitería y pago final).

---

### 3.3 Capa Features: Módulos de Usuario y Pantallas

* [`src/app/features/cartelera/cartelera.component.*`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/cartelera/cartelera.component.ts)  
  * **Rol:** Pantalla principal pública del complejo cinematográfico.
  * **Qué hace:** Muestra la cartelera con carrusel de películas destacadas, buscador en tiempo real, filtros por formato (`2D`, `3D`, `4D`), idioma y géneros, e indicador de estrenos en preventa (RN-05). Al hacer clic en un horario, redirige a `/comprar/:funcionId`.
  * **Relación:** Consume `PeliculaService` y navega hacia `ComprarComponent`.
* [`src/app/features/comprar/comprar.component.*`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/comprar/comprar.component.ts)  
  * **Rol:** Paso 1 del Checkout: Mapa interactivo geométrico de 20 filas (RN-02).
  * **Qué hace:**
    * Lee el parámetro de ruta `:funcionId`.
    * Consulta en DB las butacas ya ocupadas (rojo).
    * Renderiza butacas Estándar, Accesibles (Filas J y K, RN-03) y VIP (Filas R, S, T con recargo de $3.000, RN-04).
    * Almacena las butacas seleccionadas en `CompraService` y navega a `/candy-bar`.
* [`src/app/features/candy-bar/candy-bar.component.*`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/candy-bar/candy-bar.component.ts)  
  * **Rol:** Paso 2 del Checkout y Centro Transaccional de Pago.
  * **Qué hace:**
    * Catálogo interactivo de combos y golosinas (RN-07).
    * **Modal de Confirmación de Compra (Líneas 347–512 en el HTML):** Muestra el resumen consolidado de entradas + confitería, selector de medio de pago (Tarjeta o Billetera Virtual) y botón para canjear puntos (RN-08).
    * **Overlay de Compra Confirmada y Comprobante QR (Líneas 517–610 en el HTML):** Tras la confirmación en Supabase, muestra la insignia *"TRANSACCIÓN CONFIRMADA Y ASENTADA"*, el desglose final y el **código QR unificado**.
* [`src/app/features/auth/login/login.component.*`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/auth/login/login.component.ts)  
  * **Rol:** Formulario reactivo de inicio de sesión.
  * **Qué hace:** Valida credenciales contra Supabase Auth. Cuenta con accesos rápidos de prueba para los 3 roles (`cliente`, `empleado`, `admin`).
* [`src/app/features/auth/register/register.component.*`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/auth/register/register.component.ts)  
  * **Rol:** Formulario de registro de nuevos clientes.
  * **Qué hace:** Crea la cuenta en Supabase Auth y genera el perfil inicial con saldo y puntos en `public.perfiles`.
* [`src/app/features/auth/perfil/perfil.component.*`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/auth/perfil/perfil.component.ts)  
  * **Rol:** Panel privado del cliente (protegido por `authGuard`).
  * **Qué hace:** Exhibe la tarjeta VIP del programa de fidelización (puntos acumulados RN-08), permite recargar saldo en la billetera virtual (RN-09) y canjear cupones de descuento.
* [`src/app/features/auth/unauthorized/unauthorized.component.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/auth/unauthorized/unauthorized.component.ts)  
  * **Rol:** Pantalla informativa de acceso denegado (HTTP 403 simulado).
  * **Qué hace:** Se activa cuando un usuario intenta acceder a una ruta para la que su rol no tiene privilegios.
* [`src/app/features/empleado/empleado.component.*`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/empleado/empleado.component.ts)  
  * **Rol:** Módulo operativo para empleados de sala y confitería.
  * **Qué hace:** Permite escanear o ingresar el código QR de una compra (`LUMINA-QR-XXXXXX`). Consulta Supabase y aplica una máquina de estados para evitar fraudes:
    `valido` ➔ `ingreso_usado` (ingresó a sala) / `candy_usado` (retiró combo) ➔ `completamente_usado`.
* [`src/app/features/admin/admin.component.*`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/admin/admin.component.ts)  
  * **Rol:** Panel de control y administración integral (restringido a rol `admin`).
  * **Qué hace:** ABM completo de películas (con duración, clasificaciones y preventas), programación de funciones en salas físicas y administración de stock de artículos del Candy Bar.

---

### 3.4 Capa Shared: Componentes Globales, Pipes, Directivas y Validadores

* [`src/app/shared/components/header/header.component.*`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/components/header/header.component.ts)  
  * **Rol:** Barra de navegación superior global.
  * **Qué hace:** Muestra accesos directos a Cartelera y Candy Bar, estado de sesión reactivo (`authService.usuario()`), rol autenticado, botón de logout y badge con el carrito de confitería.
* [`src/app/shared/pipes/precio-ars.pipe.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/pipes/precio-ars.pipe.ts)  
  * **Rol:** Pipe puro de formateo monetario.
  * **Qué hace:** Transforma números en moneda nacional (`9500 -> $ 9.500 ARS`).
* [`src/app/shared/pipes/duracion.pipe.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/pipes/duracion.pipe.ts)  
  * **Rol:** Pipe puro de tiempo.
  * **Qué hace:** Convierte duración en minutos al formato legible (`125 -> 2h 05m`).
* [`src/app/shared/pipes/edad.pipe.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/pipes/edad.pipe.ts)  
  * **Rol:** Pipe puro de clasificación etaria.
  * **Qué hace:** Devuelve la descripción oficial según la norma del INCAA (`ATP -> Apta para Todo Público`, `+18 -> Solo Mayores de 18 Años`).
* [`src/app/shared/directives/restrict-edad.directive.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/directives/restrict-edad.directive.ts)  
  * **Rol:** Directiva de atributo visual para cumplimiento de la regla RN-01.
  * **Qué hace:** Evalúa la edad del usuario frente a la calificación de la película; si no cumple, inyecta la leyenda legal obligatoria y bloquea la acción.
* [`src/app/shared/directives/highlight-butaca.directive.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/directives/highlight-butaca.directive.ts)  
  * **Rol:** Directiva visual para el mapa de butacas.
  * **Qué hace:** Gestiona micro-animaciones y colores según el tipo (`estandar`, `accesible`, `vip`) y estado (`libre`, `ocupada`, `seleccionada`).
* [`src/app/shared/validators/butaca-aislada.validator.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/validators/butaca-aislada.validator.ts)  
  * **Rol:** Validador puro para cumplimiento de la regla RN-06.
  * **Qué hace:** Analiza la fila completa y detecta si la selección deja un hueco de exactamente 1 butaca libre aislada entre reservas o contra la pared.
* [`src/app/shared/validators/edad.validator.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/validators/edad.validator.ts)  
  * **Rol:** Validador reactivo para formularios (`ValidatorFn`).
  * **Qué hace:** Calcula los años cumplidos exactos a partir de una fecha de nacimiento y compara contra la edad mínima requerida.

---

### 3.5 Scripts y Entornos de Ejecución

* [`scripts/set-env.js`](file:///e:/Programacion%20IV/cine-app-luminal/scripts/set-env.js)  
  * **Rol:** Script Node.js de automatización de entorno seguro.
  * **Qué hace:** Lee las variables del sistema (`SUPABASE_URL`, `SUPABASE_ANON_KEY`) y genera automáticamente el archivo `src/environments/environment.ts` antes de la compilación de Angular, garantizando que no se suban credenciales hardcodeadas al repositorio de Git.
* [`src/environments/environment.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/environments/environment.ts)  
  * **Rol:** Archivo de configuración consumido por `SupabaseService`.
* [`docs/db/schema.sql`](file:///e:/Programacion%20IV/cine-app-luminal/docs/db/schema.sql)  
  * **Rol:** Script DDL de creación del modelo relacional en 3FN en PostgreSQL (tablas, claves foráneas, restricciones de verificación y políticas RLS).

---

## 4. Flujos Operativos Paso a Paso: Traceo de Código en Vivo

### Flujo 1: Proceso de Compra y Emisión de QR (Cliente / Invitado)
1. **Cartelera:** El usuario explora [`cartelera.component.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/cartelera/cartelera.component.ts). Al hacer clic en un horario, se ejecuta `router.navigate(['/comprar', funcionId])`.
2. **Selección de Butacas:** En [`comprar.component.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/comprar/comprar.component.ts), el método `cargarDatosFuncion()` consulta `compraService.obtenerButacasReservadas(funcionId)` y pinta los asientos ocupados en rojo.
3. El usuario marca sus butacas (aplicando recargos VIP de $3.000 si corresponden a filas R, S o T) y presiona *«Continuar al Candy Bar»*. Esto ejecuta `compraService.setButacasSeleccionadas(...)` y navega a `/candy-bar`.
4. **Candy Bar y Checkout:** En [`candy-bar.component.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/candy-bar/candy-bar.component.ts), el cliente añade combos con `candyService.agregarProducto(...)`.
5. Al hacer clic en *«Proceder al Pago»*, se abre el **Modal de Confirmación** (`compraService.modalConfirmacionAbierto.set(true)`).
6. El usuario selecciona su medio de pago (Tarjeta o Billetera Virtual). Al pulsar *«CONFIRMAR Y PAGAR →»*, se dispara `onConfirmarCompraFinal()`.
7. `compraService.confirmarYProcesarCompra()` envía la transacción a `compraRepository.registrarCompra(...)` en Supabase. Si se usó billetera, `usuarioRepository.descontarSaldo(...)` actualiza el saldo en cuenta.
8. Se cierra el modal previo y se enciende el **Overlay de Compra Exitosa** (`compraService.resumenCompraExitosa.set(resumen)`), mostrando el **Código QR Unificado** (`LUMINA-QR-XXXXXX`).

---

### Flujo 2: Validación Física y Despacho en Sala/Candy (Operador / Empleado)
1. El empleado accede a [`empleado.component.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/empleado/empleado.component.ts) (protegido por `roleGuard(['empleado', 'admin'])`).
2. Ingresa o escanea el código QR del ticket.
3. El componente ejecuta `compraRepository.obtenerDetallePorQr(codigoQr)`.
4. La interfaz muestra los datos de la compra: película, sala, butacas asignadas y combos comprados, junto al estado actual del QR (`valido`, `ingreso_usado`, `candy_usado`, `completamente_usado`).
5. El empleado presiona *«Validar Ingreso a Sala»* o *«Despachar Candy Bar»*, lo que invoca `compraRepository.actualizarEstadoQr(...)`, impidiendo que el mismo código se vuelva a utilizar en otra puerta o mostrador.

---

### Flujo 3: Administración y Mantenimiento de Catálogos (Administrador)
1. El administrador inicia sesión con rol `admin` y entra a [`admin.component.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/admin/admin.component.ts).
2. **Pestaña Películas:** Da de alta un nuevo filme completando duración, clasificación etaria y si es preventa. El componente invoca `peliculaRepository.crear(...)`.
3. **Pestaña Funciones:** Asocia la película con una sala física y un horario. El componente invoca `funcionRepository.crear(...)`.
4. **Pestaña Candy Bar:** Modifica precios o añade combos mediante `candyRepository.guardar(...)`.
5. Al regresar a la Cartelera o al Candy Bar, los signals leen las tablas actualizadas en tiempo real.

---

## 5. Diagrama de Interconexión y Dependencias

El siguiente diagrama ilustra la red de dependencias entre componentes, servicios y repositorios:

```mermaid
graph TD
    subgraph UI_Features ["Capa de Presentación (Features)"]
        Cartelera["CarteleraComponent"]
        Comprar["ComprarComponent"]
        Candy["CandyBarComponent"]
        Perfil["PerfilComponent"]
        Empleado["EmpleadoComponent"]
        Admin["AdminComponent"]
    end

    subgraph State_Services ["Capa de Servicios Reactivos (Signals)"]
        PeliService["PeliculaService"]
        CompraService["CompraService"]
        CandyService["CandyService"]
        AuthService["AuthService"]
    end

    subgraph Repositories ["Capa de Acceso a Datos (Repositories)"]
        PeliRepo["PeliculaRepository"]
        FuncionRepo["FuncionRepository"]
        CompraRepo["CompraRepository"]
        CandyRepo["CandyRepository"]
        CuponRepo["CuponRepository"]
        UserRepo["UsuarioRepository"]
    end

    subgraph DB ["Supabase PostgreSQL"]
        SupaClient["SupabaseService (Client)"]
        PostgresTable[("Tablas en 3FN + RLS")]
    end

    %% Relaciones UI a Servicios
    Cartelera --> PeliService
    Cartelera --> CompraService
    Comprar --> CompraService
    Candy --> CandyService
    Candy --> CompraService
    Perfil --> AuthService
    Empleado --> CompraRepo
    Admin --> PeliRepo
    Admin --> FuncionRepo
    Admin --> CandyRepo

    %% Relaciones Servicios a Repositorios
    PeliService --> PeliRepo
    CompraService --> CompraRepo
    CompraService --> FuncionRepo
    CompraService --> CuponRepo
    CompraService --> UserRepo
    CandyService --> CandyRepo
    AuthService --> UserRepo

    %% Repositorios a DB
    PeliRepo --> SupaClient
    FuncionRepo --> SupaClient
    CompraRepo --> SupaClient
    CandyRepo --> SupaClient
    CuponRepo --> SupaClient
    UserRepo --> SupaClient
    SupaClient --> PostgresTable
```
