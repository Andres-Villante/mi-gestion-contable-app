// TemplateModerno.jsx - Template moderno con gradientes y diseño dinámico
import React from 'react';
import { Calendar, Phone, Mail, MapPin, Package, Instagram } from 'lucide-react';

export default function TemplateModerno({ data, isPreview }) {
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
        <div className={`w-full ${fontClass}`} style={{ minHeight: isPreview ? '1100px' : 'auto' }}>
            {/* Header con gradiente dinámico */}
            <div
                className="relative overflow-hidden"
                style={{
                    background: `linear-gradient(135deg, ${config.colorPrimary} 0%, ${config.colorSecondary} 100%)`,
                    padding: '48px 40px'
                }}
            >
                {/* Decoración de fondo */}
                <div className="absolute top-0 right-0 w-64 h-64 opacity-10">
                    <div className="absolute top-0 right-0 w-32 h-32 rounded-full"
                        style={{ backgroundColor: config.colorAccent }} />
                    <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full"
                        style={{ backgroundColor: config.colorAccent }} />
                </div>

                <div className="relative z-10 flex items-start justify-between">
                    {/* Logo y nombre del negocio */}
                    <div className="flex items-center gap-4">
                        {config.mostrarLogo && currentBusiness?.logoUrl && (
                            <div className="w-20 h-20 bg-white rounded-xl shadow-lg p-2 flex items-center justify-center">
                                <img
                                    src={currentBusiness.logoUrl}
                                    alt="Logo"
                                    className="w-full h-full object-contain"
                                />
                            </div>
                        )}
                        <div>
                            <h1 className="text-4xl font-black text-white tracking-tight">
                                {currentBusiness?.name?.toUpperCase() || 'MI NEGOCIO'}
                            </h1>
                            <p className="text-white text-opacity-90 text-lg font-semibold tracking-wide mt-2">
                                COTIZACIÓN
                            </p>
                        </div>
                    </div>
                    {/* Info rápida */}
                    <div className="text-right">
                        {config.mostrarFechaGeneracion && (
                            <p className="text-white text-opacity-90 text-sm mt-2">
                                {fechaGeneracion}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* Contenido principal */}
            <div className="p-8">
                {/* Información del cliente - Cards modernos */}
                <div className="mb-8">
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Información del Cliente</h2>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-gradient-to-br from-gray-50 to-white p-4 rounded-xl border-2 border-gray-200 shadow-sm overflow-hidden">
                            <div className="flex items-center gap-3 mb-2">
                                <div
                                    className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                                    style={{ backgroundColor: `${config.colorPrimary}15` }}
                                >
                                    <Package size={20} style={{ color: config.colorPrimary }} />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-xs text-gray-500 font-medium">Cliente</p>
                                    <p className="text-lg font-bold text-gray-900 break-words">{cotizacion.cliente.nombre}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-gradient-to-br from-gray-50 to-white p-4 rounded-xl border-2 border-gray-200 shadow-sm">
                            <div className="flex items-center gap-3 mb-2">
                                <div
                                    className="w-10 h-10 rounded-lg flex items-center justify-center"
                                    style={{ backgroundColor: `${config.colorPrimary}15` }}
                                >
                                    <Calendar size={20} style={{ color: config.colorPrimary }} />
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Fecha de Entrega</p>
                                    {/* Formatear fecha de entrega a dd/mm/yyyy */}
                                    {(() => {
                                        const fecha = cotizacion.fechaEntrega;
                                        if (fecha && fecha.includes('-')) {
                                            const [yyyy, mm, dd] = fecha.split('-');
                                            return <p className="text-lg font-bold text-gray-900">{`${dd}/${mm}/${yyyy}`}</p>;
                                        }
                                        return <p className="text-lg font-bold text-gray-900">{fecha}</p>;
                                    })()}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tabla de productos moderna */}
                <div className="mb-8">
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Detalle de Productos</h2>

                    {/* Header de tabla */}
                    <div
                        className="grid grid-cols-12 gap-4 p-4 rounded-t-xl text-white font-bold text-sm"
                        style={{ background: `linear-gradient(135deg, ${config.colorPrimary} 0%, ${config.colorSecondary} 100%)` }}
                    >
                        <div className="col-span-5">PRODUCTO</div>
                        <div className="col-span-2 text-center">CANT.</div>
                        <div className="col-span-2 text-right">PRECIO UNIT.</div>
                        <div className="col-span-3 text-right">SUBTOTAL</div>
                    </div>

                    {/* Productos del catálogo */}
                    {cotizacion.productosCatalogo?.map((p, i) => (
                        <div
                            key={i}
                            className={`grid grid-cols-12 gap-4 p-4 border-b border-gray-200 ${i % 2 === 0 ? 'bg-gray-50' : 'bg-white'
                                }`}
                        >
                            <div className="col-span-5 font-semibold text-gray-900 break-words">{p.nombre}</div>
                            <div className="col-span-2 text-center text-gray-700">{p.cantidad}</div>
                            <div className="col-span-2 text-right text-gray-700">
                                ${p.precioUnitario != null ? Math.round(p.precioUnitario).toLocaleString('es-AR') : '0'}
                            </div>
                            <div
                                className="col-span-3 text-right font-bold"
                                style={{ color: config.colorPrimary }}
                            >
                                ${p.subtotal != null ? Math.round(p.subtotal).toLocaleString('es-AR') : '0'}
                            </div>
                        </div>
                    ))}

                    {/* Productos personalizados */}
                    {cotizacion.productosPersonalizados?.map((p, i) => (
                        <div
                            key={i}
                            className={`grid grid-cols-12 gap-4 p-4 border-b border-gray-200 ${(cotizacion.productosCatalogo?.length + i) % 2 === 0 ? 'bg-gray-50' : 'bg-white'
                                }`}
                        >
                            <div className="col-span-5">
                                <p className="font-semibold text-gray-900 break-words">{p.nombre}</p>
                                {p.descripcion && (
                                    <p className="text-xs text-gray-500 mt-1">{p.descripcion}</p>
                                )}
                            </div>
                            <div className="col-span-2 text-center text-gray-700">{p.cantidad}</div>
                            <div className="col-span-2 text-right text-gray-700">
                                ${p.precio != null ? Math.round(p.precio).toLocaleString('es-AR') : '0'}
                            </div>
                            <div
                                className="col-span-3 text-right font-bold"
                                style={{ color: config.colorPrimary }}
                            >
                                ${Math.round((p.precio || 0) * p.cantidad).toLocaleString('es-AR')}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Totales con diseño moderno */}
                <div className="flex justify-end mb-8">
                    <div className="w-full max-w-md">
                        <div className="bg-gradient-to-br from-gray-50 to-white rounded-xl border-2 border-gray-200 p-6 shadow-lg">
                            <div className="space-y-3">
                                {config.mostrarDescuento && descuento > 0 && (
                                    <div className="flex justify-between items-center">
                                        <span className="text-gray-600 font-medium">Descuento:</span>
                                        <span className="text-lg font-bold text-red-600">-${Math.round(descuento).toLocaleString('es-AR')}</span>
                                    </div>
                                )}

                                <div className="h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent" />

                                <div
                                    className="flex justify-between items-center p-4 rounded-lg"
                                    style={{ backgroundColor: `${config.colorPrimary}10` }}
                                >
                                    <span className="text-xl font-bold text-gray-900">TOTAL:</span>
                                    <span
                                        className="text-3xl font-black"
                                        style={{ color: config.colorPrimary }}
                                    >
                                        ${Math.round(total).toLocaleString('es-AR')}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Observaciones */}
                {config.observaciones && (
                    <div className="mb-8">
                        <div className="flex items-center gap-2 mb-3">
                            <div
                                className="w-1 h-6 rounded-full"
                                style={{ backgroundColor: config.colorPrimary }}
                            />
                            <h3 className="text-lg font-bold text-gray-900">Observaciones</h3>
                        </div>
                        <div className="bg-gray-50 rounded-xl p-4 border-l-4" style={{ borderColor: config.colorAccent }}>
                            <p className="text-gray-700 whitespace-pre-line">{config.observaciones}</p>
                        </div>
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

// Función para generar el PDF (será llamada desde el modal)
TemplateModerno.generatePDF = async (doc, data) => {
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
    const secondaryRGB = hexToRgb(config.colorSecondary);
    const accentRGB = hexToRgb(config.colorAccent);

    // Configurar fuente
    doc.setFont(config.font || 'helvetica');

    // Header con gradiente (simulado con rectángulos)
    doc.setFillColor(...primaryRGB);
    doc.rect(0, 0, 210, 55, 'F');

    // Logo
    if (config.mostrarLogo && currentBusiness?.logoUrl) {
        try {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            await new Promise((resolve, reject) => {
                const timeout = setTimeout(() => reject(new Error('Timeout')), 3000);
                img.onload = () => {
                    clearTimeout(timeout);
                    try {
                        doc.addImage(img, 'PNG', 15, 12, 30, 30);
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

    // Nombre del negocio
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(28);
    doc.setFont(config.font || 'helvetica', 'bold');
    const xNombre = config.mostrarLogo && currentBusiness?.logoUrl ? 50 : 15;
    doc.text(currentBusiness?.name?.toUpperCase() || 'MI NEGOCIO', xNombre, 25);

    // Línea decorativa
    doc.setFillColor(...accentRGB);
    doc.rect(xNombre, 30, 30, 2, 'F');

    // "COTIZACIÓN"
    doc.setFontSize(16);
    doc.setFont(config.font || 'helvetica', 'normal');
    doc.text('C O T I Z A C I Ó N', xNombre, 42);

    // Fecha
    if (config.mostrarFechaGeneracion) {
        doc.setFontSize(9);
        doc.text(fechaGeneracion, 195, 28, { align: 'right' });
    }

    let y = 70;

    // Información del cliente
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(14);
    doc.setFont(config.font || 'helvetica', 'bold');
    doc.text('INFORMACIÓN DEL CLIENTE', 15, y);

    y += 10;
    doc.setFontSize(11);
    doc.setFont(config.font || 'helvetica', 'normal');
    doc.text(`Cliente: ${cotizacion.cliente.nombre}`, 15, y);

    y += 7;
    // Formatear fecha de entrega a dd/mm/yyyy
    const formatFecha = (fecha) => {
        if (!fecha) return '';
        if (fecha.includes('-')) {
            const [yyyy, mm, dd] = fecha.split('-');
            return `${dd}/${mm}/${yyyy}`;
        }
        return fecha;
    };
    doc.text(`Fecha de Entrega: ${formatFecha(cotizacion.fechaEntrega)}`, 15, y);

    // Tabla de productos
    y += 15;
    doc.setFontSize(14);
    doc.setFont(config.font || 'helvetica', 'bold');
    doc.text('DETALLE DE PRODUCTOS', 15, y);

    y += 10;

    // Header de tabla con gradiente
    doc.setFillColor(...primaryRGB);
    doc.roundedRect(15, y, 180, 10, 2, 2, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont(config.font || 'helvetica', 'bold');
    doc.text('Producto', 20, y + 6);
    doc.text('Cant.', 130, y + 6, { align: 'center' });
    doc.text('Precio Unit.', 160, y + 6, { align: 'center' });
    doc.text('Subtotal', 190, y + 6, { align: 'right' });
    y += 12;

    // Productos
    doc.setTextColor(0, 0, 0);
    doc.setFont(config.font || 'helvetica', 'normal');
    doc.setFontSize(10);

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
        if (index % 2 === 0) {
            doc.setFillColor(249, 250, 251);
            doc.rect(15, y - 5, 180, 8, 'F');
        }

        doc.text(prod.nombre, 20, y);
        doc.text(String(prod.cantidad), 130, y, { align: 'center' });
        doc.text(`$${Math.round(prod.precio || 0).toLocaleString('es-AR')}`, 160, y, { align: 'center' });
        doc.text(`$${Math.round(prod.subtotal || 0).toLocaleString('es-AR')}`, 190, y, { align: 'right' });

        y += 8;
    });

    // Totales
    y += 8;
    doc.setFillColor(...primaryRGB);
    doc.roundedRect(115, y - 7, 80, 35, 3, 3, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    doc.setFont(config.font || 'helvetica', 'normal');

    doc.text('Subtotal:', 125, y);
    doc.text(`$${Math.round(subtotal).toLocaleString('es-AR')}`, 188, y, { align: 'right' });

    if (config.mostrarDescuento && descuento > 0) {
        y += 7;
        doc.text('Descuento:', 125, y);
        doc.text(`-$${Math.round(descuento).toLocaleString('es-AR')}`, 188, y, { align: 'right' });
    }

    y += 10;
    doc.setFontSize(14);
    doc.setFont(config.font || 'helvetica', 'bold');
    doc.text('TOTAL:', 125, y);
    doc.text(`$${Math.round(total).toLocaleString('es-AR')}`, 188, y, { align: 'right' });

    // Observaciones
    if (config.observaciones) {
        y += 20;
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(11);
        doc.setFont(config.font || 'helvetica', 'bold');
        doc.text('Observaciones:', 15, y);

        y += 7;
        doc.setFontSize(10);
        doc.setFont(config.font || 'helvetica', 'normal');
        const splitText = doc.splitTextToSize(config.observaciones, 180);
        doc.text(splitText, 15, y);
    }

    // Footer
    doc.setFontSize(9);
    doc.setTextColor(128, 128, 128);
    doc.text('Gracias por su confianza', 105, 285, { align: 'center' });
    if (config.mostrarInfoNegocio && currentBusiness?.name) {
        doc.text(currentBusiness.name, 105, 290, { align: 'center' });
    }
};
