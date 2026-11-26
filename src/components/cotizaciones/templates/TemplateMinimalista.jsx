// TemplateMinimalista.jsx - Template minimalista, limpio y espaciado
import React from 'react';
import { Phone, Instagram } from 'lucide-react';

export default function TemplateMinimalista({ data, isPreview }) {
    const {
        cotizacion,
        currentBusiness,
        config,
        subtotal,
        descuento,
        total,
        fechaGeneracion
    } = data;

    const fontClass = config.font === 'times' ? 'font-serif' : config.font === 'courier' ? 'font-mono' : 'font-sans';

    return (
        <div className={`w-full ${fontClass} bg-white`} style={{ minHeight: isPreview ? '1100px' : 'auto' }}>
            {/* Header minimalista */}
            <div className="p-12 pb-8">
                <div className="flex items-start justify-between mb-12">
                    {/* Logo pequeño y nombre */}
                    <div className="flex items-center gap-4">
                        {config.mostrarLogo && currentBusiness?.logoUrl && (
                            <img
                                src={currentBusiness.logoUrl}
                                alt="Logo"
                                className="w-16 h-16 object-contain opacity-80"
                            />
                        )}
                        <div>
                            <h1 className="text-2xl font-light text-gray-900 tracking-wide">
                                {currentBusiness?.name || 'MI NEGOCIO'}
                            </h1>
                        </div>
                    </div>

                    {/* Número y fecha minimalistas */}
                    <div className="text-right text-sm text-gray-500 space-y-1">

                        {config.mostrarFechaGeneracion && (
                            <p>{fechaGeneracion}</p>
                        )}
                    </div>
                </div>

                {/* COTIZACIÓN - título minimalista */}
                <div className="mb-12">
                    <h2
                        className="text-5xl font-extralight tracking-wider"
                        style={{ color: config.colorPrimary }}
                    >
                        Cotización
                    </h2>
                </div>

                {/* Cliente - grid minimalista */}
                <div className="grid grid-cols-2 gap-x-8 gap-y-4 mb-12 text-sm">
                    <div className="min-w-0">
                        <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Cliente</p>
                        <p className="text-gray-900 font-medium break-words">{cotizacion.cliente.nombre}</p>
                    </div>
                    <div>
                        <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Fecha de Entrega</p>
                        {/* Formatear fecha de entrega a dd/mm/yyyy */}
                        {(() => {
                            const fecha = cotizacion.fechaEntrega;
                            if (fecha && fecha.includes('-')) {
                                const [yyyy, mm, dd] = fecha.split('-');
                                return <p className="text-gray-900 font-medium">{`${dd}/${mm}/${yyyy}`}</p>;
                            }
                            return <p className="text-gray-900 font-medium">{fecha}</p>;
                        })()}
                    </div>
                </div>

                {/* Tabla minimalista sin bordes */}
                <div className="mb-12">
                    <p className="text-gray-400 text-xs uppercase tracking-wider mb-6">Detalle</p>

                    {/* Header invisible pero con espacio */}
                    <div className="grid grid-cols-12 gap-4 pb-3 border-b border-gray-200 text-xs text-gray-400 uppercase tracking-wider">
                        <div className="col-span-6">Producto</div>
                        <div className="col-span-2 text-center">Cantidad</div>
                        <div className="col-span-2 text-right">Precio</div>
                        <div className="col-span-2 text-right">Total</div>
                    </div>

                    {/* Productos - diseño super limpio */}
                    <div className="space-y-0">
                        {cotizacion.productosCatalogo?.map((p, i) => (
                            <div
                                key={i}
                                className="grid grid-cols-12 gap-4 py-4 border-b border-gray-100 text-sm hover:bg-gray-50 transition-colors"
                            >
                                <div className="col-span-6 text-gray-900 break-words">{p.nombre}</div>
                                <div className="col-span-2 text-center text-gray-600">{p.cantidad}</div>
                                <div className="col-span-2 text-right text-gray-600">
                                    ${p.precioUnitario != null ? Math.round(p.precioUnitario).toLocaleString('es-AR') : '0'}
                                </div>
                                <div className="col-span-2 text-right font-medium text-gray-900">
                                    ${p.subtotal != null ? Math.round(p.subtotal).toLocaleString('es-AR') : '0'}
                                </div>
                            </div>
                        ))}

                        {cotizacion.productosPersonalizados?.map((p, i) => (
                            <div
                                key={i}
                                className="grid grid-cols-12 gap-4 py-4 border-b border-gray-100 text-sm hover:bg-gray-50 transition-colors"
                            >
                                <div className="col-span-6">
                                    <p className="text-gray-900 break-words">{p.nombre}</p>
                                    {p.descripcion && (
                                        <p className="text-xs text-gray-400 mt-1">{p.descripcion}</p>
                                    )}
                                </div>
                                <div className="col-span-2 text-center text-gray-600">{p.cantidad}</div>
                                <div className="col-span-2 text-right text-gray-600">
                                    ${p.precio != null ? Math.round(p.precio).toLocaleString('es-AR') : '0'}
                                </div>
                                <div className="col-span-2 text-right font-medium text-gray-900">
                                    ${Math.round((p.precio || 0) * p.cantidad).toLocaleString('es-AR')}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Totales ultra-minimalistas */}
                <div className="flex justify-end mb-12">
                    <div className="w-80 space-y-3 text-sm">
                        {config.mostrarDescuento && descuento > 0 && (
                            <div className="flex justify-between items-center py-2">
                                <span className="text-gray-500">Descuento</span>
                                <span className="text-red-600">-${Math.round(descuento).toLocaleString('es-AR')}</span>
                            </div>
                        )}

                        <div className="h-px bg-gray-200" />

                        <div className="flex justify-between items-center py-3">
                            <span className="text-lg font-light text-gray-900">Total</span>
                            <span
                                className="text-3xl font-light"
                                style={{ color: config.colorPrimary }}
                            >
                                ${Math.round(total).toLocaleString('es-AR')}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Observaciones */}
                {config.observaciones && (
                    <div className="mb-8">
                        <p className="text-gray-400 text-xs uppercase tracking-wider mb-3">Notas</p>
                        <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line max-w-2xl">
                            {config.observaciones}
                        </p>
                    </div>
                )}
            </div>

            {/* Footer compacto horizontal */}
            <div className="border-t-2 py-5" style={{ borderColor: config.colorPrimary }}>
                <div className="px-8">
                    <p className="text-xs text-gray-600 text-center mb-3">Quedamos a su disposición</p>
                    <div className="flex items-center justify-center gap-4 text-sm text-gray-700">
                        <span className="font-semibold">{currentBusiness?.name || 'MI NEGOCIO'}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                            <Phone className="h-4 w-4" />
                            {currentBusiness?.phone || '+54 11 XXXX-XXXX'}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                            <Instagram className="h-4 w-4" />
                            @{currentBusiness?.instagram || 'minegocio'}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}

// Función para generar PDF
TemplateMinimalista.generatePDF = async (doc, data) => {
    const { cotizacion, currentBusiness, config, subtotal, descuento, total, fechaGeneracion } = data;

    const hexToRgb = (hex) => {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? [
            parseInt(result[1], 16),
            parseInt(result[2], 16),
            parseInt(result[3], 16)
        ] : [59, 130, 246];
    };

    const primaryRGB = hexToRgb(config.colorPrimary);

    doc.setFont(config.font || 'helvetica');

    let y = 30;

    // Logo pequeño
    if (config.mostrarLogo && currentBusiness?.logoUrl) {
        try {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            await new Promise((resolve, reject) => {
                const timeout = setTimeout(() => reject(new Error('Timeout')), 3000);
                img.onload = () => {
                    clearTimeout(timeout);
                    try {
                        doc.addImage(img, 'PNG', 15, y, 20, 20);
                        resolve();
                    } catch (e) {
                        reject(e);
                    }
                };
                img.onerror = () => {
                    clearTimeout(timeout);
                    reject();
                };
                img.src = currentBusiness.logoUrl;
            });
        } catch (e) {
            // Logo no disponible
        }
    }

    // Nombre del negocio (ligero)
    doc.setFontSize(16);
    doc.setFont(config.font || 'helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    const xNombre = config.mostrarLogo && currentBusiness?.logoUrl ? 40 : 15;
    doc.text(currentBusiness?.name || 'MI NEGOCIO', xNombre, y + 12);

    // Número y fecha (derecha, pequeño)
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);

    if (config.mostrarFechaGeneracion) {
        doc.text(fechaGeneracion, 195, y + 5, { align: 'right' });
    }

    y = 65;

    // Título "Cotización"
    doc.setFontSize(32);
    doc.setFont(config.font || 'helvetica', 'normal');
    doc.setTextColor(...primaryRGB);
    doc.text('Cotización', 15, y);

    // Línea delgada
    doc.setDrawColor(...primaryRGB);
    doc.setLineWidth(0.5);
    doc.line(15, y + 3, 45, y + 3);

    y += 18;

    // Cliente - grid minimalista
    doc.setFontSize(7);
    doc.setTextColor(150, 150, 150);
    doc.text('CLIENTE', 15, y);
    doc.text('FECHA DE ENTREGA', 100, y);

    y += 5;
    doc.setFontSize(10);
    doc.setTextColor(40, 40, 40);
    doc.setFont(config.font || 'helvetica', 'bold');
    // Formatear fecha de entrega a dd/mm/yyyy
    const formatFecha = (fecha) => {
        if (!fecha) return '';
        if (fecha.includes('-')) {
            const [yyyy, mm, dd] = fecha.split('-');
            return `${dd}/${mm}/${yyyy}`;
        }
        return fecha;
    };
    doc.text(cotizacion.cliente.nombre, 15, y);
    doc.text(formatFecha(cotizacion.fechaEntrega), 100, y);

    y += 8;

    y += 10;

    // Tabla minimalista
    doc.setFontSize(7);
    doc.setTextColor(150, 150, 150);
    doc.text('DETALLE', 15, y);

    y += 8;

    // Header tabla (sin fondo)
    doc.setFontSize(8);
    doc.setFont(config.font || 'helvetica', 'normal');
    doc.text('PRODUCTO', 15, y);
    doc.text('CANT.', 120, y, { align: 'center' });
    doc.text('PRECIO', 155, y, { align: 'right' });
    doc.text('TOTAL', 190, y, { align: 'right' });

    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.3);
    doc.line(15, y + 2, 195, y + 2);

    y += 8;

    // Productos
    doc.setFontSize(9);
    doc.setTextColor(40, 40, 40);

    const productos = [
        ...(cotizacion.productosCatalogo || []).map(p => ({
            nombre: p.nombre,
            cantidad: p.cantidad,
            precio: p.precioUnitario,
            subtotal: p.subtotal
        })),
        ...(cotizacion.productosPersonalizados || []).map(p => ({
            nombre: p.nombre,
            cantidad: p.cantidad,
            precio: p.precio,
            subtotal: (p.precio || 0) * p.cantidad
        }))
    ];

    productos.forEach((prod, index) => {
        doc.setFont(config.font || 'helvetica', 'normal');
        doc.text(prod.nombre, 15, y);
        doc.setTextColor(100, 100, 100);
        doc.text(String(prod.cantidad), 120, y, { align: 'center' });
        doc.text(`$${Math.round(prod.precio || 0).toLocaleString('es-AR')}`, 155, y, { align: 'right' });
        doc.setFont(config.font || 'helvetica', 'bold');
        doc.setTextColor(40, 40, 40);
        doc.text(`$${Math.round(prod.subtotal || 0).toLocaleString('es-AR')}`, 190, y, { align: 'right' });

        y += 7;
        doc.setDrawColor(240, 240, 240);
        doc.setLineWidth(0.2);
        doc.line(15, y - 1, 195, y - 1);
    });

    // Totales minimalistas
    y += 10;
    const totalsX = 125;

    if (config.mostrarDescuento && descuento > 0) {
        doc.setFontSize(9);
        doc.setTextColor(100, 100, 100);
        doc.setFont(config.font || 'helvetica', 'normal');
        doc.text('Descuento', totalsX, y);
        doc.setTextColor(220, 38, 38);
        doc.text(`-$${Math.round(descuento).toLocaleString('es-AR')}`, 190, y, { align: 'right' });
        y += 6;
    }

    y += 8;
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.3);
    doc.line(totalsX, y - 2, 195, y - 2);

    y += 5;
    doc.setFontSize(12);
    doc.setTextColor(40, 40, 40);
    doc.setFont(config.font || 'helvetica', 'normal');
    doc.text('Total', totalsX, y);
    doc.setFontSize(18);
    doc.setTextColor(...primaryRGB);
    doc.text(`$${Math.round(total).toLocaleString('es-AR')}`, 190, y, { align: 'right' });

    // Observaciones
    if (config.observaciones) {
        y += 15;
        doc.setFontSize(7);
        doc.setTextColor(150, 150, 150);
        doc.text('NOTAS', 15, y);

        y += 6;
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        doc.setFont(config.font || 'helvetica', 'normal');
        const splitText = doc.splitTextToSize(config.observaciones, 180);
        doc.text(splitText, 15, y);
    }

    // Footer minimalista
    doc.setDrawColor(240, 240, 240);
    doc.setLineWidth(0.2);
    doc.line(15, 275, 195, 275);
    doc.setFontSize(7);
    doc.setTextColor(180, 180, 180);
    doc.text('Gracias por su confianza', 105, 283, { align: 'center' });
};