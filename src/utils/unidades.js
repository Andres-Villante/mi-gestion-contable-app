// unidades.js
// Unidades de los insumos (en qué se carga el precio) y de los ingredientes de
// las recetas. Los insumos guardan unit: "kg" | "grs" | "litro" | "ml" | "unidad"
// (hay datos viejos con "kilo", "g" o "l"); los ingredientes guardan
// unidad: "kilo" | "grs" | "litro" | "ml" | "unidad".

// Lleva cualquier forma de escribir la unidad a una sola: "kg", "g", "l", "ml" o "unidad"
export const normalizarUnidad = (unidad) => {
    const u = String(unidad || "").toLowerCase().trim();
    if (u === "kg" || u === "kilo" || u === "kilos") return "kg";
    if (u === "grs" || u === "g" || u === "gr" || u === "gramos") return "g";
    if (u === "litro" || u === "l" || u === "litros") return "l";
    if (u === "ml") return "ml";
    return "unidad";
};

// Cuántos gramos (o ml) tiene cada unidad. Peso y volumen se pasan entre sí
// con la regla de cocina 1 g ≈ 1 ml: hay recetas con "360 g de crema" de una
// crema cargada por litro, y así dan 0,36 litros (no 360 litros).
const BASE = {
    kg: { tipo: "peso", factor: 1000 },
    g: { tipo: "peso", factor: 1 },
    l: { tipo: "peso", factor: 1000 },
    ml: { tipo: "peso", factor: 1 },
    unidad: { tipo: "unidad", factor: 1 },
};

// true si se puede pasar de una unidad a la otra (kg ↔ g ↔ litro ↔ ml)
export const unidadesCompatibles = (a, b) => BASE[normalizarUnidad(a)].tipo === BASE[normalizarUnidad(b)].tipo;

// Pasa una cantidad de una unidad a otra (ej. 500 g → 0,5 kg; 360 g → 0,36 litros).
// Si no son compatibles (kg → unidad), la deja igual.
export const convertirCantidad = (cantidad, de, a) => {
    const origen = BASE[normalizarUnidad(de)];
    const destino = BASE[normalizarUnidad(a)];
    if (origen.tipo !== destino.tipo) return cantidad;
    return (cantidad * origen.factor) / destino.factor;
};

// Pasa un precio de una unidad a otra (ej. $1.200 por kg → $1,2 por gramo).
// Devuelve null si no se puede (kg → unidad).
export const convertirPrecio = (precio, de, a) => {
    const origen = BASE[normalizarUnidad(de)];
    const destino = BASE[normalizarUnidad(a)];
    if (origen.tipo !== destino.tipo) return null;
    return (precio * destino.factor) / origen.factor;
};

// Cómo se lee la unidad del precio: "kg", "gramo", "litro", "ml", "unidad"
const NOMBRE_PRECIO = { kg: "kg", g: "gramo", l: "litro", ml: "ml", unidad: "unidad" };
export const nombreUnidadPrecio = (unidad) => NOMBRE_PRECIO[normalizarUnidad(unidad)];

// Unidad con la que arranca un ingrediente en la receta: las recetas se
// escriben en gramos y ml, así que un insumo en kg arranca en gramos y uno en
// litros, en ml.
export const unidadRecetaPorDefecto = (unidadInsumo) => {
    const u = normalizarUnidad(unidadInsumo);
    if (u === "kg" || u === "g") return "grs";
    if (u === "l" || u === "ml") return "ml";
    return "unidad";
};
