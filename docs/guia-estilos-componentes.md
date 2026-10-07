# Guía de Estilos y Snippets por Componente — Lumina Cine 🎬🍿

> **Sistema de Diseño Cinematográfico (Dark Cinema Theme)**  
> Documentación Técnica de Estilos, Tokens de Diseño y Plantillas HTML/CSS de Referencia para componentes Angular Standalone.

---

## 🎨 1. Sistema de Tokens Globales (`src/styles.css`)

Todos los componentes heredan y consumen las siguientes variables CSS globales definidas en [`styles.css`](file:///e:/Programacion%20IV/cine-app-luminal/src/styles.css):

```css
/* Variables de Sistema de Diseño en :root */
:root {
  --bg-cinema-dark: #0f111a;        /* Fondo inmersivo principal */
  --bg-cinema-surface: #1a1d2c;     /* Contenedores de sección */
  --bg-cinema-card: #222638;        /* Tarjetas de contenido */
  --bg-cinema-elevated: #2c324b;    /* Modales y elementos activos */

  --color-primary: #e50914;         /* Rojo Premier de la marca */
  --color-gold: #f5c518;            /* Dorado Estreno / Categoría VIP */
  --color-accessible: #0ea5e9;      /* Azul Accesible WCAG AAA (Filas J y K) */
  --color-success: #10b981;
  --color-danger: #ef4444;

  --text-primary: #ffffff;
  --text-secondary: #a0a6c2;
  --text-muted: #6b7280;

  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-full: 9999px;
  --transition-fast: 0.2s ease;
}
```

---

## 🧱 2. Guía de Estilos y Plantillas HTML/CSS por Componente

### 2.1 Header Público (Estado Deslogueado)
* **Regla de Negocio**: En estado deslogueado (visitante anónimo), **ÚNICAMENTE** se muestran en el menú de navegación los enlaces públicos: `Cartelera` y `Candy Bar`. Los accesos a *Mi Billetera*, *Escáner Operaciones* y *Panel Admin* permanecen ocultos hasta la autenticación por rol.

#### HTML de Referencia:
```html
<!-- Encabezado Principal Deslogueado -->
<header class="main-header">
  <div class="header-container">
    <a routerLink="/" class="brand-logo">
      <div class="logo-icon-sparkle">✦</div>
      <div class="logo-text-group">
        <span class="brand-name">LÚMINA <span class="brand-subname">CINE</span></span>
        <span class="brand-tagline">PROYECCIONES DE ALTA FIDELIDAD</span>
      </div>
    </a>

    <!-- Navegación Pública Limitada: Cartelera y Candy Bar -->
    <nav class="main-nav">
      <a routerLink="/cartelera" class="nav-btn active">Cartelera</a>
      <a routerLink="/candy-bar" class="nav-btn">🍿 Candy Bar</a>
    </nav>

    <!-- Botones de Acción de Autenticación -->
    <div class="auth-actions">
      <a routerLink="/auth/login" class="btn-auth-outline">Iniciar Sesión</a>
      <a routerLink="/auth/register" class="btn-auth-primary">Registrarse</a>
    </div>
  </div>
</header>
```

#### CSS de Referencia:
```css
.main-header {
  position: sticky;
  top: 0;
  z-index: 100;
  background-color: rgba(15, 17, 26, 0.92);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding: 0.8rem 2rem;
}

.main-nav {
  display: flex;
  gap: 0.5rem;
  background-color: rgba(255, 255, 255, 0.04);
  padding: 0.3rem 0.4rem;
  border-radius: var(--radius-full);
}

.nav-btn {
  padding: 0.45rem 1.1rem;
  border-radius: var(--radius-full);
  color: var(--text-secondary);
  text-decoration: none;
}

.nav-btn.active {
  background-color: var(--bg-cinema-elevated);
  color: var(--text-primary);
}

.btn-auth-primary {
  padding: 0.5rem 1.2rem;
  background-color: var(--color-primary);
  border-radius: var(--radius-full);
  color: var(--text-primary);
  font-weight: 600;
}
```

---

### 2.2 Grilla de Cartelera y Paginación ("Ver más películas")
* **Diseño**: Disposición de **4 tarjetas por fila** con dimensiones ampliadas (`height: 440px`) y botón flotante de carga por lotes.

#### HTML de Referencia:
```html
<!-- Grilla de Películas (4 por fila) -->
<div class="movies-grid">
  <div class="movie-card" *ngFor="let peli of peliculasMostradas">
    <div class="movie-poster-container">
      <img [src]="peli.posterUrl" [alt]="peli.titulo" class="movie-poster-img" />
      <span class="badge-edad-card">{{ peli.clasificacionEtaria }}</span>
      <div class="poster-overlay-info">
        <h3 class="card-movie-title">{{ peli.titulo }}</h3>
        <p class="card-movie-synopsis">{{ peli.sinopsis }}</p>
        <a routerLink="/auth/login" class="btn-ver-funciones">VER FUNCIONES →</a>
      </div>
    </div>
  </div>
</div>

<!-- Botón Ver Más Películas -->
<div class="ver-mas-container" *ngIf="tieneMasPeliculas">
  <button class="btn-ver-mas-peliculas" (click)="cargarMasPeliculas()">
    Ver más películas ↓
  </button>
</div>
```

#### CSS de Referencia:
```css
.movies-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr); /* 4 tarjetas por fila */
  gap: 1.5rem;
}

.movie-card {
  border-radius: var(--radius-md);
  overflow: hidden;
  background-color: var(--bg-cinema-card);
  transition: transform 0.2s ease;
}

.movie-card:hover {
  transform: translateY(-6px);
}

.movie-poster-container {
  position: relative;
  height: 440px; /* Tarjeta ampliada */
}

.btn-ver-mas-peliculas {
  padding: 0.75rem 2rem;
  background-color: rgba(44, 50, 75, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: var(--radius-full);
  color: var(--text-primary);
  font-weight: 700;
  cursor: pointer;
}

.btn-ver-mas-peliculas:hover {
  border-color: var(--color-gold);
  color: var(--color-gold);
}
```

---

### 2.3 Mapa Interactivo de Butacas (`ReservaButacasComponent`)
* **Reglas**: Visualización geométrica de 20 filas (A a T) con Filas Accesibles (J y K) en azul accesible y Filas VIP (R, S y T) en dorado.

#### HTML de Referencia:
```html
<div class="seat-map-container">
  <div class="screen-indicator">PANTALLA PROYECCIÓN</div>
  <div class="rows-wrapper">
    <div class="seat-row" *ngFor="let fila of filas">
      <span class="row-label">{{ fila.letra }}</span>
      <div class="seats-block">
        <button 
          *ngFor="let butaca of fila.butacas"
          class="seat-btn"
          [class.seat-accesible]="fila.letra === 'J' || fila.letra === 'K'"
          [class.seat-vip]="['R','S','T'].includes(fila.letra)"
          [class.seat-ocupada]="butaca.ocupada"
        >
          {{ butaca.numero }}
        </button>
      </div>
    </div>
  </div>
</div>
```

#### CSS de Referencia:
```css
.screen-indicator {
  width: 80%;
  margin: 0 auto 2rem auto;
  padding: 0.5rem;
  text-align: center;
  border-top: 4px solid var(--color-gold);
  border-radius: 50% / 20px;
  color: var(--color-gold);
  font-weight: 800;
  letter-spacing: 2px;
}

.seat-btn {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  background-color: #374151;
  color: #f3f4f6;
  border: 1px solid #4b5563;
  cursor: pointer;
}

.seat-btn.seat-accesible {
  background-color: rgba(14, 165, 233, 0.2);
  border: 2px solid var(--color-accessible);
  color: #e0f2fe;
}

.seat-btn.seat-vip {
  background-color: rgba(245, 197, 24, 0.2);
  border: 2px solid var(--color-gold);
  color: #fef08a;
}

.seat-btn.seat-ocupada {
  background-color: #1f2937 !important;
  opacity: 0.45;
  cursor: not-allowed;
}
```

---

### 2.4 Confitería Candy Bar (`CandyBarComponent`)

#### HTML de Referencia:
```html
<div class="candy-card">
  <img [src]="combo.imagenUrl" [alt]="combo.nombre" class="candy-img" />
  <div class="candy-body">
    <span class="badge-pts">+{{ combo.puntosOtorgados }} pts</span>
    <h3>{{ combo.nombre }}</h3>
    <p>{{ combo.descripcion }}</p>
    <div class="candy-footer">
      <span class="precio">${{ combo.precioArs }}</span>
      <button class="btn-agregar-combo">Agregar</button>
    </div>
  </div>
</div>
```

#### CSS de Referencia:
```css
.candy-card {
  background-color: var(--bg-cinema-card);
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.candy-img {
  width: 100%;
  height: 180px;
  object-fit: cover;
}

.badge-pts {
  background-color: rgba(245, 197, 24, 0.15);
  color: var(--color-gold);
  font-size: 0.7rem;
  font-weight: 800;
  padding: 0.2rem 0.5rem;
  border-radius: var(--radius-sm);
}
```

---

## 📌 3. Convenciones de Nombres CSS y Buenas Prácticas

1. **Metodología BEM Simplificada**:
   * Bloque: `.movie-card`
   * Elemento: `.movie-card-title`, `.movie-card-poster`
   * Modificador: `.movie-card--preventa`, `.top3-card--leader`
2. **Uso de Transiciones**:
   * Usar siempre la variable `transition: all var(--transition-fast)` para efectos hover homogéneos de 200 ms.
3. **Comentarios de Código**:
   * Todo bloque CSS/HTML debe estar precedido por un encabezado explicativo de sección.
