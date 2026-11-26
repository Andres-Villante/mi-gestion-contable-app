# Análisis para la etapa de validación

Informe de solo lectura: no se cambió código para escribirlo. Sale de leer el código de la rama `medicion` y de una prueba real de punta a punta con emuladores de Firebase y Chromium a 375 px de ancho (login → Inicio → primer insumo → primera receta → primera venta).

Referencias como `Archivo.jsx:123` apuntan a líneas aproximadas de esta rama.

- **Confirmado**: verificado leyendo la lógica o reproducido en la prueba.
- **Posible**: depende del dispositivo, la red o el navegador; no se pudo reproducir.

---

## Lo más importante, en corto

1. **El costo puede salir mal sin que la usuaria se dé cuenta, por las unidades.**
   - En Insumos, el campo dice solo "Precio": no dice "por kg" ni "por gramo".
   - En la receta, la unidad del ingrediente arranca en **Kilos**, así que "500" pensando en gramos son 500 kg.
   - Ventas calcula el costo distinto que Productos cuando el insumo está cargado en gramos o ml (`ventasCalculos.js:6-9`): no mira la unidad del insumo. La ganancia que se graba en esas ventas puede salir **1000 veces mal**, y como cada venta guarda una foto de los números, no se corrige sola.
2. **Antes de cargar nada hay que crear categorías, dos veces.** Pasa en Insumos y otra vez en Productos. Las categorías por defecto de cada rubro existen en `businessTypes.js` (`defaultCategories`), pero ningún código las usa.
3. **Toda la app y el panel admin siguen hablando de pagos.** "30 días gratis", "$10.000/mes", "suspendida por falta de pago". Además, el panel admin muestra a **todos** los usuarios como "Vencidos" a los 30 días, porque `Register.jsx` les sigue creando una suscripción de prueba.

---

## A. Recorrido de un usuario nuevo (pastelera, desde el celular)

### Paso 1: Landing (`src/pages/Landing.jsx`)

**Qué ve y qué tiene que hacer**
- Barra con logo y menú hamburguesa, que entra bien a 375 px.
- Título "Gestioná tu emprendimiento gastronómico" y dos botones:
  - **"30 Días gratis"**, que abre WhatsApp, no el registro (`:522-529`).
  - **"Ingresar con código"**, que va a `/login?modal=invite`.
- Un carrusel con números de ejemplo y después: funcionalidades, rubros, videos, precios, preguntas frecuentes y un llamado final.

**Dónde se traba o abandona**
- Sin código no puede registrarse sola. El botón principal la manda a WhatsApp, y para quien llega desde Instagram a la noche es un corte. Es coherente con la etapa, pero el texto debería decirlo: "Pedinos tu código por WhatsApp".
- Los videos tutoriales son de una versión vieja (lo avisa el propio banner, `:926`).

**Textos que contradicen la etapa gratuita (confirmado)**
- "$10.000/mes después del período de prueba", "$333 por día", "30 DÍAS GRATIS" y "Garantía… primeros 30 días" (`:1056-1078`, `:1146-1158`).
- En preguntas frecuentes: "¿Qué pasa si dejo de pagar? … tu cuenta se pausa" (`:399`) y "¿Cómo cancelo mi suscripción?" (`:398`).
- En el llamado final y en el detalle de funcionalidades: "30 días gratis" (`:1186`, `:1479`).

**En celular**
- Textos de 7 a 11 px dentro del carrusel (`:577-651`).
- Los puntitos del carrusel miden 12 px: se tocan mal.

**Bugs**
- **Confirmado: el deslizar del carrusel no anda bien.** `handleTouchEnd` guarda la posición y en el mismo paso lee el valor viejo (`:424-444`). El primer gesto no hace nada y los siguientes se mueven "al azar".
- **Confirmado: el carrusel vuelve al primer slide a cada rato.** `HeroCarousel` está definido adentro de `Landing` (`:412`), así que se rearma cada vez que la página cambia algo, por ejemplo al scrollear 20 px.

### Paso 2: Login y código de invitación (`Login.jsx`, `InviteCodeModal.jsx`)

**Qué ve y qué tiene que hacer**
- **Modal del código:** es claro. Tiene un input grande, el texto "Lo encontrás en el volante o mensaje que te compartieron" y errores entendibles.
- **Si entra por `/login` común:** registrarse es un link chico violeta, "Ingresar con código de invitación", metido entre "¿Olvidaste tu contraseña?" y el botón. El título dice "¡Bienvenido de nuevo!", que no le habla a alguien nuevo.

**En celular**
- **Posible: la tarjeta del login no entra en pantallas bajas.** Tiene `max-h-[90vh] overflow-hidden` y no scrollea (`Login.jsx:155`). En un iPhone SE, el final de la tarjeta queda cortado.
- **Confirmado por las clases: los inputs son de 14 px.** iOS hace zoom automático al tocar cualquier input de menos de 16 px. Esto se repite en Registro, Insumos y Productos.

**Bugs y detalles**
- **Posible:** si el login sale bien pero falla la escritura de `lastActive` que viene después, igual se muestra "Email o contraseña incorrectos" (`Login.jsx:99-133`).
- Hay textos con tuteo en vez de voseo: "Ingresa a tu cuenta", "Intenta más tarde".

### Paso 3: Registro (`src/pages/Register.jsx`)

**Qué ve y qué tiene que hacer**
- **Paso 1:** nombre, email, contraseña y repetir contraseña.
- **Paso 2:** nombre del negocio, rubro (grilla de 8), **teléfono obligatorio**, ciudad e Instagram.

Son pocos campos, aunque el teléfono obligatorio suma fricción.

**Dónde se traba**
- **Confirmado: el error de email repetido aparece tarde.** "Este email ya tiene una cuenta" recién sale al final del paso 2, lejos del campo, y tiene que volver con "Atrás".
- **Confirmado: el botón "Ir" del teclado no avanza en el paso 1,** porque ese paso no es un formulario. Tiene que bajar y tocar "Siguiente".
- Las etiquetas del rubro están en 10 px.

**Bugs**
- **Posible, con red lenta:** mientras `Register` todavía escribe, `BusinessContext` ya busca el negocio y se rinde a los ~3 s. La usuaria nueva puede terminar en la pantalla **"Sin Negocios Asignados"**, sin botón para reintentar (`BusinessContext.jsx:34-52`, `:107-128`).
- **Confirmado: se graba `subscription: { status: 'trial', … +30 días }`** (`:174-181`). Eso es lo que después hace que el admin la vea "Vencida".
- **No existe la pregunta "¿Cómo nos conociste?":** nunca estuvo en el código. Ver la nota de la Parte 1 en el resumen.

### Paso 4: Splash y sesión (`App.jsx`)

**Qué ve**
- Una pantalla "Bienvenido a {negocio}" con una **espera fija de 3 segundos** en cada ingreso o recarga, aunque los datos ya estén (`App.jsx:57-69`).

**Bugs**
- **Confirmado: el cierre por inactividad no ve el uso del celular.** Solo escucha `mousemove`, `keydown` y `click` (`App.jsx:75-89`); scrollear no cuenta.
  - Escenario típico: está cargando una receta, deja el celular para pesar algo y vuelve a los 30 minutos.
  - Le aparece "Sesión expirada" y **pierde lo que estaba cargando**.
- **Confirmado: textos de cobro al pausar.** "Tu cuenta está temporalmente suspendida por falta de pago" (`BusinessContext.jsx:159`, `:184`). En esta etapa no se cobra.

### Paso 5: Bienvenida y estructura (`WelcomeModal.jsx`, `MainLayout.jsx`)

**Qué ve**
- "¡Bienvenido/a! 🎉" y un botón para escribir por WhatsApp.
- Una caja **"Tus datos de acceso"** con la contraseña oculta y un botón "Ver nota" que solo dice "(la que elegiste al registrarte)". Confunde y no sirve.
- Una caja **"30 días gratis"** (`:138-146`), que contradice la etapa.
- El botón "¡Empezar a usar Mi Gestión!".

**Dónde se traba**
- No le dice qué hacer después. No hay ningún "Empezá cargando tus insumos".

**En celular**
- **Posible: la bienvenida no entra en pantallas chicas.** La tarjeta no tiene alto máximo ni scroll, y además bloquea el scroll de la página (`:11-17`, `:41-42`). En un iPhone SE se pueden cortar la X y el botón.
- La X mide unos 28 px.

**Menú**
- El orden es Inicio, Insumos, Productos, **Costos Fijos**, Cotizaciones, Ventas… Costos Fijos aparece antes que Ventas, aunque no hace falta para arrancar.

### Paso 6: Inicio (`src/pages/Home.jsx`)

**Qué ve**
- Saludo, nombre del negocio, un reloj grande y 6 tarjetas iguales: Insumos, Productos, Costos Fijos, Cotizaciones, Ventas y Resumen.

**Dónde se traba**
- **No hay ningún "por dónde empiezo".** Las 6 tarjetas pesan lo mismo, y nada sugiere el orden Insumo → Receta → Venta ni muestra avance.
- El reloj ocupa el lugar más visible y no aporta nada.
- Los datos para mostrar avance ya existen: los hitos de la Parte 1.

**En celular**
- El botón (i) de cada tarjeta mide unos 26 px y está adentro del link de la tarjeta, así que es fácil entrar a la sección queriendo ver la ayuda.

### Paso 7: Primer insumo (`src/pages/gastronomia/Insumos.jsx`)

**Qué ve y qué tiene que hacer**
1. **Bloqueo inicial (confirmado en la prueba).** En lugar del formulario aparece "No hay categorías de insumos" con el botón "Crear Primera Categoría". Tiene que:
   - abrir el modal;
   - escribir el nombre de la categoría;
   - tocar "Agregar";
   - cerrar el aviso "¡Categoría creada!".

   Recién ahí ve el formulario.
2. **Formulario:** nombre, precio, categoría, proveedor, fecha (con botón "Hoy"), unidad (Kilogramos por defecto) y comentario.

**Dónde se traba o se confunde**
- **"Precio" no dice por qué cantidad (confirmado).**
  - La unidad está más abajo, al lado de la fecha.
  - Trampa típica: compró manteca en pan de 200 g a $2.500, elige "Gramos" y pone $2.500. El sistema entiende **$2.500 por gramo**, y 100 g de manteca en la receta pasan a costar $250.000.
- **El costo es siempre el precio más alto del historial (confirmado, `:864-878`).**
  - Si se equivoca en la primera carga (15000 en vez de 1500), "Actualizar" con 1500 no lo corrige.
  - El historial solo se puede ver con más de un registro, y el modal de editar no deja tocar el precio.
- **Cada insumo guardado abre un aviso que hay que cerrar** ("¡Insumo creado!"). Cargar 15 insumos son 15 avisos.
- **Actualizar un precio pasa siempre por dos modales**: primero una advertencia y después el formulario.

**En celular**
- **Confirmado por las clases: inputs de 12 px**, así que iOS hace zoom en cada campo.
- **Posible: el precio puede quedar vacío.** El campo es `type="number"` sin `inputMode="decimal"`, así que en iOS no sale el teclado decimal. Con coma ("1500,50"), según el navegador el valor puede quedar vacío.
- **Posible: el botón "Hoy" tapa la fecha.** Va encima del campo de fecha, en una columna de ~150 px.
- **Confirmado: los precios se muestran sin decimales.** Un insumo por gramo a $0,85 se ve "$1".

**Bugs**
- **Confirmado: cambiar la unidad de un insumo no convierte el precio.** Pasar "Harina $1.200 kg" a "Gramos" deja $1.200 por gramo, y todas las recetas que la usan se multiplican por 1000 sin aviso.
- **Confirmado: las sugerencias de nombre (`nombreSuggestions`) se calculan pero no se muestran nunca.**

### Paso 8: Primera receta (`src/pages/gastronomia/Productos.jsx`)

**Qué ve y qué tiene que hacer**
1. **Otra vez el bloqueo de categorías (confirmado en la prueba).** Si todavía no cargó insumos, después de crear la categoría aparece "Primero cargá tus insumos". El mensaje está bien, pero llega después de hacerle crear una categoría.
2. **Formulario:** nombre y categoría; después "¿Cómo vendés este producto?" (completo o por porción); después **precio de venta**; después los ingredientes (insumo, cantidad, unidad, costo); al final el resultado (costo, precio, ganancia, margen) y "Guardar Producto".

**Dónde se traba o se confunde**
- **Pide el precio de venta antes de saber el costo, y es obligatorio para guardar (confirmado, `:1349`).** Justo lo que la usuaria quiere averiguar ("¿cuánto me cuesta?") la obliga a inventar un precio.
- **La unidad del ingrediente arranca en "Kilos" para insumos cargados en kg (confirmado, `:1318-1321`).** Las recetas de pastelería se escriben en gramos: "500" son 500 kg y el costo de la fila salta a cifras absurdas.
- **El "+" de la tarjeta del producto es "Duplicar"**, no "agregar".
- Tocar el encabezado del formulario lo pliega, y si pasa sin querer, el formulario "desaparece".

**En celular**
- Inputs de 14 px (zoom en iOS), salvo el precio de venta.
- El selector de unidad mide ~32 px de alto.
- Textos de 10-11 px en las sugerencias y en la tarjeta del producto.

**Bugs**
- **Confirmado: un ingrediente que no coincide exacto cuesta $0.**
  - El costo busca el insumo con igualdad exacta: `i.name === ing.insumo` (`:1243`, y lo mismo en `ventasCalculos.js:17`).
  - Si escribe "harina 0000" para "Harina 0000", o deja "Harin" sin tocar la sugerencia, el ingrediente cuesta $0.
  - Se guarda igual, sin aviso.
- **Confirmado: hay dos copias del cálculo de costo en el mismo archivo** (modal de edición `:307-319` y página `:1242-1267`).

### Paso 9: Primera venta (`Ventas.jsx`, `utils/ventasCalculos.js`)

**Qué ve y qué tiene que hacer**
- Producto (buscador), cantidad, precio fijo y subtotal.
- Fecha, método de pago y descuento.
- Un resumen con total y ganancia, y el botón "Registrar venta - $X" con confirmación.

Es la pantalla más clara de las que se usan para empezar.

**Dónde se traba**
- **Confirmado en la prueba: la cantidad arranca en 0** y el botón queda deshabilitado ("Registrar venta - $0") hasta escribirla. No hay ningún mensaje que lo explique.
- **Sin productos no hay guía.** El buscador dice "No se encontraron productos" y nada más.
- **Hay que tocar sí o sí la sugerencia.** El precio se completa solo si el texto coincide exacto, mayúsculas incluidas (`:368`).
- **La cantidad es solo entera** (`parseInt`), así que no se puede vender media docena como 0,5.

**Bugs**
- **Confirmado, el más grave del recorrido: Ventas no mira la unidad del insumo.**
  - `convertirCantidadAUnidadInsumo` divide gramos y ml por 1000 dando por hecho que el insumo está en kg o litros (`ventasCalculos.js:6-9`).
  - Productos sí mira la unidad del insumo (`Productos.jsx:1250-1265`).
  - Con insumos cargados en "Gramos" o "Mililitros", el costo grabado en la venta difiere ×1000 del que se ve en la receta, y la ganancia queda inflada.
  - Afecta Resumen e Historial, y no se corrige solo porque la venta guarda una foto del costo.
- **Confirmado:** en la primera venta, el mensaje de éxito dice "Método: undefined" si no eligió método (`:269`, `:457`). Después de limpiar, el formulario queda en "Efectivo" sin que lo elija (`:334`).
- Hay textos con tuteo: "Agrega al menos un producto", "¿Deseas registrar…?".

### Los 10 cambios que más ayudarían a ver el costo de la primera receta

Ordenados por impacto, de mayor a menor.

| # | Cambio | Esfuerzo |
|---|---|---|
| 1 | **Precargar categorías al crear el negocio.** Usar las `defaultCategories` de `businessTypes.js` para productos y 3-4 genéricas para insumos (Harinas, Lácteos, Secos, Envases). Para negocios existentes, aplicar lo mismo si la lista está vacía. Saca dos pantallas de bloqueo antes de poder cargar algo. | Chico |
| 2 | **Ingredientes en gramos o ml por defecto** cuando el insumo está en kg o litros (`Productos.jsx:1318`). El cálculo ya soporta la conversión. | Chico |
| 3 | **Que el precio del insumo diga por qué cantidad.** Poner la unidad antes del precio, cambiar el label a "Precio por kg / por gramo / por unidad" y agregar una ayuda corta: "Si compraste 500 g a $3.000, poné $6.000 por kg". | Chico (solo texto y orden) |
| 4 | **Buscar el insumo sin importar mayúsculas y avisar si no existe.** Usar `normalizeText` en el cálculo de costo (Productos y `ventasCalculos.js`) y marcar en rojo el ingrediente que no está en Insumos, en vez de guardarlo a $0 en silencio. | Chico |
| 5 | **Unificar el cálculo de costo entre Productos y Ventas** en una sola función que mire la unidad del insumo. Hay que revisar si conviene recalcular ventas viejas. Es un cambio en `ventasCalculos.js` y CLAUDE.md pide revisarlo antes. | Chico (más la revisión) |
| 6 | **Poder ver el costo sin poner precio de venta.** Pasar el precio después de los ingredientes, hacerlo opcional para guardar y mostrar el costo grande apenas hay un ingrediente. | Mediano |
| 7 | **"Primeros pasos" en Inicio y en la Bienvenida.** Una tarjeta "1 Cargá un insumo → 2 Armá una receta → 3 Registrá una venta" con tildes que salen de los hitos de la Parte 1. En la Bienvenida, cambiar "Tus datos de acceso" y "30 días gratis" por un botón "Cargar mi primer insumo". | Chico a mediano |
| 8 | **Inputs de 16 px en celular y teclado decimal** (`text-base sm:text-sm` e `inputMode="decimal"`, como ya hace `Cotizaciones.jsx`) en Insumos, Productos, Registro y Login. | Chico |
| 9 | **Menos avisos que bloquean.** Cambiar "¡Insumo creado!", "¡Categoría creada!" y "¡Creado!" por un aviso que se va solo. Dejar corregir el precio de un insumo que tiene un solo registro. | Chico |
| 10 | **Que el celular no corte la sesión ni la pantalla.** El cierre por inactividad tiene que escuchar `touchstart` y `scroll`; la Bienvenida y el Login tienen que poder scrollear; sacar la espera fija de 3 s del splash. En el mismo pase, sacar "30 días", "$10.000" y "falta de pago" de los textos. | Chico |

---

## B. Funcionalidades por módulo

### Inicio (`Home.jsx`)
- **Qué hace:** te saluda y te muestra accesos a las secciones. No muestra ningún dato tuyo.
- **Facilidad de uso:** muy fácil, pero no orienta: no hay orden sugerido ni números.
- **Qué sobra:** repite el menú lateral, y el reloj es decorativo.
- **Qué está a medio hacer:** falta la tarjeta de Historial de Ventas, que sí está en el menú.
- **Qué confunde:** el mismo módulo se llama "Resumen" en Inicio, "Resumen Semanal" en el menú y "Resumen de Ventas" adentro.

### Insumos (`Insumos.jsx`)
- **Qué hace:** es tu lista de ingredientes con el precio por kg, litro o unidad. Guarda el historial de precios, y si renombrás un insumo se renombra en las recetas.
- **Facilidad de uso:** 7 campos, sin jerga. Lo difícil es el precio por unidad (ver A, paso 7).
- **Qué sobra:** el doble modal para actualizar el precio. En la vista tabla, el mismo cambio se hace sin advertencia, así que el comportamiento es distinto según la vista.
- **Qué está a medio hacer:** las sugerencias de nombre se calculan y nunca se muestran.
- **Qué confunde:**
  - La regla del "precio más alto": si baja el precio o te equivocaste, el costo no baja.
  - Cambiar la unidad no convierte el precio.
  - Los precios se redondean a pesos enteros.

### Productos (`Productos.jsx`)
- **Qué hace:** armás la receta con tus insumos y te dice cuánto te cuesta, cuánto ganás y qué porcentaje es ganancia. Exporta la receta en PDF con QR.
- **Facilidad de uso:** el flujo por porciones está bien explicado ("Si la receta hace 20 galletas, poné 20"). Usa "Margen" y "Margen promedio" sin explicar; sería más claro "De cada $100 que cobrás, te quedan $X".
- **Qué sobra (código muerto):** el modo edición del formulario principal no se activa nunca (`setModoEdicion(true)` no existe), así que su `PriceUpdateWarningModal` tampoco.
- **Qué está a medio hacer:** el modal de edición no valida nombres repetidos, y Ventas busca los productos por nombre. Si escribís 0 porciones, se toma 1 sin avisar.
- **Qué confunde:**
  - El precio de venta es obligatorio antes de saber el costo.
  - Los ingredientes arrancan en kilos.
  - El "+" es Duplicar.

### Cotizaciones (`Cotizaciones.jsx`, `components/cotizaciones/`)
- **Qué hace:** armás un presupuesto para un pedido a medida, lo mandás en PDF y, cuando se concreta, lo convertís en venta con un clic (o lo revertís).
- **Facilidad de uso:** es la pantalla más cargada.
  - El teléfono del cliente es obligatorio.
  - El modal del PDF tiene 4 diseños, colores, tipografía, márgenes y espaciado: es demasiado para este público.
- **Qué sobra:** estados sin uso (`metodoPrecio`, `factorMarkup`) y una rama para editar ventas de cotizaciones ya convertidas, que nunca se alcanza.
- **Qué está a medio hacer:**
  - La venta convertida no graba `vendedorUid`, `vendedorRole` ni `businessId`, que Ventas sí graba.
  - Los métodos de pago no coinciden con los de Ventas (débito y crédito separados contra "tarjeta").
- **Qué confunde:**
  - **"Margen de ganancia (%)" en productos personalizados es en realidad un recargo sobre el costo** (`costo × (1 + %)`, `:764`). Con el 75% por defecto, el margen real es 42,9%, y la pantalla muestra los dos números.
  - Estados contradictorios: la convertida se graba como "entregado", el selector dice "Confirmado", y se puede poner "Entregado" a mano sin generar venta.
  - El mensaje "eliminá la venta desde el Historial" apunta a un botón que no existe para ventas de cotización. El único camino real es "Revertir".
- **Bugs (confirmados):**
  - **La venta convertida usa el costo guardado en el producto, no el precio actual de los insumos** (`:1711`). Una venta por cotización y una directa del mismo producto pueden dar ganancias distintas.
  - **Generar el PDF dos veces aplica el descuento dos veces** (`ModalCotizacionPro.jsx:178`, `:317`).
  - **Editar una cotización con descuento lo pierde** (`:2011`).
  - **Posible:** un doble clic en "convertir" puede generar dos ventas, porque la conversión no es atómica.

### Ventas (`Ventas.jsx`, `utils/ventasCalculos.js`)
- **Qué hace:** registrás lo que vendiste en el mostrador: elegís el producto y la cantidad, y te muestra el total y lo que ganaste.
- **Facilidad de uso:** la más clara de todas, con pocos campos y lenguaje simple.
- **Qué sobra:** nada importante.
- **Qué está a medio hacer:**
  - No hay lista de ventas en la misma pantalla.
  - No se puede cambiar el precio de un ítem.
  - La cantidad es solo entera.
  - **No hay edición de ventas en ningún lado, solo borrado** (CLAUDE.md dice que se pueden editar). `Resumen.jsx` tiene un `iniciarEdicion` que nadie llama.
- **Qué confunde:**
  - La cantidad arranca en 0 con el botón deshabilitado.
  - El método de pago arranca vacío y después queda en "Efectivo".
  - Las ventas sin método aparecen como "Efectivo" en Resumen y en el PDF.
- **Bug clave:** las unidades en g/ml (ver A, paso 9). También, el costo total puede incluir ítems que después se descartan por precio $0.

### Costos Fijos (`Costosfijos.jsx`, `CostosFijosBase.jsx`)
- **Qué hace:** cargás los gastos de todos los meses (alquiler, luz, sueldos, el desgaste de tus equipos) con calculadoras guiadas. Ese total se descuenta de la ganancia en Resumen e Historial.
- **Facilidad de uso:** las calculadoras guiadas son lo mejor pensado de la app para alguien sin formación ("¿Qué es? / Ejemplo / ¿Por qué importa?", el caso "desde mi casa"). "Amortización" debería decir "Desgaste de equipos".
- **Qué sobra:**
  - Campos `luz_modo`, `gas_modo`, `agua_modo` e `internet_modo` sin uso.
  - `useTotalCostosFijos` y el re-export del prorrateo, que no importa nadie.
- **Qué está a medio hacer:** el buscador (`costosFiltrados = costos; // sin filtro por ahora`).
- **Qué confunde:**
  - Dos formas de borrar, más un cartel fijo que explica la diferencia.
  - La vista tarjetas arranca con todo plegado.
- **Bugs (confirmados):**
  - **Editar un costo "finalizado" lo reactiva sin avisar,** porque la fecha de fin se pierde al editar (`Costosfijos.jsx:181`, `:195`).
  - **Editar el monto cambia todos los meses anteriores:** no hay versiones. La forma correcta (finalizar y crear uno nuevo) no se explica.
  - **Amortización:** el costo de todos los equipos se cobra hasta que termina el más longevo. Sumar un equipo nuevo cambia también los meses pasados.
  - **Latente:** `VistaTarjetas` hace `return` antes de un `useMemo` (`CostosFijosBase.jsx:989-999`). Hoy no rompe, pero rompería si se termina el buscador.

**Prorrateo duplicado:**
- Hoy las tres copias (`CostosFijosBase.jsx:290`, `Resumen.jsx:167`, `HistorialVentas.jsx:44`) dan el mismo número.
- La copia "oficial" de `CostosFijosBase` no la usa ninguna pantalla.
- Conviene que Resumen e Historial la importen y borrar las otras dos.

### Resumen (`Resumen.jsx`)
- **Qué hace:** te muestra cómo va la semana, de lunes a hoy: cuánto vendiste, cuánto te costó, la parte de los costos fijos y cuánto te quedó. Incluye un gráfico por día y las últimas ventas.
- **Facilidad de uso:** usa "ganancia bruta / neta" y "margen bruto / neto". Es jerga contable pura. Más claro: "Lo que te quedó después de pagar ingredientes" y "lo que te quedó después de pagar todo".
- **Qué sobra:** `iniciarEdicion` sin uso, imports y hooks duplicados.
- **Qué está a medio hacer:** `ticketPromedio` se calcula pero no se muestra.
- **Qué confunde:**
  - El gráfico dice "Lunes - Domingo" pero los números son "lunes a hoy".
  - Las ventas de cotización muestran "Desc. −$0".

### Historial de Ventas (`HistorialVentas.jsx`)
- **Qué hace:** te muestra lo vendido en cualquier período (semana, mes, año o fechas a elección): cuánto entró, cuánto ganaste, con gráficos y un PDF para compartir.
- **Facilidad de uso:** es el módulo más pesado (2.500 líneas). Tiene dos calendarios distintos y opciones de color y nombre del PDF. La pestaña "Productos" en realidad quiere decir "ventas directas".
- **Qué sobra:** `modoFlexibilidad` ("± N días") nunca toma otro valor que "exactas", y hay estados sin efecto.
- **Bugs (confirmados):**
  - **Si filtrás por "Productos" o "Cotizaciones", igual se restan todos los costos fijos del período,** así que la ganancia neta de esa pestaña sale engañosamente baja.
  - **El PDF no cierra con la pantalla:** las filas no restan descuentos, y la "Ganancia total" del PDF no resta costos fijos.
  - **Los PDFs se pisan entre sí:** siempre se sube con el mismo nombre por defecto, así que un QR viejo pasa a mostrar el reporte nuevo. Lo mismo pasa con las cotizaciones.
  - Borrar está disponible solo para ventas directas.

### Configuración (`Configuracion.jsx`)
- **Qué hace:** cambiás tu nombre y tu foto, el teléfono e Instagram que salen en los PDF, el logo y la contraseña.
- **Facilidad de uso:** simple. Pero **el nombre del negocio y el rubro no se pueden cambiar**, así que si te equivocaste al registrarte no hay forma de corregirlo.
- **Qué sobra:**
  - Una pestaña "Mis Negocios" que no se puede abrir.
  - Rubros viejos (food truck, bar).
  - Íconos de logo de otros rubros.
  - `phone` y `bio` del perfil sin campo en pantalla.
- **Bugs (confirmados):**
  - El botón "Eliminar" foto también envía el formulario del perfil (`:538`).
  - El texto dice "máx. 5MB", pero el código rechaza más de 2MB.
  - Varias acciones recargan toda la página.
  - Al cambiar el logo, el archivo se sube antes de tocar Guardar.

---

## C. Panel admin para la nueva etapa

### Diagnóstico

Casi todo el panel está pensado para **cobrar**: prueba de 30 días, vencimientos, $10.000/mes, pagos, cliente "especial" y pausar "por falta de pago". Como cada alta nace con `subscription.status: 'trial'`, **a los 30 días todos los usuarios de validación aparecen como "Vencidos" o con "pago pendiente"**, y Cobros muestra una deuda que no existe.

| Sección | Hoy | Para validación |
|---|---|---|
| **Dashboard**: "Total clientes" y "+N este mes" | Conteo de altas | **Sirve** |
| **Dashboard**: "Total pagado" y "En prueba" | Suma de pagos y negocios en prueba | **No sirve.** Reemplazar por hitos, activos en 7 días y avance hacia los 50 |
| **Dashboard**: "Calendario de cobros" | Cuenta los fines de prueba como "pagos urgentes" | **No sirve** |
| **Dashboard**: "Clientes por tipo" | Conteo por rubro con desglose por estado de pago | **Sirve con cambios:** cambiar el desglose de pago por "activados" por rubro. Ojo: los rubros viejos no se cuentan y el % no suma 100 |
| **Dashboard**: "Actividad reciente" | Altas y pagos del mes | **Sirve con cambios:** sacar los pagos y sumar "X registró su primera venta" a partir de los hitos |
| **Dashboard**: "Crear cliente" | Crea la cuenta desde el admin | **Casi no sirve.** **Desloguea al admin** (`createUserWithEmailAndPassword`), no deshace nada si falla a mitad, crea la suscripción de prueba y no graba origen. Para alguien sin código alcanza con darle un código suelto |
| **Cobros** (`AdminCobros.jsx`) | Vencimientos, recordatorio por WhatsApp y registrar pago | **No sirve.** Además, el WhatsApp va **sin número** (`wa.me/?text=`) y "registrar pago" despausa el negocio |
| **Clientes**: lista, búsqueda, rubro, "última sesión" | Ficha de cada negocio | **Sirve con cambios:** sacar los filtros y columnas de pago, agregar origen y hitos. "Última sesión" usa la fecha de alta si nunca entró, así que no se distingue "nunca volvió" |
| **Clientes**: WhatsApp | Mensaje de cobranza | **Sirve con cambios:** mensaje de acompañamiento según el hito que falta. Además, el número va sin `549`, así que el link no abre el chat |
| **Clientes**: detalle, "Uso de la app" | Conteo en vivo de insumos, productos, ventas, etc. | **Lo más valioso que tiene hoy el panel.** Ojo: lee las subcolecciones enteras solo para contar |
| **Clientes**: detalle, pestaña "Pagos" y "Especial" | Historial de pagos y "nunca vence" | **No sirve** |
| **Clientes**: pausar / reactivar | Bloquea la entrada | **Sirve con cambios:** el texto dice "falta de pago". La pausa recién aplica en el próximo ingreso y las reglas no la respaldan |
| **Clientes**: eliminar | Borra el negocio, las relaciones y `users` | **Sirve para limpiar pruebas, con cuidado.** No borra las subcolecciones ni la cuenta de Auth (aunque el modal dice "todos sus datos"), y **libera el código para que otra persona lo use**, lo que mezcla el origen |
| **Códigos**: emisores y códigos sueltos | Generar, exportar a CSV y ver registrados | **Sirve tal cual: es la base del "origen".** Falta: conversión por emisor (usados / generados), activación por emisor y una nota por lote para los sueltos. Borrar un emisor deja a sus registrados fuera de todas las listas |

**Lo que falta para la etapa:**
- **Ver actividad:** ya está en `/admin/metricas` (Parte 1).
- **Contactar por WhatsApp desde la fila:** con el número bien armado y un mensaje según el hito pendiente.
- **Origen:** la pregunta "¿Cómo nos conociste?" no existe. Hoy el origen sale del emisor del código.
- **Conversión por emisor o feria.**
- **Que borrar un negocio no libere su código.**

### Cómo lo reorganizaría

1. **`/admin` pasa a ser Métricas de validación.** Es lo primero que ves: totales del embudo arriba y la tabla por negocio abajo.
2. **Clientes queda como ficha de contacto y soporte.** Se sacan Estado, Próximo pago, la pestaña Pagos y "Especial". Se agregan origen, hitos y WhatsApp de acompañamiento.
3. **Códigos queda como está,** más la conversión y activación por emisor.
4. **Cobros se esconde.** Se saca la tarjeta y la ruta, pero el código se guarda para cuando se cobre.
5. **"Crear cliente" se saca del Dashboard.** Si hace falta, se le da un código suelto a la persona.
6. **Fuera del panel, pero ligado a esto:** dejar de crear `subscription` en `Register.jsx` y cambiar "falta de pago" por un texto neutro.

### Boceto

```
┌───────────────────────────────────────────────────────────────┐
│ Mi Gestión · Admin                                     [Salir]│
│ [Actividad]  [Clientes]  [Códigos]                            │
├───────────────────────────────────────────────────────────────┤
│ Meta: 50 negocios reales     ████████░░░░░░░░░░  18 / 50      │
│                                                               │
│ Crearon   Cargaron   Armaron   Registraron   Volvieron        │
│ cuenta    insumo     receta    una venta     (2+ días)        │
│   18        14         9          5             7             │
│  100%       78%       50%        28%           39%            │
│                                                               │
│ Activos últimos 7 días: 6      Sin actividad hace +7 días: 9  │
├───────────────────────────────────────────────────────────────┤
│ Filtro: [Todos ▾] [Rubro ▾] [Origen ▾]   □ Ocultar TEST       │
│                                                               │
│ Negocio        Rubro   Origen      Alta   Ins Rec Vta  Días  │
│ Tortas de Ana  Past.   Feria Pal.  02/10   ✓   ✓   ·    3  💬│
│ Pan del Barrio Panad.  Instagram   05/10   ✓   ·   ·    1  💬│
│ ...                                                           │
│ (💬 = WhatsApp con mensaje según lo que le falta:             │
│  "Vi que cargaste insumos, ¿te ayudo a armar la receta?")     │
├───────────────────────────────────────────────────────────────┤
│ Últimos hitos                                                 │
│ · hoy    Tortas de Ana armó su primera receta                 │
│ · ayer   Pan del Barrio se registró (código FER-XXXX)         │
└───────────────────────────────────────────────────────────────┘
```

En el menú, **Actividad** es la pantalla de entrada. **Clientes** es la ficha individual: datos, uso, WhatsApp, pausar y eliminar. **Códigos** queda como hoy, más la conversión por emisor.
