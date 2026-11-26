// TemplateCreativo.jsx - Template moderno, limpio y profesional
import React from 'react';
import { Package, Calendar, User, FileText, Phone, Instagram } from 'lucide-react';

export default function TemplateCreativo({ data, isPreview }) {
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
        <div className={`w-full ${fontClass} bg-gray-50 relative overflow-hidden`} style={{ minHeight: isPreview ? '1100px' : 'auto' }}>
            {/* Background decorativo sutil */}
            <div className="absolute top-0 right-0 w-full h-64 opacity-[0.03] pointer-events-none">
                <div
                    className="absolute top-0 right-0 w-96 h-96 rounded-full blur-3xl"
                    style={{ backgroundColor: config.colorPrimary }}
                />
            </div>

            {/* Header moderno con diseño angular */}
            <div
                className="relative bg-white shadow-sm"
                style={{
                    borderBottom: `4px solid ${config.colorPrimary}`
                }}
            >
                <div className="px-10 py-8">
                    <div className="flex items-start justify-between">
                        {/* Logo y nombre con estilo limpio */}
                        <div className="flex items-center gap-5">
                            {config.mostrarLogo && currentBusiness?.logoUrl && (
                                <div className="relative">
                                    <img
                                        src={currentBusiness.logoUrl}
                                        alt="Logo"
                                        className="w-16 h-16 object-contain"
                                    />
                                </div>
                            )}
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">
                                    {currentBusiness?.name || 'MI NEGOCIO'}
                                </h1>
                            </div>
                        </div>

                        {/* Info de cotización */}
                        <div className="text-right">
                            <h2 
                                className="text-2xl font-bold mb-2"
                                style={{ color: config.colorPrimary }}
                            >
                                COTIZACIÓN
                            </h2>
                            {config.mostrarFechaGeneracion && (
                                <p className="text-sm text-gray-500">
                                    {fechaGeneracion}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Información del cliente en línea */}
                    <div className="grid grid-cols-3 gap-6 mt-8 pt-6 border-t border-gray-200">
                        <div className="flex items-center gap-3 min-w-0">
                            <div 
                                className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                                style={{ backgroundColor: `${config.colorPrimary}15` }}
                            >
                                <User className="h-5 w-5" style={{ color: config.colorPrimary }} />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs text-gray-500 uppercase tracking-wider">Cliente</p>
                                <p className="text-sm font-semibold text-gray-900 break-words">{cotizacion.cliente.nombre}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <div 
                                className="w-10 h-10 rounded-lg flex items-center justify-center"
                                style={{ backgroundColor: `${config.colorAccent}15` }}
                            >
                                <Calendar className="h-5 w-5" style={{ color: config.colorAccent }} />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 uppercase tracking-wider">Fecha de Entrega</p>
                                {/* Formatear fecha de entrega a dd/mm/yyyy */}
                                {(() => {
                                    const fecha = cotizacion.fechaEntrega;
                                    if (fecha && fecha.includes('-')) {
                                        const [yyyy, mm, dd] = fecha.split('-');
                                        return <p className="text-sm font-semibold text-gray-900">{`${dd}/${mm}/${yyyy}`}</p>;
                                    }
                                    return <p className="text-sm font-semibold text-gray-900">{fecha}</p>;
                                })()}
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <div 
                                className="w-10 h-10 rounded-lg flex items-center justify-center"
                                style={{ backgroundColor: `${config.colorSecondary}15` }}
                            >
                                <Package className="h-5 w-5" style={{ color: config.colorSecondary }} />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 uppercase tracking-wider">Productos</p>
                                <p className="text-sm font-semibold text-gray-900">
                                    {(cotizacion.productosCatalogo?.length || 0) + (cotizacion.productosPersonalizados?.length || 0)} items
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Contenido principal */}
            <div className="px-10 py-8">
                {/* Productos con diseño limpio */}
                <div className="mb-8">
                    <div className="flex items-center gap-3 mb-6">
                        <div
                            className="w-1 h-7 rounded-full"
                            style={{ backgroundColor: config.colorPrimary }}
                        />
                        <h2 className="text-xl font-bold text-gray-900">Detalle de Productos</h2>
                    </div>

                    <div className="space-y-3">
                        {/* Productos del catálogo */}
                        {cotizacion.productosCatalogo?.map((p, i) => (
                            <div
                                key={i}
                                className="bg-white rounded-lg shadow-sm hover:shadow-md transition-all p-5 border-l-4"
                                style={{ borderLeftColor: config.colorPrimary }}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex-1">
                                        <h3 className="text-base font-semibold text-gray-900 mb-3 break-words">{p.nombre}</h3>
                                        <div className="flex items-center gap-8 text-sm text-gray-600">
                                            <div>
                                                <span className="text-gray-500">Cantidad:</span>
                                                <span className="ml-2 font-medium text-gray-900">{p.cantidad}</span>
                                            </div>
                                            <div>
                                                <span className="text-gray-500">Precio Unitario:</span>
                                                <span className="ml-2 font-medium text-gray-900">${p.precioUnitario != null ? Math.round(p.precioUnitario).toLocaleString('es-AR') : '0'}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right ml-6">
                                        <p className="text-xs text-gray-500 mb-1">Subtotal</p>
                                        <p
                                            className="text-2xl font-bold"
                                            style={{ color: config.colorPrimary }}
                                        >
                                            ${p.subtotal != null ? Math.round(p.subtotal).toLocaleString('es-AR') : '0'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {/* Productos personalizados */}
                        {cotizacion.productosPersonalizados?.map((p, i) => (
                            <div
                                key={i}
                                className="bg-white rounded-lg shadow-sm hover:shadow-md transition-all p-5 border-l-4"
                                style={{ borderLeftColor: config.colorAccent }}
                            >
                                <div className="flex items-center gap-2 mb-2">
                                    <div
                                        className="px-2 py-0.5 rounded text-xs font-medium"
                                        style={{ backgroundColor: config.colorAccent + '22', color: config.colorAccent }}
                                    >
                                        Personalizado
                                    </div>
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="flex-1">
                                        <h3 className="text-base font-semibold text-gray-900 mb-1 break-words">{p.nombre}</h3>
                                        {p.descripcion && (
                                            <p className="text-sm text-gray-600 mb-3">{p.descripcion}</p>
                                        )}
                                        <div className="flex items-center gap-8 text-sm text-gray-600">
                                            <div>
                                                <span className="text-gray-500">Cantidad:</span>
                                                <span className="ml-2 font-medium text-gray-900">{p.cantidad}</span>
                                            </div>
                                            <div>
                                                <span className="text-gray-500">Precio Unitario:</span>
                                                <span className="ml-2 font-medium text-gray-900">${p.precio != null ? Math.round(p.precio).toLocaleString('es-AR') : '0'}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right ml-6">
                                        <p className="text-xs text-gray-500 mb-1">Subtotal</p>
                                        <p className="text-2xl font-bold" style={{ color: config.colorAccent }}>
                                            ${Math.round((p.precio || 0) * p.cantidad).toLocaleString('es-AR')}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Totales con diseño profesional */}
                <div className="mb-8">
                    <div className="bg-white rounded-lg shadow-md p-6">
                        <div className="space-y-4">
                            {config.mostrarDescuento && descuento > 0 && (
                                <>
                                    <div className="flex justify-between items-center text-base">
                                        <span className="text-gray-700">Descuento aplicado</span>
                                        <span className="font-semibold text-red-600">-${Math.round(descuento).toLocaleString('es-AR')}</span>
                                    </div>
                                    <div className="border-t border-gray-200"></div>
                                </>
                            )}

                            <div
                                className="flex justify-between items-center py-5 px-6 rounded-lg"
                                style={{ backgroundColor: `${config.colorPrimary}10` }}
                            >
                                <div>
                                    <p 
                                        className="text-sm font-medium mb-1"
                                        style={{ color: config.colorPrimary }}
                                    >
                                        TOTAL A PAGAR
                                    </p>
                                    <p 
                                        className="text-3xl font-bold"
                                        style={{ color: config.colorPrimary }}
                                    >
                                        ${Math.round(total).toLocaleString('es-AR')}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Observaciones con diseño limpio */}
                {config.observaciones && (
                    <div className="mb-8">
                        <div className="bg-white rounded-lg shadow-sm p-6 border-l-4" style={{ borderLeftColor: config.colorAccent }}>
                            <div className="flex items-start gap-3">
                                <FileText className="h-5 w-5 mt-0.5" style={{ color: config.colorAccent }} />
                                <div className="flex-1">
                                    <h3 className="font-semibold text-gray-900 mb-2">
                                        Notas y Observaciones
                                    </h3>
                                    <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                                        {config.observaciones}
                                    </p>
                                </div>
                            </div>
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

// Función para generar PDF
TemplateCreativo.generatePDF = async (doc, data) => {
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

    doc.setFont(config.font || 'helvetica');

    // Header limpio con borde inferior
    doc.setDrawColor(...primaryRGB);
    doc.setLineWidth(2);
    doc.line(0, 45, 210, 45);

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
                        doc.addImage(img, 'PNG', 15, 10, 22, 22);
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
    doc.setTextColor(40, 40, 40);
    doc.setFontSize(20);
    doc.setFont(config.font || 'helvetica', 'bold');
    const xNombre = config.mostrarLogo && currentBusiness?.logoUrl ? 42 : 15;
    doc.text(currentBusiness?.name || 'MI NEGOCIO', xNombre, 20);

    // Línea decorativa bajo el nombre
    doc.setDrawColor(...primaryRGB);
    doc.setLineWidth(1.5);
    doc.line(xNombre, 23, xNombre + 30, 23);

    // COTIZACIÓN
    doc.setTextColor(...primaryRGB);
    doc.setFontSize(18);
    doc.setFont(config.font || 'helvetica', 'bold');
    doc.text('COTIZACIÓN', 195, 20, { align: 'right' });

    if (config.mostrarFechaGeneracion) {
        doc.setFontSize(9);
        doc.setTextColor(100, 100, 100);
        doc.setFont(config.font || 'helvetica', 'normal');
        doc.text(fechaGeneracion, 195, 28, { align: 'right' });
    }

    let y = 60;

    // Info del cliente en cajas
    doc.setFillColor(245, 245, 245);
    doc.roundedRect(15, y, 60, 18, 2, 2, 'F');
    doc.roundedRect(80, y, 55, 18, 2, 2, 'F');
    doc.roundedRect(140, y, 55, 18, 2, 2, 'F');

    // Cliente
    doc.setTextColor(100, 100, 100);
    doc.setFontSize(8);
    doc.setFont(config.font || 'helvetica', 'normal');
    doc.text('CLIENTE', 17, y + 6);
    doc.setTextColor(40, 40, 40);
    doc.setFontSize(10);
    doc.setFont(config.font || 'helvetica', 'bold');
    doc.text(cotizacion.cliente.nombre, 17, y + 13);

    // Fecha de Entrega
    doc.setTextColor(100, 100, 100);
    doc.setFontSize(8);
    doc.setFont(config.font || 'helvetica', 'normal');
    doc.text('FECHA DE ENTREGA', 82, y + 6);
    doc.setTextColor(40, 40, 40);
    doc.setFontSize(10);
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
    doc.text(formatFecha(cotizacion.fechaEntrega), 82, y + 13);

    // Productos
    const totalProductos = (cotizacion.productosCatalogo?.length || 0) + (cotizacion.productosPersonalizados?.length || 0);
    doc.setTextColor(100, 100, 100);
    doc.setFontSize(8);
    doc.setFont(config.font || 'helvetica', 'normal');
    doc.text('PRODUCTOS', 142, y + 6);
    doc.setTextColor(40, 40, 40);
    doc.setFontSize(10);
    doc.setFont(config.font || 'helvetica', 'bold');
    doc.text(`${totalProductos} items`, 142, y + 13);

    // Título de productos
    y += 30;
    doc.setFillColor(...primaryRGB);
    doc.rect(15, y, 2, 8, 'F');
    doc.setTextColor(40, 40, 40);
    doc.setFontSize(12);
    doc.setFont(config.font || 'helvetica', 'bold');
    doc.text('Detalle de Productos', 20, y + 6);

    y += 15;

    const productos = [
        ...(cotizacion.productosCatalogo || []).map(p => ({
            nombre: p.nombre,
            cantidad: p.cantidad,
            precio: p.precioUnitario,
            subtotal: p.subtotal,
            tipo: 'catalogo'
        })),
        ...(cotizacion.productosPersonalizados || []).map(p => ({
            nombre: p.nombre,
            cantidad: p.cantidad,
            precio: p.precio,
            subtotal: (p.precio || 0) * p.cantidad,
            tipo: 'personalizado'
        }))
    ];

    productos.forEach((prod, index) => {
        // Fondo para cada producto
        doc.setFillColor(250, 250, 250);
        doc.roundedRect(15, y, 180, 16, 2, 2, 'F');

        // Borde izquierdo de color
        const borderColor = prod.tipo === 'personalizado' ? [147, 51, 234] : primaryRGB;
        doc.setFillColor(...borderColor);
        doc.rect(15, y, 2, 16, 'F');

        // Badge de personalizado
        if (prod.tipo === 'personalizado') {
            doc.setFillColor(237, 233, 254);
            doc.roundedRect(20, y + 2, 22, 4, 1, 1, 'F');
            doc.setTextColor(109, 40, 217);
            doc.setFontSize(6);
            doc.setFont(config.font || 'helvetica', 'bold');
            doc.text('PERSONALIZADO', 21, y + 4.5);
        }

        // Nombre del producto
        doc.setTextColor(40, 40, 40);
        doc.setFontSize(10);
        doc.setFont(config.font || 'helvetica', 'bold');
        const yNombre = prod.tipo === 'personalizado' ? y + 9 : y + 6;
        doc.text(prod.nombre, 20, yNombre);

        // Cantidad y precio
        doc.setTextColor(100, 100, 100);
        doc.setFontSize(8);
        doc.setFont(config.font || 'helvetica', 'normal');
        doc.text(`Cant: ${prod.cantidad}`, 20, y + 12);
        doc.text(`P. Unit: $${Math.round(prod.precio || 0).toLocaleString('es-AR')}`, 50, y + 12);

        // Subtotal
        doc.setTextColor(...borderColor);
        doc.setFontSize(11);
        doc.setFont(config.font || 'helvetica', 'bold');
        doc.text(`$${Math.round(prod.subtotal || 0).toLocaleString('es-AR')}`, 188, y + 10, { align: 'right' });

        y += 18;
    });

    // Totales
    y += 8;
    doc.setFillColor(250, 250, 250);
    doc.roundedRect(120, y, 75, 30, 3, 3, 'F');

    if (config.mostrarDescuento && descuento > 0) {
        doc.setTextColor(100, 100, 100);
        doc.setFontSize(9);
        doc.setFont(config.font || 'helvetica', 'normal');
        doc.text('Descuento aplicado:', 125, y + 8);
        doc.setTextColor(220, 38, 38);
        doc.setFont(config.font || 'helvetica', 'bold');
        doc.text(`-$${Math.round(descuento).toLocaleString('es-AR')}`, 188, y + 8, { align: 'right' });
        
        // Línea separadora
        doc.setDrawColor(220, 220, 220);
        doc.setLineWidth(0.5);
        doc.line(125, y + 12, 188, y + 12);
    }

    doc.setTextColor(...primaryRGB);
    doc.setFontSize(10);
    doc.setFont(config.font || 'helvetica', 'normal');
    doc.text('TOTAL A PAGAR:', 125, y + 20);
    doc.setFontSize(14);
    doc.setFont(config.font || 'helvetica', 'bold');
    doc.text(`$${Math.round(total).toLocaleString('es-AR')}`, 188, y + 20, { align: 'right' });

    // Observaciones
    if (config.observaciones) {
        y += 40;
        doc.setFillColor(250, 250, 250);
        doc.roundedRect(15, y, 180, 28, 3, 3, 'F');

        // Borde izquierdo de color
        doc.setFillColor(...accentRGB);
        doc.rect(15, y, 2, 28, 'F');

        doc.setTextColor(40, 40, 40);
        doc.setFontSize(10);
        doc.setFont(config.font || 'helvetica', 'bold');
        doc.text('Notas y Observaciones', 20, y + 7);

        doc.setTextColor(60, 60, 60);
        doc.setFontSize(9);
        doc.setFont(config.font || 'helvetica', 'normal');
        const splitText = doc.splitTextToSize(config.observaciones, 170);
        doc.text(splitText, 20, y + 14);
    }

    // Footer
    doc.setTextColor(150, 150, 150);
    doc.setFontSize(9);
    doc.setFont(config.font || 'helvetica', 'normal');
    const footerText = config.mostrarInfoNegocio && currentBusiness?.name 
        ? `${currentBusiness.name} - Gracias por su preferencia`
        : 'Gracias por su preferencia';
    doc.text(footerText, 105, 285, { align: 'center' });
};