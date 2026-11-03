# ESPECIFICACIÓN DE REQUERIMIENTOS DE SOFTWARE (SRS)
## Sistema de Gestión Cinematográfica, Venta Multicanal y Fidelización (Lúmina Cine)

> **Documento Formal de Especificación Técnica • Trabajo Práctico N.º 1 e Instancia RPP**  
> **Asignatura:** Programación IV (Ciclo Lectivo 2026 - Comisión C2)  
> **Institución:** Universidad Tecnológica Nacional — Facultad Regional Avellaneda (UTN FRA)  
> **Alumno Integrante:** Nicolás Rumie Vittar (División 141)  
> **Docentes Evaluadores:** Lic. Ricardo Gastón Plazas • Manuel Quintana  
> **Estrategia de Control de Versiones:** GitFlow • Rama activa: `feature/develop` con destino a `main`  
> **Repositorio Código Fuente:** [GitHub - Lumina-Cine](https://github.com/nicolasrumie/Lumina-Cine)  
> **Backend & Persistencia:** Supabase BaaS (PostgreSQL con RLS, Auth, Realtime Channels y Storage)  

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
   * 5.4 [Operaciones, Control de Acceso y Comunidad](#54-operaciones-control-de-acceso-y-comunidad)
   * 5.5 [Backoffice Administrativo y Analítica](#55-backoffice-administrativo-y-analítica)
6. [Requisitos No Funcionales (RNF-01 a RNF-08)](#6-requisitos-no-funcionales-rnf-01-a-rnf-08)
7. [Casos de Uso Base y Criterios de Aceptación](#7-casos-de-uso-base-y-criterios-de-aceptación)
8. [Matriz de Trazabilidad Técnica Inicial (Angular & Supabase)](#8-matriz-de-trazabilidad-técnica-inicial-angular--supabase)
9. [Decisiones Técnicas y Metodología de Desarrollo](#9-decisiones-técnicas-y-metodología-de-desarrollo)
10. [Ampliaciones del Recuperatorio (RPP: RF-18 a RF-21 / RN-18 a RN-21)](#10-ampliaciones-del-recuperatorio-rpp)
    * 10.1 [Contexto y Solicitud Formal de la Gerencia](#101-contexto-y-solicitud-formal-de-la-gerencia)
    * 10.2 [RF-18 / RN-18: Propuestas de Películas por Clientes](#102-rf-18--rn-18-propuestas-de-películas-por-parte-de-los-clientes)
    * 10.3 [RF-19 / RN-19: Roles Administrativos Configurables (RBAC Granular)](#103-rf-19--rn-19-roles-administrativos-configurables)
    * 10.4 [RF-20 / RN-20: Lista de Espera para Funciones Agotadas (FIFO y 15 Minutos)](#104-rf-20--rn-20-lista-de-espera-para-funciones-agotadas)
    * 10.5 [RF-21 / RN-21: Cancelación Masiva de Funciones por el Cine (Atomicidad ACID)](#105-rf-21--rn-21-cancelación-de-funciones-por-parte-del-cine)
11. [Modelo de Datos Extendido (DDL & Transacciones RPC)](#11-modelo-de-datos-extendido-ddl--transacciones-rpc)
12. [Matriz Consolidada de Trazabilidad RPP](#12-matriz-consolidada-de-trazabilidad-rpp)

---

## 1. Carátula y Datos del Proyecto

El presente documento constituye la **Especificación de Requerimientos de Software (SRS)** formal y consolidada para el desarrollo de **Lúmina Cine**, integrando tanto los requerimientos originales del Trabajo Práctico N.º 1 como las ampliaciones normadas en el documento del **Recuperatorio del Primer Parcial (RPP)**.

| Campo | Detalle Institucional y Técnico |
| :--- | :--- |
| **Alumno Integrante** | Nicolás Rumie Vittar |
| **Asignatura / Cátedra** | Programación IV |
| **División** | 141 |
| **Docente Evaluador** | Lic. Ricardo Gastón Plazas • Manuel Quintana |
| **Fecha de Presentación** | Octubre / Noviembre 2026 |
| **Estrategia de Ramas** | GitFlow • Rama activa: `feature/develop` con destino a `main` |
| **Repositorio Código Fuente** | [https://github.com/nicolasrumie/Lumina-Cine](https://github.com/nicolasrumie/Lumina-Cine) |
| **Despliegue Productivo** | Cloud Hosting con soporte SSL/TLS y Progressive Web App (PWA) |
| **Backend & Persistencia** | Supabase BaaS (PostgreSQL con RLS, Auth JWT, Realtime Channels y Storage) |

---

## 2. Introducción y Alcance

### 2.1 Propósito
Diseño, construcción e implementación de una solución informática integral basada en arquitectura **Progressive Web App (PWA)** desarrollada con Angular y Supabase. La plataforma está orientada a la comercialización multicanal de localidades cinematográficas, expendio coordinado de artículos de confitería (Candy Bar), administración de un programa de fidelización por puntos y monedero virtual, y la provisión de soporte analítico y operativo de la infraestructura de salas.

### 2.2 Alcance del Sistema
* **Canal Comercial Flexibilizado:** Adquisición de boletos y combos gastronómicos tanto por usuarios invitados (checkout ágil) como por clientes registrados.
* **Selección Interactiva en Tiempo Real:** Matriz geométrica de asientos sincronizada de forma bidireccional mediante WebSockets entre múltiples clientes concurrentes.
* **Módulo de Fidelización:** Redención de cupones, monedero virtual recargable mediante devoluciones y acumulación intransferible de puntos por consumo.
* **Control Operativo Integrado:** Emisión de credencial unificada en código QR para validación tanto en el control de acceso a sala como en el despacho de mostrador.
* **Auditoría y Reportes:** Registro inmutable de operaciones sensibles y consolidación estadística de métricas operativas y comerciales exportables.
* **Escucha Activa y Gobierno Delegado (RPP):** Recepción de sugerencias de películas de la comunidad, control de acceso basado en roles (RBAC) dinámico, gestión reactiva de colas de espera con ventana de compra exclusiva de 15 minutos y contingencia ante suspensiones con reembolsos atómicos.

---

## 3. Actores del Sistema

| Identificador | Actor | Descripción y Rol Operativo |
| :---: | :--- | :--- |
| **ACT-01** | **Usuario Invitado** | Persona no autenticada que navega la cartelera pública, consulta fichas técnicas y funciones, y efectúa compras puntuales proporcionando únicamente datos esenciales de contacto y facturación durante el checkout. |
| **ACT-02** | **Usuario Registrado (Cliente)** | Cliente formal con credenciales y perfil activo. Accede al monedero virtual con saldo acumulable, historial de visitas y valoraciones, participa en el programa de puntos, postula propuestas de filmes y accede a listas de espera. |
| **ACT-03** | **Empleado de Sala y Confitería** | Personal de operaciones del complejo. Utiliza el módulo de escaneo móvil/web para verificar credenciales QR unificadas, autorizando el ingreso a las proyecciones y despachando los artículos de confitería adquiridos. |
| **ACT-04** | **Administrador del Sistema** | Usuario jerárquico. Administra el catálogo de películas, parametriza salas, tarifas y promociones, programa grillas de funciones mediante el motor de control de solapamiento, y audita eventos y reportes analíticos. |
| **ACT-05** | **Administrador Sectorial (Rol Configurable - RPP)** | Usuario con privilegios acotados a módulos administrativos específicos según la matriz de permisos configurada (ej. Auditor Contable con acceso exclusivo a Reportes, Encargado de Cartelera o Supervisor de Confitería). |

---

## 4. Reglas de Negocio Base (RN-01 a RN-11)

* **RN-01 (Restricción Etaria Estricta):** El sistema bloquea de forma preventiva la compra de entradas a usuarios menores de 13 o 18 años cuando la calificación oficial de la película así lo determine, computando la edad exacta a partir de la fecha de nacimiento ingresada en el registro o durante el flujo de compra. Asimismo, la entrada digital o impresa generada para dichas funciones incluye obligatoriamente en forma visible e indeleble la leyenda legal: *"Menor con obligación de concurrir acompañado de un adulto responsable"*.
* **RN-02 (Arquitectura Estándar de Salas):** Cada sala del complejo posee una matriz geométrica compuesta por 20 filas (identificadas de la A a la T). Cada fila se subdivide internamente en tres bloques de asientos: lateral izquierdo (4 butacas), central (20 butacas) y lateral derecho (4 butacas).
* **RN-03 (Ubicaciones Accesibles):** Las filas J y K de todas las salas están reservadas exclusivamente para personas con movilidad reducida o discapacidad motriz. Presentan una distribución adaptada de 2, 10 y 2 asientos por bloque respectivamente, y se destacan en el mapa interactivo mediante señalización cromática y simbólica diferenciada accesible (`#0ea5e9`).
* **RN-04 (Categoría VIP y Recargo Tarifario):** Las filas R, S y T corresponden a la categoría VIP. Estas ubicaciones conllevan un adicional sobre la tarifa base estándar. El sistema informa con precisión el recargo antes de que el usuario confirme la selección de la butaca.
* **RN-05 (Asignación Automática y Control de Solapamiento en Salas):** El sistema prohíbe la superposición horaria en salas. La programación de una proyección exige validar rigurosamente la disponibilidad de la sala física, garantizando un intervalo obligatorio de limpieza y mantenimiento de al menos 20 minutos entre la finalización real de un filme (`hora_inicio + duracion_minutos`) y el comienzo de la siguiente función en la misma sala.
* **RN-06 (Contigüidad de Asientos y Prevención de Asiento Aislado):** Se aplica un algoritmo estricto en la selección de butacas que bloquea la confirmación de compras que dejen un único asiento libre o desparejado entre dos reservas confirmadas o entre una reserva y el borde físico de la fila.
* **RN-07 (Unicidad y Ciclo de Vida del Código QR):** Cada transacción confirmada genera un único código QR unificado. Dicho código es multifunción: autoriza el acceso en la puerta de la sala y valida el retiro de combos en el mostrador del Candy Bar. El sistema admite consumos y lecturas parciales (ej. retirar palomitas antes de la apertura de sala) e invalida definitivamente el pase al haberse consumido la totalidad de los ítems adquiridos.
* **RN-08 (Fidelización y Puntos Intransferibles):** Los usuarios registrados acreditan 1 punto de fidelidad por cada peso ($1 ARS) abonado en entradas y confitería. Los puntos son intransferibles entre cuentas y pueden canjearse como medio de pago según el catálogo oficial de beneficios ($1 ARS de descuento por cada punto canjeado).
* **RN-09 (Cancelaciones y Billetera Virtual):** Se aceptan cancelaciones de compras hasta 2 horas antes del inicio programado de la función. El reintegro no se efectiviza en efectivo ni mediante reversión bancaria, sino a través de saldo disponible en la billetera virtual del cliente (`saldo_credito`), reutilizable sin vencimiento.
* **RN-10 (Preventas Parametrizables y Retorno Tarifario Automático):** Las películas en prelanzamiento admiten la configuración de una ventana temporal de preventa anticipada, aplicando un valor tarifario diferencial (`precio_preventa`) sobre la tarifa base. Expirada la ventana o iniciada la fecha oficial de estreno general, el sistema reajusta automáticamente el precio a su valor nominal normal sin requerir intervención del operador.
* **RN-11 (Atomicidad Transaccional de Reserva):** El bloqueo final de butacas, cobro, descuento de puntos, aplicación de cupones y generación de códigos QR debe procesarse bajo aislamiento transaccional ACID mediante funciones RPC en PostgreSQL (`rpc_procesar_compra`), impidiendo sobreventas por concurrencia.

---

## 5. Requisitos Funcionales Base (RF-01 a RF-17)

### 5.1 Autenticación y Perfil de Usuario
* **RF-01 (Autenticación y Sesiones):** Inicio de sesión tradicional (correo y contraseña) e inicio federado OAuth con Google provisto por Supabase Auth, gestionando tokens JWT seguros.
* **RF-02 (Registro Detallado de Clientes):** Formulario de alta con captura de datos de contacto, contraseña segura y validación reactiva de fecha de nacimiento (`edadMinimaValidator`).
* **RF-03 (Perfil, Billetera y Métricas):** Panel privado donde el usuario consulta su saldo en billetera virtual, puntos acumulados, historial de pedidos con código QR descargable y bitácora personal de calificaciones.

### 5.2 Catálogo, Cartelera y Búsqueda
* **RF-04 (Cartelera y Atributos Específicos por Función):** Publicación de películas con sinopsis, duración, formato (2D, 3D, 4D, IMAX), idioma/subtitulado y clasificación etaria INCAA (ATP, +13, +16, +18).
* **RF-05 (Exploración y Filtros Reactivos):** Búsqueda en tiempo real por título y filtros cruzados por género, clasificación etaria, formato de sala e idioma.
* **RF-06 (Top de Películas Más Populares):** Sección destacada en la pantalla principal que calcula dinámicamente y expone los títulos con mayor volumen de ventas y mejor valoración.

### 5.3 Proceso de Venta, Butacas y Candy Bar
* **RF-07 (Selección de Butacas en Tiempo Real):** Mapa interactivo con sincronización bidireccional vía WebSockets (Supabase Realtime) que refleja asientos libres, ocupados, VIPs, accesibles y bloqueos transitorios.
* **RF-08 (Candy Bar y Combos):** Módulo comercial interactivo para sumar alimentos, bebidas y golosinas al checkout antes del pago final.
* **RF-09 (Cupones Promocionales):** Validación y aplicación de códigos de descuento dinámicos desde base de datos (`PRIMERACOMPRA`, `MAS50` / `SENIOR50`).
* **RF-10 (Comprobante PDF y Entrada Digital):** Generación y descarga inmediata del ticket en PDF con detalle de la compra, sala, butacas, combos y código QR unificado incrustado.

### 5.4 Operaciones, Control de Acceso y Comunidad
* **RF-11 (Inspección y Validación de Entradas):** Escaneo óptico de códigos QR mediante cámara web/móvil o ingreso manual del código alfanumérico para autorizar el acceso y despachar combos de confitería.
* **RF-12 (Notificaciones en Tiempo Real):** Emisión y recepción de alertas informativas relativas a compras, turnos de compra y estados de órdenes.
* **RF-13 (Reseñas y Valoración del Público):** Sistema de calificación (1 a 5 estrellas) y comentarios habilitado para espectadores que hayan interactuado con la película.

### 5.5 Backoffice Administrativo y Analítica
* **RF-14 (Backoffice ABM Integral):** Gestión CRUD de filmes, configuración de salas, tarifas base, combos de confitería, cupones de descuento y artículos del catálogo de fidelización.
* **RF-15 (Programación de Funciones con Control de Colisiones):** Creación y programación de grilla horaria de funciones con validación matemática de no solapamiento temporal en la misma sala física.
* **RF-16 (Auditoría y Trazabilidad):** Registro estricto de eventos de administración y consistencia en catálogos.
* **RF-17 (Informes Estadísticos y Reportes de Gestión):** Tablero analítico con métricas de recaudación total en ARS, ocupación promedio de salas, entradas vendidas, distribución de medios de pago y ranking de películas más taquilleras.

---

## 6. Requisitos No Funcionales (RNF-01 a RNF-08)

* **RNF-01 (Rendimiento y Latencia):** Consultas de catálogo con tiempos de respuesta < 1.5 segundos. Sincronización de butacas vía Supabase Realtime con latencia ≤ 200 ms.
* **RNF-02 (PWA y Capacidad Offline):** Service Workers y CacheStorage para visualizar cartelera previamente consultada y pases QR adquiridos sin conexión activa a la red.
* **RNF-03 (Seguridad y Row Level Security):** Políticas RLS estrictas en PostgreSQL para asegurar que los usuarios solo accedan a sus propios registros de billetera y compras, restringiendo la vista global al rol admin.
* **RNF-04 (Almacenamiento Multimedia Cloud):** Almacenamiento de pósters, banners de confitería y avatares en Supabase Storage con CDN público y control de subida exclusivo para administradores.
* **RNF-05 (Integridad y Transacciones ACID):** Aislamiento transaccional en procedimientos de base de datos para prevenir condiciones de carrera (race conditions) durante ventas simultáneas de butacas.
* **RNF-06 (Despliegue y URL Funcional):** Despliegue operativo continuo en plataforma Cloud, accesible mediante URL funcional con protocolo HTTPS y certificados SSL/TLS.
* **RNF-07 (Control de Versiones y Documentación):** Repositorio GitHub con ramas organizadas bajo GitFlow e inclusión obligatoria de documentación técnica viva.
* **RNF-08 (Gestión Segura de Credenciales):** Claves de Supabase y variables sensibles desacopladas del código mediante variables de entorno (`environment.ts` / script `set-env.js`), impidiendo exposición en repositorios públicos.

---

## 7. Casos de Uso Base y Criterios de Aceptación

### 7.1 CU-01: Compra de Localidades y Candy Bar
* **Actor Principal:** Usuario Registrado (ACT-02) o Usuario Invitado (ACT-01).
* **Flujo Principal:** Selección de función ➔ Mapa interactivo con validación de contigüidad (RN-06) y tipos de asiento (RN-03, RN-04) ➔ Agregado opcional de Candy Bar ➔ Aplicación de cupones, saldo o puntos ➔ Liquidación y ejecución de RPC atómica (`rpc_procesar_compra`) ➔ Emisión de comprobante PDF y QR unificado.
* **Criterio de Aceptación (HU-01 Butaca Aislada):** Si la selección deja un asiento único desocupado junto a otra reserva o contra el extremo de la fila, el botón "Continuar" debe inhabilitarse y emitir una alerta visual en pantalla.

### 7.2 CU-02: Control de Acceso y Despacho en Confitería
* **Actor Principal:** Empleado de Sala y Confitería (ACT-03).
* **Flujo Principal:** Escaneo de QR o ingreso manual ➔ Detección de consumos pendientes ➔ Validación de ingreso a sala (`ingreso_usado`) ➔ Despacho de confitería (`candy_usado`) ➔ Cierre automático de credencial (`completamente_usado`).

### 7.3 CU-03: Programación de Funciones y Verificación de Horarios
* **Actor Principal:** Administrador del Sistema (ACT-04).
* **Flujo Principal:** Selección de película, sala, fecha y hora ➔ Cómputo dinámico de hora de fin (`inicio + duracion + 20 min limpieza`) ➔ Verificación de intervalos en la misma sala ➔ Bloqueo preventivo en caso de solapamiento con indicación del filme en conflicto ➔ Confirmación y publicación.

---

## 8. Matriz de Trazabilidad Técnica Inicial (Angular & Supabase)

| Característica / Patrón | Implementación Arquitectónica en el Proyecto |
| :--- | :--- |
| **Standalone Components** | Arquitectura modular desacoplada de NgModules para agilizar el renderizado y optimizar el bundle. |
| **Angular Signals** | Reactividad granular para la gestión de estado reactivo: carrito de compras, selección de butacas y cálculo de subtotales. |
| **Control Flow Moderno** | Uso exclusivo de la sintaxis `@if`, `@for`, `@switch`, erradicando directivas estructurales antiguas. |
| **Carga Perezosa (Lazy Loading)**| Rutas diferidas para módulos de administración (`/admin`) y operaciones (`/empleado`). |
| **Guards de Enrutamiento** | Protección perimetral mediante `authGuard` y `roleGuard`. |
| **Pipes Personalizados** | Transformación declarativa de datos con `duracion`, `precioArs` y formato de clasificación. |
| **Directivas Personalizadas** | Manipulación del DOM con `appHighlightButaca` y `appRestrictEdad`. |
| **Validadores Personalizados** | Verificación de contigüidad (`validarContiguidadFila`) y edad mínima (`edadMinimaValidator`). |
| **Supabase Services** | Consumo desacoplado mediante patrón Repository: Auth, Database con RLS y Realtime Channels. |

---

## 9. Decisiones Técnicas y Metodología de Desarrollo

### 9.1 Declaración sobre Uso de Herramientas de Inteligencia Artificial
Se declara formalmente la utilización de herramientas de Inteligencia Artificial Generativa con carácter estrictamente de asistencia técnica instrumental (soporte en maquetado de interfaces, esqueletos iniciales de componentes y documentación). Todas las decisiones de diseño arquitectónico, el modelado relacional de datos, las definiciones conceptuales de las reglas de negocio y las políticas de seguridad Row Level Security (RLS) han sido concebidas, asimiladas y son defendidas de forma personal e individual por el alumno Nicolás Rumie Vittar durante las instancias de evaluación académica.

### 9.2 Identidad Visual y Experiencia de Usuario
Diseño elaborado a medida con paleta cromática cinematográfica oscura (`--bg-cinema-dark: #0b0f19`, acentos dorados y accesibles azulados), tipografía altamente legible y controles visuales optimizados para accesibilidad (norma WCAG AAA en butacas accesibles y VIP).

---

## 10. Ampliaciones del Recuperatorio (RPP)

### 10.1 Contexto y Solicitud Formal de la Gerencia
En respuesta a las necesidades de expansión funcional requeridas para la segunda entrega y sustentadas en la comunicación del cliente cinematográfico, se formalizan cuatro nuevas capacidades del sistema:

> **Solicitud del Cliente:**
> 1. *Propuestas de películas:* Clientes proponen títulos ausentes en cartelera (1 activa a la vez: Título, Descripción, Motivo). Admin revisa, acepta o rechaza. Al aceptar, navega a crear película con datos precargados.
> 2. *Roles administrativos configurables:* Definición de roles con acceso segmentado por módulo en el panel admin (ej. rol solo para reportes) y asignación a usuarios específicos.
> 3. *Lista de espera para funciones agotadas:* Ante 0 butacas disponibles, registro en cola FIFO. Al liberarse cupo por cancelación, notificación push con ventana de 15 minutos de compra exclusiva antes de pasar al siguiente. Consulta de posición en perfil y conteo de demanda en admin.
> 4. *Cancelación masiva por el cine:* Suspensión de función por incidencias técnicas. Reembolso total del 100% (entradas + candy) a crédito en cuenta, liberación de butacas, notificación al usuario y opción de reubicación rápida. **Condición Crítica: Operación atómica (todos o ninguno).**

---

### 10.2 RF-18 / RN-18: Propuestas de Películas por parte de los Clientes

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
* **RN-18.1 (Elegibilidad):** Requiere sesión iniciada con rol `cliente`. Usuarios invitados son guiados a iniciar sesión.
* **RN-18.2 (Propuesta Única Pendiente):** Cada cliente puede registrar únicamente **una (1) propuesta en estado `pendiente` a la vez**. Hasta tanto el administrador no determine su resolución (`aprobada` o `rechazada`), el formulario permanece bloqueado con el resumen de la propuesta en curso.
* **RN-18.3 (Campos Mandatorios):** Título (2-120 caracteres), Descripción/Sinopsis (10-600 caracteres) y Motivo/Justificación de proyección (10-600 caracteres).
* **RN-18.4 (Flujo de Aceptación y Precarga):** Al aceptar una propuesta desde la bandeja administrativa, el sistema redirige al formulario de alta de película en el panel admin con los datos de título y descripción precargados, enlazando el ID de la propuesta para marcarla como `aprobada` tras guardar.

---

### 10.3 RF-19 / RN-19: Roles Administrativos Configurables

Permite la creación de perfiles administrativos personalizados mediante una matriz de permisos que restringe o habilita el acceso a secciones específicas del panel `/admin`:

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
* **RN-19.1 (Matriz Granular de Secciones):** El sistema segmenta el panel de administración en módulos autónomos:
  1. `modulo_peliculas`: Catálogo de películas, afiches y preventas.
  2. `modulo_candy`: Precios y stock de artículos gastronómicos.
  3. `modulo_funciones`: Programación de horarios y salas de cine.
  4. `modulo_reportes`: Estadísticas de recaudación, ocupación y ventas.
  5. `modulo_propuestas`: Evaluación de películas propuestas por clientes.
  6. `modulo_roles`: Creación y asignación de roles a usuarios (superadmin).
* **RN-19.2 (Asignación Directa de Rol):** El administrador selecciona cualquier usuario registrado y le asocia un `rol_admin_id`.
* **RN-19.3 (Restricción Perimetral en Frontend y Backend):**
  * Las pestañas y botones no autorizados por el rol se ocultan de la interfaz.
  * El guardián de rutas (`adminSectionGuard`) bloquea intentos de navegación por URL directa a secciones no autorizadas.
  * Las políticas de seguridad RLS en base de datos impiden modificaciones si el rol del usuario carece del permiso respectivo.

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
* **RN-20.1 (Disparador de Espera):** Habilitado únicamente cuando `butacas_disponibles == 0`.
* **RN-20.2 (Orden FIFO Estricto):** La lista se estructura de forma secuencial cronológica (`posicion = 1, 2, 3...`).
* **RN-20.3 (Notificación Inmediata):** Cuando una compra de esa función es cancelada voluntariamente, el primer usuario en cola (`posicion = 1`) pasa a estado `notificado` y recibe una alerta push/toast en tiempo real.
* **RN-20.4 (Ventana de 15 Minutos de Reserva Exclusiva):**
  * Se establece `expira_en = now() + interval '15 minutes'`.
  * La butaca liberada no se publica para la venta general; queda reservada de forma exclusiva para el usuario notificado.
  * Si el usuario no efectiviza la compra dentro del plazo de 15 minutos, su estado muta a `expirado` y el turno pasa de inmediato al siguiente usuario en espera (`posicion = 2`), reiniciando un nuevo lapso de 15 minutos.
* **RN-20.5 (Consulta de Posición en Perfil):** En la sección "Mi Perfil" (`perfil.component`), la pestaña "Mis Listas de Espera" expone en vivo las funciones donde el usuario está inscripto, su posición en la fila y la cuenta regresiva en caso de estar notificado.
* **RN-20.6 (Telemetría de Demanda en Admin):** La grilla de funciones del panel admin exhibe el contador de usuarios en espera (`"X en espera"`), permitiendo planificar funciones adicionales.

---

### 10.5 RF-21 / RN-21: Cancelación de Funciones por parte del Cine

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Administrador de Cine
    participant App as Panel Admin (/admin)
    participant RPC as cancelar_funcion_cine (PostgreSQL RPC)
    participant DB as Tablas (funciones, compras, perfiles, butacas)
    actor Comprador as Clientes Afectados

    Admin->>App: Selecciona función y pulsa "Cancelar Función"
    App->>App: Solicita motivo técnico (ej. Falla en proyector)
    Admin->>App: Confirma cancelación
    App->>RPC: CALL cancelar_funcion_cine(funcion_id, motivo)
    
    critical Transacción Atómica ACID
        RPC->>DB: Bloquear compras de la función (FOR UPDATE)
        RPC->>DB: Acreditar 100% del valor (Entradas + Candy) en saldo_credito de cada usuario
        RPC->>DB: Marcar compras como 'cancelado'
        RPC->>DB: Eliminar reservas físicas en tabla 'butacas' (liberar sala)
        RPC->>DB: Marcar función como 'cancelada'
        RPC->>DB: Insertar notificaciones con metadata de reubicación
    option Error en cualquier paso
        RPC-->>App: ROLLBACK COMPLETO (Ningún usuario queda afectado a medias)
    end

    DB-->>App: Transacción exitosa con resumen de reembolsos
    App-->>Admin: Muestra confirmación de usuarios reembolsados

    Comprador->>App: Recibe notificación en perfil
    Note over Comprador, App: Botón directo "Reubicarse en otra función"
    Comprador->>App: Selecciona nueva función de la misma película
    App->>App: Checkout aplica automáticamente el saldo_credito reembolsado
```

#### Reglas de Negocio Específicas (RN-21):
* **RN-21.1 (Condición Crítica de Atomicidad Transaccional):** Toda la operación se ejecuta en una única transacción atómica (`cancelar_funcion_cine`). O se procesa el reembolso íntegro a todos los usuarios compradores o se ejecuta `ROLLBACK` total.
* **RN-21.2 (Reembolso Integral de Entradas y Candy Bar):** El reembolso abona el 100% de la orden de compra en la billetera virtual (`perfiles.saldo_credito`), contemplando tanto el costo de los tickets como el importe de los productos gastronómicos del Candy Bar asociados.
* **RN-21.3 (Liberación de Butacas y Baja de Función):** Las butacas físicas se liberan inmediatamente, el código QR de las compras pasa a estado `'cancelado'` y la función queda marcada como `'cancelada'`.
* **RN-21.4 (Notificación Oficial y Reubicación Asistida):** Los usuarios afectados reciben una notificación con el detalle del reintegro y un enlace directo para **reubicarse en otra función de la misma película** abonando con su saldo a favor en un solo clic.

---

## 11. Modelo de Datos Extendido (DDL & Transacciones RPC)

```mermaid
erDiagram
    perfiles ||--o{ propuestas_peliculas : "envía (1:N)"
    perfiles ||--o{ lista_espera_funciones : "se inscribe (1:N)"
    perfiles ||--o{ notificaciones_usuario : "recibe (1:N)"
    roles_administrativos ||--o{ perfiles : "se asigna a (1:N)"

    funciones ||--o{ lista_espera_funciones : "posee cola (1:N)"
    funciones ||--o{ entradas : "emite (1:N)"
    peliculas ||--o{ funciones : "se exhibe (1:N)"

    compras ||--o{ entradas : "agrupa (1:N)"
    compras ||--o{ detalles_compra_candy : "agrupa (1:N)"
    perfiles ||--o{ compras : "realiza (1:N)"
```

### 11.1 Definición DDL de Nuevas Tablas

```sql
-- 1. Propuestas de Películas por Clientes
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

-- Extensión en perfiles para asignación de rol administrativo
ALTER TABLE public.perfiles 
ADD COLUMN IF NOT EXISTS rol_admin_id UUID REFERENCES public.roles_administrativos(id) ON DELETE SET NULL;

-- 3. Lista de Espera para Funciones Agotadas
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

-- Regla RN-20.2: Una única suscripción activa por usuario por función
CREATE UNIQUE INDEX IF NOT EXISTS idx_espera_usuario_funcion 
ON public.lista_espera_funciones (funcion_id, usuario_id) 
WHERE (estado IN ('en_espera', 'notificado'));

-- 4. Notificaciones Internas al Usuario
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

-- Columnas de soporte de cancelación en funciones
ALTER TABLE public.funciones 
ADD COLUMN IF NOT EXISTS estado TEXT DEFAULT 'activa',
ADD COLUMN IF NOT EXISTS motivo_cancelacion TEXT;
```

### 11.2 Procedimiento Transaccional ACID (`cancelar_funcion_cine`)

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
    -- Validar existencia de la función
    SELECT f.pelicula_id, p.titulo INTO v_pelicula_id, v_pelicula_titulo
    FROM public.funciones f
    JOIN public.peliculas p ON p.id = f.pelicula_id
    WHERE f.id = p_funcion_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'La función con ID % no existe.', p_funcion_id;
    END IF;

    -- Iterar compras asociadas a la función
    FOR r_compra IN
        SELECT DISTINCT c.id AS compra_id, c.usuario_id, c.monto_total
        FROM public.compras c
        JOIN public.entradas e ON e.compra_id = c.id
        WHERE e.funcion_id = p_funcion_id
          AND c.estado_qr != 'cancelado'
          AND c.usuario_id IS NOT NULL
        FOR UPDATE OF c
    LOOP
        -- Reembolso del 100% (Entradas + Candy Bar) a saldo crédito
        UPDATE public.perfiles
        SET saldo_credito = COALESCE(saldo_credito, 0) + r_compra.monto_total
        WHERE id = r_compra.usuario_id;

        -- Marcar compra como cancelada
        UPDATE public.compras
        SET estado_qr = 'cancelado'
        WHERE id = r_compra.compra_id;

        -- Notificar al usuario afectado con metadata para reubicación
        INSERT INTO public.notificaciones_usuario (usuario_id, titulo, mensaje, tipo, metadata)
        VALUES (
            r_compra.usuario_id,
            'Función Cancelada por Incidencias Técnicas',
            'La función de "' || v_pelicula_titulo || '" fue cancelada por: ' || p_motivo || '. Hemos acreditado $' || r_compra.monto_total || ' en tu billetera virtual para que puedas reubicarte.',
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

    -- Actualizar estado de la función a cancelada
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
        RAISE EXCEPTION 'Falla en la cancelación atómica: %', SQLERRM;
END;
$$;
```

---

## 12. Matriz Consolidada de Trazabilidad RPP

| # | Consigna Oficial RPP | Requisito Funcional | Regla de Negocio | Tablas y Componentes | Validación y Criterio de Éxito |
|---|---|---|---|---|---|
| **1** | **Propuestas de películas por parte de los clientes** | `RF-18` | `RN-18.1` a `RN-18.4` | `propuestas_peliculas`<br>`PropuestasComponent`<br>`AdminComponent` | Formulario con validación de 1 propuesta activa por cliente. Bandeja admin con precarga de título y sinopsis en alta de película. |
| **2** | **Roles administrativos configurables** | `RF-19` | `RN-19.1` a `RN-19.3` | `roles_administrativos`<br>`adminSectionGuard`<br>`perfiles.rol_admin_id` | ABM de roles con matriz de módulos. Asignación a usuarios. Restricción de navegación en tabs y URLs no autorizadas. |
| **3** | **Lista de espera para funciones agotadas** | `RF-20` | `RN-20.1` a `RN-20.6` | `lista_espera_funciones`<br>`notificaciones_usuario`<br>`PerfilComponent` | Cola FIFO ante aforo 0%. Al cancelar compra, notificación push al primer usuario con 15 minutos de exclusividad y contador en perfil y admin. |
| **4** | **Cancelación de funciones por parte del cine** | `RF-21` | `RN-21.1` a `RN-21.4` | `cancelar_funcion_cine`<br>`compras`<br>`perfiles.saldo_credito` | Transacción atómica ACID. Reembolso total (tickets + candy) a saldo crédito, liberación de butacas y flujo asistido de reubicación. |

---
*Lúmina Cine 🎬🍿 — Especificación de Requerimientos de Software (SRS) Consolidada — UTN FRA 2026*
