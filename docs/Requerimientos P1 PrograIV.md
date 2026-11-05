# ESPECIFICACIÓN DE REQUERIMIENTOS DE SOFTWARE (SRS)
## Sistema de Gestión Cinematográfica, Venta Multicanal y Fidelización — Lúmina Cine

> **Documento Formal de Especificación Técnica • Trabajo Práctico N.º 1 e Instancia Recuperatorio (RPP)**  
> **Asignatura / Cátedra:** Programación IV — División 141 (Comisión C2)  
> **Institución:** Universidad Tecnológica Nacional — Facultad Regional Avellaneda (UTN FRA)  
> **Alumno Integrante:** Nicolás Rumie Vittar  
> **Docentes Evaluadores:** Lic. Ricardo Gastón Plazas / Manuel Quintana  
> **Fechas de Presentación:** TP1 Oficial: 13/10/2026 | Entrega RPP: 27/11/2026  
> **Repositorio y Rama:** [GitHub - Lumina-Cine](https://github.com/nicolasrumie/Lumina-Cine) | Rama activa: `feature/develop` con destino a `main`  
> **Stack Tecnológico:** Frontend: Angular (PWA, Signals, Standalone) | Backend: Supabase BaaS (PostgreSQL, RLS, Realtime)  

---

## 📑 Tabla de Contenidos

1. [Carátula y Datos del Proyecto](#1-carátula-y-datos-del-proyecto)
2. [Introducción y Alcance](#2-introducción-y-alcance)
   * 2.1 [Propósito](#21-propósito)
   * 2.2 [Alcance del Sistema](#22-alcance-del-sistema)
3. [Actores del Sistema](#3-actores-del-sistema)
4. [Reglas de Negocio Base (RN-01 a RN-11)](#4-reglas-de-negocio-base-rn-01-a-rn-11)
5. [Requisitos Funcionales Base (RF-01 a RF-17)](#5-requisitos-funcionales-base-rf-01-a-rf-17)
   * 5.1 [Autenticación y Perfil de Usuario](#51-autenticación-y-perfil-de-usuario)
   * 5.2 [Catálogo, Cartelera y Búsqueda](#52-catálogo-cartelera-y-búsqueda)
   * 5.3 [Proceso de Venta, Butacas y Candy Bar](#53-proceso-de-venta-butacas-y-candy-bar)
   * 5.4 [Operaciones, Control de Acceso y Notificaciones](#54-operaciones-control-de-acceso-y-notificaciones)
   * 5.5 [Backoffice Administrativo y Analítica](#55-backoffice-administrativo-y-analítica)
6. [Requisitos No Funcionales (RNF-01 a RNF-09)](#6-requisitos-no-funcionales-rnf-01-a-rnf-09)
7. [Casos de Uso Base y Criterios de Aceptación](#7-casos-de-uso-base-y-criterios-de-aceptación)
8. [Matriz de Trazabilidad Técnica Inicial (Angular & Supabase) - CORREGIDO](#8-matriz-de-trazabilidad-técnica-inicial-angular--supabase---corregido)
9. [Decisiones Técnicas y Metodología de Desarrollo](#9-decisiones-técnicas-y-metodología-de-desarrollo)
   * 9.1 [Declaración sobre Uso de Herramientas de Inteligencia Artificial](#91-declaración-sobre-uso-de-herramientas-de-inteligencia-artificial)
   * 9.2 [Identidad Visual y Experiencia de Usuario](#92-identidad-visual-y-experiencia-de-usuario)
10. [Ampliaciones del Recuperatorio (RPP: RF-18 a RF-21 / RN-18 a RN-21)](#10-ampliaciones-del-recuperatorio-rpp-rf-18-a-rf-21--rn-18-a-rn-21)
    * 10.1 [Contexto y Solicitud Formal de la Gerencia](#101-contexto-y-solicitud-formal-de-la-gerencia)
    * 10.2 [RF-18 / RN-18: Propuestas de Películas por Clientes](#102-rf-18--rn-18-propuestas-de-películas-por-clientes)
    * 10.3 [RF-19 / RN-19: Roles Administrativos Configurables (RBAC Granular)](#103-rf-19--rn-19-roles-administrativos-configurables-rbac-granular)
    * 10.4 [RF-20 / RN-20: Lista de Espera para Funciones Agotadas](#104-rf-20--rn-20-lista-de-espera-para-funciones-agotadas)
    * 10.5 [RF-21 / RN-21: Cancelación Masiva de Funciones por el Cine (CORREGIDO)](#105-rf-21--rn-21-cancelación-masiva-de-funciones-por-el-cine-corregido)
11. [Modelo de Datos Extendido (DDL & Transacciones RPC)](#11-modelo-de-datos-extendido-ddl--transacciones-rpc)
    * 11.1 [Definición DDL de Tablas del Recuperatorio](#111-definición-ddl-de-tablas-del-recuperatorio)
    * 11.2 [Procedimiento Transaccional ACID (cancelar_funcion_cine) - CORREGIDO](#112-procedimiento-transaccional-acid-cancelar_funcion_cine---corregido)
12. [Matriz Consolidada de Trazabilidad RPP](#12-matriz-consolidada-de-trazabilidad-rpp)

---

## 1. Carátula y Datos del Proyecto

El presente documento constituye la **Especificación de Requerimientos de Software (SRS)** formal y consolidada para el desarrollo de **Lúmina Cine**, integrando los requerimientos evaluados en el Trabajo Práctico N.º 1 e incorporando las correcciones y ampliaciones correspondientes a la instancia de **Recuperatorio del Primer Parcial (RPP)**.

| Campo | Detalle Institucional y Técnico |
| :--- | :--- |
| **Instancia Académica** | Trabajo Práctico N.º 1 e Instancia Recuperatorio (RPP) - Ciclo Lectivo 2026 |
| **Asignatura / Cátedra** | Programación IV — División 141 (Comisión C2) |
| **Institución** | Universidad Tecnológica Nacional — Facultad Regional Avellaneda (UTN FRA) |
| **Alumno Integrante** | Nicolás Rumie Vittar |
| **Docentes Evaluadores** | Lic. Ricardo Gastón Plazas / Manuel Quintana |
| **Fechas de Presentación** | TP1 Oficial: 13/10/2026 \| Entrega RPP: 27/11/2026 |
| **Repositorio y Rama** | [GitHub - Lumina-Cine](https://github.com/nicolasrumie/Lumina-Cine) \| Rama activa: `feature/develop` con destino a `main` |
| **Stack Tecnológico** | Frontend: Angular (PWA, Signals, Standalone) \| Backend: Supabase BaaS (PostgreSQL, RLS, Realtime) |

---

## 2. Introducción y Alcance

### 2.1 Propósito
Diseño, construcción e implementación de una solución informática integral basada en arquitectura **Progressive Web App (PWA)** desarrollada con Angular y Supabase BaaS. La plataforma está orientada a la comercialización multicanal de localidades cinematográficas, expendio coordinado de confitería (Candy Bar), administración de un programa de fidelización por puntos y monedero virtual, soporte analítico y operativo de salas, y la gestión de contingencias técnicas y escucha comunitaria mediante colas FIFO y roles configurables.

### 2.2 Alcance del Sistema
* **Canal Comercial Flexibilizado:** Adquisición de boletos y combos gastronómicos tanto por usuarios invitados (checkout ágil) como por clientes registrados con historial y beneficios.
* **Selección Interactiva en Tiempo Real:** Matriz geométrica de asientos sincronizada de forma bidireccional mediante WebSockets entre múltiples clientes concurrentes.
* **Módulo de Fidelización Administrable:** Redención de cupones, monedero virtual recargable y canje de puntos por entradas y confitería mediante catálogo configurable por el administrador.
* **Control Operativo Integrado:** Emisión de credencial unificada en código QR para validación tanto en control de acceso a sala como en despacho de confitería con soporte para consumos parciales.
* **Auditoría y Reportes:** Registro inmutable de transacciones y operaciones administrativas con exportación de tableros estadísticos y métricas de recaudación.
* **Escucha Activa y Gobierno Delegado (RPP):** Recepción y evaluación de propuestas de películas de la comunidad, control de acceso basado en roles (RBAC) dinámico, lista de espera reactiva con ventana exclusiva de 15 minutos y contingencia ante cancelaciones masivas con rollback atómico ACID y cobertura total.

---

## 3. Actores del Sistema

| ID | Actor | Descripción y Rol Operativo |
| :---: | :--- | :--- |
| **ACT-01** | **Usuario Invitado** | Persona no autenticada que consulta cartelera, horarios y efectúa compras directas ingresando datos esenciales. En caso de cancelaciones masivas, sus reintegros quedan resguardados bajo su email. |
| **ACT-02** | **Usuario Registrado (Cliente)** | Cliente formal con perfil activo. Accede al monedero virtual con saldo acumulable, historial de compras con QR, participa del programa de puntos, postula propuestas de filmes y accede a listas de espera. |
| **ACT-03** | **Empleado de Sala y Confitería** | Personal operativo. Utiliza el módulo de escaneo óptico para verificar credenciales QR unificadas, autorizando ingresos a sala y despachando productos gastronómicos. |
| **ACT-04** | **Administrador General** | Usuario jerárquico supremo (superadmin). Administra catálogo de películas, parametriza salas, tarifas, catálogo de canje de puntos, programa funciones con validación de intervalos y audita eventos. |
| **ACT-05** | **Administrador Sectorial (RPP)** | Usuario administrativo con privilegios acotados a módulos específicos mediante la matriz RBAC configurable (ej. Auditor de Reportes, Gestor de Confitería o Evaluador de Propuestas). |

---

## 4. Reglas de Negocio Base (RN-01 a RN-11)

* **RN-01 (Restricción Etaria Estricta):** El sistema bloquea preventivamente la compra de entradas a menores de 13 o 18 años según la calificación oficial de la película (ATP, +13, +18), calculando la edad exacta a partir de la fecha de nacimiento ingresada en el registro o checkout. Toda entrada emitida para proyecciones restringidas incluye de forma indeleble la leyenda legal: *"Menor con obligación de concurrir acompañado de un adulto responsable"*.
* **RN-02 (Arquitectura Estándar de Salas):** Cada sala del complejo posee una matriz geométrica compuesta por 20 filas (identificadas de la A a la T). Cada fila se subdivide internamente en tres bloques de asientos: lateral izquierdo (4 butacas), central (20 butacas) y lateral derecho (4 butacas).
* **RN-03 (Ubicaciones Accesibles):** Las filas J y K de todas las salas están reservadas exclusivamente para personas con movilidad reducida o discapacidad motriz, con una distribución adaptada de 2, 10 y 2 asientos por bloque. En la interfaz se destacan con señalización cromática y accesible diferenciada (`#0ea5e9`).
* **RN-04 (Categoría VIP y Recargo Tarifario):** Las filas R, S y T corresponden a la categoría VIP y aplican un recargo porcentual/fijo sobre la tarifa estándar base. El recargo se desglosa explícitamente al usuario antes de confirmar la selección.
* **RN-05 (Asignación Automática e Intervalo de Limpieza de 30 Minutos - CORREGIDO):** El sistema prohíbe de forma absoluta el solapamiento temporal de proyecciones en una misma sala. Para toda programación de funciones, el motor valida rigurosamente un intervalo obligatorio de limpieza y mantenimiento de **al menos 30 minutos** entre la finalización real de una película (`hora_inicio + duracion_minutos`) y el inicio de la siguiente proyección en dicha sala física.
* **RN-06 (Contigüidad de Asientos y Prevención de Asiento Aislado):** Se aplica un algoritmo estricto de validación en tiempo de selección que inhabilita compras que dejen un único asiento desocupado o desparejado entre dos reservas confirmadas o entre una reserva y el borde físico de la fila.
* **RN-07 (Unicidad y Ciclo de Vida del Código QR Unificado):** Cada transacción exitosa emite un único código QR multifunción con control de estado granular (`ingreso_usado` y `candy_usado`). Permite validaciones parciales e independientes en acceso a sala y mostrador de confitería, invalidándose definitivamente una vez redimidos todos sus ítems.
* **RN-08 (Fidelización y Canje por Catálogo Configurable - CORREGIDO):** Los clientes registrados acreditan 1 punto de fidelidad por cada peso ($1 ARS) abonado en entradas y confitería. Los puntos son personales e intransferibles. El canje no es un descuento plano, sino que se realiza mediante un Catálogo Oficial de Beneficios administrable (`catalogo_fidelizacion`), donde el Administrador configura libremente el costo en puntos de entradas o productos del Candy Bar.
* **RN-09 (Cancelaciones Voluntarias y Billetera Virtual):** Los clientes registrados pueden cancelar voluntariamente sus compras hasta 2 horas antes de la función. El reintegro se acredita al 100% como saldo en la billetera virtual del cliente (`saldo_credito`), reutilizable sin fecha de vencimiento.
* **RN-10 (Preventas Parametrizables con Defecto de 7 Días - CORREGIDO):** Las películas en prelanzamiento admiten la configuración de una ventana temporal de preventa anticipada, cuyo valor por defecto es de **7 días antes de la fecha oficial de estreno general**. Durante esta ventana rige un precio promocional diferencial (`precio_preventa`). Al expirar la ventana o alcanzada la fecha de estreno, el sistema reajusta automáticamente la tarifa a su valor normal.
* **RN-11 (Atomicidad Transaccional de Venta):** El bloqueo definitivo de butacas, débito de billetera, redención de puntos por catálogo, descuento por cupones y generación del comprobante QR se procesan bajo aislamiento ACID mediante funciones RPC en PostgreSQL (`rpc_procesar_compra`), impidiendo colisiones y sobreventa concurrente.

---

## 5. Requisitos Funcionales Base (RF-01 a RF-17)

### 5.1 Autenticación y Perfil de Usuario
* **RF-01 (Autenticación y Sesiones Duales - CORREGIDO):** Inicio de sesión tradicional por email y contraseña e inicio federado OAuth dual con **Google y GitHub** mediante Supabase Auth, gestionando tokens JWT seguros y roles de usuario.
* **RF-02 (Registro Detallado de Clientes con 7 Campos - CORREGIDO):** Formulario de registro reactivo con captura obligatoria de los siete (7) campos estipulados por el cliente:
  1. Nombre
  2. Apellido
  3. Correo electrónico y contraseña segura
  4. Fecha de nacimiento con validación de edad (`edadMinimaValidator`)
  5. Grupo y factor sanguíneo (tipo de sangre)
  6. Color de ojos
  7. Días de vacaciones anuales
* **RF-03 (Perfil, Billetera y Métricas):** Panel personal donde el cliente consulta saldo disponible, puntos acumulados, historial de entradas con QR descargable, y seguimiento de listas de espera activas.

### 5.2 Catálogo, Cartelera y Búsqueda
* **RF-04 (Cartelera Oficial y Atributos Específicos - CORREGIDO):** Publicación de películas con sinopsis, duración, formato oficial requerido (**2D, 3D, 4D, 5D**), idioma/subtitulado y clasificación etaria oficial (**ATP, +13, +18**).
* **RF-05 (Exploración y Filtros Reactivos):** Búsqueda dinámica por título y filtros cruzados en tiempo real por género, clasificación etaria, formato de sala e idioma.
* **RF-06 (Top de Películas Populares):** Visualización destacada de títulos calculados en tiempo real según mayor volumen de ventas y valoración del público.

### 5.3 Proceso de Venta, Butacas y Candy Bar
* **RF-07 (Selección de Butacas en Tiempo Real):** Mapa interactivo sincronizado bidireccionalmente vía WebSockets (Supabase Realtime) que refleja asientos libres, ocupados, VIPs, accesibles y bloqueos transitorios.
* **RF-08 (Candy Bar y Combos):** Módulo comercial para incorporar alimentos, golosinas y bebidas al carrito con control de stock.
* **RF-09 (Cupones Promocionales):** Validación y aplicación de cupones de descuento desde base de datos (`PRIMERACOMPRA`, `SENIOR50`).
* **RF-10 (Comprobante PDF y Entrada Digital):** Generación y descarga inmediata del ticket en PDF con detalle de la compra, butacas asignadas, combos y código QR unificado incrustado.

### 5.4 Operaciones, Control de Acceso y Notificaciones
* **RF-11 (Inspección y Validación de Entradas):** Escaneo óptico de QR mediante cámara web/móvil o ingreso manual del alfanumérico para autorizar accesos a sala y despachar productos de confitería de forma independiente.
* **RF-12 (Sistema de Notificaciones Push y Alertas - CORREGIDO):** Emisión automatizada de notificaciones push web y alertas en plataforma:
  1. Recordatorio automático **24 hs antes de la función** con detalle de sala, horario y QR incrustado.
  2. Recordatorio automático **2 hs antes del inicio**.
  3. Notificación push instantánea al validarse el escaneo del QR en puerta de sala.
  4. Avisos push de disponibilidad en lista de espera y alertas de contingencia.
* **RF-13 (Reseñas y Valoración del Público):** Sistema de calificación (1 a 5 estrellas) y comentarios habilitado exclusivamente para clientes que hayan adquirido entradas para la película.

### 5.5 Backoffice Administrativo y Analítica
* **RF-14 (Backoffice ABM Integral):** Gestión CRUD de cartelera, configuración de salas, tarifas base, combos de confitería, cupones y artículos del catálogo de puntos.
* **RF-15 (Programación de Funciones con Intervalo de 30 min - CORREGIDO):** Creación y diagramación de funciones en grilla semanal con validación automática que prohíbe colisiones y asegura un descanso mínimo de **30 minutos** entre funciones.
* **RF-16 (Auditoría y Trazabilidad):** Registro inmutable de logs para eventos sensibles administrativos, cambios de tarifas y cancelaciones masivas.
* **RF-17 (Informes Estadísticos y Reportes de Gestión):** Tablero analítico con recaudación total en ARS, tasa de ocupación de salas, volumen de ventas y ranking de títulos más taquilleros.

---

## 6. Requisitos No Funcionales (RNF-01 a RNF-09)

* **RNF-01 (Rendimiento y Latencia):** Consultas de cartelera con respuesta < 1.5s. Latencia de sincronización WebSocket en butacas ≤ 200 ms.
* **RNF-02 (PWA y Capacidad Offline):** Service Workers y CacheStorage configurados para visualizar cartelera previamente consultada y pases QR adquiridos sin conexión a internet.
* **RNF-03 (Seguridad y Row Level Security - RLS):** Políticas RLS en PostgreSQL para garantizar aislamiento estricto de carritos, compras y billeteras, restringiendo vistas globales a roles autorizados.
* **RNF-04 (Almacenamiento Multimedia Cloud):** Pósters de películas y comprobantes alojados en Supabase Storage con políticas seguras de lectura pública y escritura restringida a administradores.
* **RNF-05 (Integridad y Transacciones ACID):** Procedimientos almacenados en PostgreSQL con nivel de aislamiento transaccional para evitar race conditions y sobreventas de butacas.
* **RNF-06 (Despliegue Continuo y SSL/TLS):** Despliegue operativo continuo en hosting Cloud accesible bajo HTTPS con cifrado SSL/TLS de grado de producción.
* **RNF-07 (Control de Versiones y GitFlow):** Repositorio GitHub organizado bajo GitFlow (`main`, `feature/develop`), commits semánticos y documentación viva.
* **RNF-08 (Gestión Segura de Variables de Entorno):** Claves públicas y endpoints de Supabase gestionados en `environment.ts` desacoplados del código sensible.
* **RNF-09 (Servicio de Notificaciones Push Web - NUEVO):** Implementación de la Web Push API y Service Worker Notification Manager para el despacho confiable de alertas y recordatorios a dispositivos móviles y de escritorio.

---

## 7. Casos de Uso Base y Criterios de Aceptación

### 7.1 CU-01: Compra de Localidades y Candy Bar
* **Actor Principal:** Usuario Registrado (ACT-02) o Usuario Invitado (ACT-01).
* **Flujo Principal:** Selección de función en cartelera ➔ Mapa interactivo con validación de contigüidad (RN-06) y tipos de butaca ➔ Agregado de combos gastronómicos ➔ Aplicación de cupón, saldo de billetera o puntos del catálogo ➔ Confirmación y liquidación mediante RPC (`rpc_procesar_compra`) ➔ Emisión de comprobante PDF con código QR unificado incrustado.
* **Criterio de Aceptación:** Si la selección deja un asiento libre aislado, el sistema bloquea el avance y señala visualmente el error en el mapa.

### 7.2 CU-02: Control de Acceso y Despacho en Confitería
* **Actor Principal:** Empleado de Sala y Confitería (ACT-03).
* **Flujo Principal:** Escaneo óptico del QR unificado ➔ Verificación de ítems pendientes ➔ Autorización de ingreso a sala (marca `ingreso_usado`) y despacho de combos en confitería (marca `candy_usado`) ➔ Despacho de notificación push automática al usuario confirmando el acceso ➔ Inactivación definitiva del QR al agotarse los ítems.

### 7.3 CU-03: Programación de Funciones y Control de Intervalo (CORREGIDO)
* **Actor Principal:** Administrador General (ACT-04) o Sectorial con permiso `modulo_funciones` (ACT-05).
* **Flujo Principal:** Selección de película, sala, fecha y hora de inicio ➔ Cómputo dinámico de fin de proyección: `inicio + duracion_minutos + 30 minutos de limpieza obligatorios` ➔ Verificación matemática de disponibilidad en la sala física ➔ Bloqueo preventivo en caso de solapamiento indicando el conflicto ➔ Confirmación y publicación en cartelera.

---

## 8. Matriz de Trazabilidad Técnica Inicial (Angular & Supabase) - CORREGIDO

| Característica / Patrón de Cursada | Implementación Arquitectónica en Lúmina Cine |
| :--- | :--- |
| **Standalone Components** | Arquitectura moderna desacoplada de NgModules para agilizar renderizado y modularización del bundle. |
| **Angular Signals** | Gestión reactiva granular para el estado del carrito, selección de asientos y totales. |
| **Control Flow Moderno** | Sintaxis nativa `@if`, `@for`, `@switch` en todas las plantillas HTML. |
| **Lazy Loading** | Rutas diferidas para módulos de administración (`/admin`), perfil (`/perfil`) y operaciones (`/empleado`). |
| **Guards de Enrutamiento** | Protección de rutas perimetrales mediante `authGuard` y `adminSectionGuard`. |
| **Two-Way Binding (NUEVO)** | Enlace bidireccional mediante `[(ngModel)]` en filtros rápidos, inputs de formulario y selectores de cantidad. |
| **Validadores Estándar (NUEVO)** | Uso estricto de `Validators.required`, `Validators.min`, `Validators.email` en formularios reactivos. |
| **Validadores Personalizados** | `edadMinimaValidator` para control de calificación por fecha de nacimiento y `validarContiguidadFila` para asientos aislados. |
| **Pipes Personalizados (CORREGIDO)** | Transformación declarativa de datos con `duracion`, `precioArs`, `formatoClasificacion` y `pipeEdad` (cálculo y visualización de edad). |
| **Directivas Personalizadas** | `appHighlightButaca` para interacción hover/focus accesible y `appRestrictEdad` para estilos condicionales según edad. |
| **Decoradores @Input() / @Output() (NUEVO)** | Comunicación desacoplada entre componentes padre e hijo (tarjetas de filmes, butacas y modales) mediante `@Input()` y eventos `@Output()` con `EventEmitter`. |
| **Tipado Estricto con Interfaces (NUEVO)** | Modelado riguroso con TypeScript (`IPelicula`, `IFuncion`, `IButaca`, `IUsuario`, `IRolAdministrativo`, `IPropuesta`, `INotificacion`). |
| **Supabase Services & Repository** | Servicios desacoplados para Auth, Database con RLS y canales Realtime. |
| **Web Push API & Service Workers** | Suscripción y recepción de notificaciones push en segundo plano para recordatorios de 24h, 2h y alertas de sala. |

---

## 9. Decisiones Técnicas y Metodología de Desarrollo

### 9.1 Declaración sobre Uso de Herramientas de Inteligencia Artificial
Se declara formalmente la utilización de herramientas de Inteligencia Artificial Generativa con carácter estrictamente de asistencia técnica instrumental (soporte en maquetado preliminar de componentes, esqueletos de interfaces y generación documental). Todas las decisiones de arquitectura de software, el diseño relacional del modelo de datos, la lógica de procedimientos transaccionales ACID (PL/pgSQL), las reglas de negocio y las políticas de seguridad Row Level Security (RLS) han sido concebidas, asimiladas y son defendidas de manera individual por el alumno Nicolás Rumie Vittar durante las defensas académicas.

### 9.2 Identidad Visual y Experiencia de Usuario
Interfaz estilizada basada en paleta cinematográfica oscura (`--bg-cinema-dark: #0b0f19`, acentos dorados `#d4af37` y azul accesible `#0ea5e9`). Los controles interactivos cumplen con el estándar de contraste WCAG AAA para butacas adaptadas y categorizadas.

---

## 10. Ampliaciones del Recuperatorio (RPP: RF-18 a RF-21 / RN-18 a RN-21)

### 10.1 Contexto y Solicitud Formal de la Gerencia
En concordancia con las cuatro ampliaciones requeridas para la instancia de Recuperatorio del Primer Parcial (RPP), se incorporan:
1. **Propuestas de películas:** Registro por clientes (máximo 1 activa simultánea) y flujo de aceptación administrativa con precarga directa de datos.
2. **Roles administrativos configurables:** RBAC dinámico segmentado por módulos (`/admin`) con triple restricción (interfaz, guard de URL y RLS).
3. **Lista de espera para funciones agotadas:** Cola FIFO ante cupo cero, notificación push inmediata ante cancelación con exclusividad de compra de 15 minutos.
4. **Cancelación masiva de funciones por el cine:** Suspensión de proyecciones bajo transacción atómica ACID con reembolso total (tickets + Candy), tratamiento de compras de invitados mediante email y reubicación asistida.

---

### 10.2 RF-18 / RN-18: Propuestas de Películas por Clientes

```mermaid
sequenceDiagram
    autonumber
    actor Cliente as Cliente Registrado
    participant App as Frontend (Lúmina Cine)
    participant Repo as PropuestaRepository
    participant DB as Supabase (propuestas_peliculas)
    actor Admin as Administrador

    Cliente->>App: Ingresa Título, Descripción y Justificación
    App->>Repo: Validar si cliente ya tiene propuesta pendiente
    Repo->>DB: SELECT COUNT(*) WHERE cliente_id = uid AND estado = 'pendiente'
    alt Ya posee propuesta pendiente
        DB-->>App: Retorna existencia activa
        App-->>Cliente: Alerta RN-18.2: Solo se permite una propuesta activa
    else Habilitado
        App->>Repo: Enviar propuesta (estado: 'pendiente')
        Repo->>DB: INSERT INTO propuestas_peliculas
        DB-->>App: Confirmación exitosa
        App-->>Cliente: Propuesta enviada exitosamente
    end

    Admin->>App: Consulta Bandeja de Propuestas en /admin
    App->>Repo: Obtener listado de propuestas
    Repo->>DB: SELECT * FROM propuestas_peliculas ORDER BY creado_en DESC
    DB-->>App: Listado consolidado

    alt Administrador Rechaza
        Admin->>App: Clic en "Rechazar"
        App->>DB: UPDATE estado = 'rechazada'
    else Administrador Acepta
        Admin->>App: Clic en "Aceptar propuesta"
        App->>App: Redirigir a Formulario "Crear Película"
        Note over App: Precarga automática de Título y Sinopsis
        Admin->>App: Completa duración, afiche y confirma alta
        App->>DB: INSERT INTO peliculas + UPDATE propuestas_peliculas estado = 'aprobada'
    end
```

#### Reglas de Negocio Específicas (RN-18):
* **RN-18.1 (Elegibilidad):** Función restringida a clientes con sesión iniciada. Invitados son redirigidos al login.
* **RN-18.2 (Propuesta Única Pendiente):** Cada cliente puede poseer como máximo una (1) propuesta en estado `'pendiente'` activa a la vez, garantizado mediante un índice parcial UNIQUE en PostgreSQL.
* **RN-18.3 (Campos Mandatorios):** Título (2-120 caracteres), Descripción/Sinopsis (10-600 caracteres) y Justificación de proyección (10-600 caracteres).
* **RN-18.4 (Flujo de Aceptación con Precarga):** La aprobación administrativa dispara la precarga de datos en el alta de cartelera sin duplicación de esfuerzos.

---

### 10.3 RF-19 / RN-19: Roles Administrativos Configurables (RBAC Granular)

Permite parametrizar perfiles con privilegios específicos asignados a usuarios del staff mediante una matriz de permisos que gobierna las secciones del panel `/admin`:

```mermaid
classDiagram
    class RolAdministrativo {
        +UUID id
        +String nombre
        +String descripcion
        +List~String~ permisos
        +Boolean activo
    }

    class PerfilUsuario {
        +UUID id
        +String email
        +String rol
        +UUID rol_admin_id
    }

    RolAdministrativo "1" <-- "0..*" PerfilUsuario : asignado a

    note for RolAdministrativo "Permisos Habilitados:\n- modulo_peliculas\n- modulo_candy\n- modulo_funciones\n- modulo_reportes\n- modulo_propuestas\n- modulo_roles"
```

#### Reglas de Negocio Específicas (RN-19):
* **RN-19.1 (Matriz Granular de Secciones):** Segmentación por módulos independientes: `modulo_peliculas`, `modulo_candy`, `modulo_funciones`, `modulo_reportes`, `modulo_propuestas` y `modulo_roles` (exclusivo Superadmin).
* **RN-19.2 (Asignación Directa de Rol):** El Superadmin asocia perfiles de usuario a roles administrativos mediante la foreign key `perfiles.rol_admin_id`.
* **RN-19.3 (Triple Restricción Perimetral):** Garantía de seguridad en tres capas: (1) Ocultamiento visual en el template según permisos reactivos; (2) Interceptación en navegación directa mediante `adminSectionGuard`; (3) Restricción de mutación de datos en PostgreSQL mediante políticas RLS.

---

### 10.4 RF-20 / RN-20: Lista de Espera para Funciones Agotadas

```mermaid
stateDiagram-v2
    [*] --> en_espera: Función Agotada (Aforo 100%) - Usuario se Anota (FIFO)
    en_espera --> notificado: Se libera butaca por cancelación de compra
    
    state notificado {
        [*] --> Temporizador15Min
        Temporizador15Min --> CompraExitosa: Usuario compra dentro de los 15 minutos
        Temporizador15Min --> TiempoAgotado: Transcurren 15 minutos sin compra
    }

    CompraExitosa --> comprado: Entrada Confirmada
    TiempoAgotado --> expirado: Turno Vencido
    expirado --> [*]: Se notifica automáticamente al siguiente usuario en la fila
    comprado --> [*]
```

#### Reglas de Negocio Específicas (RN-20):
* **RN-20.1 (Disparador de Espera):** Habilitado únicamente con aforo al 100% (`butacas_disponibles == 0`).
* **RN-20.2 (Orden FIFO Estricto):** Asignación secuencial cronológica (`posicion = 1, 2, 3...`) asegurada mediante índice único parcial por función y usuario.
* **RN-20.3 (Notificación Inmediata):** Ante liberación de cupo, se despacha notificación push y toast en tiempo real al usuario en turno.
* **RN-20.4 (Ventana de 15 Minutos de Reserva Exclusiva):** La butaca liberada no ingresa a la venta pública general; se retiene exclusivamente para el usuario notificado durante 15 minutos exactos (`expira_en = now() + interval '15 minutes'`).
* **RN-20.5 (Consulta de Posición en Perfil):** En el perfil del cliente se exhibe la lista de funciones suscriptas, su puesto actual en la fila y la cuenta regresiva en caso de estar notificado.
* **RN-20.6 (Telemetría de Demanda en Admin):** En la grilla de funciones se visualiza el contador de clientes en espera para evaluar aperturas de nuevas funciones.

---

### 10.5 RF-21 / RN-21: Cancelación Masiva de Funciones por el Cine (CORREGIDO)

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Administrador
    participant App as Panel Admin (/admin)
    participant RPC as cancelar_funcion_cine (PostgreSQL)
    participant DB as Supabase DB
    actor Clientes as Usuarios Afectados

    Admin->>App: Selecciona función, detalla motivo técnico y confirma
    App->>RPC: CALL cancelar_funcion_cine(funcion_id, motivo)
    critical Transacción Atómica ACID
        RPC->>DB: Bloqueo FOR UPDATE de compras asociadas
        alt Usuario Registrado (usuario_id IS NOT NULL)
            RPC->>DB: Reembolso 100% a perfiles.saldo_credito
            RPC->>DB: Reversión de puntos canjeados y revocación de puntos acumulados
            RPC->>DB: INSERT notificaciones_usuario ('cancelacion_cine')
        else Usuario Invitado (usuario_id IS NULL)
            RPC->>DB: INSERT creditos_pendientes_invitados (resguardo por email)
        end
        RPC->>DB: Marcar compras como 'cancelado' (QR invalidado)
        RPC->>DB: DELETE butacas WHERE funcion_id (liberar sala)
        RPC->>DB: UPDATE funciones SET estado = 'cancelada'
    option Error en cualquier instrucción
        RPC-->>App: ROLLBACK TOTAL (cero inconsistencias)
    end
    DB-->>App: Confirmación de cancelación y métricas de afectados
    App-->>Admin: Muestra toast de éxito con balance reembolsado
    Clientes->>App: Reciben push / correo con reubicación asistida en 1 clic
```

#### Reglas de Negocio Específicas (RN-21):
* **RN-21.1 (Atomicidad Transaccional Crítica):** La operación completa corre en un único bloque transaccional PL/pgSQL bajo nivel de aislamiento. Si falla una devolución o actualización, se revierte la totalidad sin inconsistencias.
* **RN-21.2 (Cobertura Integral y Tratamiento de Invitados - CORREGIDO):** Reembolso del 100% de tickets y artículos de Candy Bar. Usuarios registrados reciben acreditación inmediata en `saldo_credito`. En compras de usuarios invitados (anónimos), el monto total se resguarda en la tabla `creditos_pendientes_invitados` asociado a su correo electrónico de contacto para redención inmediata.
* **RN-21.3 (Ajuste y Reintegro de Puntos - CORREGIDO):** El balance de fidelidad se equilibra: se devuelven los puntos que el cliente hubiera canjeado para abonar la compra y se revocan los puntos concedidos preventivamente por la orden cancelada (`puntos_fidelidad = GREATEST(0, puntos_fidelidad + puntos_canjeados - puntos_acumulados)`).
* **RN-21.4 (Liberación de Butacas y Baja de Función):** Se eliminan bloqueos de butacas físicas, el QR unificado pasa a estado `'cancelado'` y la función muta a estado `'cancelada'`.
* **RN-21.5 (Notificación y Reubicación Asistida):** Los usuarios afectados reciben alerta push y correo electrónico con acceso directo para seleccionar una nueva fecha o proyección de la misma película utilizando su crédito disponible en un solo clic.

---

## 11. Modelo de Datos Extendido (DDL & Transacciones RPC)

### 11.1 Definición DDL de Tablas del Recuperatorio

```sql
-- 1. Propuestas de Películas por Clientes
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

-- Regla RN-18.2: Solo una propuesta pendiente activa por cliente
CREATE UNIQUE INDEX IF NOT EXISTS idx_propuesta_unica_pendiente
ON public.propuestas_peliculas (cliente_id)
WHERE (estado = 'pendiente');

-- 2. Roles Administrativos Configurables
CREATE TABLE IF NOT EXISTS public.roles_administrativos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre TEXT NOT NULL UNIQUE,
    descripcion TEXT,
    permisos JSONB NOT NULL DEFAULT '[]'::jsonb,
    activo BOOLEAN DEFAULT true,
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

ALTER TABLE public.perfiles
ADD COLUMN IF NOT EXISTS rol_admin_id UUID REFERENCES public.roles_administrativos (id) ON DELETE SET NULL;

-- 3. Lista de Espera para Funciones Agotadas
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

-- Regla RN-20.2: Una única suscripción activa por usuario por función
CREATE UNIQUE INDEX IF NOT EXISTS idx_espera_usuario_funcion
ON public.lista_espera_funciones (funcion_id, usuario_id)
WHERE (estado IN ('en_espera', 'notificado'));

-- 4. Notificaciones Internas al Usuario (DDL Completo - CORREGIDO)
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

-- 5. Créditos Pendientes para Usuarios Invitados (CORREGIDO)
CREATE TABLE IF NOT EXISTS public.creditos_pendientes_invitados (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    compra_id UUID NOT NULL REFERENCES public.compras (id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    monto NUMERIC(12,2) NOT NULL,
    motivo TEXT NOT NULL,
    canjeado BOOLEAN DEFAULT false,
    creado_en TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- Soporte de estado en tabla de funciones
ALTER TABLE public.funciones 
ADD COLUMN IF NOT EXISTS estado TEXT DEFAULT 'activa',
ADD COLUMN IF NOT EXISTS motivo_cancelacion TEXT;
```

---

### 11.2 Procedimiento Transaccional ACID (cancelar_funcion_cine) - CORREGIDO

Procedimiento PL/pgSQL que asegura atomicidad estricta, resolviendo tanto usuarios registrados (billetera virtual y puntos) como usuarios invitados (resguardo de crédito por correo electrónico):

```sql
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
            -- Caso Usuario Registrado: 100% a saldo crédito y reajuste de puntos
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

## 12. Matriz Consolidada de Trazabilidad RPP

| Requisito RPP | Reglas de Negocio | Tablas y Componentes Clave | Validación y Criterio de Éxito |
| :--- | :--- | :--- | :--- |
| **RF-18: Propuestas de películas por clientes** | RN-18.1 a RN-18.4 | `propuestas_peliculas`<br>`PropuestasComponent`<br>`AdminComponent` | Máximo 1 propuesta activa por cliente (índice parcial). En admin, botón Aceptar redirige al alta con título y sinopsis precargados. |
| **RF-19: Roles administrativos configurables** | RN-19.1 a RN-19.3 | `roles_administrativos`<br>`perfiles.rol_admin_id`<br>`adminSectionGuard` | ABM de roles con matriz de 6 módulos. Asignación directa. Bloqueo visual, de rutas por URL y validación de RLS en base de datos. |
| **RF-20: Lista de espera para funciones agotadas** | RN-20.1 a RN-20.6 | `lista_espera_funciones`<br>`notificaciones_usuario`<br>`PerfilComponent` | Cola FIFO activa ante aforo al 100%. Ante cancelación, notificación al 1° con 15 minutos de reserva exclusiva. Contador en perfil y telemetría admin. |
| **RF-21: Cancelación masiva de funciones por el cine** | RN-21.1 a RN-21.5 | `cancelar_funcion_cine`<br>`compras`<br>`creditos_pendientes_invitados` | Atomicidad transaccional ACID (`FOR UPDATE` / `ROLLBACK`). Reembolso del 100% de entradas y candy bar. Cobertura de registrados (saldo y puntos) e invitados (email). |

---
*Lúmina Cine 🎬🍿 — Especificación de Requerimientos de Software (SRS) Consolidada y Corregida — UTN FRA 2026*
