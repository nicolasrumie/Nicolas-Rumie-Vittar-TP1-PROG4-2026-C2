# Guía Maestra de Defensa Oral — Parcial 1 & RPP
**Materia:** Programación IV — UTN FRA (División 141)  
**Docente:** Manuel Quintana Miño / Lic. Ricardo Gastón Plazas  
**Alumno:** Nicolás Rumie Vittar  
**Proyecto:** Lúmina Cine — Sistema Integral de Gestión Cinematográfica (Angular 18+ & Supabase)  

---

> [!IMPORTANT]
> Esta guía está estructurada siguiendo **estrictamente el checklist de temas oficial del mail**. Cada punto contiene:
> 1. **Concepto Teórico de Cátedra:** Qué responder con vocabulario técnico impecable.
> 2. **Dónde está en tu Código:** Archivo y líneas exactas de Lúmina Cine para mostrar en pantalla.
> 3. **Cómo defenderlo en vivo:** Explicación fluida paso a paso.
> 4. **Pregunta Trampa típica del Docente y Respuesta Ganadora.**

---

## 1. Presentación de la Materia & Introducción a Angular Componentes

### 📚 Concepto Teórico
- **¿Qué es Angular?** Es un framework de desarrollo frontend desarrollado por Google para construir *Single Page Applications* (SPA) escalables basadas en componentes.
- **¿Qué es un Componente en Angular?** Es la unidad fundamental de interfaz de usuario. Se compone de:
  - Una **clase TypeScript** con la lógica (`.component.ts`).
  - Una **plantilla HTML** con la vista (`.component.html` o inline `template`).
  - Una **hoja de estilos CSS/SCSS** encapsulada (`.component.css` o inline `styles`).
- **Arquitectura Standalone (Angular Moderno):** A partir de Angular 14-17+, los componentes ya no necesitan pertenecer a un `NgModule`. Llevan la propiedad `standalone: true` e importan directamente sus dependencias en el arreglo `imports: [...]`.

### 📂 Dónde está en tu Código
- [header.component.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/components/header/header.component.ts#L18-L25):
  ```typescript
  @Component({
    selector: 'app-header',
    standalone: true,
    imports: [CommonModule, RouterLink, RouterLinkActive],
    templateUrl: './header.component.html',
    styleUrl: './header.component.css',
  })
  export class HeaderComponent { ... }
  ```
- [cartelera.component.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/cartelera/cartelera.component.ts#L39-L46)

### 💡 Cómo defenderlo
> *"En Lúmina Cine adoptamos una arquitectura 100% Standalone Component. Cada componente declara en su decorador `@Component` su propio selector, plantilla, estilos e importaciones necesarias (como `CommonModule`, directivas o pipes), eliminando por completo la sobrecarga y el acoplamiento de los módulos tradicionales `NgModule`."*

### ⚠️ Pregunta Trampa
- **Docente:** *¿Por qué usaste Standalone Components en vez de NgModules?*
- **Respuesta:** *"Porque Standalone es el estándar moderno de Angular. Permite una modularización más limpia, habilita un mejor tree-shaking del compilador (generando bundles de JS más livianos), facilita la carga perezosa (Lazy Loading) a nivel de componente individual con `loadComponent` y simplifica las pruebas unitarias."*

---

## 2. Bindeo (Data Binding)

### 📚 Concepto Teórico
El enlace de datos sincroniza la información entre la clase TypeScript (modelo/lógica) y el HTML (vista).
Existen 4 tipos de Data Binding:
1. **Interpolación `{{ valor }}`:** Unidireccional (Clase ➔ Vista). Convierte el valor en string y lo proyecta en el DOM.
2. **Property Binding `[propiedad]="expresion"`:** Unidireccional (Clase ➔ Vista). Modifica una propiedad del elemento DOM o `@Input()` de un hijo.
3. **Event Binding `(evento)="metodo($event)"`:** Unidireccional (Vista ➔ Clase). Escucha interacciones del usuario (clics, inputs) y dispara funciones en TypeScript.
4. **Two-Way Binding `[(ngModel)]="propiedad"`:** Bidireccional (Clase ↔ Vista). Modificaciones en la vista actualizan la clase, y cambios en la clase actualizan la vista simultáneamente (`FormsModule`).

### 📂 Dónde está en tu Código
- **Interpolación:** [cartelera.component.html](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/cartelera/cartelera.component.html#L298): `{{ peli.titulo }}`
- **Property Binding:** [cartelera.component.html](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/cartelera/cartelera.component.html#L392): `[src]="peliculaSeleccionadaModal()?.posterUrl" [alt]="peliculaSeleccionadaModal()?.titulo"`
- **Event Binding:** [cartelera.component.html](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/cartelera/cartelera.component.html#L320): `(click)="cargarMasPeliculas()"`
- **Two-Way Binding `[(ngModel)]`:** [cartelera.component.html](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/cartelera/cartelera.component.html#L187-L188):
  ```html
  <select class="filter-select" [ngModel]="peliculaService.filtroGenero()" (ngModelChange)="onCambiarGenero($event)">
  ```
  Y en filtros de administración: `[(ngModel)]="busquedaTexto"`

### 💡 Cómo defenderlo
> *"Implementamos los cuatro tipos de enlace de datos: Interpolación para renderizar texto y cálculos con pipes; Property Binding para manipular atributos nativos como `[src]` o `[disabled]` y pasar parámetros a directivas; Event Binding para responder a los clics del usuario; y Two-Way Data Binding con `[(ngModel)]` para que los filtros de cartelera y formularios de alta reflejen en tiempo real los cambios del usuario."*

---

## 3. TypeScript

### 📚 Concepto Teórico
TypeScript es un superset tipado de JavaScript que compila a JS estándar. En Angular aporta:
- **Tipado estático y estricto:** Prevención de errores en tiempo de compilación.
- **Interfaces y Types:** Modelado del dominio de datos (`interface Pelicula`, `type RolUsuario`).
- **Uniones de Tipos (Union Types):** Restricciones precisas (ej. `'ATP' | '+13' | '+16' | '+18'`).
- **Decoradores:** Metadatos para clases (`@Component`, `@Injectable`, `@Pipe`, `@Directive`).

### 📂 Dónde está en tu Código
- [database.types.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/models/database.types.ts#L1-L40):
  ```typescript
  export type RolUsuario = 'cliente' | 'empleado' | 'admin';
  export type ClasificacionEtaria = 'ATP' | '+13' | '+16' | '+18';
  export type FormatoProyeccion = '2D' | '3D' | '4D' | '5D';
  export interface Pelicula {
    id: string;
    titulo: string;
    duracion_minutos: number;
    clasificacion_edad: ClasificacionEtaria;
    ...
  }
  ```
- Tipado genérico en Signals: `signal<PeliculaCompleta[]>([])`, `Set<string>`.

### ⚠️ Pregunta Trampa
- **Docente:** *¿Qué diferencia hay entre `interface` y `class` en TypeScript para tus modelos?*
- **Respuesta:** *"Una `interface` existe únicamente en tiempo de compilación para validar tipos y contrato de datos; no genera código JavaScript en el bundle final (0 overhead de tamaño). Una `class`, en cambio, genera una función constructora en JS y se usa cuando necesitamos instanciar objetos con métodos o lógica propia."*

---

## 4. Ruteo (Angular Router)

### 📚 Concepto Teórico
Angular Router gestiona la navegación del lado del cliente (Client-Side Routing) sin recargar la página.
- **Routes:** Arreglo declarativo de caminos (`path`), componentes y guardias.
- **`RouterLink` y `RouterLinkActive`:** Directivas para navegación declarativa en plantillas y estilos activos en links.
- **`Router`:** Servicio imperativo para navegar programáticamente (`this.router.navigate(['/cartelera'])`).
- **`ActivatedRoute`:** Permite leer parámetros de ruta (`params`) y parámetros de consulta (`queryParams`).

### 📂 Dónde está en tu Código
- [app.routes.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/app.routes.ts#L18-L45):
  - Redirección por defecto: `{ path: '', pathMatch: 'full', redirectTo: 'cartelera' }`
  - Rutas: `cartelera`, `candy-bar`, `comprar/:funcionId`, `auth/login`, `admin`, `empleado`, `perfil`.
- **Lectura de QueryParams:** [cartelera.component.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/cartelera/cartelera.component.ts#L73-L92):
  ```typescript
  this.route.queryParams.subscribe(async (params) => {
    const peliculaId = params['peliculaId'];
    if (peliculaId) { this.abrirModalFunciones(...); }
  });
  ```

---

## 5. Input / Output (Comunicación Padre - Hijo)

### 📚 Concepto Teórico
Permite la comunicación desacoplada entre un componente contenedor (Padre) y sus componentes secundarios (Hijos):
- **`@Input()`:** Propiedad que el componente hijo expone para **recibir datos** desde el padre mediante *property binding* `[pelicula]="peli"`.
- **`@Output()` con `EventEmitter`:** Propiedad que expone un evento personalizado para **emitir datos o acciones** hacia el padre mediante *event binding* `(verFunciones)="abrirModal($event)"`.

### 📂 Dónde está en tu Código
- [pelicula-card.component.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/components/pelicula-card/pelicula-card.component.ts#L140-L160):
  ```typescript
  export class PeliculaCardComponent {
    @Input({ required: true }) pelicula!: PeliculaCompleta;
    @Input() fechaNacimiento?: string;

    @Output() verFunciones = new EventEmitter<PeliculaCompleta>();
    @Output() verResenas = new EventEmitter<PeliculaCompleta>();

    onVerFunciones(): void {
      this.verFunciones.emit(this.pelicula);
    }
  }
  ```

### 💡 Cómo defenderlo
> *"Para cumplir con las buenas prácticas de diseño de componentes de la cátedra, encapsulamos la tarjeta cinematográfica en `PeliculaCardComponent`. El componente padre le inyecta la información de la película a través de `@Input()`, y cuando el espectador presiona 'Ver Funciones' o 'Opiniones', el hijo notifica al padre disparando un `EventEmitter` a través de `@Output()`, logrando un desacoplamiento limpio."*

---

## 6. Angular Signals (Reactividad Moderna)

### 📚 Concepto Teórico
Las **Signals** son el nuevo primitivo reactivo de Angular (v16+). Representan un valor que cambia en el tiempo y notifica automáticamente a quienes dependen de él, permitiendo detección de cambios quirúrgica (fine-grained reactivity) sin depender de Zone.js.
- **`signal(valorInicial)`:** Signal modificable (`set`, `update`).
- **`computed(() => expresion)`:** Signal derivada de solo lectura que se recalcula automáticamente y en forma diferida (*memoized*).
- **`effect(() => { ... })`:** Operación secundaria reactiva que se ejecuta cuando cambian las signals leídas dentro de ella.

### 📂 Dónde está en tu Código
- [cartelera.component.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/cartelera/cartelera.component.ts#L56-L69):
  ```typescript
  readonly turnoEsperaActivo = signal<InscripcionListaEspera | null>(null);
  readonly tiempoTurnoCartelera = signal<string>('15:00');

  constructor() {
    effect(() => {
      const usr = this.authService.usuario();
      if (usr) {
        this.verificarTurnoListaEspera(usr.id);
      }
    });
  }
  ```
- **Computed en Carrito y Catálogo:** [compra.service.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/services/compra.service.ts#L150-L170):
  `readonly totalArs = computed(() => this.subtotalButacas() + this.subtotalCandy() - this.descuentoCupon());`

---

## 7. Validación de Formularios (Estándar y Personalizados)

### 📚 Concepto Teórico
- **Formularios Reactivos (`ReactiveFormsModule`):** Modelo explícito basado en código (`FormGroup`, `FormControl`) donde el estado y las validaciones se definen en TypeScript.
- **Validadores Estándar:** `Validators.required`, `Validators.email`, `Validators.min`, etc.
- **Validadores Personalizados (Custom Validators):** Funciones que reciben un `AbstractControl` y retornan `ValidationErrors | null`.

### 📂 Dónde está en tu Código
- **Validadores Estándar y Reactivos:** [register.component.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/auth/register/register.component.ts#L45-L65):
  Validación de los 7 campos obligatorios (nombre, apellido, email, fecha_nacimiento, grupo_sanguineo, color_ojos, dias_vacaciones_anuales).
- **Validador Personalizado de Edad:** [edad.validator.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/validators/edad.validator.ts):
  Comprueba que la fecha de nacimiento del espectador cumpla con la edad mínima requerida según la clasificación de la película (`+13`, `+16`, `+18`).
- **Validador de Butacas Aisladas:** [butaca-aislada.validator.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/validators/butaca-aislada.validator.ts):
  Implementa la regla de negocio **RN-06** impidiendo que un usuario deje asientos individuales aislados entre butacas ocupadas o contra los bordes de la fila.

---

## 8. Decoradores @if, @for, @switch (Control Flow Nativo)

### 📚 Concepto Teórico
A partir de Angular 17, el framework incorporó el **Control Flow nativo**, reemplazando las directivas estructurales antiguas (`*ngIf`, `*ngFor`, `*ngSwitch`):
- **Ventajas:** No requiere importar `CommonModule` para directivas básicas, sintaxis más limpia y legible similar a JavaScript, y rendimiento superior porque el compilador lo optimiza directamente.
- **`@for` exige `track`:** Obliga a especificar un identificador único (ej. `track peli.id`), optimizando el algoritmo de reconciliación del DOM y evitando re-renderizados innecesarios.

### 📂 Dónde está en tu Código
- [cartelera.component.html](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/cartelera/cartelera.component.html#L94-L105):
  ```html
  @for (peli of peliculaService.top3Populares(); track peli.id; let i = $index) {
    <div class="top3-card">
      @if (i === 0) {
        <span class="badge-ranking">🏆 MÁS POPULAR</span>
      } @else {
        <span class="badge-ranking">#{{ i + 1 }}</span>
      }
    </div>
  }
  ```

---

## 9. Servicios e Inyección de Dependencias (DI)

### 📚 Concepto Teórico
- **¿Qué es un Servicio?** Es una clase destinada a encapsular la lógica de negocio, acceso a datos o estado compartido, separando la vista del procesamiento de datos.
- **`@Injectable({ providedIn: 'root' })`:** Registra el servicio como un **Singleton** en el inyector raíz de la aplicación (una sola instancia viva compartida por todos los componentes).
- **Inyección con `inject()`:** Forma moderna de inyectar dependencias en Angular funcional sin sobrecargar el constructor:
  `private readonly supabaseService = inject(SupabaseService);`

### 📂 Dónde está en tu Código
- [auth.service.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/services/auth.service.ts#L45-L65): Gestión global de sesión, perfil activo y roles.
- [pelicula.service.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/services/pelicula.service.ts#L41-L50)
- [compra.service.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/services/compra.service.ts#L30-L45)

---

## 10. HTTP API & Comunicación con el Backend

### 📚 Concepto Teórico
- En aplicaciones web modernas, la comunicación con servicios externos o BaaS (Backend-as-a-Service) se realiza a través de APIs REST o WebSockets.
- En Angular, `provideHttpClient()` habilita el servicio `HttpClient` para peticiones HTTP estándar.
- En Lúmina Cine, el acceso a datos utiliza la **API PostgREST y RPC de Supabase**, realizando consultas tipadas y transacciones ACID seguras directamente a PostgreSQL desde el SDK `@supabase/supabase-js`.

### 📂 Dónde está en tu Código
- [app.config.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/app.config.ts#L35): Registro de `provideHttpClient()`.
- [compra.repository.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/repositories/compra.repository.ts#L470-L500):
  Ejecución de llamadas transaccionales RPC en base de datos:
  `this.supabaseService.clientInstance.rpc('rpc_procesar_compra', { ... })`

---

## 11. Pipes (Puros, Impuros y Personalizados)

### 📚 Concepto Teórico
Un Pipe es una clase que implementa `PipeTransform` con un método `transform()`. Transforma visualmente datos en la plantilla sin alterar la variable subyacente.
- **Pipe Puro (por defecto):** Solo se re-ejecuta cuando cambia la referencia del dato de entrada (altamente eficiente).
- **Pipes en Lúmina Cine (Sección 8 del SRS):**
  1. `precioArs`: Convierte números en formato monetario argentino (`$ 6.500,00`).
  2. `duracion`: Convierte minutos enteros en formato legible (`135 min` ➔ `2h 15m`).
  3. `edad`: Mapea códigos de clasificación a leyendas descriptivas (`+16` ➔ `Apta para mayores de 16 años`).
  4. `formatoClasificacion`: Formato extendido con sigla oficial para accesibilidad.

### 📂 Dónde está en tu Código
- [precio-ars.pipe.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/pipes/precio-ars.pipe.ts)
- [duracion.pipe.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/pipes/duracion.pipe.ts)
- [edad.pipe.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/pipes/edad.pipe.ts)
- [formato-clasificacion.pipe.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/pipes/formato-clasificacion.pipe.ts)

---

## 12. Deploy & Configuración de Entornos

### 📚 Concepto Teórico
- En producción, una SPA debe compilarse con optimizaciones de minificación, bundle splitting y tree-shaking (`ng build`).
- **Problema de Seguridad y CI/CD:** Las variables de entorno de producción no deben commitearse a repositorios públicos (`.gitignore`).
- **Solución implementada:** Script `scripts/set-env.js` que se ejecuta antes de `ng build` (`npm run config-env`), inyectando las credenciales de Supabase en `environment.ts`.
- **Ruteo en Servidor (SPA Rewrites):** Al desplegar en Vercel o Netlify, cualquier recarga en `/admin` o `/cartelera` requiere un archivo de reescritura (`vercel.json` o `_redirects`) para redirigir todo el tráfico a `index.html` con status `200` y dejar que Angular Router maneje la URL.

### 📂 Dónde está en tu Código
- [scripts/set-env.js](file:///e:/Programacion%20IV/cine-app-luminal/scripts/set-env.js)
- [vercel.json](file:///e:/Programacion%20IV/cine-app-luminal/vercel.json)
- [public/_redirects](file:///e:/Programacion%20IV/cine-app-luminal/public/_redirects)

---

## 13. Providers (`app.config.ts`)

### 📚 Concepto Teórico
En aplicaciones Standalone, `app.config.ts` reemplaza la sección `providers: [...]` del antiguo `AppModule`.
Aquí se inyectan los servicios de infraestructura global:
- `provideRouter(routes)`: Enrutamiento.
- `provideHttpClient()`: Peticiones HTTP.
- `provideServiceWorker()`: Registro condicional del Service Worker de PWA.

### 📂 Dónde está en tu Código
- [app.config.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/app.config.ts#L30-L45)

---

## 14. Supabase Auth & Operaciones CRUD

### 📚 Concepto Teórico
- **Autenticación Federada y Local (RF-01):**
  - Email y Contraseña: `auth.signInWithPassword(...)` / `auth.signUp(...)`.
  - Google OAuth y GitHub OAuth: `auth.signInWithOAuth({ provider: 'google', options: { redirectTo: ... } })`.
- **Operaciones CRUD en Base de Datos (PostgreSQL):**
  - **Create:** `.from('tabla').insert({...})`
  - **Read:** `.from('tabla').select('*').eq(...)`
  - **Update:** `.from('tabla').update({...}).eq('id', id)`
  - **Delete:** `.from('tabla').delete().eq('id', id)`
- **Row Level Security (RLS - RNF-03):** Políticas en PostgreSQL que aíslan las compras y carritos de cada usuario según su `auth.uid()`.

### 📂 Dónde está en tu Código
- [auth.service.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/services/auth.service.ts#L290-L380): Métodos de login con email, Google y GitHub.
- [pelicula.repository.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/repositories/pelicula.repository.ts): CRUD de películas.
- [candy.repository.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/repositories/candy.repository.ts): CRUD de confitería.

---

## 15. Routing Guards (Protección Perimetral y RBAC)

### 📚 Concepto Teórico
Los Guards interceptan la navegación antes de cargar o activar una ruta (`CanActivateFn`).
- Si retornan `true`, permiten el acceso.
- Si retornan `false` o un `UrlTree`, cancelan la navegación y redirigen al login o página no autorizada.

### 📂 Dónde están en tu Código
1. [auth.guard.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/guards/auth.guard.ts): Exige sesión activa; redirige a `/auth/login` si el usuario no inició sesión.
2. [role.guard.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/guards/role.guard.ts): Valida que el rol base (`admin`, `empleado`, `cliente`) coincida con los `data.roles` permitidos en la ruta.
3. [admin-section.guard.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/guards/admin-section.guard.ts): **Implementa el RBAC Granular (RF-19)**. Valida si el administrador posee el permiso específico del módulo al que intenta acceder (`modulo_peliculas`, `modulo_roles`, etc.).

---

## 16. Supabase Realtime (WebSockets y Concurrencia)

### 📚 Concepto Teórico
Permite sincronización bidireccional en tiempo real entre múltiples clientes sin recargar la pantalla (`RN-05` y `RNF-01`).
Utiliza un canal WebSocket con tres capacidades:
1. **Broadcast:** Envío de eventos volátiles entre navegadores (ej. butaca seleccionada temporalmente por otro espectador).
2. **Presence:** Rastrear quiénes están conectados en la sala en ese instante.
3. **Postgres Changes:** Escuchar inserciones o actualizaciones directas en la tabla `butacas` de PostgreSQL.

### 📂 Dónde está en tu Código
- [compra.service.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/services/compra.service.ts#L675-L720):
  ```typescript
  async conectarRealtimeSala(funcionId: string): Promise<void> {
    const channel = this.supabaseService.clientInstance.channel(`sala-${funcionId}`, {
      config: { presence: { key: this.clientSessionId }, broadcast: { self: false } }
    });
    // Escucha de selecciones en tiempo real de otros usuarios
    channel.on('broadcast', { event: 'seat_change' }, (payload) => { ... });
    channel.subscribe();
  }
  ```

---

## 17. Lazy Loading (Carga Perezosa)

### 📚 Concepto Teórico
- Técnica de optimización que divide el código de la aplicación en múltiples fragmentos (*chunks*).
- En lugar de descargar todo el código al ingresar al sitio, solo se descarga el módulo inicial (`cartelera`). Las rutas administrativas (`/admin`), de perfil (`/perfil`) y de empleado (`/empleado`) se descargan por red **únicamente cuando el usuario navega a ellas**.
- **Sintaxis en Standalone:** `loadComponent: () => import('./ruta').then(m => m.MiComponente)`

### 📂 Dónde está en tu Código
- [app.routes.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/app.routes.ts#L25-L75):
  En el output de `npm run build`, se aprecia claramente cómo Angular genera archivos independientes como `chunk-admin-component.js`, `chunk-empleado-component.js`, etc.

---

## 18. Directivas Personalizadas

### 📚 Concepto Teórico
Una Directiva añade comportamientos, estilos o interacción a elementos del DOM existentes (`@Directive`).
- `@Input()` en directivas para parametrizar el comportamiento.
- `@HostListener('mouseenter')` para capturar eventos del elemento anfitrión.
- `ElementRef` o `Renderer2` para manipular de forma segura los estilos y clases del elemento.

### 📂 Dónde están en tu Código
1. [highlight-butaca.directive.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/directives/highlight-butaca.directive.ts):
   Aplica estilos dinámicos, escala y efectos de iluminación visual sobre las butacas según su tipo (`estandar`, `accesible`, `vip`) y estado (`libre`, `ocupada`, `seleccionada`).
2. [restrict-edad.directive.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/shared/directives/restrict-edad.directive.ts):
   Calcula la edad del usuario comparándola contra la calificación de la película (`+18`, etc.) y aplica badges o deshabilitaciones condicionales.

---

## 19. Supabase Storage (Almacenamiento Multimedia Cloud)

### 📚 Concepto Teórico
- En sistemas de producción, los archivos binarios pesados (imágenes de pósters, banners promocionales, comprobantes PDF) no se guardan como blobs en la base de datos SQL para no degradar el rendimiento.
- Se almacenan en **Buckets de Object Storage** (compatibles con S3), y en la base de datos solo se persiste la **URL pública segura** (`url_portada`).

### 📂 Dónde está en tu Código
- [pelicula.service.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/core/services/pelicula.service.ts): Manejo de las URLs públicas provistas por el bucket de Supabase Storage.

---

## 20. Animaciones & Microinteracciones (UI / UX)

### 📚 Concepto Teórico
Mejoran la experiencia de usuario (UX) comunicando estados mediante transiciones fluidas de CSS3 (`transition`, `@keyframes`, `transform`, `backdrop-filter`).
- Evitan cambios bruscos en pantalla.
- Se utilizan en modales flotantes, efectos hover en pósters y butacas, y transiciones en botones.

### 📂 Dónde está en tu Código
- [cartelera.component.css](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/cartelera/cartelera.component.css):
  Transición en tarjetas (`transform: translateY(-5px); box-shadow: 0 12px 28px rgba(...)`), animación de entrada de modales con `backdrop-filter: blur(8px)`.

---

## 21. Service Worker & PWA (Capacidad Offline)

### 📚 Concepto Teórico
- Una **Progressive Web App (PWA)** ofrece una experiencia similar a una app nativa: instalable en escritorio/móvil y capaz de funcionar con conectividad limitada o nula.
- **`manifest.webmanifest`:** Define el nombre de la app, colores de tema e íconos para la pantalla de inicio.
- **Service Worker (`ngsw-worker.js`):** Script que corre en segundo plano en el navegador actuando como proxy de red. Intercepta solicitudes y las sirve desde `CacheStorage` (`ngsw-config.json`) para consultar la cartelera y presentar las entradas QR sin conexión a internet (RNF-02).

### 📂 Dónde está en tu Código
- [app.config.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/app.config.ts#L36-L42): `provideServiceWorker('ngsw-worker.js', { enabled: !isDevMode() })`
- [public/manifest.webmanifest](file:///e:/Programacion%20IV/cine-app-luminal/public/manifest.webmanifest)
- [ngsw-config.json](file:///e:/Programacion%20IV/cine-app-luminal/ngsw-config.json)

---

## 22. Ciclo de Vida de los Componentes en Angular

### 📚 Concepto Teórico
Angular gestiona el ciclo de vida de los componentes desde su creación hasta su destrucción mediante interfaces de ciclo de vida (*Lifecycle Hooks*):
1. **`constructor()`:** Inyección de dependencias e inicialización de Signals/Effects. No debe realizar llamadas asincrónicas pesadas.
2. **`ngOnInit()`:** Se ejecuta una vez que los inputs del componente han sido inicializados. Ideal para disparar peticiones a repositorios y cargar datos iniciales.
3. **`ngOnDestroy()`:** Se ejecuta justo antes de que el componente sea retirado del DOM. **Fundamental para evitar Memory Leaks (fugas de memoria):** cancelar timers (`clearInterval`), desuscribirse de observables y cerrar canales de WebSockets.

### 📂 Dónde está en tu Código
- [cartelera.component.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/cartelera/cartelera.component.ts#L71-L95):
  - `ngOnInit()`: Inicia el reloj de turnos y se suscribe a `queryParams` para abrir modales directos.
  - `ngOnDestroy()`: Limpia el `setInterval` del reloj de turnos (`clearInterval(this.timerCarteleraRef)`).
- [comprar.component.ts](file:///e:/Programacion%20IV/cine-app-luminal/src/app/features/comprar/comprar.component.ts):
  - `ngOnDestroy()`: Invoca `desconectarRealtimeSala()` para liberar la conexión WebSocket y los bloqueos temporales de asientos al cambiar de página.

---

## 3 Pistas de Oro para tu Defensa Oral
1. **Seguridad y Confianza:** Si el docente te pregunta *"¿Dónde tenés X cosa?"*, abrí de inmediato el archivo referenciado en esta guía. El código está 100% limpio y compila con 0 errores.
2. **Justificación Arquitectónica:** Cuando te pregunten *"¿Por qué lo hiciste así?"*, siempre justificá con:
   - *"Rendimiento"* (Lazy Loading, Signals, Standalone).
   - *"Desacoplamiento y Reusabilidad"* (Servicios, Repositorios, @Input/@Output).
   - *"Integridad de Negocio"* (Validadores, Reglas RN y Transacciones ACID).
3. **Demostración Práctica:** En el login tenés los atajos rápidos (`Admin Demo`, `Empleado Demo`, `Cliente Demo`) para mostrar en 10 segundos cualquier flujo sin perder tiempo escribiendo credenciales.
