// costos.js
// Costo de una receta con los precios actuales de los insumos. Es la única
// cuenta de costo de la app: la usan Productos (al armar y mostrar la receta)
// y Ventas (al grabar la venta), así las dos pantallas dan siempre lo mismo.
// (Cotizaciones tiene su propia cuenta y no pasa por acá.)

import { convertirCantidad, unidadesCompatibles } from './unidades';

// Para comparar nombres sin importar mayúsculas, tildes ni espacios de más
export const normalizarTexto = (texto) =>
    String(texto || "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

// El insumo de la lista que corresponde a un ingrediente de la receta
// ("harina 0000" encuentra "Harina 0000")
export const buscarInsumo = (insumos, nombre) => {
    const buscado = normalizarTexto(nombre);
    if (!buscado) return undefined;
    return insumos.find(i => normalizarTexto(i.name) === buscado);
};

// Qué le pasa a un ingrediente, para avisarlo en vez de calcularlo mal en silencio:
// - "falta": no hay ningún insumo con ese nombre (costaría $0)
// - "unidad": la unidad no se puede pasar a la del insumo (ej. gramos de un
//   insumo que se compra por unidad), así que el costo puede no ser el real
// - null: está bien
export const problemaIngrediente = (ing, insumos) => {
    if (!normalizarTexto(ing?.insumo)) return null;
    const insumo = buscarInsumo(insumos, ing.insumo);
    if (!insumo) return "falta";
    if (!unidadesCompatibles(ing.unidad, insumo.unit)) return "unidad";
    return null;
};

// Costo de un ingrediente: la cantidad de la receta se pasa a la unidad en la
// que está cargado el precio del insumo (ej. 500 g de un insumo por kg = 0,5 kg).
// Si las unidades no se pueden convertir entre sí (ej. gramos de un insumo por
// unidad), se toman 1 a 1.
export const costoIngrediente = (ing, insumos) => {
    const insumo = buscarInsumo(insumos, ing.insumo);
    const cantidad = parseFloat(ing.cantidad);
    if (!insumo || !(cantidad > 0)) return 0;
    const precio = parseFloat(insumo.cost) || 0;
    return precio * convertirCantidad(cantidad, ing.unidad, insumo.unit);
};

// Costo de la receta entera
export const costoReceta = (ingredientes, insumos) =>
    (ingredientes || []).reduce((total, ing) => total + costoIngrediente(ing, insumos), 0);

// Costo de UNA unidad vendible: la receta entera, o por porción si el producto
// se vende por porción (receta / porciones que rinde)
export const costoPorUnidadVendida = (producto, insumos) => {
    const total = costoReceta(producto?.ingredientes, insumos);
    if (producto?.tipoVenta === 'porcion') return total / (parseFloat(producto.porcionesRinde) || 1);
    return total;
};
