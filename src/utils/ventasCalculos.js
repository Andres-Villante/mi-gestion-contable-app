// ventasCalculos.js
// Cálculos de costo/ganancia de una venta, usados por Ventas.jsx.

import { costoPorUnidadVendida } from './costos';

// Costo de UNA unidad vendible de un producto (con los insumos actuales).
// Para productos por porción, devuelve el costo POR PORCIÓN. Es la misma cuenta
// que usa Productos (utils/costos.js), que mira la unidad del insumo.
export const calcularCostoProducto = (productoData, insumos) => costoPorUnidadVendida(productoData, insumos);

// Arma el snapshot de cada item de venta (protección contra que el producto se
// borre del catálogo después, y registro del costo/ganancia/margen vigentes al
// momento de la venta). itemsValidos: array de { producto, cantidad, precio }.
export const construirItemsConSnapshot = (itemsValidos, productos, insumos) => {
    return itemsValidos.map(item => {
        const productoData = productos.find(p => p.nombre === item.producto);

        const costoVivo = productoData ? calcularCostoProducto(productoData, insumos) : 0;
        const precioVentaProducto = productoData ? parseFloat(productoData.precioVenta) || 0 : 0;
        const gananciaViva = precioVentaProducto - costoVivo;
        const margenVivo = precioVentaProducto > 0 ? (gananciaViva / precioVentaProducto) * 100 : 0;

        return {
            producto: item.producto,
            productoId: productoData?.id || null,
            cantidad: parseFloat(item.cantidad),
            precioUnitario: parseFloat(item.precio),
            subtotal: parseFloat(item.cantidad) * parseFloat(item.precio),
            productoSnapshot: productoData ? {
                nombre: productoData.nombre,
                categoria: productoData.categoria,
                precioVenta: productoData.precioVenta,
                costo: costoVivo,
                ganancia: gananciaViva,
                margen: margenVivo,
                ingredientes: productoData.ingredientes || []
            } : null,
            productoEliminado: !productoData
        };
    });
};

// Totales de la venta (subtotal, descuento, total, costo y ganancia) a partir
// del carrito. itemsVenta: array de { producto, cantidad, precio }.
export const calcularTotalesVenta = (itemsVenta, productos, insumos, descuento, tipoDescuento) => {
    const subtotal = itemsVenta.reduce((sum, item) => {
        if (!item.producto) return sum;
        const cantidad = parseFloat(item.cantidad) || 0;
        const precio = parseFloat(item.precio) || 0;
        return sum + (cantidad * precio);
    }, 0);

    let descuentoMonto;
    if (tipoDescuento === "porcentaje") {
        descuentoMonto = (subtotal * (parseFloat(descuento) || 0)) / 100;
    } else {
        descuentoMonto = parseFloat(descuento) || 0;
    }
    descuentoMonto = Math.min(descuentoMonto, subtotal);

    const total = subtotal - descuentoMonto;

    const costoTotal = itemsVenta.reduce((sum, item) => {
        const cantidad = parseFloat(item.cantidad) || 0;
        const productoData = productos.find(p => p.nombre === item.producto);
        if (productoData) {
            const costoUnitario = calcularCostoProducto(productoData, insumos);
            return sum + (cantidad * costoUnitario);
        }
        return sum;
    }, 0);

    const gananciaTotal = total - costoTotal;

    return { subtotal, descuentoMonto, total, costoTotal, gananciaTotal };
};
