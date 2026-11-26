# Mi Gestión Contable

**SaaS en producción para emprendedores gastronómicos argentinos:** costos, precios, ventas y ganancia real en un solo lugar.

🔗 **En vivo:** [migestioncontable.com.ar](https://migestioncontable.com.ar)

> _EN: Production SaaS for small food businesses in Argentina (bakeries, pastry shops, caterers). React + Firebase, multi-tenant, ~39,000 lines of JavaScript. Built and maintained solo._

---

## Qué problema resuelve

Muchos emprendimientos gastronómicos chicos ponen precios "a ojo" y no saben cuánto ganan de verdad. Mi Gestión Contable les deja cargar sus insumos, armar recetas y ver al instante el costo, el precio sugerido y el margen de cada producto, y después registrar ventas y costos fijos para ver la ganancia real del período.

Nació como una herramienta a medida para una pastelería real y se generalizó para pastelerías, panaderías, rotiserías, pizzerías, viandas y catering. Hoy está en etapa de validación con usuarios reales.

## Funcionalidades

- **Insumos** con historial de precios y unidades (kg, g, l, unidad).
- **Productos / recetas** que calculan costo, ganancia y margen en vivo; exportación a PDF con QR.
- **Cotizaciones** para pedidos a medida, convertibles en venta con un clic.
- **Ventas** de mostrador con "foto" del producto al momento de vender, para que el historial no cambie si después se edita la receta.
- **Costos fijos** con calculadoras guiadas, amortización de equipos y prorrateo por día.
- **Resumen e historial** con KPIs semanales y por período, y gráficos.
- **Multi-negocio:** un mismo usuario puede administrar varios negocios.
- **Panel de administración** interno: clientes, métricas, prospectos y códigos de invitación.

## Stack

| Capa | Tecnologías |
|---|---|
| Frontend | React 19, React Router 7, Tailwind CSS 3, Vite |
| Backend | Firebase: Auth, Firestore, Storage, Hosting |
| Serverless | Cloud Functions 2nd Gen sobre Node.js 22 (email de bienvenida, backup diario programado, presencia) |
| Otros | jsPDF + autotable, QR, Chart.js y Recharts |

## Decisiones técnicas destacadas

- **Multi-tenant con aislamiento real:** todos los datos de un negocio viven en `businesses/{id}/...` y se acceden por un único punto (`getCollectionPath`). Las reglas de Firestore validan del lado del servidor que quien lee o escribe sea el dueño del negocio, no solo que esté logueado.
- **Relación N a N usuario-negocio** con una colección de unión (`user_businesses`), para que una persona maneje varios negocios.
- **Ventas inmutables frente a cambios de receta:** cada venta guarda una copia del costo y los ingredientes del momento.
- **Backend mínimo:** solo lo que no puede resolverse en el cliente va a Cloud Functions (emails, backup diario a Storage con limpieza de backups viejos).

Más detalle de arquitectura, modelo de datos y flujo de autenticación en [`CLAUDE.md`](./CLAUDE.md).

## Estructura

```
├── firestore.rules / firestore.indexes.json / firebase.json
├── functions/            → Cloud Functions (2nd Gen, Node 22)
└── src/
    ├── App.jsx           → rutas y guards de acceso
    ├── firebase.js       → inicialización de Firebase
    ├── contexts/         → BusinessContext, AdminContext, ThemeContext
    ├── hooks/            → hooks de lectura/escritura en Firestore
    ├── utils/            → cálculos de ventas, tipos de negocio, módulos
    ├── pages/
    │   ├── gastronomia/  → Insumos, Productos, Cotizaciones, Ventas, Costos fijos, Resumen, Historial
    │   └── admin/        → panel interno
    └── components/       → layout, modales y widgets compartidos
```

## Correrlo en local

```bash
npm install
npm run dev        # Vite en modo desarrollo
npm run build      # build de producción
```

Usa la configuración pública del proyecto de Firebase que está en `src/firebase.js` (en apps Firebase esa config es pública por diseño; la seguridad está en `firestore.rules`). Para probar contra tu propio proyecto, reemplazá esos valores.

## Autor

**Andrés Michel Villante Berteel**, desarrollador full stack.
[GitHub](https://github.com/Andres-Villante) · [Valkyr Games](https://valkyrgames.com)
