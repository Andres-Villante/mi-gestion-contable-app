// ModalCotizacionPro.jsx - Sistema profesional de generación de cotizaciones con vista previa en tiempo real
import React, { useState, useEffect, useRef } from 'react';
import { X, Download, Share2, Eye, Settings, Palette, Type, Layout, ZoomIn, ZoomOut } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../../firebase';

// Importar templates
import TemplateModerno from './templates/TemplateModerno';
import TemplateClasico from './templates/TemplateClasico';
import TemplateMinimalista from './templates/TemplateMinimalista';
import TemplateCreativo from './templates/TemplateCreativo';

// Configuración de templates disponibles
const TEMPLATES = [
    {
        id: 'moderno',
        nombre: 'Moderno',
        descripcion: 'Moderno y dinámico',
        component: TemplateModerno
    },
    {
        id: 'clasico',
        nombre: 'Clásico',
        descripcion: 'Elegante y profesional',
        component: TemplateClasico
    },
    {
        id: 'minimalista',
        nombre: 'Minimalista',
        descripcion: 'Limpio y simple',
        component: TemplateMinimalista
    },
    {
        id: 'creativo',
        nombre: 'Creativo',
        descripcion: 'Dinámico y llamativo',
        component: TemplateCreativo
    }
];

// Paletas de colores predefinidas
const COLOR_PALETTES = [
    { nombre: 'Azul Profesional', primary: '#3b82f6', secondary: '#1e40af', accent: '#60a5fa' },
    { nombre: 'Verde Corporativo', primary: '#10b981', secondary: '#047857', accent: '#34d399' },
    { nombre: 'Púrpura Elegante', primary: '#8b5cf6', secondary: '#6d28d9', accent: '#a78bfa' },
    { nombre: 'Rojo Dinámico', primary: '#ef4444', secondary: '#dc2626', accent: '#f87171' },
    { nombre: 'Naranja Energético', primary: '#f97316', secondary: '#ea580c', accent: '#fb923c' },
    { nombre: 'Rosa Moderno', primary: '#ec4899', secondary: '#db2777', accent: '#f472b6' },
    { nombre: 'Gris Sofisticado', primary: '#6b7280', secondary: '#374151', accent: '#9ca3af' },
    { nombre: 'Turquesa Fresco', primary: '#14b8a6', secondary: '#0d9488', accent: '#2dd4bf' }
];

// Tipografías disponibles
const FONTS = [
    { id: 'helvetica', nombre: 'Helvetica', categoria: 'Sans-serif', style: 'font-sans' },
    { id: 'times', nombre: 'Times New Roman', categoria: 'Serif', style: 'font-serif' },
    { id: 'courier', nombre: 'Courier', categoria: 'Monospace', style: 'font-mono' },
];

// Configuración por defecto
const DEFAULT_CONFIG = {
    template: 'moderno',
    colorPrimary: '#3b82f6',
    colorSecondary: '#1e40af',
    colorAccent: '#60a5fa',
    font: 'helvetica',
    mostrarLogo: true,
    mostrarInfoNegocio: true,
    mostrarFechaGeneracion: true,
    descuento: 0,
    mostrarDescuento: true,
    observaciones: '',
    nombreArchivo: '',
    margenSuperior: 55,
    margenInferior: 30,
    espaciadoLineas: 8
};

// Clave para localStorage
const STORAGE_KEY = 'cotizacion_config_preferida';

export default function ModalCotizacionPro({
    isOpen,
    onClose,
    cotizacion,
    currentBusiness,
    userData,
    setCotizacionParaQR,
    setShowModalQR,
    onDescuentoAplicado
}) {
    // Estados de configuración
    const [config, setConfig] = useState(DEFAULT_CONFIG);
    const [showPreviousConfigModal, setShowPreviousConfigModal] = useState(false);
    const [savedConfig, setSavedConfig] = useState(null);
    const [showMobilePreview, setShowMobilePreview] = useState(false);

    const [activeTab, setActiveTab] = useState('template'); // 'template', 'colores', 'tipografia', 'elementos'
    const [isGenerating, setIsGenerating] = useState(false);
    const [previewZoom, setPreviewZoom] = useState(100); // Zoom para la vista previa
    const previewRef = useRef(null);

    // Verificar si hay configuración guardada cuando se abre el modal
    useEffect(() => {
        if (isOpen && cotizacion) {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                try {
                    const parsed = JSON.parse(stored);
                    setSavedConfig(parsed);
                    setShowPreviousConfigModal(true);
                } catch (e) {
                    // Si hay error parseando, iniciar desde cero
                    initializeNewConfig();
                }
            } else {
                // Primera vez, iniciar desde cero
                initializeNewConfig();
            }
        }
    }, [isOpen, cotizacion]);

    // Función para inicializar configuración nueva
    const initializeNewConfig = () => {
        setConfig({
            ...DEFAULT_CONFIG,
            nombreArchivo: cotizacion ? `Cotizacion_${cotizacion.cliente.nombre.replace(/\s+/g, '_')}` : ''
        });
        setShowPreviousConfigModal(false);
    };

    // Función para usar la configuración guardada
    const useSavedConfig = () => {
        if (savedConfig) {
            setConfig({
                ...savedConfig,
                nombreArchivo: cotizacion ? `Cotizacion_${cotizacion.cliente.nombre.replace(/\s+/g, '_')}` : '',
                descuento: 0,
                observaciones: ''
            });
        }
        setShowPreviousConfigModal(false);
    };

    // Función para guardar la configuración actual
    const saveCurrentConfig = () => {
        const configToSave = {
            template: config.template,
            colorPrimary: config.colorPrimary,
            colorSecondary: config.colorSecondary,
            colorAccent: config.colorAccent,
            font: config.font,
            mostrarLogo: config.mostrarLogo,
            mostrarInfoNegocio: config.mostrarInfoNegocio,
            mostrarFechaGeneracion: config.mostrarFechaGeneracion,
            mostrarDescuento: config.mostrarDescuento
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(configToSave));
    };

    // Bloquear scroll del body
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    if (!isOpen || !cotizacion) return null;

    // Calcular totales
    const subtotal = cotizacion.total || 0;
    const descuento = parseFloat(String(config.descuento ?? 0).replace(',', '.')) || 0;
    const totalConAjustes = subtotal - descuento;

    // Obtener template actual
    const currentTemplate = TEMPLATES.find(t => t.id === config.template);
    const TemplateComponent = currentTemplate?.component;

    // Datos para el template
    const templateData = {
        cotizacion,
        currentBusiness,
        userData,
        config,
        subtotal,
        descuento,
        total: totalConAjustes,
        fechaGeneracion: new Date().toLocaleDateString('es-AR', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        })
    };

    // Actualizar configuración
    const updateConfig = (key, value) => {
        setConfig(prev => ({ ...prev, [key]: value }));
    };

    // Aplicar paleta de colores
    const applyColorPalette = (palette) => {
        setConfig(prev => ({
            ...prev,
            colorPrimary: palette.primary,
            colorSecondary: palette.secondary,
            colorAccent: palette.accent
        }));
    };

    // Generar PDF usando html2canvas
    const handleGenerarPDF = async () => {
        setIsGenerating(true);
        const zoomOriginal = previewZoom;

        try {
            console.log('🚀 Iniciando generación PDF con html2canvas...');

            // Forzar 100% de zoom
            setPreviewZoom(100);
            await new Promise(resolve => setTimeout(resolve, 300));

            // Obtener el contenido del template
            const templateElement = previewRef.current?.querySelector('.max-w-3xl > div');

            if (!templateElement) {
                console.error('❌ No se encontró el elemento .max-w-3xl > div');
                throw new Error('No se encontró el elemento para capturar');
            }

            console.log('✅ Elemento encontrado:', templateElement);

            // Crear contenedor temporal
            const tempContainer = document.createElement('div');
            tempContainer.style.position = 'fixed';
            tempContainer.style.left = '-9999px';
            tempContainer.style.top = '0';
            tempContainer.style.width = '800px';
            tempContainer.style.backgroundColor = '#ffffff';

            // Clonar y agregar al DOM
            const clonedTemplate = templateElement.cloneNode(true);
            tempContainer.appendChild(clonedTemplate);
            document.body.appendChild(tempContainer);

            console.log('✅ Contenedor temporal creado');
            await new Promise(resolve => setTimeout(resolve, 100));

            // Capturar con html2canvas
            console.log('📸 Capturando con html2canvas...');
            const canvas = await html2canvas(tempContainer, {
                scale: 2,
                useCORS: true,
                logging: true, // 👈 Activar logging de html2canvas
                backgroundColor: '#ffffff',
                windowWidth: 800,
            });

            console.log('✅ Canvas generado:', canvas.width, 'x', canvas.height);

            // Eliminar contenedor temporal
            document.body.removeChild(tempContainer);

            // Crear PDF
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            });

            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const imgWidth = pdfWidth;
            const imgHeight = (canvas.height * pdfWidth) / canvas.width;

            console.log('📄 Dimensiones PDF:', { imgWidth, imgHeight, pdfHeight });

            // Agregar imagen al PDF
            if (imgHeight <= pdfHeight) {
                pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
            } else {
                let heightLeft = imgHeight;
                let position = 0;

                pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                heightLeft -= pdfHeight;

                while (heightLeft > 0) {
                    position = heightLeft - imgHeight;
                    pdf.addPage();
                    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                    heightLeft -= pdfHeight;
                }
            }

            console.log('✅ PDF generado correctamente');

            // Subir a Firebase
            const pdfBlob = pdf.output('blob');
            const storagePath = `cotizaciones/${currentBusiness?.id || 'negocio'}/${config.nombreArchivo}.pdf`;
            const pdfRef = ref(storage, storagePath);

            await uploadBytes(pdfRef, pdfBlob);
            const pdfUrl = await getDownloadURL(pdfRef);

            console.log('✅ PDF subido a Firebase:', pdfUrl);

            // Si se aplicó un descuento acá, lo guardamos en la cotización — si no,
            // al convertirla en venta después se cobraría el precio sin descuento.
            if (onDescuentoAplicado && descuento > 0) {
                onDescuentoAplicado(cotizacion.id, totalConAjustes, descuento);
            }

            // Guardar configuración para próxima vez
            saveCurrentConfig();

            // Mostrar modal QR
            if (setCotizacionParaQR && setShowModalQR) {
                setCotizacionParaQR({
                    ...cotizacion,
                    total: totalConAjustes,
                    pdfUrl
                });
                setShowModalQR(true);
            }

            setTimeout(() => onClose(), 100);

        } catch (error) {
            console.error('❌ Error generando PDF:', error);
            alert('Error al generar el PDF. Por favor, intenta nuevamente.');
        } finally {
            setPreviewZoom(zoomOriginal);
            setIsGenerating(false);
        }
    };
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full h-[90vh] max-w-7xl flex flex-col animate-scale-in">
                {/* Header */}
                <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-6 py-4 flex items-center justify-between rounded-t-2xl flex-shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="bg-white bg-opacity-20 p-2 rounded-lg">
                            <Eye className="h-6 w-6 text-white" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-white">Generador de Cotizaciones</h2>
                            <p className="text-white text-opacity-90">Personaliza y genera tu cotización en PDF</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors"
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Contenido principal - 2 paneles */}
                <div className="flex-1 flex overflow-hidden">
                    {/* Panel izquierdo - Configuración (full width en móvil) */}
                    <div className="w-full lg:w-2/5 border-r border-gray-200 flex flex-col bg-gray-50">
                        {/* Tabs - scrollable en móvil */}
                        <div className="flex border-b border-gray-200 bg-white flex-shrink-0 overflow-x-auto">
                            <button
                                onClick={() => setActiveTab('template')}
                                className={`flex-1 min-w-[80px] px-3 py-3 font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'template'
                                    ? 'bg-primary-50 text-primary-600 border-b-2 border-primary-600'
                                    : 'text-gray-600 hover:bg-gray-50'
                                    }`}
                            >
                                <Layout size={18} />
                                <span className="text-sm">Template</span>
                            </button>
                            <button
                                onClick={() => setActiveTab('colores')}
                                className={`flex-1 min-w-[80px] px-3 py-3 font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'colores'
                                    ? 'bg-primary-50 text-primary-600 border-b-2 border-primary-600'
                                    : 'text-gray-600 hover:bg-gray-50'
                                    }`}
                            >
                                <Palette size={18} />
                                <span className="text-sm">Colores</span>
                            </button>
                            <button
                                onClick={() => setActiveTab('tipografia')}
                                className={`flex-1 min-w-[80px] px-3 py-3 font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'tipografia'
                                    ? 'bg-primary-50 text-primary-600 border-b-2 border-primary-600'
                                    : 'text-gray-600 hover:bg-gray-50'
                                    }`}
                            >
                                <Type size={18} />
                                <span className="text-sm">Fuente</span>
                            </button>
                            <button
                                onClick={() => setActiveTab('elementos')}
                                className={`flex-1 min-w-[80px] px-3 py-3 font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${activeTab === 'elementos'
                                    ? 'bg-primary-50 text-primary-600 border-b-2 border-primary-600'
                                    : 'text-gray-600 hover:bg-gray-50'
                                    }`}
                            >
                                <Settings size={18} />
                                <span className="text-sm">Config</span>
                            </button>
                        </div>

                        {/* Contenido del panel de configuración */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            {/* TAB: Templates */}
                            {activeTab === 'template' && (
                                <div className="space-y-4">
                                    <h3 className="font-bold text-lg text-gray-900">Selecciona un Template</h3>
                                    <div className="grid grid-cols-2 gap-4">
                                        {TEMPLATES.map(template => (
                                            <button
                                                key={template.id}
                                                onClick={() => updateConfig('template', template.id)}
                                                className={`p-4 rounded-xl border-2 transition-all ${config.template === template.id
                                                    ? 'border-primary-600 bg-primary-50 shadow-lg scale-105'
                                                    : 'border-gray-200 bg-white hover:border-primary-300 hover:shadow-md'
                                                    }`}
                                            >
                                                <h4 className="font-bold text-gray-900">{template.nombre}</h4>
                                                <p className="text-xs text-gray-600 mt-1">{template.descripcion}</p>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* TAB: Colores */}
                            {activeTab === 'colores' && (
                                <div className="space-y-6">
                                    <div>
                                        <h3 className="font-bold text-lg text-gray-900 mb-4">Paletas Predefinidas</h3>
                                        <div className="grid grid-cols-2 gap-3">
                                            {COLOR_PALETTES.map((palette, idx) => (
                                                <button
                                                    key={idx}
                                                    onClick={() => applyColorPalette(palette)}
                                                    className="p-3 rounded-lg border-2 border-gray-200 hover:border-primary-300 transition-all hover:shadow-md"
                                                >
                                                    <div className="flex gap-2 mb-2 justify-center">
                                                        <div className="w-8 h-8 rounded" style={{ backgroundColor: palette.primary }} />
                                                        <div className="w-8 h-8 rounded" style={{ backgroundColor: palette.secondary }} />
                                                        <div className="w-8 h-8 rounded" style={{ backgroundColor: palette.accent }} />
                                                    </div>
                                                    <p className="text-xs font-medium text-gray-700 text-center">{palette.nombre}</p>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="h-px bg-gray-300" />

                                    <div>
                                        <h3 className="font-bold text-lg text-gray-900 mb-4">Colores Personalizados</h3>
                                        <div className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">Color Principal</label>
                                                <div className="flex gap-3 items-center">
                                                    <input
                                                        type="color"
                                                        value={config.colorPrimary}
                                                        onChange={(e) => updateConfig('colorPrimary', e.target.value)}
                                                        className="w-16 h-16 rounded-lg border-2 border-gray-300 cursor-pointer"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={config.colorPrimary}
                                                        onChange={(e) => updateConfig('colorPrimary', e.target.value)}
                                                        className="flex-1 px-4 py-2 border-2 border-gray-300 rounded-lg font-mono"
                                                        placeholder="#3b82f6"
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">Color Secundario</label>
                                                <div className="flex gap-3 items-center">
                                                    <input
                                                        type="color"
                                                        value={config.colorSecondary}
                                                        onChange={(e) => updateConfig('colorSecondary', e.target.value)}
                                                        className="w-16 h-16 rounded-lg border-2 border-gray-300 cursor-pointer"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={config.colorSecondary}
                                                        onChange={(e) => updateConfig('colorSecondary', e.target.value)}
                                                        className="flex-1 px-4 py-2 border-2 border-gray-300 rounded-lg font-mono"
                                                        placeholder="#1e40af"
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">Color de Acento</label>
                                                <div className="flex gap-3 items-center">
                                                    <input
                                                        type="color"
                                                        value={config.colorAccent}
                                                        onChange={(e) => updateConfig('colorAccent', e.target.value)}
                                                        className="w-16 h-16 rounded-lg border-2 border-gray-300 cursor-pointer"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={config.colorAccent}
                                                        onChange={(e) => updateConfig('colorAccent', e.target.value)}
                                                        className="flex-1 px-4 py-2 border-2 border-gray-300 rounded-lg font-mono"
                                                        placeholder="#60a5fa"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB: Tipografía */}
                            {activeTab === 'tipografia' && (
                                <div className="space-y-4">
                                    <h3 className="font-bold text-lg text-gray-900">Selecciona Tipografía</h3>
                                    <div className="space-y-3">
                                        {FONTS.map(font => (
                                            <button
                                                key={font.id}
                                                onClick={() => updateConfig('font', font.id)}
                                                className={`w-full p-4 rounded-xl border-2 transition-all text-left ${config.font === font.id
                                                    ? 'border-primary-600 bg-primary-50 shadow-lg'
                                                    : 'border-gray-200 bg-white hover:border-primary-300'
                                                    }`}
                                            >
                                                <div className="flex items-center justify-between mb-2">
                                                    <h4 className={`font-bold text-gray-900 ${font.style}`}>{font.nombre}</h4>
                                                    <span className="text-xs bg-gray-200 px-2 py-1 rounded">{font.categoria}</span>
                                                </div>
                                                <p className={`text-sm text-gray-600 ${font.style}`}>
                                                    Ejemplo de texto con esta tipografía
                                                </p>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* TAB: Elementos y Configuración */}
                            {activeTab === 'elementos' && (
                                <div className="space-y-6">
                                    <div>
                                        <h3 className="font-bold text-lg text-gray-900 mb-4">Elementos Visibles</h3>
                                        <div className="space-y-3">
                                            <label className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200">
                                                <span className="text-gray-700 font-medium">Mostrar Logo</span>
                                                <input
                                                    type="checkbox"
                                                    checked={config.mostrarLogo}
                                                    onChange={(e) => updateConfig('mostrarLogo', e.target.checked)}
                                                    className="w-5 h-5 text-primary-600 rounded focus:ring-primary-500"
                                                />
                                            </label>
                                            <label className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200">
                                                <span className="text-gray-700 font-medium">Fecha de Generación</span>
                                                <input
                                                    type="checkbox"
                                                    checked={config.mostrarFechaGeneracion}
                                                    onChange={(e) => updateConfig('mostrarFechaGeneracion', e.target.checked)}
                                                    className="w-5 h-5 text-primary-600 rounded focus:ring-primary-500"
                                                />
                                            </label>
                                        </div>
                                    </div>

                                    <div className="h-px bg-gray-300" />

                                    <div>
                                        <h3 className="font-bold text-lg text-gray-900 mb-4">Ajustes Financieros</h3>
                                        <div className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">Descuento</label>
                                                <div className="relative">
                                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                                                    <input
                                                        type="number"
                                                        value={config.descuento}
                                                        onChange={(e) => updateConfig('descuento', e.target.value)}
                                                        className="w-full pl-8 pr-4 py-2.5 border-2 border-gray-300 rounded-lg"
                                                        placeholder="0.00"
                                                        step="0.01"
                                                    />
                                                </div>
                                                <label className="flex items-center mt-2">
                                                    <input
                                                        type="checkbox"
                                                        checked={config.mostrarDescuento}
                                                        onChange={(e) => updateConfig('mostrarDescuento', e.target.checked)}
                                                        className="w-4 h-4 text-primary-600 rounded"
                                                    />
                                                    <span className="ml-2 text-sm text-gray-600">Mostrar en PDF</span>
                                                </label>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">Observaciones</label>
                                                <textarea
                                                    value={config.observaciones}
                                                    onChange={(e) => {
                                                        updateConfig('observaciones', e.target.value);
                                                        e.target.style.height = 'auto';
                                                        e.target.style.height = e.target.scrollHeight + 'px';
                                                    }}
                                                    rows={2}
                                                    className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg resize-none"
                                                    placeholder="Condiciones de pago, garantías..."
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="h-px bg-gray-300" />

                                    <div>
                                        <h3 className="font-bold text-lg text-gray-900 mb-4">Nombre del Archivo</h3>
                                        <input
                                            type="text"
                                            value={config.nombreArchivo}
                                            onChange={(e) => updateConfig('nombreArchivo', e.target.value)}
                                            className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg"
                                            placeholder="Cotizacion_Cliente"
                                        />
                                        <p className="text-xs text-gray-500 mt-1">Se guardará como: {config.nombreArchivo}.pdf</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Botón Ver Vista Previa - Solo en móvil */}
                        <div className="lg:hidden p-4 border-t border-gray-200 bg-white">
                            <button
                                onClick={() => setShowMobilePreview(true)}
                                className="w-full py-3 bg-gray-100 text-gray-700 rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-gray-200 transition-colors"
                            >
                                <Eye size={18} />
                                Ver Vista Previa
                            </button>
                        </div>
                    </div>

                    {/* Panel derecho - Vista Previa (oculto en móvil) */}
                    <div className="hidden lg:flex flex-1 bg-gray-100 flex-col overflow-hidden">
                        <div className="p-4 bg-white border-b border-gray-200 flex items-center justify-between flex-shrink-0">
                            <div className="flex items-center gap-2">
                                <Eye className="h-5 w-5 text-primary-600" />
                                <h3 className="font-bold text-gray-900">Vista Previa en Tiempo Real</h3>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
                                    <button
                                        onClick={() => setPreviewZoom(prev => Math.max(50, prev - 10))}
                                        className="p-1.5 hover:bg-white rounded transition-colors"
                                        title="Alejar"
                                    >
                                        <ZoomOut className="h-4 w-4 text-gray-600" />
                                    </button>
                                    <span className="text-xs font-medium text-gray-600 w-10 text-center">
                                        {previewZoom}%
                                    </span>
                                    <button
                                        onClick={() => setPreviewZoom(prev => Math.min(200, prev + 10))}
                                        className="p-1.5 hover:bg-white rounded transition-colors"
                                        title="Acercar"
                                    >
                                        <ZoomIn className="h-4 w-4 text-gray-600" />
                                    </button>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                    <span className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full font-medium">
                                        {currentTemplate?.nombre}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Vista previa scrolleable */}
                        <div className="flex-1 overflow-auto p-8 flex items-start justify-center" ref={previewRef}>
                            <div className="bg-white shadow-2xl rounded-lg overflow-hidden" style={{ transform: `scale(${previewZoom / 100})`, transformOrigin: 'top center', transition: 'transform 0.2s' }}>
                                <div className="max-w-3xl">
                                    {/* Renderizar template en tiempo real */}
                                    {TemplateComponent && (
                                        <TemplateComponent data={templateData} isPreview={true} />
                                    )}
                                </div>
                            </div>
                        </div>


                    </div>
                </div>

                {/* Footer - Botones de acción */}
                <div className="p-6 border-t border-gray-200 flex gap-3 bg-white rounded-b-2xl flex-shrink-0">
                    <button
                        onClick={onClose}
                        className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={handleGenerarPDF}
                        disabled={isGenerating}
                        className="flex-1 text-white py-3 rounded-lg transition-all font-medium flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                        style={{ backgroundColor: config.colorPrimary }}
                    >
                        {isGenerating ? (
                            <>
                                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                                Generando...
                            </>
                        ) : (
                            <>
                                <Share2 size={18} />
                                Generar y Compartir
                            </>
                        )}
                    </button>
                </div>
            </div>

            <style>{`
        @keyframes scale-in {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        
        .animate-scale-in {
          animation: scale-in 0.2s ease-out;
        }
      `}</style>

            {/* Modal para usar configuración anterior */}
            {showPreviousConfigModal && savedConfig && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[70]">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 animate-scale-in overflow-hidden">
                        <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-6 py-4">
                            <h3 className="text-xl font-bold text-white">Configuración Guardada</h3>
                        </div>
                        <div className="p-6">
                            <p className="text-gray-700 mb-4">
                                ¿Querés usar la misma configuración de la última cotización?
                            </p>
                            
                            {/* Preview de la configuración guardada */}
                            <div className="bg-gray-50 rounded-xl p-4 mb-6">
                                <div className="flex items-center gap-3 mb-3">
                                    <span className="text-sm text-gray-500">Template:</span>
                                    <span className="font-medium text-gray-900 capitalize">{savedConfig.template}</span>
                                </div>
                                <div className="flex items-center gap-3 mb-3">
                                    <span className="text-sm text-gray-500">Colores:</span>
                                    <div className="flex gap-1">
                                        <div className="w-6 h-6 rounded" style={{ backgroundColor: savedConfig.colorPrimary }} />
                                        <div className="w-6 h-6 rounded" style={{ backgroundColor: savedConfig.colorSecondary }} />
                                        <div className="w-6 h-6 rounded" style={{ backgroundColor: savedConfig.colorAccent }} />
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="text-sm text-gray-500">Fuente:</span>
                                    <span className="font-medium text-gray-900 capitalize">{savedConfig.font}</span>
                                </div>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={initializeNewConfig}
                                    className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-300 transition-colors"
                                >
                                    Empezar de cero
                                </button>
                                <button
                                    onClick={useSavedConfig}
                                    className="flex-1 px-4 py-3 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors"
                                >
                                    Sí, usar esta
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Vista Previa Móvil */}
            {showMobilePreview && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[70] p-2">
                    <div className="bg-white rounded-2xl shadow-2xl w-full h-[95vh] flex flex-col animate-scale-in overflow-hidden">
                        {/* Header del modal */}
                        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white flex-shrink-0">
                            <div className="flex items-center gap-2">
                                <Eye className="h-5 w-5 text-primary-600" />
                                <h3 className="font-bold text-gray-900">Vista Previa</h3>
                                <span className="px-2 py-0.5 bg-primary-100 text-primary-700 rounded-full text-xs font-medium">
                                    {currentTemplate?.nombre}
                                </span>
                            </div>
                            <button
                                onClick={() => setShowMobilePreview(false)}
                                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                <X size={20} className="text-gray-600" />
                            </button>
                        </div>

                        {/* Controles de zoom */}
                        <div className="flex items-center justify-center gap-4 p-3 bg-gray-50 border-b border-gray-200">
                            <button
                                onClick={() => setPreviewZoom(prev => Math.max(30, prev - 10))}
                                className="p-2 bg-white rounded-lg border border-gray-200 hover:bg-gray-50"
                            >
                                <ZoomOut className="h-4 w-4 text-gray-600" />
                            </button>
                            <span className="text-sm font-medium text-gray-600 w-12 text-center">
                                {previewZoom}%
                            </span>
                            <button
                                onClick={() => setPreviewZoom(prev => Math.min(150, prev + 10))}
                                className="p-2 bg-white rounded-lg border border-gray-200 hover:bg-gray-50"
                            >
                                <ZoomIn className="h-4 w-4 text-gray-600" />
                            </button>
                        </div>

                        {/* Vista previa scrolleable */}
                        <div className="flex-1 overflow-auto p-4 bg-gray-100">
                            <div className="flex justify-center">
                                <div 
                                    className="bg-white shadow-xl rounded-lg overflow-hidden" 
                                    style={{ 
                                        transform: `scale(${previewZoom / 100})`, 
                                        transformOrigin: 'top center', 
                                        transition: 'transform 0.2s' 
                                    }}
                                >
                                    <div className="max-w-3xl">
                                        {TemplateComponent && (
                                            <TemplateComponent data={templateData} isPreview={true} />
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="p-4 border-t border-gray-200 bg-white flex-shrink-0">
                            <button
                                onClick={() => setShowMobilePreview(false)}
                                className="w-full py-3 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 transition-colors"
                            >
                                Cerrar Vista Previa
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
