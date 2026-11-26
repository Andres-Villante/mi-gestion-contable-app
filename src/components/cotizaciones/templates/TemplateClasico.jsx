// TemplateClasico.jsx - Template clásico elegante y profesional
import React from 'react';
import { Phone, Instagram } from 'lucide-react';

export default function TemplateClasico({ data, isPreview }) {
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
            {/* Header elegante con borde */}
            <div className="border-b-4" style={{ borderColor: config.colorPrimary }}>
                <div className="p-8">
                    <div className="flex items-start justify-between">
                        {/* Logo y negocio */}
                        <div>
                            {config.mostrarLogo && currentBusiness?.logoUrl && (
                                <img
                                    src={currentBusiness.logoUrl}
                                    alt="Logo"
                                    className="w-24 h-24 object-contain mb-4"
                                />
                            )}
                            <h1 className="text-3xl font-bold text-gray-900 mb-1">
                                {currentBusiness?.name || 'MI NEGOCIO'}
                            </h1>
                            {config.mostrarInfoNegocio && (
                                <div className="text-sm text-gray-600 space-y-0.5">
                                    <p>Información del negocio</p>
                                </div>
                            )}
                        </div>

                        {/* Título COTIZACIÓN */}
                        <div className="text-right">
                            <div
                                className="inline-block px-6 py-3 rounded-lg mb-3"
                                style={{ backgroundColor: `${config.colorPrimary}20` }}
                            >
                                <h2
                                    className="text-3xl font-bold tracking-wider"
                                    style={{ color: config.colorPrimary }}
                                >
                                    COTIZACIÓN
                                </h2>
                            </div>
                            {config.mostrarNumero && (
                                <div className="text-sm text-gray-600 mb-1">
                                    <span className="font-semibold">N°:</span> COT-{new Date().getFullYear()}-{String(Date.now()).slice(-6)}
                                </div>
                            )}
                            {config.mostrarFechaGeneracion && (
                                <div className="text-sm text-gray-600">
                                    <span className="font-semibold">Fecha:</span> {fechaGeneracion}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Contenido */}
            <div className="p-8">
                {/* Sección Cliente */}
                <div className="mb-8">
                    <div
                        className="inline-block px-4 py-2 mb-4 rounded"
                        style={{ backgroundColor: `${config.colorPrimary}15` }}
                    >
                        <h3
                            className="text-lg font-bold uppercase tracking-wide"
                            style={{ color: config.colorPrimary }}
                        >
                            Información del Cliente
                        </h3>
                    </div>

                    <table className="w-full text-sm table-fixed">
                        <tbody>
                            <tr className="border-b border-gray-200">
                                <td className="py-3 font-semibold text-gray-700 w-40">Cliente:</td>
                                <td className="py-3 text-gray-900 break-words">{cotizacion.cliente.nombre}</td>
                            </tr>
                            <tr className="border-b border-gray-200">
                                <td className="py-3 font-semibold text-gray-700">Fecha de Entrega:</td>
                                {/* Formatear fecha de entrega a dd/mm/yyyy */}
                                {(() => {
                                    const fecha = cotizacion.fechaEntrega;
                                    if (fecha && fecha.includes('-')) {
                                        const [yyyy, mm, dd] = fecha.split('-');
                                        return <td className="py-3 text-gray-900">{`${dd}/${mm}/${yyyy}`}</td>;
                                    }
                                    return <td className="py-3 text-gray-900">{fecha}</td>;
                                })()}
                            </tr>
                        </tbody>
                    </table>
                </div>

                {/* Tabla de productos clásica */}
                <div className="mb-8">
                    <div
                        className="inline-block px-4 py-2 mb-4 rounded"
                        style={{ backgroundColor: `${config.colorPrimary}15` }}
                    >
                        <h3
                            className="text-lg font-bold uppercase tracking-wide"
                            style={{ color: config.colorPrimary }}
                        >
                            Detalle de Productos y Servicios
                        </h3>
                    </div>

                    <table className="w-full text-sm border-collapse">
                        <thead>
                            <tr style={{ backgroundColor: config.colorPrimary }}>
                                <th className="text-left py-3 px-4 text-white font-bold border-r border-white border-opacity-20">
                                    DESCRIPCIÓN
                                </th>
                                <th className="text-center py-3 px-4 text-white font-bold border-r border-white border-opacity-20 w-20">
                                    CANT.
                                </th>
                                <th className="text-right py-3 px-4 text-white font-bold border-r border-white border-opacity-20 w-28">
                                    PRECIO UNIT.
                                </th>
                                <th className="text-right py-3 px-4 text-white font-bold w-32">
                                    IMPORTE
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {/* Productos del catálogo */}
                            {cotizacion.productosCatalogo?.map((p, i) => (
                                <tr
                                    key={i}
                                    className="border-b border-gray-300"
                                    style={{ backgroundColor: i % 2 === 0 ? '#ffffff' : '#f9fafb' }}
                                >
                                    <td className="py-3 px-4 font-semibold text-gray-900 break-words">{p.nombre}</td>
                                    <td className="py-3 px-4 text-center text-gray-700">{p.cantidad}</td>
                                    <td className="py-3 px-4 text-right text-gray-700">
                                        ${p.precioUnitario != null ? Math.round(p.precioUnitario).toLocaleString('es-AR') : '0'}
                                    </td>
                                    <td className="py-3 px-4 text-right font-bold text-gray-900">
                                        ${p.subtotal != null ? Math.round(p.subtotal).toLocaleString('es-AR') : '0'}
                                    </td>
                                </tr>
                            ))}

                            {/* Productos personalizados */}
                            {cotizacion.productosPersonalizados?.map((p, i) => (
                                <tr
                                    key={i}
                                    className="border-b border-gray-300"
                                    style={{
                                        backgroundColor: (cotizacion.productosCatalogo?.length + i) % 2 === 0 ? '#ffffff' : '#f9fafb'
                                    }}
                                >
                                    <td className="py-3 px-4">
                                        <p className="font-semibold text-gray-900 break-words">{p.nombre}</p>
                                        {p.descripcion && (
                                            <p className="text-xs text-gray-600 mt-0.5">{p.descripcion}</p>
                                        )}
                                    </td>
                                    <td className="py-3 px-4 text-center text-gray-700">{p.cantidad}</td>
                                    <td className="py-3 px-4 text-right text-gray-700">
                                        ${p.precio != null ? Math.round(p.precio).toLocaleString('es-AR') : '0'}
                                    </td>
                                    <td className="py-3 px-4 text-right font-bold text-gray-900">
                                        ${Math.round((p.precio || 0) * p.cantidad).toLocaleString('es-AR')}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Totales clásicos */}
                <div className="flex justify-end mb-8">
                    <div className="w-96">
                        <table className="w-full text-sm">
                            <tbody>
                                {config.mostrarDescuento && descuento > 0 && (
                                    <tr className="border-b border-gray-300">
                                        <td className="py-2 text-right font-semibold text-gray-700 pr-4">Descuento:</td>
                                        <td className="py-2 text-right font-bold text-red-600 w-32">
                                            -${Math.round(descuento).toLocaleString('es-AR')}
                                        </td>
                                    </tr>
                                )}

                                <tr style={{ backgroundColor: `${config.colorPrimary}20` }}>
                                    <td
                                        className="py-3 text-right font-bold text-lg pr-4"
                                        style={{ color: config.colorPrimary }}
                                    >
                                        TOTAL:
                                    </td>
                                    <td
                                        className="py-3 text-right font-bold text-2xl w-32"
                                        style={{ color: config.colorPrimary }}
                                    >
                                        ${Math.round(total).toLocaleString('es-AR')}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Observaciones */}
                {config.observaciones && (
                    <div className="mb-8">
                        <div
                            className="inline-block px-4 py-2 mb-3 rounded"
                            style={{ backgroundColor: `${config.colorPrimary}15` }}
                        >
                            <h3
                                className="text-lg font-bold uppercase tracking-wide"
                                style={{ color: config.colorPrimary }}
                            >
                                Términos y Condiciones
                            </h3>
                        </div>
                        <div className="border-l-4 pl-4 py-2" style={{ borderColor: config.colorPrimary }}>
                            <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                                {config.observaciones}
                            </p>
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
TemplateClasico.generatePDF = async (doc, data) => {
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

    doc.setFont(config.font || 'times');

    let y = 20;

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
                        doc.addImage(img, 'PNG', 15, y, 30, 30);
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
    doc.setFontSize(24);
    doc.setFont(config.font || 'times', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text(currentBusiness?.name || 'MI NEGOCIO', 15, y + 40);

    // COTIZACIÓN en el lado derecho
    doc.setFillColor(...primaryRGB, 0.2 * 255);
    doc.roundedRect(140, y, 55, 15, 3, 3, 'F');
    doc.setFontSize(20);
    doc.setTextColor(...primaryRGB);
    doc.text('COTIZACIÓN', 145, y + 10);

    // Número y fecha
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);

    if (config.mostrarFechaGeneracion) {
        doc.text(`Fecha: ${fechaGeneracion}`, 195, y + 26, { align: 'right' });
    }

    // Línea divisoria
    doc.setDrawColor(...primaryRGB);
    doc.setLineWidth(1);
    doc.line(15, 60, 195, 60);

    y = 75;

    // Información del cliente
    doc.setFillColor(...primaryRGB, 0.15 * 255);
    doc.roundedRect(15, y, 70, 8, 2, 2, 'F');
    doc.setTextColor(...primaryRGB);
    doc.setFontSize(12);
    doc.setFont(config.font || 'times', 'bold');
    doc.text('INFORMACIÓN DEL CLIENTE', 17, y + 5.5);

    y += 15;
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.setFont(config.font || 'times', 'bold');
    doc.text('Cliente:', 15, y);
    doc.setFont(config.font || 'times', 'normal');
    doc.text(cotizacion.cliente.nombre, 45, y);

    y += 6;
    doc.setFont(config.font || 'times', 'bold');
    doc.text('Fecha de Entrega:', 15, y);
    doc.setFont(config.font || 'times', 'normal');
    // Formatear fecha de entrega a dd/mm/yyyy
    const formatFecha = (fecha) => {
        if (!fecha) return '';
        if (fecha.includes('-')) {
            const [yyyy, mm, dd] = fecha.split('-');
            return `${dd}/${mm}/${yyyy}`;
        }
        return fecha;
    };
    doc.text(formatFecha(cotizacion.fechaEntrega), 55, y);

    // Tabla de productos
    y += 15;
    doc.setFillColor(...primaryRGB, 0.15 * 255);
    doc.roundedRect(15, y, 95, 8, 2, 2, 'F');
    doc.setTextColor(...primaryRGB);
    doc.setFontSize(12);
    doc.setFont(config.font || 'times', 'bold');
    doc.text('DETALLE DE PRODUCTOS Y SERVICIOS', 17, y + 5.5);

    y += 15;

    // Header tabla
    doc.setFillColor(...primaryRGB);
    doc.rect(15, y, 180, 10, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.setFont(config.font || 'times', 'bold');
    doc.text('DESCRIPCIÓN', 17, y + 6);
    doc.text('CANT.', 125, y + 6, { align: 'center' });
    doc.text('PRECIO UNIT.', 155, y + 6, { align: 'center' });
    doc.text('IMPORTE', 190, y + 6, { align: 'right' });

    y += 12;

    // Productos
    doc.setTextColor(0, 0, 0);
    doc.setFont(config.font || 'times', 'normal');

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
            doc.rect(15, y - 4, 180, 7, 'F');
        }

        doc.setFont(config.font || 'times', 'bold');
        doc.text(prod.nombre, 17, y);
        doc.setFont(config.font || 'times', 'normal');
        doc.text(String(prod.cantidad), 125, y, { align: 'center' });
        doc.text(`$${Math.round(prod.precio || 0).toLocaleString('es-AR')}`, 155, y, { align: 'center' });
        doc.setFont(config.font || 'times', 'bold');
        doc.text(`$${Math.round(prod.subtotal || 0).toLocaleString('es-AR')}`, 190, y, { align: 'right' });

        y += 7;
    });

    // Totales
    y += 10;
    const totalsX = 120;

    doc.setDrawColor(200, 200, 200);
    doc.line(totalsX, y, 195, y);
    y += 6;

    if (config.mostrarDescuento && descuento > 0) {
        doc.setFont(config.font || 'times', 'bold');
        doc.setTextColor(220, 38, 38);
        doc.text('Descuento:', totalsX, y);
        doc.text(`-$${Math.round(descuento).toLocaleString('es-AR')}`, 190, y, { align: 'right' });
        doc.setTextColor(0, 0, 0);
        y += 8;
    }

    doc.setFillColor(...primaryRGB, 0.2 * 255);
    doc.rect(totalsX - 5, y - 5, 80, 10, 'F');
    doc.setTextColor(...primaryRGB);
    doc.setFont(config.font || 'times', 'bold');
    doc.setFontSize(12);
    doc.text('TOTAL:', totalsX, y);
    doc.setFontSize(14);
    doc.text(`$${Math.round(total).toLocaleString('es-AR')}`, 190, y, { align: 'right' });

    // Observaciones
    if (config.observaciones) {
        y += 15;
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(11);
        doc.setFont(config.font || 'times', 'bold');
        doc.text('Términos y Condiciones:', 15, y);

        y += 6;
        doc.setFontSize(9);
        doc.setFont(config.font || 'times', 'normal');
        const splitText = doc.splitTextToSize(config.observaciones, 180);
        doc.text(splitText, 15, y);
    }

    // Footer
    doc.setDrawColor(...primaryRGB);
    doc.setLineWidth(1);
    doc.line(15, 280, 195, 280);
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.setFont(config.font || 'times', 'bold');
    doc.text('Gracias por confiar en nosotros', 105, 287, { align: 'center' });
};