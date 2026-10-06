# Lumina Cine (Luminal Cine) 🎬🍿

> **Sistema de Gestión Cinematográfica, Venta Multicanal y Fidelización**  
> Trabajo Práctico N.º 1 — **Programación IV (División 141)**

---

## 📌 Datos Institucionales y Académicos

| Campo | Detalle Institucional y Técnico |
| :--- | :--- |
| **Alumno Integrante** | Nicolás Rumie Vittar |
| **Asignatura / Cátedra** | Programación IV |
| **División** | 141 |
| **Docente Evaluador** | Lic. Ricardo Gastón Plazas |
| **Fecha de Entrega** | 13/10/2026 |
| **Estrategia de Control de Versiones** | GitFlow • Rama activa: `feature/develop` con destino a `main` |
| **Repositorio Código Fuente** | [https://github.com/nicolasrumie/Luminal-Cine](https://github.com/nicolasrumie/Luminal-Cine) |
| **Despliegue Productivo** | URL pública en plataforma cloud (Vercel / Netlify / Firebase Hosting) con SSL/TLS |
| **Backend & Persistencia** | Supabase BaaS (PostgreSQL con RLS, Auth, Realtime Channels y Storage) |
| **Frontend & Arquitectura** | Angular Standalone + Signals + Modern Control Flow + Progressive Web App (PWA) |

---

## 🚀 1. Propósito y Alcance del Sistema

### 1.1 Propósito
Diseño, construcción e implementación de una solución informática integral basada en arquitectura **Progressive Web App (PWA)**. La plataforma está orientada a la comercialización multicanal de localidades cinematográficas, expendio coordinado de artículos de confitería (**Candy Bar**), administración de un programa de fidelización por puntos y monedero virtual, y la provisión de soporte analítico y operativo de la infraestructura de salas.

### 1.2 Alcance
- **Canal Comercial Flexibilizado:** Adquisición de boletos y combos gastronómicos tanto por usuarios invitados (checkout ágil) como por clientes registrados.
- **Selección Interactiva en Tiempo Real:** Matriz de asientos sincronizada de forma bidireccional mediante WebSockets entre múltiples clientes concurrentes.
- **Módulo de Fidelización:** Redención de cupones, monedero virtual recargable mediante devoluciones y acumulación intransferible de puntos por consumo.
- **Control Operativo Integrado:** Emisión de credencial unificada en código QR para validación tanto en el control de acceso a sala como en el despacho de mostrador.
- **Auditoría y Reportes:** Registro inmutable de operaciones sensibles y consolidación estadística de métricas operativas y comerciales exportables.

---

## 👥 2. Actores del Sistema

| ID | Actor | Descripción y Rol Operativo |
| :---: | :--- | :--- |
| **ACT-01** | **Usuario Invitado** | Persona no autenticada que navega la cartelera pública, consulta fichas técnicas y funciones, y efectúa compras puntuales proporcionando únicamente datos esenciales de contacto y facturación. |
| **ACT-02** | **Usuario Registrado** | Cliente formal con credenciales y perfil activo. Accede al monedero virtual con saldo acumulable, historial de visitas y valoraciones, y participa activamente en el programa de puntos. |
| **ACT-03** | **Empleado de Sala y Confitería** | Personal de operaciones del complejo. Utiliza el módulo de escaneo móvil/web para verificar credenciales QR unificadas, autorizando el ingreso y despachando artículos de confitería. |
| **ACT-04** | **Administrador del Sistema** | Usuario jerárquico. Administra el catálogo de películas, parametriza salas, tarifas y promociones, programa grillas de funciones mediante el motor de asignación automática, y audita eventos y reportes analíticos. |

---

## 📋 3. Reglas de Negocio (RN)

- **RN-01 (Restricción Etaria Estricta):** Bloqueo preventivo de compra a menores de 13 o 18 años según calificación oficial. Entrada con leyenda legal indeleble: *"Menor con obligación de concurrir acompañado de un adulto responsable"*.
- **RN-02 (Arquitectura Estándar de Salas):** Cada sala cuenta con una matriz de 20 filas (A a T). Cada fila se subdivide en tres bloques: lateral izquierdo (4 butacas), central (20 butacas) y lateral derecho (4 butacas).
- **RN-03 (Ubicaciones Accesibles):** Filas J y K reservadas exclusivamente para personas con movilidad reducida o discapacidad motriz (distribución adaptada de 2, 10 y 2 asientos).
- **RN-04 (Categoría VIP y Recargo Tarifario):** Filas R, S y T corresponden a categoría VIP con adicional sobre tarifa base, informado con precisión previa selección.
- **RN-05 (Asignación Automática y Mantenimiento de Sala):** Prohibición de superposición horaria en salas. La asignación es resuelta automáticamente por disponibilidad, con intervalo obligatorio de al menos 30 minutos de limpieza y mantenimiento.
- **RN-06 (Contigüidad de Asientos y Prevención de Asiento Aislado):** Algoritmo que bloquea compras que dejen un único asiento desocupado entre dos reservas o contra el extremo de la fila.
- **RN-07 (Unicidad y Ciclo de Vida del Código QR):** Código QR unificado multifunción: autoriza acceso a sala y valida retiro de Candy Bar con consumos parciales e invalidación automática al completarse.
- **RN-08 (Fidelización y Puntos Intransferibles):** 1 punto de fidelidad por cada $1 ARS abonado. Intransferibles entre cuentas.
- **RN-09 (Cancelaciones y Billetera Virtual):** Cancelaciones hasta 2 horas antes de la función. Reintegro automático al monedero virtual del cliente sin vencimiento.
- **RN-10 (Preventas Parametrizables y Retorno Tarifario Automático):** Ventana de preventa previa al estreno con descuento configurable. Tras el estreno general, reajuste automático a precio nominal.
- **RN-11 (Atomicidad Transaccional de Reserva):** Bloqueo de butacas, cobro, puntos, cupones y QR procesados bajo aislamiento transaccional ACID mediante RPC / Edge Functions en PostgreSQL.

---

## ⚙️ 4. Requisitos Funcionales (RF)

### 4.1 Autenticación y Perfil
- **RF-01:** Inicio tradicional (correo/contraseña) y federado OAuth (Google / GitHub) mediante Supabase Auth con JWT.
- **RF-02:** Registro detallado de clientes (correo, contraseña, nombre, apellido, fecha de nacimiento, grupo y factor sanguíneo, color de ojos y días de vacaciones anuales).
- **RF-03:** Panel privado de perfil: saldo en billetera virtual, puntos acumulados, historial de pedidos y valoraciones.

### 4.2 Catálogo, Cartelera y Búsqueda
- **RF-04:** Publicación de filmes con atributos de obra (sinopsis, duración, calificación) y función (2D, 3D, 4D, 5D, idioma, subtitulado).
- **RF-05:** Búsqueda en tiempo real por título y filtros cruzados (género, formato, idioma, edad).
- **RF-06:** Top 3 dinámico de películas más populares en pantalla principal.

### 4.3 Ventas, Butacas y Confitería
- **RF-07:** Mapa interactivo de butacas sincronizado en tiempo real vía WebSockets (Supabase Realtime).
- **RF-08:** Módulo de Candy Bar y combos promocionales al checkout.
- **RF-09:** Validación y aplicación de cupones de descuento.
- **RF-10:** Comprobante en PDF y entrada digital con código QR unificado.

### 4.4 Operaciones y Control
- **RF-11:** Escaneo de códigos QR por cámara web/móvil o ingreso alfanumérico para acceso y candy.
- **RF-12:** Notificaciones push automatizadas 24h y 2h antes de la función.
- **RF-13:** Sistema de calificación y reseñas (1 a 5 estrellas) para asistentes confirmados.

### 4.5 Backoffice Administrativo y Analítica
- **RF-14:** Gestión CRUD completa de películas, salas, tarifas, combos, cupones y catálogo de fidelización.
- **RF-15:** Programación masiva de funciones por patrones de días y horarios con asignación automática.
- **RF-16:** Auditoría inmutable de eventos sensibles con usuario, fecha, hora y delta de datos.
- **RF-17:** Tablero analítico con recaudación, ticket promedio, curvas de afluencia y exportación a PDF y Excel (XLSX).

---

## 🔒 5. Requisitos No Funcionales (RNF)

- **RNF-01 (Rendimiento y Latencia):** Tiempos de respuesta de catálogo < 1.5 s. Notificaciones de butacas por Realtime ≤ 200 ms.
- **RNF-02 (PWA y Modo Offline):** Service Workers y CacheStorage para visualizar cartelera y pases QR adquiridos sin conexión.
- **RNF-03 (Seguridad y RLS):** Políticas Row Level Security en PostgreSQL que restringen accesos por rol y aíslan registros de usuarios.
- **RNF-04 (Multimedia en Cloud):** Supabase Storage con CDN pública para pósters, banners y avatares con subida restringida a administradores.
- **RNF-05 (Integridad Transaccional ACID):** Procedimientos en PostgreSQL para prevenir condiciones de carrera en ventas simultáneas.
- **RNF-06 (Despliegue Continuo con HTTPS):** URL funcional en Vercel, Netlify o Firebase Hosting con SSL/TLS obligatorio.
- **RNF-07 (Control de Versiones y GitFlow):** Repositorio GitHub con ramas organizadas bajo GitFlow y documentación técnica completa.
- **RNF-08 (Gestión Segura de Credenciales):** Claves desacopladas mediante `.env` y variables de entorno, sin exposición de secretos.

---

## 📐 6. Arquitectura Técnica (Angular & Supabase)

| Característica / Patrón | Implementación Arquitectónica |
| :--- | :--- |
| **Standalone Components** | Arquitectura modular desacoplada de NgModules para agilizar renderizado y modularidad. |
| **Angular Signals** | Reactividad granular para la gestión de estado (carrito, selección de asientos, subtotales). |
| **Control Flow Moderno** | Sintaxis declarativa moderna (`@if`, `@for`, `@switch`) sin directivas heredadas. |
| **Carga Perezosa (Lazy Loading)** | Segmentación por rutas diferidas para `/admin` y `/empleado`, reduciendo el bundle inicial. |
| **Guards de Enrutamiento** | `authGuard` (validación de sesión y JWT) y `roleGuard` (control por roles: Admin, Empleado, Cliente). |
| **Pipes Personalizados** | `duracion` (formato horas/minutos), `precioArs` (moneda local) y `edad` (insignias de calificación). |
| **Directivas Personalizadas** | `appHighlightButaca` (estilización dinámica de asientos) y `appRestrictEdad` (control preventivo). |
| **Validadores Reactivos** | `validarContiguidadFila` (RN-06 butaca aislada) y `edadMinimaValidator` (RN-01 cálculo de edad exacta). |
| **Servicio Supabase** | `SupabaseService` singleton que encapsula Auth, Database, Realtime WebSockets y Storage. |

---

## 📁 7. Estructura del Proyecto

```text
cine-app-luminal/
├── .env.example                       # Plantilla de variables de entorno (Supabase)
├── angular.json                       # Configuración de compilación, assets y PWA
├── package.json                       # Dependencias del proyecto (Angular, Supabase, PWA)
├── ngsw-config.json                   # Configuración del Service Worker para PWA
├── docs/                              # Documentos de especificación técnica y SRS
│   ├── Especificación de Requerimientos de Software - Nicolas Rumie Vittar.pdf
│   ├── Requerimientos P1 PrograIV.md
│   └── Requerimientos P1 PrograIV.pdf
├── public/                            # Assets públicos y manifest PWA
│   ├── manifest.webmanifest           # Configuración PWA (nombre, tema, íconos)
│   └── icons/                         # Íconos responsive para instalación PWA
└── src/
    ├── index.html                     # HTML raíz con metadatos PWA y tema cinematográfico
    ├── main.ts                        # Punto de entrada de la aplicación
    ├── styles.css                     # Sistema de diseño, tokens CSS y paleta cinematográfica
    ├── environments/                  # Variables de entorno
    │   ├── environment.ts             # Entorno de producción
    │   └── environment.development.ts # Entorno de desarrollo local
    └── app/
        ├── app.component.ts           # Componente raíz Standalone con Signals
        ├── app.component.html         # Shell principal con <router-outlet>
        ├── app.config.ts              # Proveedores globales: Router, HttpClient, ServiceWorker
        ├── app.routes.ts              # Rutas principales con Lazy Loading y Guards
        ├── core/                      # Servicios singleton, modelos y seguridad
        │   ├── guards/
        │   │   ├── auth.guard.ts      # Verificación de sesión y token JWT
        │   │   └── role.guard.ts      # Verificación perimetral de roles
        │   ├── models/
        │   │   ├── database.types.ts  # Contratos tipados de base de datos PostgreSQL
        │   │   └── user.model.ts      # Modelos de usuario y DTO de registro
        │   └── services/
        │       └── supabase.service.ts# Wrapper singleton del SDK de Supabase
        └── shared/                    # Elementos compartidos reutilizables
            ├── directives/
            │   ├── highlight-butaca.directive.ts # Manipulación DOM de butacas
            │   └── restrict-edad.directive.ts    # Control visual de restricción etaria
            ├── pipes/
            │   ├── duracion.pipe.ts   # Formato minutos a horas y minutos
            │   ├── edad.pipe.ts       # Formato de clasificaciones etarias
            │   └── precio-ars.pipe.ts # Formato monetario ARS
            └── validators/
                ├── butaca-aislada.validator.ts   # Algoritmo de prevención de asiento aislado
                └── edad.validator.ts             # Validador de cálculo de edad exacta
```

---

## 🛠️ 8. Puesta en Marcha Local

### Prerrequisitos
- **Node.js** (v20 o superior recomendado, verificado en v24.19)
- **npm** (v10 o superior)

### Pasos de Instalación

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/nicolasrumie/Luminal-Cine.git
   cd Luminal-Cine
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar las credenciales de Supabase:**
   - Crear un archivo `.env` basado en `.env.example`:
     ```env
     SUPABASE_URL=https://tu-proyecto.supabase.co
     SUPABASE_ANON_KEY=tu-clave-anon-publica
     ```
   - O actualizar los valores correspondientes en `src/environments/environment.development.ts` y `src/environments/environment.ts`.

4. **Ejecutar el servidor de desarrollo:**
   ```bash
   npm start
   # o bien:
   npx ng serve
   ```
   La aplicación estará accesible en: `http://localhost:4200/`.

5. **Compilar para producción (con Service Worker PWA activo):**
   ```bash
   npm run build
   ```
   Los artefactos optimizados se generarán en `dist/cine-app-luminal/browser`.

---

## 🌿 9. Estrategia de Ramas (GitFlow)

Siguiendo las directrices del SRS:
- `main`: Rama de código estable y listo para despliegue en producción.
- `develop`: Rama principal de integración y desarrollo activo.
- `feature/*`: Ramas de características específicas derivadas de `develop` que se integran mediante Pull Requests.

---

## 📄 10. Licencia y Cátedra
Proyecto desarrollado con fines académicos para la asignatura **Programación IV** — División 141.  
Todos los derechos reservados © 2026 **Nicolás Rumie Vittar**.
