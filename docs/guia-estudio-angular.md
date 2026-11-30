# Guía de Estudio: Angular 22 y Desarrollo Frontend Moderno 🚀

> **Materia:** Programación IV (Ciclo Lectivo 2026 - Comisión C2) — UTN FRA  
> **Basado en:** Clases 1 a 6 de los documentos de cátedra (*Angular 22 Desarrollo Frontend Moderno* / *Become a Ninja with Angular*)  
> **Objetivo:** Material de estudio integral para comprender los fundamentos, la evolución del framework, el modelo reactivo basado en Signals y su integración full-stack con Supabase y despliegue en Vercel.

---

## 📑 Índice General
1. [Clase 1: Filosofía de Angular, SPA vs MPA y TypeScript Esencial](#1-clase-1-filosofía-de-angular-spa-vs-mpa-y-typescript-esencial)
2. [Clase 2: Componentes Standalone, Contratos Reactivos y Control Flow](#2-clase-2-componentes-standalone-contratos-reactivos-y-control-flow)
3. [Clase 3: Ruteo Moderno, Lazy Loading y Formularios Reactivos](#3-clase-3-ruteo-moderno-lazy-loading-y-formularios-reactivos)
4. [Clase 4: Taller Práctico — Rutas como Inputs, Contratos Finos y Validación](#4-clase-4-taller-práctico--rutas-como-inputs-contratos-finos-y-validación)
5. [Clase 5: Backend Serverless con Supabase, Auth, Realtime y Deploy](#5-clase-5-backend-serverless-con-supabase-auth-realtime-y-deploy)
6. [Clase 6: Taller Full-Stack — Persistencia Real, Sincronización en Vivo y Producción](#6-clase-6-taller-full-stack--persistencia-real-sincronización-en-vivo-y-producción)
7. [Glosario Rápido y Preguntas Típicas de Examen / Defensa Oral](#7-glosario-rápido-y-preguntas-típicas-de-examen--defensa-oral)

---

## 1. Clase 1: Filosofía de Angular, SPA vs MPA y TypeScript Esencial

### 1.1 ¿Qué es Angular?
Angular es una **plataforma y framework integral y opinionado** desarrollado por Google para crear aplicaciones web interactivas y escalables con TypeScript.
* **Plataforma completa:** Incluye de fábrica CLI, enrutador (`@angular/router`), cliente HTTP (`@angular/common/http`), formularios (`@angular/forms`) y utilidades de testing. No requiere parches de librerías de terceros para la arquitectura base.
* **Modelo mental:** La aplicación es un **árbol jerárquico de componentes**, donde cada componente encapsula su vista (HTML), lógica (TypeScript) y estilos (CSS).

### 1.2 SPA (Single Page Application) vs MPA (Multi-Page Application)
| Característica | SPA (Single Page Application) | MPA (Multi-Page Application) |
| :--- | :--- | :--- |
| **Carga inicial** | Descarga un único HTML y los bundles JS/CSS. | Descarga un documento HTML nuevo por cada navegación. |
| **Navegación** | Fluida e instantánea: el enrutador intercambia componentes en el cliente sin recargar el navegador. | Recarga completa de página en cada enlace o envío de formulario. |
| **Persistencia de estado**| El estado en memoria (signals, sesión, carrito) se mantiene intacto entre pantallas. | El estado se pierde entre páginas salvo que se use cookies o almacenamiento persistente. |
| **Caso de uso ideal** | Dashboards, aplicaciones interactivas, sistemas de reserva (ej. Lumina Cine), CRMs. | Blogs, portales estáticos de noticias, sitios de contenido puramente informativo. |

### 1.3 Novedades Clave de Angular 22
1. **OnPush por defecto:** Los nuevos componentes nacen con la estrategia `ChangeDetectionStrategy.OnPush`. Ya no se revisa todo el árbol de componentes ante cualquier evento, sino únicamente cuando cambia un Signal leído en el template o un Input.
2. **Arquitectura Zoneless:** Se prescinde de `Zone.js`. La reactividad granular de Signals le notifica directamente al framework qué nodo del DOM debe actualizarse.
3. **Control Flow nativo:** Se consolidan `@if`, `@for`, `@switch` y `@let`, eliminando la necesidad de importar `CommonModule` en la mayoría de las vistas.
4. **Decorador `@Service()` y Signal Forms:** Simplificación en la declaración de servicios y formularios reactivos construidos sobre Signals con `form()`.

### 1.4 TypeScript Esencial en Angular
TypeScript es un superset de JavaScript que aporta tipado estático, chequeo en compilación e inferencia de tipos:
* **Interfaces para Modelos (`TaskModel`, `PeliculaModel`):** Definen la forma de las entidades de dominio sin generar código JavaScript en el bundle final.
* **Union Types:** Ideales para conjuntos cerrados de estados (ej. `type Estado = 'libre' | 'ocupada' | 'seleccionada'`), reemplazando enums pesados.
* **Inferencia vs Tipado Explícito:** Dejar que TypeScript infiera variables locales y tipar explícitamente las fronteras (parámetros de funciones, retornos y llamadas a APIs/DB).
* **Decoradores (`@Component`, `@Directive`, `@Injectable`):** Funciones que añaden metadatos a las clases indicándole a Angular cómo instanciarlas y gestionarlas.

---

## 2. Clase 2: Componentes Standalone, Contratos Reactivos y Control Flow

### 2.1 Anatomía de un Componente Standalone
En Angular 22 **todos los componentes son Standalone por defecto** (la propiedad `standalone: true` es el único modelo del framework y los `NgModules` quedaron relegados a código heredado):

```typescript
@Component({
  selector: 'app-task-card',
  imports: [CommonModule, PriorityBadgeComponent], // Dependencias explícitas
  templateUrl: './task-card.component.html',
  styleUrl: './task-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TaskCardComponent { ... }
```

### 2.2 Contrato Público Moderno: `input()`, `output()` y `model()`
Angular reemplazó los decoradores tradicionales `@Input()` y `@Output()` por APIs basadas en Signals:

1. **`input()` (Entrada Unidireccional - Solo Lectura):**
   ```typescript
   task = input.required<TaskModel>(); // Obligatorio en compilación
   compact = input<boolean>(false);     // Con valor por defecto
   days = input.required({ transform: numberAttribute }); // Conversión de string a number
   ```
   * *Ventaja:* Devuelve un `InputSignal<T>`. Se lee llamándolo como función `task()`. Si el padre no bindea un input requerido, el código **no compila**.
2. **`output()` (Salida de Eventos Tipada):**
   ```typescript
   done = output<TaskModel>();
   // Emisión:
   this.done.emit(this.task());
   ```
   * *Ventaja:* No requiere instanciar `EventEmitter`. El padre lo recibe mediante event binding `(done)="onTaskDone($event)"`.
3. **`model()` (Sincronización Bidireccional - Two-Way Binding):**
   ```typescript
   priority = model<number>(1);
   // Modificación interna:
   this.priority.update(p => p + 1);
   ```
   * *Ventaja:* Permite la sintaxis banana-in-a-box `[(priority)]="miPrioridad"` sin necesidad de importar `FormsModule` ni `ngModel`.

### 2.3 Estrategia de Renderizado y Ciclo de Vida
* **Inmutabilidad estricta:** Al usar `OnPush` y Signals, mutar una propiedad (`task.status = 'done'`) no despierta la detección de cambios. Es obligatorio reemplazar el valor usando `set()` o `update()` con nuevos objetos o arrays:
  ```typescript
  this.tasks.update(lista => lista.map(t => t.id === id ? { ...t, status: 'done' } : t));
  ```
* **Ciclo de vida reducido:**
  * `constructor()`: Inyección de dependencias con `inject()`. Sin lógica pesada.
  * `ngOnInit()`: Carga inicial de datos y suscripciones de arranque.
  * `ngOnDestroy()`: Limpieza de temporizadores o conexiones WebSocket.
  * `afterNextRender()`: Ejecución garantizada una vez que el DOM fue pintado (mediciones, integraciones de canvas).

### 2.4 Control Flow Nativo en Plantillas
```html
<!-- Condicional con alias -->
@if (authService.usuario(); as user) {
  <p>Bienvenido, {{ user.nombre }}</p>
} @else {
  <p>Modo Invitado</p>
}

<!-- Iteración optimizada con track obligatorio -->
@for (item of items(); track item.id) {
  <div class="card">{{ item.nombre }}</div>
} @empty {
  <p class="empty-state">No hay resultados disponibles.</p>
}

<!-- Selección por casos -->
@switch (tarea().estado) {
  @case ('pendiente') { <span>Por iniciar</span> }
  @case ('en_curso') { <span>En progreso</span> }
  @default { <span>Completada</span> }
}

<!-- Variable local calculada una única vez -->
@let totalConIva = subtotal() * 1.21;
<p>Total a pagar: {{ totalConIva | currency }}</p>
```

---

## 3. Clase 3: Ruteo Moderno, Lazy Loading y Formularios Reactivos

### 3.1 Configuración de Rutas con `provideRouter`
La navegación se registra en `app.config.ts` mediante `provideRouter(routes)` sin necesidad de `RouterModule.forRoot()`:

```typescript
// app.routes.ts
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'cartelera' },
  { 
    path: 'comprar/:funcionId', 
    loadComponent: () => import('./features/comprar/comprar.component').then(m => m.ComprarComponent) 
  },
  { 
    path: 'admin', 
    canActivate: [roleGuard(['admin'])], 
    loadComponent: () => import('./features/admin/admin.component').then(m => m.AdminComponent) 
  },
  { path: '**', redirectTo: 'cartelera' }
];
```

### 3.2 Carga Diferida (Lazy Loading) y Rutas como Inputs
* **`loadComponent`:** Descarga el JavaScript de la vista únicamente cuando el usuario navega a esa URL, optimizando drásticamente el tamaño del paquete inicial (First Contentful Paint).
* **`withComponentInputBinding()`:** Al habilitarse en los providers del router, los parámetros de la URL (`:funcionId`) y los query params se inyectan automáticamente en el componente como un `input()` tipado, erradicando la necesidad de suscribirse a `ActivatedRoute.paramMap`.

### 3.3 Navegación Declarativa vs Imperativa
* **Declarativa (Template):** `<a routerLink="/cartelera" routerLinkActive="nav-link-active">Cartelera</a>`.
* **Imperativa (Código):** Tras una acción transaccional (ej. completar una compra o login):
  ```typescript
  private readonly router = inject(Router);
  this.router.navigate(['/candy-bar']);
  ```

### 3.4 Formularios Reactivos y Signal Forms
* **FieldTree y FieldState:** El formulario se concibe como un árbol reactivo donde cada campo (`FieldState`) expone signals de lectura: `value()`, `valid()`, `touched()`, `dirty()`, `errors()`.
* **Validación síncrona y asíncrona:** Validadores predefinidos (`required`, `minLength`, `pattern`) y validadores personalizados que retornan `{ errorKey: true }` o `null`.

---

## 4. Clase 4: Taller Práctico — Rutas como Inputs, Contratos Finos y Validación

### 4.1 Caso Integrador: Flujo de Formulario y Estado Local
1. **Contratos estrictos con `transform`:** Normalización de valores provenientes del HTML o de segmentos de URL mediante `numberAttribute` o `booleanAttribute`:
   ```typescript
   funcionId = input.required<string>();
   esVip = input(false, { transform: booleanAttribute });
   ```
2. **Formularios con validadores declarativos:**
   * Mostrar mensajes de error únicamente si el usuario interactuó con el campo (`touched() && !valid()`).
   * Deshabilitar el botón de envío si el formulario es inválido o si una operación asíncrona está en proceso.
3. **Transición sin fugas de memoria:** Al enviar el formulario, el servicio ejecuta la mutación y el componente navega a la siguiente pantalla sin dejar callbacks colgados.

---

## 5. Clase 5: Backend Serverless con Supabase, Auth, Realtime y Deploy

### 5.1 Arquitectura Serverless Frontend-First
En el modelo moderno de desarrollo de aplicaciones, el frontend en Angular dialoga directamente con servicios gestionados en la nube:
```mermaid
graph LR
    Browser["Navegador (Angular 22)"] -->|PostgREST (HTTPS)| Postgres["Supabase Postgres (DB)"]
    Browser -->|WebSockets| Realtime["Supabase Realtime"]
    Browser -->|JWT Auth| Auth["Supabase Auth"]
    Browser -->|Storage API| Buckets["Supabase Storage"]
```

### 5.2 Supabase: PostgreSQL Relacional y Row Level Security (RLS)
* **¿Por qué PostgreSQL Relacional?**
  Garantiza **integridad referencial (ACID)** mediante claves foráneas (`FOREIGN KEY`) y restricciones de verificación (`CHECK constraints`), impidiendo inconsistencias (por ejemplo, reservas duplicadas de la misma butaca).
* **Row Level Security (RLS):**
  Es el motor de seguridad en la capa de datos. Aunque la aplicación exponga su clave pública `anonKey`, ninguna fila puede leerse ni modificarse salvo que cumpla una política explícita en SQL:
  ```sql
  ALTER TABLE public.compras ENABLE ROW LEVEL SECURITY;

  CREATE POLICY "Usuarios ven sus propias compras"
  ON public.compras FOR SELECT
  USING (auth.uid() = perfil_id);
  ```

### 5.3 Gestión de Claves y Environments
* **`supabaseUrl` y `supabaseAnonKey`:** Son públicas por diseño y viajan al navegador.
* **`service_role` key:** Otorga privilegios totales y omite las políticas RLS. **NUNCA debe incluirse en el frontend ni commitearse en el repositorio de Git**.

### 5.4 Autenticación con JWT y Sincronización en Tiempo Real
* **Flujo de Auth:** Al iniciar sesión (`signInWithPassword` o `signInWithOAuth`), Supabase genera un token JWT firmado. El cliente `@supabase/supabase-js` lo almacena y lo adjunta automáticamente en los headers de cada consulta.
* **Realtime (WebSockets):** Supabase escucha el Write-Ahead Log (WAL) de PostgreSQL y publica eventos `INSERT`, `UPDATE` y `DELETE` hacia los clientes suscritos sin necesidad de programar un servidor Node.js o Socket.io adicional.

### 5.5 Deploy Continuo con GitHub y Vercel
1. `ng build` compila el proyecto generando activos estáticos minificados con hash de contenido en `dist/`.
2. Cada `git push` a la rama `main` dispara el webhook de Vercel.
3. Vercel ejecuta la compilación en la nube y distribuye los bundles estáticos a través de una red CDN global con HTTPS y compresión Brotli/Gzip.

---

## 6. Clase 6: Taller Full-Stack — Persistencia Real, Sincronización en Vivo y Producción

### 6.1 Patrón Store / Repository sobre Supabase
El frontend separa la UI del acceso a datos mediante el **Patrón Repository**:
* Los componentes nunca ejecutan consultas SQL ni llaman directamente al cliente de Supabase.
* El repositorio encapsula las consultas `.from('tabla').select(...)`, `.insert(...)`, `.update(...)`.
* El servicio orquesta la lógica y expone **Signals reactivos** que la vista consume de manera síncrona y transparente.

```typescript
// Repositorio
async obtenerTodos(): Promise<Item[]> {
  const { data, error } = await this.supabase.client.from('items').select('*');
  if (error) throw error;
  return data ?? [];
}

// Servicio
readonly items = signal<Item[]>([]);
async cargar(): Promise<void> {
  const datos = await this.repo.obtenerTodos();
  this.items.set(datos);
}
```

### 6.2 Resolución de Errores Comunes de Producción
| Error Común | Causa Raíz | Solución Inmediata |
| :--- | :--- | :--- |
| `new row violates row-level security policy` | La tabla tiene RLS activo pero no existe una política `INSERT` para el rol del usuario, o el `user_id` enviado no coincide con `auth.uid()`. | Revisar las políticas de la tabla en Supabase y verificar que el usuario esté autenticado. |
| `401 Unauthorized / Invalid API Key` | Clave anónima (`anonKey`) o URL mal configurada en `environment.ts` o variables de entorno de Vercel. | Verificar y recargar las variables en el dashboard de Vercel / archivo `.env`. |
| `404 Not Found al refrescar rutas en Vercel` | El servidor web de Vercel busca un archivo físico para `/candy-bar` o `/comprar` en lugar de redirigir al `index.html` de la SPA. | Configurar el archivo `vercel.json` con reescritura hacia `/index.html` (`"rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]`). |

---

## 7. Glosario Rápido y Preguntas Típicas de Examen / Defensa Oral

1. **¿Qué diferencia existe entre un Signal y un Observable de RxJS?**
   * *Signal:* Es un contenedor de estado reactivo síncrono que siempre tiene un valor inicial. El template puede leerlo directamente llamándolo como función `miSignal()` sin directivas `async` ni peligro de memory leaks.
   * *Observable:* Representa un flujo asíncrono de eventos a lo largo del tiempo (ej. streams de WebSocket o peticiones HTTP continuas) que requiere suscripción y desuscripción.
2. **¿Por qué los componentes de Angular 22 deben actualizar sus Signals con inmutabilidad?**
   * Porque con la estrategia `OnPush`, el Change Detection compara referencias de memoria. Mutar una propiedad interna de un objeto no cambia la referencia del Signal y la vista no se re-renderizará.
3. **¿Cuál es la diferencia entre una Expresión y una Sentencia en los templates?**
   * *Expresión `[propiedad]="valor"` o `{{ valor }}`:* Se evalúa en cada ciclo de detección de cambios; debe ser pura, sincrónica, ultra rápida y sin efectos secundarios.
   * *Sentencia `(evento)="accion()"`:* Se ejecuta únicamente cuando el usuario dispara el evento (click, submit, keydown); allí es donde se ejecuta la lógica y se muta el estado.
4. **¿Por qué se prefiere `@for (item of items; track item.id)` antes que `*ngFor`?**
   * El nuevo control flow nativo no requiere importar `CommonModule`, está fuertemente tipado en compilación y exige la cláusula `track`, lo que permite a Angular reutilizar los nodos del DOM existentes y reordenarlos en lugar de destruirlos y recrearlos.
5. **¿Qué es Row Level Security (RLS) y por qué es indispensable con Supabase?**
   * Es una característica de PostgreSQL que aplica reglas de autorización a nivel de cada fila en la base de datos. Es indispensable porque la clave `anonKey` es pública en el frontend; sin RLS, cualquier usuario podría leer o sobrescribir tablas completas usando PostgREST.
