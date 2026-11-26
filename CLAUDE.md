# Mi Gestión Contable

## Resumen

Mi Gestión Contable es un SaaS para emprendedores gastronómicos argentinos chicos o caseros (pastelerías, reposterías, panaderías, rotiserías, pizzerías, viandas, catering, etc.) que resuelve un problema concreto: llevar costos, precios, ventas y ganancia real de forma organizada, en vez de con cuadernos, planillas sueltas o WhatsApp. Nació como una herramienta hecha a medida para una pastelería real y se generalizó a partir de ahí.

Usuarios objetivo: dueños solos o con poco personal de negocios gastronómicos chicos, muchos recién arrancando, sin formación contable. El copy y las validaciones del sistema están pensadas para alguien que nunca hizo estos cálculos antes (ver por ejemplo las calculadoras guiadas de Costos Fijos).

Objetivo general: que el dueño del negocio sepa, con datos reales y no estimaciones a ojo, cuánto le cuesta producir, qué precio cobrar, y cuánto gana de verdad después de descontar todos los costos (variables y fijos).

## Etapa actual del producto

El producto está en **etapa de validación**: el objetivo es conseguir los primeros usuarios reales (meta inicial: 50) de forma gratuita, aprender de ellos y armar una comunidad. Todavía no se cobra y no hay planes (ni Free, ni Pro): todos usan el mismo producto.

Reglas de trabajo de esta etapa:
- No agregar funcionalidades que no se hayan pedido explícitamente.
- Ante la duda, más simple es mejor.
- Nada de cambios grandes sin un plan aprobado.

Hubo una vertical de **Clases** (para quienes dan clases de cocina), un **Plan Local** (rol empleado, Caja, POS) y **control de stock**. Se eliminaron a propósito para enfocar el producto: no reintroducirlos sin que se pida. Pueden quedar datos viejos de eso en Firestore (colecciones `clases`, `alumnos`, `cobros`, `historialClases`, `cajaTurnos`, campos `stock`/`controlarStock`, `features.empleados`, `paginaPublica`); ningún código los lee.

## Stack tecnológico

- **Frontend:** React 19 + Vite 4, React Router 7 (rutas declarativas, sin loaders/actions de v7). Tailwind CSS 3 para estilos, Lucide React para iconos.
- **Backend:** Firebase — Firestore (base de datos), Firebase Auth (autenticación por email/contraseña), Firebase Storage (logos, fotos de perfil, PDFs compartidos por QR), Firebase Hosting (deploy del frontend), Cloud Functions 2nd Gen sobre Node.js 22 (`firebase-functions` v5, API `v2`).
- **Sin ORM** — acceso directo a Firestore vía el SDK modular de `firebase` (v9, sintaxis modular `getFirestore`/`collection`/`onSnapshot`, no el namespaced viejo).
- **Gráficos:** conviven dos librerías — `chart.js`/`react-chartjs-2` y `recharts` — usadas en distintas pantallas, no hay una migración pendiente entre ellas conocida.
- **PDFs:** `jspdf` + `jspdf-autotable` (recetas, cotizaciones, historial de ventas), con `qrcode`/`qrcode.react` para compartir esos PDFs.
- **Sin suite de tests ni linter configurado** — `package.json` solo tiene `dev`/`build`/`preview`.

## Arquitectura

```
src/
  App.jsx            → rutas + guards
  firebase.js         → init de Firebase (auth, db, storage, functions)
  contexts/           → BusinessContext, AdminContext, ThemeContext
  hooks/               → useBusinessData.js (hook genérico de CRUD Firestore + useInsumos)
  pages/
    (raíz)             → Home, Login, Register, Configuracion, Landing, Terminos, Privacidad
    gastronomia/        → Insumos, Productos, Cotizaciones, Ventas, Costosfijos, Resumen, HistorialVentas, ModalQRCompartir
    admin/              → AdminPanel, AdminCobros, AdminClientes, AdminCodigos
  components/
    layout/             → MainLayout (shell autenticado: sidebar, topbar, switcher de negocio), AppFooter
    common/              → modales y widgets compartidos (invitación, sesión, confirmaciones, etc.)
    costosFijos/         → CostosFijosBase (motor de costos fijos guiados)
    cotizaciones/, infoModals/
  utils/               → businessTypes.js, businessModules.js, ventasCalculos.js, inviteCodes.js, subscriptionHelpers.js
functions/             → Cloud Functions (Gen2/Node22)
```

**Flujo general:** el usuario se loguea → `BusinessContext` carga sus negocios (`user_businesses` → `businesses`) → se selecciona un `currentBusiness` → a partir de ahí, **toda** la app lee/escribe exclusivamente en `businesses/{currentBusiness.id}/...` a través de `getCollectionPath(nombreColeccion)`. El tipo de negocio (`currentBusiness.type`: pastelería, panadería, rotisería, etc.) solo cambia branding y categorías por defecto; todos los tipos ven los mismos módulos.

No hay backend propio fuera de Firebase: las Cloud Functions cubren únicamente lo que **no puede** resolverse del lado del cliente (email de bienvenida, presencia offline al cerrar la pestaña, backup diario). Todo el resto de la lógica de negocio vive en el frontend.

## Módulos principales

**Autenticación:** email/contraseña vía Firebase Auth. No hay una sola `AuthContext` — `BusinessContext` y `AdminContext` corren cada uno su propio listener `onAuthStateChanged` en paralelo. El registro es **abierto** (`/register`, sin código de invitación). `Register.jsx` crea el usuario de Auth, `users/{uid}`, `businesses/{id}` (con `origen`, la respuesta opcional a "¿Cómo nos conociste?") y `user_businesses/{uid}_{id}`, todo del lado del cliente — no hay Cloud Function de signup. Si algo falla a mitad de camino, borra el usuario de Auth recién creado. Al terminar navega a `/app` con `state.bienvenida`, y `MainLayout` muestra `WelcomeModal` (invitación al grupo de WhatsApp; se puede reabrir desde Inicio). Los links de comunidad están en `utils/comunidad.js`. El registro ya no crea el objeto `subscription` (no se cobra); los negocios viejos lo tienen, y el panel admin muestra a todos como "Activo" mientras `COBROS_ACTIVOS` esté en `false` (`utils/subscriptionHelpers.js`). Los negocios nacen con categorías precargadas (`businessTypes.js`).

**Negocios (multi-tenant):** un login puede tener **varios negocios** (relación N a N vía `user_businesses`). `switchBusiness()` cambia el negocio activo y lo persiste en `localStorage`. Cada negocio pertenece a un único dueño (`business.owner`).

**Insumos / Productos:** `Insumos` es el maestro de ingredientes (precio, unidad, proveedor, historial de precios). No hay control de stock. `Productos` arma recetas a partir de insumos y calcula costo/ganancia/margen automáticamente; exporta la receta en PDF con QR.

**Cotizaciones → Ventas:** `Cotizaciones` arma presupuestos para pedidos a medida y puede convertirse en venta con un clic. `Ventas` es el registro rápido de mostrador. Ambas escriben en la misma colección `ventas`. Los cálculos de costo/totales de una venta viven en `utils/ventasCalculos.js`.

**Costos Fijos:** `pages/gastronomia/Costosfijos.jsx` usa `components/costosFijos/CostosFijosBase.jsx` (calculadoras guiadas por tipo de costo, amortización de equipos, vigencia por fechas).

**Resumen / Historial de Ventas:** paneles ejecutivos que agregan ventas + costos fijos prorrateados en KPIs semanales/por período.

**Panel de administración (`pages/admin/`):** gestionado por `admins/{uid}` (colección separada, no es un rol dentro de `businesses`). Permite crear clientes directamente, gestionar códigos de invitación, cobros de suscripción y pausar/reactivar/eliminar negocios. Eliminar un negocio borra el documento, sus relaciones y el `users` del dueño, pero **no** sus subcolecciones (Firestore no borra en cascada).

## Base de datos (Firestore)

```
users/{uid}                          — una por cuenta de Auth
admins/{uid}                         — si existe el doc, ese uid es admin de plataforma
businesses/{businessId}              — un negocio/tenant; business.owner = uid dueño
user_businesses/{uid}_{businessId}   — join N:N entre users y businesses (permite multi-negocio)
businesses/{id}/insumos
businesses/{id}/productos
businesses/{id}/ventas               — la escriben Ventas y Cotizaciones (al convertir)
businesses/{id}/cotizaciones
businesses/{id}/costosFijos
inviteCodes/{codeId}                 — códigos de alta del modelo anterior (solo historial en Admin > Códigos)
codeIssuers/{issuerId}               — agrupador opcional de códigos (ej. una academia socia o una feria)
```

Todo acceso a subcolecciones de negocio pasa por `getCollectionPath(nombre)` → `businesses/{currentBusiness.id}/{nombre}` — nunca se hardcodea el path (excepción: el panel admin, que lee negocios ajenos a propósito).

## Flujo de autenticación

1. Login (`signInWithEmailAndPassword`) → marca `isOnline: true` en `users/{uid}` → navega a `/app`.
2. `ProtectedRoute` (en `App.jsx`) exige `user` cargado; si no hay sesión, redirige a `/login`. Muestra un splash mientras carga el negocio, y tiene un timeout de inactividad de 30 minutos que fuerza logout.
3. No hay roles/permisos por empleado dentro de un negocio — cualquiera con la sesión de Auth del dueño tiene acceso total a ese negocio. El único "rol" real es `businesses.owner` (dueño) vs `admins/{uid}` (staff de la plataforma).
4. Las reglas de Firestore (`firestore.rules`) validan del lado del servidor que quien lee/escribe una subcolección de un negocio sea realmente `businesses/{id}.owner`, no solo que esté logueado. Cada usuario solo puede leer sus propias relaciones de `user_businesses` (el admin, todas).

## API

No hay una API REST propia. Las únicas "API" son:
- **Firestore directo** desde el cliente (lectura/escritura vía SDK, gobernado por `firestore.rules`) — es el mecanismo principal.
- **Cloud Functions** puntuales (ver Backend). Ninguna se llama con `httpsCallable` hoy.

## Frontend

- **Organización:** por página, con estado local (`useState`/`useEffect`) y listeners `onSnapshot` directos a Firestore — no hay una capa de "servicios" intermedia ni React Query/SWR. Cada página suele reimplementar su propio hook de lectura de colección en vez de reusar `useBusinessData.js` de forma consistente.
- **Estado global:** solo lo estrictamente necesario vive en Context — sesión/negocio actual (`BusinessContext`), admin (`AdminContext`), tema visual (`ThemeContext`, puramente cosmético). Todo lo demás es estado de página.
- **Navegación:** React Router 7, árbol declarativo en `App.jsx`. Rutas autenticadas anidadas bajo `/app` con `MainLayout` como shell (sidebar + topbar + `<Outlet/>`); el menú sale de `getBusinessModules()` en `utils/businessModules.js`. `/admin/*` fuera de ese shell, con su propio guard. Cualquier ruta desconocida redirige a la Landing.

## Backend (Cloud Functions)

`functions/` — 3 funciones, todas **2nd Gen sobre Node.js 22**:

- `index.js` — `sendWelcomeEmail` (trigger Firestore al crear `users/{uid}`) y `scheduledFirestoreBackup` (backup diario a las 3 AM a Storage; borra los de más de 30 días).
- `setOffline.js` — marca a un usuario offline al cerrar la pestaña (llamada por `navigator.sendBeacon`, por eso es HTTP directo). No pide autenticación: pendiente de revisar.

No hay controladores/servicios separados — cada función es autocontenida y usa el Admin SDK directo (`admin.firestore()`). Si hace falta un backup en el momento, se hace desde la consola de Google Cloud (Firestore → Importar/Exportar), no hay función para eso.

## Convenciones del proyecto

- Todo el código (comentarios, mensajes de error, UI) está en **español rioplatense**, tuteo con "vos".
- Nombres de archivos de página en PascalCase igual al componente que exportan.
- Formato de fecha interno: strings `YYYY-MM-DD` (comparables como texto), no objetos `Date` guardados en Firestore salvo timestamps de Firebase (`createdAt` de `businesses` es un Timestamp real; hay que pasarlo por `.toDate()`).

## Configuración importante

- `src/firebase.js` — config pública del proyecto Firebase (`apiKey`, etc. — estos valores son públicos por diseño en apps Firebase, la seguridad real está en `firestore.rules`, no en ocultar esta config).
- `functions/package.json` — `engines.node: "22"`. No usar sintaxis de `firebase-functions` v1 (`functions.https.onCall`, etc.) en archivos nuevos: todo debe importarse desde `firebase-functions/v2/...`.
- No hay variables de entorno de frontend (`.env`) más allá de las ya embebidas en `firebase.js`; `functions/.env` existe para credenciales de email (`EMAIL_USER`/`EMAIL_PASSWORD`) usadas por `sendWelcomeEmail`.

## Dependencias críticas

- **`firebase` (SDK cliente):** toda la app depende de él para auth/db/storage — no hay capa de abstracción que lo esconda.
- **`firebase-functions`/`firebase-admin` (en `functions/`):** deben mantenerse compatibles entre sí y con el runtime Node declarado; un desalineamiento rompe el deploy completo de Cloud Functions.
- **`react-router-dom` v7:** el árbol de rutas y los guards dependen de su API actual; downgrade a v6 rompería la sintaxis usada.
- **`getCollectionPath` (BusinessContext):** es el único punto que ata cada lectura/escritura al negocio activo — un cambio ahí afecta a todas las páginas simultáneamente.
- **`ventasCalculos.js`:** calcula costo, totales y ganancia de cada venta; un error ahí se graba en todas las ventas nuevas.

## Flujo típico de una funcionalidad

Ejemplo real: **registrar una venta de mostrador** (`Ventas.jsx`).

1. El dueño abre `/app/ventas`. La página escucha con `onSnapshot` los `productos` y, vía `useInsumos`, los `insumos` del negocio activo.
2. Arma el carrito eligiendo productos; `calcularTotalesVenta` (en `utils/ventasCalculos.js`) calcula en vivo subtotal, descuento, total, costo y ganancia, usando el precio **actual** de cada insumo.
3. Al confirmar, `construirItemsConSnapshot` guarda dentro de cada ítem una "foto" del producto (nombre, categoría, costo, ganancia, margen, ingredientes), para que la venta no cambie si después se edita o borra el producto.
4. Se escribe un documento nuevo en `businesses/{id}/ventas` con `addDoc(collection(db, getCollectionPath('ventas')), ...)`. Las reglas de Firestore verifican que quien escribe sea el dueño del negocio. El dueño puede editar y borrar sus propias ventas (Resumen, Historial y "revertir cotización" lo usan).
5. Resumen e Historial de Ventas escuchan la misma colección con `onSnapshot`, así que se actualizan solos.

## Qué NO debe modificarse sin revisar

- **El prorrateo de costos fijos por día:** hoy hay copias de la misma fórmula en `CostosFijosBase.jsx` (`calcularCostosFijosParaPeriodo`), `Resumen.jsx` y `HistorialVentas.jsx`. Si se cambia una sin las otras, los números dejan de coincidir entre pantallas.
- **`firestore.rules`** — el patrón `isBusinessOwner()` en cada subcolección es lo que impide que un negocio lea datos de otro, y el chequeo de `resource.data.owner` en el update de `businesses` impide que el dueño de otro negocio lo edite. No relajarlos por conveniencia de desarrollo.
- **Runtime de Cloud Functions** — ya están en Gen2/Node22; no reintroducir sintaxis Gen1 (`functions.https.onCall` sin `/v2/`), porque Node 22 no corre sobre Gen1.
- **`getCollectionPath`** — todo acceso a datos de negocio debe pasar por ahí; consultas que hardcodeen `businesses/algúnId/...` rompen el aislamiento multi-tenant.
- **Los campos `vendedorUid`/`vendedorRole` de `ventas`** — se siguen grabando (hoy siempre el dueño); dejarlos como están hasta decidir qué hacer con ellos.

## Próximas recomendaciones

- `setOffline` no pide autenticación: cualquiera con la URL puede marcar a un usuario como desconectado (impacto bajo).
- Unificar los dos listeners `onAuthStateChanged` independientes (`BusinessContext` y `AdminContext`) en una única fuente de verdad de sesión, para evitar que diverjan.
- El bundle de producción supera los 500KB recomendados por Vite (~2.9MB sin comprimir) — candidato a code-splitting por ruta si el tiempo de carga inicial se vuelve un problema.
