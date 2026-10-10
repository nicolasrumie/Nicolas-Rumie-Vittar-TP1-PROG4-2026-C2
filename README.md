# Lumina Cine 🎬🍿 — Sistema de Gestión Cinematográfica, Venta Multicanal & Fidelización

> **Trabajo Práctico N.º 1 (TP1) — Programación IV (Ciclo 2026 - Comisión C2)**  
> **Universidad Tecnológica Nacional (UTN)**

---

## 📌 Ficha Institucional y Académica

| Campo | Detalle Institucional y Técnico |
| :--- | :--- |
| **Alumno Integrante** | **Nicolás Rumie Vittar** |
| **Asignatura** | Programación IV |
| **Ciclo Lectivo / Comisión** | 2026 — Comisión C2 |
| **Docentes Evaluadores** | Lic. Ricardo Gastón Plazas (`rgplazas`) • Manuel Quintana (`ManuQuintanaFra`) |
| **Fecha de Entrega** | 09/10/2026 |
| **Repositorio Oficial (Privado)** | [https://github.com/nicolasrumie/Nicolas-Rumie-Vittar-TP1-PROG4-2026-C2](https://github.com/nicolasrumie/Nicolas-Rumie-Vittar-TP1-PROG4-2026-C2) |
| **Backend & Persistencia** | Supabase BaaS (PostgreSQL relacional con Auth, RLS y Realtime) |
| **Frontend & Arquitectura** | Angular Standalone Components + Signals + Modern Control Flow + Vanilla CSS |

---

## 🚀 1. Presentación Ejecutiva del Proyecto

**Lumina Cine** es una plataforma web moderna para salas de cine que combina una experiencia de usuario interactiva y fluida para los clientes con un completo panel de administración (ABM) para la gestión operativa.

El sistema resuelve el ciclo completo de venta cinematográfica:
1. **Cartelera Dinámica y Fichas de Películas**: Búsqueda en tiempo real, catálogo de estrenos y preventas, filtros por género, formato (2D, 3D, 4D, 5D) e idioma/subtítulos.
2. **Mapa de Butacas Interactivo**: Reserva de asientos por sala y función. Soporta tres categorías de butacas con tarifas y colores diferenciados:
   - ♿ **Accesible** (Filas J y K, tarifa adaptada).
   - 👑 **VIP** (Filas R, S y T, área preferencial).
   - 🎟️ **Estándar** (Filas A a I y L a Q).
3. **Módulo de Candy Bar**: Selección de combos, golosinas y bebidas en el proceso de compra o de manera independiente.
4. **Programa de Fidelización y Puntos (RN-08)**: Acumulación de **1 punto por cada $1 ARS** abonado. Los puntos pueden canjearse directamente como descuento en compras futuras.
5. **Billetera Virtual / Saldo Crédito**: Pago de reservas mediante saldo de crédito del usuario con actualización automática e historial de movimientos.
6. **Panel de Administración ABM**:
   - **ABM de Películas**: Alta, edición, bajas, géneros, duraciones y clasificaciones.
   - **ABM de Candy Bar**: Control de productos, precios, equivalencia de puntos y disponibilidad.
   - **Programación de Funciones & Salas**: Asignación de películas a salas de proyección con horarios, precios base e idiomas.

---

## 🏛️ 2. Arquitectura del Sistema & Patrones de Diseño

El proyecto fue desarrollado bajo una arquitectura **MVC (Modelo-Vista-Controlador)** en Angular, garantizando un código limpio, modular y mantenible.

### 🧩 Frontend (Angular 18+)
- **Standalone Components**: Arquitectura libre de `NgModules` para optimizar el bundle e independizar los módulos.
- **Angular Signals**: Reactividad granular para el manejo de estado en tiempo real (asientos seleccionados, ítems de carrito, subtotales y saldo).
- **Control Flow Moderno**: Uso exclusivo de la sintaxis declarativa (`@if`, `@for`, `@switch`).
- **Sistema de Diseño Vanilla CSS**: Paleta de colores cinematográfica basada en variables CSS (`styles.css`) con diseño responsive, efectos de animación y modo oscuro nativo.
- **Validadores Reactivos & Custom Pipes**: Formateadores de moneda local (`precioArs`), duración de obras (`duracion`) e insignias etarias.

### 🗄️ Backend & Persistencia (Supabase PostgreSQL)
- **Base de Datos Relacional**: Tablas estructuradas en PostgreSQL (`compras`, `butacas`, `entradas`, `detalles_compra_candy`, `funciones`, `peliculas`, `perfiles`, `historial_puntos`, `cupones`).
- **Persistencia Pura en Base de Datos**: Las reservas y estado de ocupación de butacas se consultan y persisten directamente en la tabla `public.butacas` asociadas al `funcion_id`.

---

## 📋 3. Cumplimiento de Reglas de Negocio (RN)

- **RN-01 (Clasificación Etaria)**: Advertencia y control según calificación de la obra (ATP, +13, +16, +18).
- **RN-02 (Distribución de Salas y Butacas)**: Matriz de asientos por salas con filas categorizadas.
- **RN-03 (Ubicaciones Accesibles)**: Filas J y K reservadas exclusivamente para movilidad reducida (`accesible`).
- **RN-04 (Categoría VIP)**: Filas R, S y T parametrizadas como asientos VIP (`vip`).
- **RN-07 (Código QR de Entrada)**: Generación automática de código QR único por transacción para validación en sala y Candy Bar.
- **RN-08 (Fidelización por Puntos)**: Generación automática de 1 punto por cada $1 ARS abonado y soporte de canje de puntos por descuento monetario directo.
- **RN-09 (Monedero Virtual / Saldo Crédito)**: Opción de pago mediante `saldo_credito` acumulado en la cuenta del usuario con descuento en tiempo real.

---

## 🛠️ 4. Instrucciones para Ejecución Local

### Prerrequisitos
- **Node.js**: Versión 18 o superior.
- **npm**: Versión 9 o superior.

### Pasos de Instalación y Puesta en Marcha

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/nicolasrumie/Nicolas-Rumie-Vittar-TP1-PROG4-2026-C2.git
   cd Nicolas-Rumie-Vittar-TP1-PROG4-2026-C2
   ```

2. **Instalar las dependencias:**
   ```bash
   npm install
   ```

3. **Ejecutar el servidor de desarrollo:**
   ```bash
   npm run dev
   # o bien:
   npx ng serve
   ```

4. **Acceder a la aplicación:**
   Abre tu navegador en `http://localhost:4200/`.

---

## 🔐 5. Credenciales para Evaluación / Demostración

Para probar las distintas funcionalidades del sistema durante la corrección:

### 👤 Usuario Administrador (Acceso al Panel Admin en `/admin`):
- **Email:** `admin@lumina.com`
- **Contraseña:** `admin123`

### 👥 Usuario Cliente (Con Saldo Crédito y Puntos de Fidelidad):
- **Email:** `usuario@lumina.com`
- **Contraseña:** `user123`

*(También es posible navegar y realizar compras como Usuario Invitado sin iniciar sesión).*

---

## 📁 6. Estructura de Directorios Destacados

```text
src/
├── app/
│   ├── core/
│   │   ├── models/            # Interfaces e interfaces de base de datos (database.types.ts)
│   │   ├── repositories/      # Capa de Acceso a Datos (CompraRepository, PeliculaRepository, etc.)
│   │   └── services/          # Servicios Singleton (AuthService, PeliculaService, CompraService, etc.)
│   ├── features/
│   │   ├── admin/             # Módulo de Administración ABM (Películas, Candy Bar, Funciones)
│   │   ├── auth/              # Inicio de sesión, Registro y Perfil de Usuario
│   │   ├── candy-bar/         # Catálogo interactivo de confitería
│   │   ├── cartelera/         # Pantalla principal de obras y funciones
│   │   └── comprar/           # Mapa interactivo de butacas y Checkout
│   └── shared/                # Componentes comunes (Header), Pipes y Directivas
└── styles.css                 # Guía de estilos global y variables CSS de la aplicación
```

---

## 📄 7. Licencia y Cátedra
Proyecto desarrollado por **Nicolás Rumie Vittar** para la asignatura **Programación IV — Comisión C2**, Universidad Tecnológica Nacional (UTN FRA).
