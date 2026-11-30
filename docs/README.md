# Guía Técnica, Arquitectura y Modelo de Datos — Lumina Cine 🎬🍿

> **Documento de Fundamentación y Defensa Técnica**  
> **Trabajo Práctico N.º 1 (TP1) — Programación IV (Ciclo Lectivo 2026 - Comisión C2)**  
> **Universidad Tecnológica Nacional (UTN FRA)**  
> **Alumno:** Nicolás Rumie Vittar  
> **Docentes Evaluadores:** Lic. Ricardo Gastón Plazas • Manuel Quintana  

---

## 📑 Índice de Contenidos
1. [Visión General y Flujo Operativo del Sistema](#1-visión-general-y-flujo-operativo-del-sistema)
2. [Arquitectura de la Aplicación y Patrones de Diseño](#2-arquitectura-de-la-aplicación-y-patrones-de-diseño)
3. [Decisiones de Programación y Tecnologías Elegidas](#3-decisiones-de-programación-y-tecnologías-elegidas)
4. [Diseño y Justificación del Esquema de Base de Datos](#4-diseño-y-justificación-del-esquema-de-base-de-datos)
5. [Cumplimiento de Reglas de Negocio (RN) y Requerimientos](#5-cumplimiento-de-reglas-de-negocio-rn-y-requerimientos)
6. [Guía Práctica para la Defensa Oral ante la Cátedra](#6-guía-práctica-para-la-defensa-oral-ante-la-cátedra)

---

## 1. Visión General y Flujo Operativo del Sistema

**Lumina Cine** es una plataforma web integral para la gestión y comercialización de experiencias cinematográficas. Su objetivo principal es resolver el ciclo comercial completo: desde la exhibición de cartelera hasta la validación física de accesos en el complejo cinematográfico, integrando un programa de fidelización y venta de confitería (Candy Bar).

### 🔄 Los Tres Flujos de Usuario Principales

```mermaid
graph TD
    subgraph Cliente_Invitado ["1. Cliente / Invitado"]
        A[Cartelera Dinámica] --> B[Ficha de Película & Funciones]
        B --> C[Mapa Interactivo de Butacas]
        C --> D[Candy Bar & Combos]
        D --> E[Checkout: Cupones / Puntos / Saldo]
        E --> F[Compra Confirmada + Código QR Unificado]
    end

    subgraph Empleado ["2. Operador / Empleado"]
        G[Escanear / Ingresar Código QR] --> H{Verificar estado_qr}
        H -->|Valido / Pendiente Sala| I[Validar Entrada a Sala]
        H -->|Valido / Pendiente Candy| J[Despachar Candy Bar]
        I --> K[Actualizar estado_qr en DB]
        J --> K
    end

    subgraph Administrador ["3. Administrador"]
        L[Panel ABM] --> M[ABM Películas & Preventas]
        L --> N[Programación de Funciones & Salas]
        L --> O[ABM Catálogo Candy Bar]
    end
```

1. **Flujo de Venta al Espectador (Cliente Registrado o Invitado):**
   - El usuario explora la cartelera con filtros interactivos (búsqueda por texto, géneros, formato `2D/3D/4D/5D`, idioma/subtítulos).
   - Selecciona la función deseada y accede al **Mapa de Butacas SVG/Interactivo**, donde visualiza la disposición en tiempo real clasificada por colores y tarifas: *Estándar*, *Accesible* (Filas J y K) y *VIP* (Filas R, S y T).
   - Agrega opcionalmente productos gastronómicos del **Candy Bar**.
   - En el Checkout puede aplicar cupones de descuento, canjear puntos acumulados ($1 ARS de descuento por cada punto) o pagar directamente con su **Saldo Crédito** de la billetera virtual.
   - El sistema persiste la compra y genera un **Código QR Unificado**.

2. **Flujo Operativo de Validación (Rol Empleado):**
   - El empleado de sala o confitería ingresa o escanea el código QR de la compra (`LUMINA-QR-XXXXXX`).
   - El sistema consulta la base de datos relacional y muestra el desglose exacto: butacas asignadas, sala, película, combos de candy comprados y el **estado del QR**.
   - Posee una máquina de estados controlada (`valido` ➔ `ingreso_usado` / `candy_usado` ➔ `completamente_usado`), evitando dobles consumos en distintas puertas o mostradores.

3. **Flujo Administrativo (Rol Admin):**
   - Módulo protegido para el alta, baja y modificación de películas (con duración, portadas, clasificaciones ATP/+13/+16/+18, estado de preventa).
   - Programación de grilla horaria de funciones asociadas a salas físicas con cálculo de precios y formatos.
   - Administración de stock, precios y disponibilidad de artículos del Candy Bar.

---

## 2. Arquitectura de la Aplicación y Patrones de Diseño

El frontend fue desarrollado en **Angular 18+** adoptando una **arquitectura en capas desacoplada** inspirada en el patrón **MVC (Modelo-Vista-Controlador)** y principios **Clean Architecture / DDD**:

```text
src/app/
├── core/                       # Núcleo de la Aplicación (Singleton / Compartido)
│   ├── guards/                 # Guardianes funcionales de rutas (authGuard, roleGuard)
│   ├── models/                 # Modelos de dominio e interfaces DTO de base de datos
│   ├── repositories/           # CAPA DE ACCESO A DATOS (Data Access Layer)
│   │   ├── pelicula.repository.ts
│   │   ├── funcion.repository.ts
│   │   ├── compra.repository.ts
│   │   ├── candy.repository.ts
│   │   ├── cupon.repository.ts
│   │   └── usuario.repository.ts
│   └── services/               # CAPA DE LÓGICA DE NEGOCIO Y ESTADO REACTIVO
│       ├── auth.service.ts
│       ├── pelicula.service.ts
│       ├── compra.service.ts
│       ├── candy.service.ts
│       └── supabase.service.ts
├── features/                   # CAPA DE PRESENTACIÓN (Módulos de Usuario - Vistas)
│   ├── cartelera/              # Catálogo principal y filtros
│   ├── comprar/                # Mapa de butacas, selección y checkout
│   ├── candy-bar/              # Confitería interactiva
│   ├── auth/                   # Login, Registro y Perfil/Billetera
│   ├── empleado/               # Escáner y validación de entradas
│   └── admin/                  # Gestión ABM
└── shared/                     # Componentes transversales (Header, Pipes, Directivas)
```

### 🧩 Separación de Responsabilidades por Capa

| Capa | Artefactos | Responsabilidad Concreta |
| :--- | :--- | :--- |
| **Presentación (Vistas & Controladores UI)** | `features/**/*.component.ts`, `.html`, `.css` | Captura eventos del usuario, renderiza la UI mediante Signals y el nuevo Control Flow, sin conocer la sintaxis de base de datos ni SQL. |
| **Servicios (Lógica de Negocio & Estado)** | `core/services/*.service.ts` | Orquestan casos de uso, calculan descuentos, validan reglas de negocio (ej. límites de butacas, saldo suficiente, equivalencia de puntos), y mantienen el estado reactivo compartido mediante Signals. |
| **Repositorios (Acceso a Datos)** | `core/repositories/*.repository.ts` | Encapsulan todas las consultas a Supabase (`.from('tablas').select(...)`, `.insert()`, `.update()`). Si mañana cambia el proveedor o la base de datos, solo se tocan los repositorios; los servicios y componentes permanecen intactos. |
| **Dominio y Modelos (Entidades)** | `core/models/*.model.ts`, `database.types.ts` | Contratos de tipado TypeScript estricto que garantizan seguridad de tipos en tiempo de compilación. |

---

## 3. Decisiones de Programación y Tecnologías Elegidas

### 3.1 ¿Por qué Angular Standalone Components y no NgModules tradicionales?
- **Modularidad y Tree-shaking:** Los Standalone Components prescinden de los pesados archivos `*.module.ts`. Cada componente declara explícitamente solo lo que importa (`imports: [CommonModule, RouterLink, ...]`), reduciendo el tamaño del bundle descargado por el navegador.
- **Carga Diferida Nativa (Lazy Loading):** En [`app.routes.ts`](file:///e:/Programacion%20IV/cine-app-luminal/src/app/app.routes.ts), cada vista (`admin`, `empleado`, `comprar`, `perfil`) se carga bajo demanda mediante `loadComponent: () => import(...)`, acelerando la carga inicial (First Contentful Paint) para el usuario.

### 3.2 ¿Por qué Angular Signals (`signal`, `computed`) en lugar de depender exclusivamente de RxJS?
- **Reactividad Granular Sin Fugas de Memoria:** Con `signal()` y `computed()`, Angular sabe con precisión matemática qué nodo del DOM debe actualizarse cuando cambia una butaca seleccionada o se agrega un combo, sin necesidad de ejecutar ciclos pesados de Zone.js en todo el árbol de componentes.
- **Eliminación de Suscripciones Huérfanas:** Evita la necesidad de gestionar manualmente `Subscription`, `pipe(takeUntil(...))` o múltiples directivas `async` en el HTML, haciendo el código limpio, legible y libre de memory leaks.
- **Valores Derivados Sincrónicos:** El cálculo de totales, puntos acumulados (`totalArs = 1 punto`) y descuentos se modela con `computed()`, recalculándose automáticamente en microsegundos de forma determinística.

### 3.3 ¿Por qué el Nuevo Control Flow de Angular (`@if`, `@for`, `@switch`)?
- Remplaza las directivas estructurales antiguas (`*ngIf`, `*ngFor`).
- Sintaxis nativa más limpia y ergonómica.
- Requiere menos procesamiento interno por parte del compilador de plantillas de Angular y ofrece optimizaciones automáticas de tracking con `@for (item of items; track item.id)`.

### 3.4 ¿Por qué el Patrón Repository?
- **Desacoplamiento Tecnológico:** La biblioteca `@supabase/supabase-js` está confinada a la capa de infraestructura. Los componentes de la interfaz de usuario nunca ejecutan llamadas directas a Supabase.
- **Mantenibilidad y Testeo:** Facilita la creación de pruebas unitarias o de integración mediante mocks o stubs (ej. testeando con Vitest) sin necesidad de conectar a la base de datos real.

### 3.5 ¿Por qué Supabase (PostgreSQL Relacional) y no una base NoSQL?
- En un sistema de reservas de cine, la **integridad referencial (ACID)** es crítica: una entrada no puede existir sin una función; una función no puede existir sin una sala y una película; y una butaca no puede venderse dos veces para la misma función.
- Las bases NoSQL (como Firebase Realtime o MongoDB) sufren de anomalías de inconsistencia eventual y no ofrecen por defecto restricciones de clave foránea (`FOREIGN KEY`), lo que expondría al sistema a reservas duplicadas concurrentes.
- PostgreSQL provee extensiones sólidas como `uuid-ossp`, arrays nativos (`TEXT[]`), tipos numéricos de precisión fija (`NUMERIC(10,2)` para transacciones de dinero) y **Row Level Security (RLS)**.

### 3.6 ¿Por qué Sistema de Diseño Propio con Vanilla CSS (`styles.css`)?
- Se definió un sistema de tokens en `:root` (`--bg-cinema-dark`, `--color-primary`, `--color-accessible`, etc.).
- Evita la dependencia de frameworks externos (Tailwind, Bootstrap) que inflan el CSS con utilidades no utilizadas y comprometen la identidad visual.
- Permite cumplir de forma estricta los requerimientos de accesibilidad visual y contraste de la norma **WCAG AAA** (especialmente en butacas accesibles azul `#0ea5e9` y VIP doradas `#f5c518`).

---

## 4. Diseño y Justificación del Esquema de Base de Datos

El modelo de datos fue normalizado en **Tercera Forma Normal (3FN)** para erradicar la redundancia de datos, garantizar la inmutabilidad histórica de las transacciones y reflejar fielmente las restricciones físicas de un cine real.

```mermaid
erDiagram
    perfiles ||--o{ compras : "realiza (1:N)"
    perfiles ||--o{ butacas : "ocupa (1:N)"
    perfiles ||--o{ historial_puntos : "acumula/canjea (1:N)"
    
    peliculas ||--o{ funciones : "se proyecta en (1:N)"
    salas ||--o{ funciones : "alberga (1:N)"
    
    funciones ||--o{ butacas : "reserva física por funcion (1:N)"
    funciones ||--o{ entradas : "emite tickets por funcion (1:N)"
    
    compras ||--o{ entradas : "contiene (1:N)"
    compras ||--o{ detalles_compra_candy : "contiene (1:N)"
    
    productos_candy ||--o{ detalles_compra_candy : "se comercializa en (1:N)"
    
    cupones }o--|| compras : "aplica beneficio en"
```

A continuación se detalla la razón de ser de cada tabla y cada una de sus columnas:

---

### 4.1 Tabla `public.perfiles`
Extiende la identidad del usuario autenticado en la plataforma.

| Columna | Tipo de Dato | Restricción | Justificación Técnica y de Negocio |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Clave subrogada única y no predecible, alineada con el UUID del proveedor de autenticación. |
| `email` | `TEXT` | `NOT NULL UNIQUE` | Identificador de contacto y login único para prevenir cuentas duplicadas. |
| `rol` | `TEXT` | `NOT NULL, CHECK (rol IN ('admin', 'cliente', 'empleado'))` | Restricción a nivel de base de datos que garantiza el principio de mínimo privilegio en los Roles y Permisos (RBAC). |
| `puntos` | `INTEGER` | `DEFAULT 0` | Saldo actual consolidado de puntos del cliente para agilizar la lectura inmediata en el checkout sin tener que sumar todo el historial. |
| `saldo_credito`| `NUMERIC(10,2)`| `DEFAULT 0.00` | Billetera virtual del cliente (RN-09). Uso de `NUMERIC` para evitar errores de redondeo de punto flotante en cálculos de dinero. |
| `nombre` | `TEXT` | `DEFAULT 'Usuario'` | Nombre de pila para personalización de la experiencia y tickets. |
| `apellido` | `TEXT` | `DEFAULT 'Lumina'` | Apellido del cliente para emisión de comprobantes. |
| `creado_en` | `TIMESTAMP` | `DEFAULT now()` | Auditoría de fecha y hora de creación de la cuenta. |

---

### 4.2 Tabla `public.peliculas`
Catálogo central de obras cinematográficas disponibles para su proyección.

| Columna | Tipo de Dato | Restricción | Justificación Técnica y de Negocio |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Identificador universal único de la película. |
| `titulo` | `TEXT` | `NOT NULL` | Nombre comercial de la película exhibida en cartelera. |
| `sinopsis` | `TEXT` | `NULLABLE` | Reseña argumental para la ficha técnica del espectador. |
| `duracion_minutos`| `INTEGER` | `NOT NULL` | Permite al sistema y al admin validar solapamientos horarios al programar funciones en la misma sala. |
| `url_portada` | `TEXT` | `NULLABLE` | Enlace al afiche/póster publicitario de alta resolución. |
| `generos` | `TEXT[] / ARRAY`| `NOT NULL DEFAULT '{}'` | Array nativo de PostgreSQL que permite búsquedas multi-género ('Acción', 'Sci-Fi', etc.) sin necesidad de una tabla intermedia innecesaria para un catálogo ágil. |
| `clasificacion_edad`| `TEXT` | `NOT NULL DEFAULT 'ATP'` | Clasificación según normativa del INCAA (ATP, +13, +16, +18) requerida para la regla de negocio **RN-01**. |
| `formatos` | `TEXT[] / ARRAY`| `DEFAULT '{"2D"}'` | Tecnologías disponibles del filme (2D, 3D, 4D, IMAX). |
| `idiomas` | `TEXT[] / ARRAY`| `DEFAULT '{"subtitulada"}'` | Modalidades de doblaje o subtitulado disponibles. |
| `es_preventa` | `BOOLEAN` | `DEFAULT false` | Flag comercial para destacar estrenos futuros con venta anticipada habilitada. |
| `precio_preventa` | `NUMERIC(10,2)`| `NULLABLE` | Tarifa promocional diferencial para funciones en período de preventa. |
| `creado_en` | `TIMESTAMP` | `DEFAULT now()` | Fecha de registro de la película en el sistema. |

---

### 4.3 Tabla `public.salas`
Estructura física y geométrica de las salas de proyección del complejo.

| Columna | Tipo de Dato | Restricción | Justificación Técnica y de Negocio |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Identificador único de la sala física. |
| `nombre` | `TEXT` | `NOT NULL` | Denominación de la sala (ej. "Sala 1 - Láser Ultra", "Sala 2 - IMAX"). |
| `total_filas` | `INTEGER` | `NOT NULL` | Dimensión vertical de la grilla de butacas (RN-02 establece 20 filas: A a T). |
| `total_columnas`| `INTEGER` | `NOT NULL` | Dimensión horizontal de la sala (ej. 28 columnas repartidas en 3 bloques). |

*Nota de Diseño:* Las salas no guardan el estado de "ocupado" de los asientos, porque una sala alberga múltiples funciones en distintos horarios a lo largo de los días. La ocupación pertenece a la relación `butaca-función`.

---

### 4.4 Tabla `public.funciones`
Entidad asociativa que define **qué película** se proyecta, en **qué sala**, en **qué horario** y bajo **qué tarifa base**.

| Columna | Tipo de Dato | Restricción | Justificación Técnica y de Negocio |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Identificador único de la función programada. |
| `pelicula_id` | `UUID` | `FOREIGN KEY REFERENCES peliculas(id)` | Vínculo con la obra cinematográfica a proyectar. |
| `sala_id` | `UUID` | `FOREIGN KEY REFERENCES salas(id)` | Vínculo con la sala física donde ocurrirá la exhibición. |
| `formato` | `TEXT` | `NOT NULL` | Formato específico de esta sesión (ej. '2D', '3D', '4D'). |
| `idioma` | `TEXT` | `NOT NULL` | Idioma de proyección de la sesión (ej. 'Castellano', 'Subtitulada'). |
| `hora_inicio` | `TIMESTAMP` | `NOT NULL` | Fecha y hora exacta de inicio de la función. |
| `hora_fin` | `TIMESTAMP` | `NOT NULL` | Fecha y hora calculada de finalización (`hora_inicio + duracion + intervalo de limpieza`). |
| `precio_base` | `NUMERIC(10,2)`| `NOT NULL` | Tarifa base antes de recargos por categoría de butaca (Estándar, Accesible, VIP). |

---

### 4.5 Tabla `public.butacas`
Persistencia del estado de ocupación física de los asientos por cada función.

| Columna | Tipo de Dato | Restricción | Justificación Técnica y de Negocio |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Identificador único de la reserva de butaca. |
| `tipo_butaca` | `TEXT` | `CHECK (tipo_butaca IN ('estandar', 'accesible', 'vip'))` | Clasificación física del asiento según las reglas **RN-02, RN-03 y RN-04** (Filas J/K = Accesible; Filas R/S/T = VIP; resto = Estándar). |
| `funcion_id` | `UUID` | `FOREIGN KEY REFERENCES funciones(id)` | Clave foránea indispensable: el asiento 'A1' está ocupado **únicamente para esta función específica**, quedando libre para otras funciones. |
| `codigo` | `TEXT` | `NOT NULL` | Código alfanumérico identificatorio visible para el usuario (ej. 'A1', 'J10', 'R15'). |
| `reservada` | `BOOLEAN` | `DEFAULT true` | Indicador booleano de bloqueo/reserva. |
| `estado` | `TEXT` | `DEFAULT 'ocupada'` | Estado operativo del asiento ('ocupada', 'libre', 'mantenimiento'). |
| `creada_en` | `TIMESTAMP` | `DEFAULT timezone('utc', now())` | Registro temporal para resolver conflictos de concurrencia y auditoría. |
| `usuario_id` | `UUID` | `NULLABLE, REFERENCES perfiles(id)` | Usuario titular de la butaca (permite null si la compra fue efectuada como Invitado). |

---

### 4.6 Tabla `public.productos_candy`
Catálogo de gastronomía, bebidas y confitería disponible para venta independiente o combinada.

| Columna | Tipo de Dato | Restricción | Justificación Técnica y de Negocio |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Identificador único del producto gastronómico. |
| `nombre` | `TEXT` | `NOT NULL` | Nombre comercial del artículo (ej. "Combo Mega Pochoclos + 2 Bebidas"). |
| `descripcion` | `TEXT` | `NULLABLE` | Detalle del contenido o porción del producto. |
| `precio` | `NUMERIC(10,2)`| `NOT NULL` | Precio de lista vigente para la venta. |
| `categoria` | `TEXT` | `NOT NULL` | Segmentación del menú: 'combos', 'pochoclos', 'bebidas', 'golosinas'. |
| `url_imagen` | `TEXT` | `NULLABLE` | Imagen ilustrativa en alta resolución para el catálogo interactivo. |

---

### 4.7 Tabla `public.cupones`
Motor de descuentos y beneficios promocionales parametrizables.

| Columna | Tipo de Dato | Restricción | Justificación Técnica y de Negocio |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Identificador del registro de cupón. |
| `codigo` | `TEXT` | `NOT NULL UNIQUE` | Código alfanumérico que el usuario tipea en el checkout (ej. 'LUMINA20', 'ESTRENO10'). |
| `porcentaje_descuento`| `INTEGER` | `NOT NULL` | Porcentaje a deducir del subtotal de la compra (ej. 10%, 20%, 50%). |
| `descripcion` | `TEXT` | `NULLABLE` | Texto informativo del beneficio comercial. |
| `puntos_requeridos`| `INTEGER` | `DEFAULT 0` | Cantidad de puntos del programa de fidelidad necesarios para desbloquear este cupón (permite canjes exclusivos por puntos). |
| `monto_minimo` | `NUMERIC(10,2)`| `DEFAULT 0.00` | Gasto mínimo requerido en el carrito para que el cupón sea aplicable. |
| `activo` | `BOOLEAN` | `DEFAULT true` | Flag para habilitar o deshabilitar campañas comerciales sin borrar el histórico. |

---

### 4.8 Tabla `public.compras`
Registro maestro (Master / Cabecera) de la transacción económica y fiscal.

| Columna | Tipo de Dato | Restricción | Justificación Técnica y de Negocio |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Identificador único de la transacción de compra. |
| `usuario_id` | `UUID` | `NULLABLE, REFERENCES perfiles(id)` | Usuario comprador registrado. Es `NULLABLE` para permitir transacciones de **Usuario Invitado** (ACT-01). |
| `monto_total` | `NUMERIC(10,2)`| `NOT NULL` | Importe final neto cobrado tras la aplicación de cupones, saldo o canje de puntos. |
| `medio_pago` | `TEXT` | `NOT NULL` | Método utilizado: 'Tarjeta Débito/Crédito', 'MercadoPago', 'Saldo Crédito', 'Puntos Fidelidad'. |
| `codigo_qr` | `TEXT` | `NOT NULL UNIQUE` | Hash alfanumérico único (`LUMINA-QR-XXXXXX`) que unifica la entrada a sala y el despacho de confitería (RN-07). |
| `estado_qr` | `TEXT` | `CHECK (estado_qr IN ('valido', 'ingreso_usado', 'candy_usado', 'completamente_usado', 'cancelado'))` | **Máquina de estados del código QR:** Controla con precisión si el espectador ya entró a la sala, si ya retiró los pochoclos, o si la orden fue completamente consumida. |
| `puntos_otorgados`| `INTEGER`| `DEFAULT 0` | Puntos acreditados por esta transacción bajo la regla **RN-08** ($1 ARS = 1 Punto). |
| `creado_en` | `TIMESTAMP` | `DEFAULT now()` | Estampa de tiempo exacta del momento en que se procesó el pago. |

---

### 4.9 Tabla `public.entradas`
Detalle de tickets individuales de butaca expedidos en una compra (Relación 1 a N con `compras`).

| Columna | Tipo de Dato | Restricción | Justificación Técnica y de Negocio |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Identificador único del boleto/ticket. |
| `compra_id` | `UUID` | `FOREIGN KEY REFERENCES compras(id) ON DELETE CASCADE` | Enlace con la compra cabecera que financió el ticket. |
| `funcion_id` | `UUID` | `FOREIGN KEY REFERENCES funciones(id)` | Enlace con la sesión cinematográfica a la que da acceso. |
| `codigo_butaca`| `TEXT` | `NOT NULL` | Asiento asignado al ticket (ej. "R15"). |
| `precio` | `NUMERIC(10,2)`| `NOT NULL` | **Principio de Inmutabilidad Financiera:** Se almacena el precio exacto cobrado en ese instante. Si a futuro sube el precio de la función, el histórico de compras no sufre alteraciones. |

---

### 4.10 Tabla `public.detalles_compra_candy`
Detalle de artículos de confitería adquiridos en una compra (Relación 1 a N con `compras`).

| Columna | Tipo de Dato | Restricción | Justificación Técnica y de Negocio |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Identificador del ítem de confitería vendido. |
| `compra_id` | `UUID` | `FOREIGN KEY REFERENCES compras(id) ON DELETE CASCADE` | Vínculo con la compra cabecera. |
| `producto_id` | `UUID` | `FOREIGN KEY REFERENCES productos_candy(id)` | Vínculo con el artículo del catálogo de Candy Bar. |
| `cantidad` | `INTEGER` | `NOT NULL` | Unidades compradas de dicho artículo. |
| `precio_unitario`| `NUMERIC(10,2)`| `NOT NULL` | **Inmutabilidad Financiera:** Se congela el precio al momento de la venta para preservar balances contables exactos ante futuros cambios de precio en el menú. |

---

### 4.11 Tabla `public.historial_puntos`
Libro contable inmutable (Audit Ledger) del programa de lealtad y fidelización (RN-08).

| Columna | Tipo de Dato | Restricción | Justificación Técnica y de Negocio |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, DEFAULT gen_random_uuid()` | Identificador único del movimiento contable de puntos. |
| `perfil_id` | `UUID` | `FOREIGN KEY REFERENCES perfiles(id) ON DELETE CASCADE` | Cliente titular de la cuenta de fidelización. |
| `tipo` | `TEXT` | `CHECK (tipo IN ('acreditacion', 'canje'))` | Naturaleza del movimiento: ingreso de puntos por compra (`acreditacion`) o egreso por descuento aplicado (`canje`). |
| `puntos` | `INTEGER` | `NOT NULL` | Magnitud de puntos movilizados en la operación. |
| `concepto` | `TEXT` | `NOT NULL` | Descripción legible de auditoría (ej. "Compra de Entradas (2) y Candy Bar", "Pago de Compra con Puntos"). |
| `creado_en` | `TIMESTAMP` | `DEFAULT timezone('utc', now())` | Fecha y hora exacta de la transacción de puntos. |

---

## 5. Cumplimiento de Reglas de Negocio (RN) y Requerimientos

| Regla / Requerimiento | Descripción Oficial | Implementación en Lumina Cine |
| :--- | :--- | :--- |
| **RN-01: Clasificación Etaria** | Advertencias y restricciones según calificación de la obra (ATP, +13, +16, +18). | Columna `clasificacion_edad` en `peliculas`. Chips de color con insignias de advertencia en cartelera y validación previa a la compra. |
| **RN-02: Distribución de Salas** | Grilla de asientos de 20 filas (A a T) con bloques divididos por pasillos. | Parametrizado en `salas` (`total_filas = 20`, `total_columnas = 28`). Renderizado SVG responsivo de butacas con pasillos libres. |
| **RN-03: Ubicaciones Accesibles** | Filas J y K reservadas exclusivamente para movilidad reducida. | Columna `tipo_butaca = 'accesible'` en `butacas`. Color azul accesible WCAG AAA (`#0ea5e9`), iconografía de silla de ruedas e identificación tarifaria adaptada. |
| **RN-04: Categoría VIP** | Filas R, S y T parametrizadas como asientos preferenciales VIP. | Columna `tipo_butaca = 'vip'` en `butacas`. Color dorado estelar (`#f5c518`), iconografía de corona y recargo tarifario automático sobre el precio base. |
| **RN-07: Código QR Unificado** | Un único token digital por transacción para sala y Candy Bar. | Generado en `compras.codigo_qr` con la máquina de estados `compras.estado_qr` (`valido`, `ingreso_usado`, `candy_usado`, `completamente_usado`). Permite control multicanal sin duplicación de vouchers. |
| **RN-08: Programa de Puntos** | Generación de 1 punto por cada $1 ARS abonado y canje monetario directo. | Persistido en `historial_puntos` y actualizado en `perfiles.puntos`. Descuento de $1 ARS por punto canjeado en el Checkout. |
| **RN-09: Saldo Crédito / Monedero** | Opción de pago mediante saldo a favor acumulado en la cuenta. | Campo `perfiles.saldo_credito`. Opción de pago "Pagar con Saldo Crédito" con descuento instantáneo y validación de fondos suficientes. |
| **ACT-01: Usuario Invitado** | Capacidad de compra sin obligación de registro previo. | Claves foráneas `usuario_id` en `compras` y `butacas` configuradas como opcionales (`NULLABLE`), permitiendo checkout fluido a visitantes. |

---

## 6. Guía Práctica para la Defensa Oral ante la Cátedra

Esta sección sintetiza los argumentos técnicos clave para responder con solvencia ante las preguntas más habituales de los docentes evaluadores.

### ❓ Pregunta 1: *"¿Por qué separaron la tabla `butacas` de la tabla `salas`?"*
> **Respuesta Clave:**  
> *"La tabla `salas` modela la infraestructura arquitectónica fija del edificio (nombre, cantidad de filas y columnas). Por el contrario, la tabla `butacas` modela el estado dinámico de ocupación temporal. Un asiento físico como 'A1' no está ocupado para siempre: está ocupado para la función de las 18:00 hs de 'Dune', pero libre para la función de las 21:00 hs de 'Batman'. Por ende, `butacas` tiene una clave foránea obligatoria hacia `funciones(id)`."*

### ❓ Pregunta 2: *"¿Por qué duplicaron el precio en la tabla `entradas` si ya existe un `precio_base` en `funciones`?"*
> **Respuesta Clave:**  
> *"Por el **principio de inmutabilidad financiera de las transacciones**. Si un usuario compra una entrada hoy a $4.500 y dentro de tres semanas el administrador actualiza el `precio_base` de la función a $6.000 debido a la inflación, calcular el histórico de compras mediante un JOIN a `funciones` alteraría retroactivamente los balances contables de compras pasadas. Guardar el precio congelado en `entradas.precio` garantiza consistencia histórica."*

### ❓ Pregunta 3: *"¿Qué ventaja técnica aportó usar Signals en lugar de RxJS con BehaviorSubjects?"*
> **Respuesta Clave:**  
> *"Las **Signals de Angular** aportan reactividad síncrona y granular a nivel de nodo DOM. Al seleccionar o deseleccionar butacas en el mapa, Angular actualiza únicamente ese asiento y el indicador de subtotal, sin tener que ejecutar ciclos globales de detección de cambios (Zone.js). Además, eliminamos el riesgo de fugas de memoria (memory leaks) causadas por observables sin desuscribir (`Subscription.unsubscribe`), reduciendo drásticamente la complejidad y el boilerplate del código."*

### ❓ Pregunta 4: *"¿Cómo resolvieron el requisito del Código QR unificado (RN-07) para que sirva tanto para entrar a la sala como para retirar los pochoclos?"*
> **Respuesta Clave:**  
> *"Lo resolvimos mediante una **máquina de estados en la base de datos** a través de la columna `compras.estado_qr`. Cuando el cliente paga, el estado nace en `'valido'`. Si el cliente va primero al Candy Bar, el empleado valida el QR y el estado muta a `'candy_usado'`. Luego, en la puerta de la sala, el acomodador escanea el mismo código: el sistema detecta que la entrada sigue pendiente y actualiza el estado a `'completamente_usado'`. Si intenta reutilizarlo, el sistema lo rechaza de inmediato."*

### ❓ Pregunta 5: *"¿Por qué implementaron el Patrón Repository en Angular?"*
> **Respuesta Clave:**  
> *"Para aplicar el principio de **Inversión de Dependencias y Responsabilidad Única (SRP)**. La capa de presentación y la capa de lógica de negocio (Servicios) no deben saber si los datos provienen de Supabase, de una API REST propia o de una base local. Si el día de mañana se cambia el backend, únicamente modificamos los archivos `*.repository.ts`, dejando intactos todos los componentes, vistas y servicios de la aplicación."*

---

**Lumina Cine 🎬🍿 — Proyecto de Ingeniería de Software Web**  
*Desarrollado con rigor técnico y arquitectónico para Programación IV (UTN FRA).*
