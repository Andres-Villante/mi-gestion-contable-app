// Productos.jsx - Formulario rediseñado con flujo claro por pasos
// VERSIÓN ACTUALIZADA CON: Modal de edición, Exportar Receta, Productos completos por defecto

import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from 'react-router-dom';
import { Search, Layers, Plus, Trash2, Calculator, Edit3, Save, X, Package, AlertCircle, CheckCircle, AlertTriangle, Clock, Info, Lightbulb, LayoutGrid, List, ChevronUp, ChevronDown, Eye, Check, Download, BookOpen, FileText } from "lucide-react";
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../../firebase';
import ModalQRCompartir from './ModalQRCompartir';
import { useBusiness } from "../../contexts/BusinessContext";
import { useInsumos } from "../../hooks/useBusinessData";
import { registrarHito } from "../../utils/medicion";
import { unidadRecetaPorDefecto } from "../../utils/unidades";
import { buscarInsumo, costoIngrediente, problemaIngrediente } from "../../utils/costos";
import { categoriasProductosIniciales } from "../../utils/businessTypes";
import { soloDecimal } from "../../utils/numeros";
import { useAvisoBreve } from "../../components/common/AvisoBreve";
import { doc, getDoc, updateDoc, collection, addDoc, onSnapshot, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import EmptyStateCategories from '../../components/common/EmptyStateCategories';
import InfoModalProductos from '../../components/infoModals/InfoModalProductos';

const normalizeText = (text) =>
    text.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const formatCurrency = (value) =>
    (parseFloat(value) || 0).toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

// ─── Modal para Exportar Receta ───────────────────────────────────────────

function ModalExportarReceta({ isOpen, onClose, producto }) {
    const [pasos, setPasos] = useState(producto?.pasos || [{ numero: 1, descripcion: "" }]);
    const [mostrarPasos, setMostrarPasos] = useState(false);
    const [loadingPDF, setLoadingPDF] = useState(false);
    const [showQRModal, setShowQRModal] = useState(false);
    const [pdfUrl, setPdfUrl] = useState("");

    // Este modal no se desmonta entre aperturas: sin este reset, los pasos
    // escritos para un producto quedaban pegados al exportar la receta de otro.
    useEffect(() => {
        setPasos(producto?.pasos || [{ numero: 1, descripcion: "" }]);
        setMostrarPasos(false);
        setShowQRModal(false);
        setPdfUrl("");
    }, [producto?.id]);

    const agregarPaso = () => {
        setPasos([...pasos, { numero: pasos.length + 1, descripcion: "" }]);
    };
    const eliminarPaso = (idx) => {
        setPasos(pasos.filter((_, i) => i !== idx).map((p, i) => ({ ...p, numero: i + 1 })));
    };
    const actualizarPaso = (idx, descripcion) => {
        const nuevos = [...pasos];
        nuevos[idx].descripcion = descripcion;
        setPasos(nuevos);
    };

    const exportarRecetaPDF = async () => {
        setLoadingPDF(true);
        try {
            const doc = new jsPDF();
            const color = [59, 130, 246]; // azul
            doc.setFillColor(...color);
            doc.rect(0, 0, 210, 40, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(22);
            doc.setFont(undefined, 'bold');
            doc.text("RECETA", 15, 20);
            doc.setFontSize(13);
            doc.setFont(undefined, 'normal');
            doc.text(producto.nombre || '', 15, 32);
            doc.setFontSize(10);
            doc.setTextColor(60, 60, 60);
            let y = 50;
            doc.setFont(undefined, 'bold');
            doc.text("Información del producto", 15, y);
            doc.setFont(undefined, 'normal');
            y += 7;
            doc.text(`Categoría: ${producto.categoria || ''}`, 15, y);
            y += 6;
            doc.text(`Tipo: ${producto.tipoVenta === 'porcion' ? `Por porción (Rinde ${producto.porcionesRinde})` : 'Producto Completo'}`, 15, y);
            y += 6;
            // Se eliminaron del PDF: Precio de venta, Costo total, Ganancia y Margen
            y += 10;
            autoTable(doc, {
                startY: y,
                head: [["Ingrediente", "Cantidad", "Unidad"]],
                body: (producto.ingredientes || []).map(ing => [ing.insumo, ing.cantidad, ing.unidad]),
                theme: 'grid',
                headStyles: { fillColor: color, textColor: [255,255,255], fontStyle: 'bold', fontSize: 10 },
                bodyStyles: { fontSize: 10 },
                margin: { left: 15, right: 15 },
                tableWidth: 180
            });
            y = doc.lastAutoTable.finalY + 8;
            if (mostrarPasos && pasos.some(p => p.descripcion.trim())) {
                doc.setFont(undefined, 'bold');
                doc.text("Receta paso a paso", 15, y);
                doc.setFont(undefined, 'normal');
                y += 6;
                pasos.forEach((paso) => {
                    if (paso.descripcion.trim()) {
                        doc.text(`${paso.numero}. ${paso.descripcion}`, 15, y);
                        y += 6;
                    }
                });
            }

            // Pie de página QR
            // Subir PDF a Storage
            const pdfBlob = doc.output('blob');
            const nombreArchivo = `Receta_${(producto.nombre || '').replace(/\s+/g, '_')}_${Date.now()}`;
            const storagePath = `recetas/${nombreArchivo}.pdf`;
            const pdfRef = ref(storage, storagePath);
            await uploadBytes(pdfRef, pdfBlob);
            const url = await getDownloadURL(pdfRef);
            setPdfUrl(url);
            setShowQRModal(true);
        } catch (e) {
            alert("Error generando PDF");
        } finally {
            setLoadingPDF(false);
        }
    };

    if (!isOpen) return null;

    return (
        <>
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[70] p-4">
                <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-scale-in">
                    <div className="p-6 border-b sticky top-0 bg-white">
                        <div className="flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <div className="bg-blue-100 p-3 rounded-lg">
                                    <BookOpen className="h-5 w-5 text-blue-600" />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-800">Exportar Receta</h2>
                                    <p className="text-sm text-gray-600 mt-1">{producto.nombre}</p>
                                </div>
                            </div>
                            <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
                        </div>
                    </div>
                    <div className="p-6 space-y-6">
                        {/* Información del producto */}
                        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-4 rounded-xl border border-blue-200">
                            <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                                <Package className="h-4 w-4 text-blue-600" />
                                Información del Producto
                            </h3>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-white p-3 rounded-lg">
                                    <div className="text-xs text-gray-500 mb-1">Categoría</div>
                                    <div className="font-semibold text-gray-800">{producto.categoria}</div>
                                </div>
                                <div className="bg-white p-3 rounded-lg">
                                    <div className="text-xs text-gray-500 mb-1">Tipo</div>
                                    <div className="font-semibold text-gray-800">
                                        {producto.tipoVenta === 'porcion' ? `Por porción (Rinde ${producto.porcionesRinde})` : 'Completo'}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Ingredientes */}
                        <div>
                            <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                                <Layers className="h-4 w-4 text-primary-600" />
                                Ingredientes ({producto.ingredientes?.length || 0})
                            </h3>
                            <div className="space-y-2 bg-gray-50 p-4 rounded-xl border border-gray-200">
                                {producto.ingredientes?.map((ing, idx) => (
                                    <div key={idx} className="flex items-center justify-between p-2 bg-white rounded-lg border-2 border-primary-400">
                                        <span className="text-sm text-gray-700">
                                            <strong>{ing.cantidad}</strong> {ing.unidad} de <strong>{ing.insumo}</strong>
                                        </span>
                                        <span className="text-xs text-gray-500">✓</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Pasos de preparación (Opcional) */}
                        <div>
                            <button
                                onClick={() => setMostrarPasos(!mostrarPasos)}
                                className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border-2 border-dashed border-amber-300 hover:border-amber-500 transition-all"
                            >
                                <div className="flex items-center gap-2">
                                    <FileText className="h-4 w-4 text-amber-600" />
                                    <span className="font-semibold text-amber-900">
                                        {mostrarPasos ? 'Ocultar' : 'Agregar'} pasos de preparación (opcional)
                                    </span>
                                </div>
                                <ChevronDown size={18} className={`text-amber-600 transition-transform ${mostrarPasos ? 'rotate-180' : ''}`} />
                            </button>

                            {mostrarPasos && (
                                <div className="mt-4 space-y-3">
                                    {pasos.map((paso, idx) => (
                                        <div key={idx} className="flex gap-3 items-start">
                                            <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center">
                                                <span className="text-white font-bold text-sm">{paso.numero}</span>
                                            </div>
                                            <div className="flex-1">
                                                <textarea
                                                    value={paso.descripcion}
                                                    onChange={(e) => actualizarPaso(idx, e.target.value)}
                                                    placeholder={`Descripción del paso ${paso.numero}...`}
                                                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-blue-400 focus:outline-none resize-none"
                                                    rows="2"
                                                />
                                            </div>
                                            {pasos.length > 1 && (
                                                <button
                                                    onClick={() => eliminarPaso(idx)}
                                                    className="flex-shrink-0 p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                    <button
                                        onClick={agregarPaso}
                                        className="w-full py-2 border-2 border-dashed border-blue-300 rounded-lg text-blue-600 font-semibold hover:bg-blue-50 transition-colors flex items-center justify-center gap-2"
                                    >
                                        <Plus size={16} /> Agregar otro paso
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="p-6 border-t bg-gray-50 flex gap-3">
                        <button
                            onClick={onClose}
                            className="flex-1 px-6 py-3 rounded-lg border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-100 transition-all"
                        >
                            Cancelar
                        </button>
                        <button
                            onClick={exportarRecetaPDF}
                            className="flex-1 px-6 py-3 rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                            disabled={loadingPDF}
                        >
                            <Download size={18} />
                            {loadingPDF ? 'Generando PDF...' : 'Descargar Receta (PDF)'}
                        </button>
                    </div>
                </div>
            </div>
            {/* Modal QR para compartir PDF */}
            <ModalQRCompartir isOpen={showQRModal} onClose={() => setShowQRModal(false)} cotizacion={{ pdfUrl }} />
        </>
    );
}



// Aviso debajo de un ingrediente con problema (ver problemaIngrediente en utils/costos.js)
function AvisoIngrediente({ problema }) {
    if (problema === "falta") {
        return <p className="mt-1 text-xs font-semibold text-red-600">No está en tus Insumos: cuesta $0. Elegilo de la lista o cargalo en Insumos.</p>;
    }
    if (problema === "unidad") {
        return <p className="mt-1 text-xs font-semibold text-amber-700">La unidad no coincide con la del insumo: revisá el costo o elegí otra unidad.</p>;
    }
    return null;
}

// Cambia cada ingrediente al nombre exacto de su insumo ("harina 0000" → "Harina 0000"),
// así si después se renombra el insumo, la receta se actualiza sola
const conNombresDeInsumos = (ingredientes, insumos) =>
    ingredientes.map(ing => {
        const insumo = buscarInsumo(insumos, ing.insumo);
        return insumo ? { ...ing, insumo: insumo.name } : ing;
    });

// Nombres de los ingredientes que no están en Insumos
const ingredientesQueFaltan = (ingredientes, insumos) =>
    ingredientes.filter(ing => problemaIngrediente(ing, insumos) === "falta").map(ing => ing.insumo.trim());

// ─── Modal para Editar Producto (SIN SCROLL) ──────────────────────────────

function ModalEditarProducto({ isOpen, onClose, producto, onGuardar, categorias, insumos, unidadesDisponibles }) {
    const [nombre, setNombre] = useState("");
    const [categoria, setCategoria] = useState("");
    const [tipoVenta, setTipoVenta] = useState("completo");
    const [porcionesRinde, setPorcionesRinde] = useState("1");
    const [precioVenta, setPrecioVenta] = useState("");
    const [ingredientes, setIngredientes] = useState([]);
    const [showSugerencias, setShowSugerencias] = useState({});
    const [validationError, setValidationError] = useState("");
    const [faltantesAvisados, setFaltantesAvisados] = useState(false); // ya se avisó que hay ingredientes que no están en Insumos

    useEffect(() => {
        if (producto) {
            setNombre(producto.nombre || "");
            setCategoria(producto.categoria || (categorias[0] || ""));
            setTipoVenta(producto.tipoVenta || "completo");
            setPorcionesRinde(String(Number(producto.porcionesRinde || 1)));
            setPrecioVenta(Number(producto.precioVenta) > 0 ? String(producto.precioVenta) : "");
            setIngredientes(producto.ingredientes ? producto.ingredientes.map(i => ({ ...i })) : []);
            setValidationError("");
        }
    }, [producto]);

    if (!isOpen) return null;

    const normalize = (text) =>
        (text || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    const mapInsumoUnit = (unit) => {
        const u = (unit || "").toLowerCase();
        if (u === "kg" || u === "kilo") return "kilo";
        if (u === "grs" || u === "g") return "grs";
        if (u === "litro" || u === "l") return "litro";
        if (u === "ml") return "ml";
        return "unidad";
    };

    const getAllowedUnits = (insumoName) => {
        const insumo = insumos.find(i => normalize(i.name || "") === normalize(insumoName || ""));
        if (!insumo) return unidadesDisponibles;
        const det = mapInsumoUnit(insumo.unit);
        if (det === "kilo" || det === "grs") return unidadesDisponibles.filter(u => u.value === "kilo" || u.value === "grs");
        if (det === "litro" || det === "ml") return unidadesDisponibles.filter(u => u.value === "litro" || u.value === "ml");
        return unidadesDisponibles.filter(u => u.value === "unidad");
    };

    const calcularCostoIngrediente = (ing) => costoIngrediente(ing, insumos);

    const costoRecetaTotal = ingredientes
        .filter(ing => ing.insumo && ing.cantidad && parseFloat(ing.cantidad) > 0)
        .reduce((sum, ing) => sum + calcularCostoIngrediente(ing), 0);

    const porcionesNum = parseFloat(porcionesRinde) || 1;
    const precioNum = parseFloat(precioVenta) || 0;
    const costoPorUnidad = tipoVenta === "porcion" ? costoRecetaTotal / porcionesNum : costoRecetaTotal;
    const ganancia = precioNum > 0 ? precioNum - costoPorUnidad : 0; // sin precio no hay ganancia que mostrar
    const margen = precioNum > 0 ? (ganancia / precioNum) * 100 : 0;

    const actualizarIngrediente = (idx, campo, valor) => {
        setFaltantesAvisados(false);
        setIngredientes(prev => {
            const next = [...prev];
            const actual = { ...next[idx], [campo]: valor };
            if (campo === "insumo") {
                const found = insumos.find(i => normalize(i.name || "") === normalize(valor || ""));
                // Las recetas se escriben en gramos y ml: un insumo en kg arranca en gramos
                if (found) actual.unidad = unidadRecetaPorDefecto(found.unit);
            }
            const allowed = getAllowedUnits(actual.insumo).map(u => u.value);
            if (!allowed.includes(actual.unidad)) actual.unidad = allowed[0] || "unidad";
            next[idx] = actual;
            return next;
        });
    };

    const agregarIngrediente = () =>
        setIngredientes(prev => [...prev, { insumo: "", cantidad: "", unidad: "unidad" }]);

    const eliminarIngrediente = (idx) =>
        setIngredientes(prev => prev.filter((_, i) => i !== idx));

    const handleGuardar = () => {
        const ingsValidos = ingredientes.filter(
            ing => ing.insumo && ing.cantidad && parseFloat(ing.cantidad) > 0
        );

        if (!nombre.trim()) { setValidationError("Falta el nombre del producto."); return; }
        if (ingsValidos.length === 0) { setValidationError("Agregá al menos un ingrediente con nombre y cantidad válidos."); return; }
        // Ingredientes que no están en Insumos (ej. agua): se avisa, y si igual querés, se guardan en $0
        const faltan = ingredientesQueFaltan(ingsValidos, insumos);
        if (faltan.length > 0 && !faltantesAvisados) {
            setValidationError(`No están en tus Insumos, así que van a costar $0: ${faltan.join(", ")}. Elegilos de la lista o cargalos en Insumos; si está bien así (ej. el agua), tocá Guardar otra vez.`);
            setFaltantesAvisados(true);
            return;
        }
        if (parseFloat(precioVenta) < 0) { setValidationError("El precio de venta no puede ser negativo. Si todavía no lo sabés, dejalo vacío."); return; }
        if (tipoVenta === "porcion" && (isNaN(porcionesNum) || porcionesNum <= 0)) { setValidationError("Las porciones que rinde deben ser mayor que cero."); return; }
        setValidationError("");

        const datos = {
            ...producto,
            nombre: nombre.trim(),
            categoria,
            tipoVenta,
            precioVenta: precioNum,
            ingredientes: conNombresDeInsumos(ingsValidos, insumos),
            costoReceta: costoRecetaTotal,
            costo: costoPorUnidad,
            ganancia,
            margen,
            ...(tipoVenta === "porcion" ? { porcionesRinde: porcionesNum } : { porcionesRinde: null }),
        };

        onGuardar(datos);
    };

    const esEnPerdida = precioNum > 0 && ganancia < 0;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[70] p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-scale-in">

                {/* Header */}
                <div className="p-6 border-b sticky top-0 bg-white z-10">
                    <div className="flex justify-between items-center">
                        <div>
                            <h2 className="text-2xl font-bold text-gray-800">Editar Producto</h2>
                            <p className="text-sm text-gray-500 mt-0.5">{producto?.nombre}</p>
                        </div>
                        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                            <X size={24} />
                        </button>
                    </div>
                </div>

                <div className="p-6 space-y-6">

                    {/* Nombre y categoría */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">
                                Nombre del producto <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={nombre}
                                onChange={e => setNombre(e.target.value)}
                                className="w-full px-4 py-3 border-2 border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm"
                                placeholder="Nombre del producto"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Categoría</label>
                            <select
                                value={categoria}
                                onChange={e => setCategoria(e.target.value)}
                                className="w-full px-4 py-3 border-2 border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm"
                            >
                                {categorias.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                            </select>
                        </div>
                    </div>

                    {/* Tipo de venta */}
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-3">Tipo de venta</label>
                        <div className="grid grid-cols-2 gap-3">
                            {[
                                { value: "completo", label: "Producto completo", emoji: "🎂" },
                                { value: "porcion", label: "Por porción", emoji: "🍪" },
                            ].map(opt => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => setTipoVenta(opt.value)}
                                    className={`p-3 rounded-xl border-2 text-left transition-all ${
                                        tipoVenta === opt.value
                                            ? "border-primary-500 bg-primary-50"
                                            : "border-gray-200 hover:border-primary-300"
                                    }`}
                                >
                                    <div className="flex items-center gap-2">
                                        <span>{opt.emoji}</span>
                                        <span className={`font-semibold text-sm ${tipoVenta === opt.value ? "text-primary-700" : "text-gray-700"}`}>
                                            {opt.label}
                                        </span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Porciones y precio */}
                    <div className={`grid gap-4 ${tipoVenta === "porcion" ? "grid-cols-2" : "grid-cols-1"}`}>
                        {tipoVenta === "porcion" && (
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Porciones que rinde</label>
                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={porcionesRinde}
                                    onChange={e => setPorcionesRinde(e.target.value)}
                                    onWheel={e => e.currentTarget.blur()}
                                    className="w-full px-4 py-3 border-2 border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm text-center font-semibold"
                                    placeholder="Ej: 20"
                                />
                            </div>
                        )}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">
                                {tipoVenta === "porcion" ? "Precio por porción" : "Precio de venta"} <span className="font-normal text-gray-500">(opcional)</span>
                            </label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-semibold">$</span>
                                <input
                                    type="text" inputMode="decimal"
                                    step="0.01"
                                    value={precioVenta}
                                    onChange={e => setPrecioVenta(soloDecimal(e.target.value))}
                                    onWheel={e => e.currentTarget.blur()}
                                    className="w-full pl-9 pr-4 py-3 border-2 border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm font-semibold"
                                    placeholder="0.00"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Resultado financiero en tiempo real */}
                    {precioNum > 0 && (
                        <div className={`rounded-xl p-4 border-2 ${esEnPerdida ? "bg-red-50 border-red-200" : "bg-green-50 border-green-200"}`}>
                            {esEnPerdida && (
                                <div className="flex items-center gap-2 mb-3 text-red-700 text-sm font-semibold">
                                    <AlertCircle size={16} />
                                    El precio está por debajo del costo
                                </div>
                            )}
                            <div className="grid grid-cols-3 gap-3 text-center">
                                <div>
                                    <div className="text-xs text-gray-500 mb-1">Costo unit.</div>
                                    <div className="font-bold text-red-600">${formatCurrency(costoPorUnidad)}</div>
                                </div>
                                <div>
                                    <div className="text-xs text-gray-500 mb-1">Ganancia</div>
                                    <div className={`font-bold ${ganancia >= 0 ? "text-green-600" : "text-red-600"}`}>
                                        {ganancia < 0 ? '-' : ''}${formatCurrency(Math.abs(ganancia))}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-gray-500 mb-1">Margen</div>
                                    <div className={`font-bold ${margen >= 0 ? "text-blue-600" : "text-red-600"}`}>
                                        {margen.toFixed(1)}%
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Ingredientes */}
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-3">
                            Receta / Ingredientes
                        </label>
                        <div className="space-y-3">
                            {ingredientes.map((ing, idx) => {
                                const costo = calcularCostoIngrediente(ing);
                                const allowedUnits = getAllowedUnits(ing.insumo);
                                const problema = problemaIngrediente(ing, insumos);
                                return (
                                    <div key={idx} className={`grid grid-cols-12 gap-2 items-center bg-gray-50 rounded-lg p-3 border ingrediente-input ${problema === "falta" ? "border-red-300" : "border-primary-100"}`}>
                                        {/* Insumo */}
                                        <div className="relative col-span-4">
                                            <input
                                                type="text"
                                                className={`w-full border-2 px-3 py-2 rounded-lg outline-none focus:ring-2 focus:ring-primary-500 text-sm ${problema === "falta" ? "border-red-400 bg-red-50" : "border-primary-300"}`}
                                                placeholder="Buscar insumo..."
                                                value={ing.insumo}
                                                onChange={e => {
                                                    actualizarIngrediente(idx, "insumo", e.target.value);
                                                    setShowSugerencias(p => ({ ...p, [idx]: true }));
                                                }}
                                                onFocus={() => setShowSugerencias(p => ({ ...p, [idx]: true }))}
                                            />
                                            {showSugerencias[idx] && ing.insumo && (
                                                <div className="absolute z-20 w-full mt-1 bg-white border border-primary-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                                                    {insumos
                                                        .filter(i => normalize(i.name).includes(normalize(ing.insumo)))
                                                        .slice(0, 10)
                                                        .map(insumo => (
                                                            <div
                                                                key={insumo.id}
                                                                className="p-3 hover:bg-primary-50 cursor-pointer border-b border-primary-100 last:border-b-0"
                                                                onClick={() => {
                                                                    actualizarIngrediente(idx, "insumo", insumo.name);
                                                                    setShowSugerencias(p => ({ ...p, [idx]: false }));
                                                                }}
                                                            >
                                                                <div className="flex justify-between items-center">
                                                                    <span className="font-medium text-gray-800 text-sm">{insumo.name}</span>
                                                                    <div className="text-right">
                                                                        <div className="text-xs font-semibold text-primary-600">${formatCurrency(insumo.cost)}</div>
                                                                        <div className="text-[10px] text-gray-500">por {insumo.unit}</div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    {insumos.filter(i => normalize(i.name).includes(normalize(ing.insumo))).length === 0 && (
                                                        <div className="p-3 text-gray-500 text-xs">No se encontraron insumos</div>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* Cantidad */}
                                        <input
                                            type="text" inputMode="decimal"
                                            step="0.01"
                                            className="col-span-2 border-2 border-primary-300 px-3 py-2 rounded-lg outline-none focus:ring-2 focus:ring-primary-500 text-sm text-center"
                                            placeholder="Cant."
                                            value={ing.cantidad}
                                            onChange={e => actualizarIngrediente(idx, "cantidad", soloDecimal(e.target.value))}
                                            onWheel={e => e.currentTarget.blur()}
                                        />

                                        {/* Unidad */}
                                        <select
                                            className="col-span-2 border-2 border-primary-300 px-2 py-2 rounded-lg outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                                            value={ing.unidad}
                                            onChange={e => actualizarIngrediente(idx, "unidad", e.target.value)}
                                        >
                                            {allowedUnits.map(u => (
                                                <option key={u.value} value={u.value}>{u.label}</option>
                                            ))}
                                        </select>

                                        {/* Costo calculado */}
                                        <div className="col-span-3 px-2 py-2 rounded-lg text-center font-semibold text-sm border-2 border-primary-200 bg-primary-50 text-primary-700">
                                            ${formatCurrency(costo)}
                                        </div>

                                        {/* Eliminar */}
                                        <button
                                            onClick={() => eliminarIngrediente(idx)}
                                            className="col-span-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg p-2 transition-colors flex justify-center"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                        {problema && <div className="col-span-12"><AvisoIngrediente problema={problema} /></div>}
                                    </div>
                                );
                            })}
                        </div>

                        <button
                            onClick={agregarIngrediente}
                            className="mt-3 w-full py-2 px-4 border-2 border-dashed border-primary-300 rounded-xl hover:border-primary-500 hover:bg-primary-50 transition-all flex items-center justify-center text-primary-600 font-semibold text-sm"
                        >
                            <Plus className="h-4 w-4 mr-2" /> Agregar ingrediente
                        </button>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 border-t bg-gray-50 sticky bottom-0">
                    {validationError && (
                        <div className="mb-3 flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
                            <AlertCircle size={16} className="flex-shrink-0" />
                            {validationError}
                        </div>
                    )}
                    <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 px-6 py-3 rounded-lg border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-100 transition-all"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={handleGuardar}
                        className="flex-1 px-6 py-3 rounded-lg bg-primary-500 text-white font-semibold hover:bg-primary-600 transition-all flex items-center justify-center gap-2"
                    >
                        <Save size={18} />
                        Guardar cambios
                    </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ─── Modales ─────────────────────────────────────────────────────────────────

function ConfirmModal({ isOpen, onClose, onConfirm, title, message, type = "warning" }) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-scale-in">
                <div className="p-6 border-b">
                    <h3 className="text-xl font-bold text-gray-800 text-center">{title}</h3>
                </div>
                <div className="p-6">
                    <p className="text-gray-600 text-center whitespace-pre-line">{message}</p>
                </div>
                <div className="p-6 pt-0 flex gap-3">
                    <button onClick={onClose} className="flex-1 bg-gray-200 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-300 transition-colors font-medium">Cancelar</button>
                    <button
                        onClick={() => { onConfirm(); onClose(); }}
                        className={`flex-1 px-4 py-3 rounded-lg transition-colors font-medium text-white ${type === 'danger' ? 'bg-red-500 hover:bg-red-600' : 'bg-primary-500 hover:bg-primary-600'}`}
                    >Confirmar</button>
                </div>
            </div>
        </div>
    );
}

function AlertModal({ isOpen, onClose, title, message, type = "error" }) {
    if (!isOpen) return null;
    const icons = {
        error: <AlertCircle className="h-12 w-12 text-red-500" />,
        success: <CheckCircle className="h-12 w-12 text-green-500" />,
        warning: <AlertTriangle className="h-12 w-12 text-yellow-500" />,
        info: <AlertCircle className="h-12 w-12 text-blue-500" />
    };
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-scale-in">
                <div className="p-6 border-b">
                    <div className="flex flex-col items-center text-center">
                        {icons[type]}
                        <h3 className="text-xl font-bold text-gray-800 mt-4">{title}</h3>
                    </div>
                </div>
                <div className="p-6">
                    <p className="text-gray-600 text-center whitespace-pre-line">{message}</p>
                </div>
                <div className="p-6 pt-0">
                    <button onClick={onClose} className="w-full bg-primary-500 text-white px-4 py-3 rounded-lg hover:bg-primary-600 transition-colors font-medium">Entendido</button>
                </div>
            </div>
        </div>
    );
}

function PriceUpdateWarningModal({ isOpen, onClose, onConfirm, productoName }) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full animate-scale-in">
                <div className="p-6 border-b bg-gradient-to-r from-yellow-50 to-orange-50">
                    <div className="flex items-center justify-center mb-4">
                        <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center">
                            <Clock className="h-8 w-8 text-yellow-600" />
                        </div>
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 text-center">Actualizar Precio de Venta</h3>
                </div>
                <div className="p-6">
                    <p className="text-gray-700 font-medium mb-4 text-center">
                        Estás por actualizar el precio de venta de: <strong>{productoName}</strong>
                    </p>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                        <div className="flex items-start">
                            <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5 mr-3 flex-shrink-0" />
                            <div className="text-sm text-yellow-800">
                                <p className="font-semibold mb-2">⚠️ Impacto en las ventas:</p>
                                <ul className="space-y-1 list-disc list-inside">
                                    <li><strong>Ventas futuras:</strong> Se calcularán con el nuevo precio</li>
                                    <li><strong>Ventas pasadas:</strong> Mantendrán el precio anterior</li>
                                    <li><strong>Costos:</strong> Se recalcularán según ingredientes</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                    <p className="text-gray-600 text-sm text-center">¿Estás seguro que deseas continuar?</p>
                </div>
                <div className="p-6 pt-0 flex gap-3">
                    <button onClick={onClose} className="flex-1 bg-gray-200 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-300 transition-colors font-medium">Cancelar</button>
                    <button onClick={() => { onConfirm(); onClose(); }} className="flex-1 bg-yellow-600 text-white px-4 py-3 rounded-lg hover:bg-yellow-700 transition-colors font-medium">Actualizar Precio</button>
                </div>
            </div>
        </div>
    );
}

// ─── Hook de productos ────────────────────────────────────────────────────────

const useProductos = () => {
    const { currentBusiness, getCollectionPath } = useBusiness();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!currentBusiness?.id) { setData([]); setLoading(false); return; }
        if (data.length === 0) setLoading(true);
        const collectionRef = collection(db, getCollectionPath('productos'));
        const unsubscribe = onSnapshot(collectionRef,
            (snapshot) => {
                setData(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                setLoading(false); setError(null);
            },
            (err) => { console.error('Error cargando productos:', err); setError(err.message); setLoading(false); }
        );
        return () => unsubscribe();
    }, [currentBusiness?.id, getCollectionPath]);

    const addItem = async (productoData) => {
        if (!currentBusiness?.id) throw new Error('No hay negocio seleccionado');
        const docRef = await addDoc(collection(db, getCollectionPath('productos')), {
            ...productoData, businessId: currentBusiness.id,
            createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
        });
        registrarHito(currentBusiness.id, 'primerProducto');
        return docRef;
    };

    const updateItem = async (id, updates) => {
        if (!currentBusiness?.id) throw new Error('No hay negocio seleccionado');
        return await updateDoc(doc(db, getCollectionPath('productos'), id), { ...updates, updatedAt: new Date().toISOString() });
    };

    const deleteItem = async (id) => {
        if (!currentBusiness?.id) throw new Error('No hay negocio seleccionado');
        return await deleteDoc(doc(db, getCollectionPath('productos'), id));
    };

    return { data, loading, error, addItem, updateItem, deleteItem };
};

// ─── Constantes ───────────────────────────────────────────────────────────────

const unidadesDisponibles = [
    { value: "unidad", label: "Unidad" },
    { value: "grs", label: "Gramos" },
    { value: "kilo", label: "Kilos" },
    { value: "ml", label: "Mililitros" },
    { value: "litro", label: "Litros" }
];

const PRODUCTOS_VIEW_STORAGE_KEY = "productos_vista_preferida";

// ─── FancyDropdown ────────────────────────────────────────────────────────────

function FancyDropdown({ label, value, onChange, options, required = false, placeholder = "Seleccionar...", showLabel = true, compact = false, containerClassName = "", menuMaxHeightClass = "max-h-56" }) {
    const [isOpen, setIsOpen] = useState(false);
    const [openUpwards, setOpenUpwards] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => { if (containerRef.current && !containerRef.current.contains(e.target)) setIsOpen(false); };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        const update = () => {
            if (!containerRef.current) return;
            const rect = containerRef.current.getBoundingClientRect();
            const estimatedMenuHeight = Math.min(options.length * 42 + 8, 224) + 16;
            setOpenUpwards(window.innerHeight - rect.bottom < estimatedMenuHeight && rect.top > window.innerHeight - rect.bottom);
        };
        update();
        window.addEventListener("resize", update);
        window.addEventListener("scroll", update, true);
        return () => { window.removeEventListener("resize", update); window.removeEventListener("scroll", update, true); };
    }, [isOpen, options.length]);

    const selectedOption = options.find(o => o.value === value);

    return (
        <div ref={containerRef} className={`relative ${containerClassName}`}>
            {showLabel && <label className="block text-gray-700 text-xs sm:text-sm font-bold mb-2">{label} {required && <span className="text-red-500">*</span>}</label>}
            <button
                type="button"
                onClick={() => setIsOpen(p => !p)}
                className={`w-full flex items-center justify-between border-2 outline-none transition-all text-left ${compact ? "px-2.5 py-2 rounded-lg text-xs" : "px-3 py-3 sm:px-4 sm:py-3 rounded-lg text-sm"} ${isOpen ? "border-primary-500 ring-2 ring-primary-100 bg-white" : "border-primary-200 bg-gradient-to-b from-white to-gray-50 hover:border-primary-400"}`}
                aria-haspopup="listbox" aria-expanded={isOpen}
            >
                <span className={`truncate ${selectedOption ? "text-gray-800" : "text-gray-500"}`}>{selectedOption?.label || placeholder}</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180 text-primary-500" : "text-gray-500"}`} />
            </button>
            {isOpen && (
                <div className={`absolute z-40 w-full bg-white border border-primary-200 rounded-xl shadow-xl overflow-hidden ${openUpwards ? "bottom-full mb-2" : "top-full mt-2"}`}>
                    <div className={`${menuMaxHeightClass} overflow-y-auto py-1`}>
                        {options.map(option => {
                            const isSelected = option.value === value;
                            return (
                                <button key={option.value} type="button"
                                    onClick={() => { onChange(option.value); setIsOpen(false); }}
                                    className={`w-full ${compact ? "px-2.5 py-2 text-xs" : "px-3 sm:px-4 py-2.5 text-xs sm:text-sm"} text-left flex items-center justify-between transition-colors ${isSelected ? "bg-primary-50 text-primary-700 font-semibold" : "text-gray-700 hover:bg-gray-50"}`}
                                    role="option" aria-selected={isSelected}
                                >
                                    <span className="truncate">{option.label}</span>
                                    {isSelected && <Check className="h-4 w-4 flex-shrink-0" />}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Vista Tabla ──────────────────────────────────────────────────────────────

function VistaTablaProductos({ categorias, productosFiltrados, onDuplicar, onEditar, onEliminar, onVerIngredientes, onExportarReceta, productRefs }) {
    const [sortConfig, setSortConfig] = useState({ key: 'nombre', dir: 'asc' });
    const handleSort = (key) => setSortConfig(prev => ({ key, dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc' }));

    const SortIcon = ({ col }) => {
        if (sortConfig.key !== col) return <ChevronUp className="h-3 w-3 text-gray-300" />;
        return sortConfig.dir === 'asc' ? <ChevronUp className="h-3 w-3 text-primary-500" /> : <ChevronDown className="h-3 w-3 text-primary-500" />;
    };

    const sortedProductos = [...productosFiltrados].sort((a, b) => {
        let valA = a[sortConfig.key] ?? '', valB = b[sortConfig.key] ?? '';
        if (['precioVenta', 'costo', 'ganancia', 'margen'].includes(sortConfig.key)) { valA = Number(valA || 0); valB = Number(valB || 0); }
        if (typeof valA === 'string') return sortConfig.dir === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
        return sortConfig.dir === 'asc' ? valA - valB : valB - valA;
    });

    const grouped = categorias.map(cat => ({ cat, items: sortedProductos.filter(p => p.categoria === cat) })).filter(g => g.items.length > 0);

    const ThBtn = ({ col, label, align = 'center' }) => {
        const alignClass = align === 'left' ? 'justify-start' : align === 'right' ? 'justify-end' : 'justify-center';
        return (
            <button onClick={() => handleSort(col)} className={`w-full flex items-center ${alignClass} gap-1 font-semibold text-gray-600 hover:text-primary-600 transition-colors text-xs uppercase tracking-wide whitespace-nowrap`}>
                {label} <SortIcon col={col} />
            </button>
        );
    };

    return (
        <div className="space-y-0">
            {grouped.map(({ cat, items }) => (
                <div key={cat}>
                    <div className="mb-4 pb-3 border-b-2 border-primary-200">
                        <h2 className="text-2xl font-bold text-primary-700 flex items-center gap-3">
                            <span className="w-2 h-8 bg-gradient-to-b from-primary-500 to-secondary-500 rounded-full"></span>
                            {cat}
                            <span className="text-sm font-normal text-gray-500 ml-2">({items.length} {items.length === 1 ? 'producto' : 'productos'})</span>
                        </h2>
                    </div>
                    <div className="bg-white rounded-2xl shadow-lg border border-primary-400 overflow-hidden mb-12">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[780px] table-fixed border-separate border-spacing-0">
                                <colgroup>
                                    <col style={{ width: '24%' }} /><col style={{ width: '12%' }} /><col style={{ width: '12%' }} />
                                    <col style={{ width: '12%' }} /><col style={{ width: '10%' }} /><col style={{ width: '12%' }} /><col style={{ width: '18%' }} />
                                </colgroup>
                                <thead>
                                    <tr className="bg-gradient-to-r from-primary-100 via-primary-50 to-secondary-100 border-b-2 border-primary-200">
                                        <th className="px-4 py-3 text-left border-b border-primary-200"><ThBtn col="nombre" label="Nombre" align="left" /></th>
                                        <th className="px-4 py-3 text-center border-b border-primary-200"><ThBtn col="precioVenta" label="Precio" /></th>
                                        <th className="px-4 py-3 text-center border-b border-primary-200"><ThBtn col="costo" label="Costo Unit." /></th>
                                        <th className="px-4 py-3 text-center border-b border-primary-200"><ThBtn col="ganancia" label="Ganancia" /></th>
                                        <th className="px-4 py-3 text-center border-b border-primary-200"><ThBtn col="margen" label="Margen" /></th>
                                        <th className="px-4 py-3 text-center border-b border-primary-200"><span className="block w-full text-center font-semibold text-gray-600 text-xs uppercase tracking-wide">Ingredientes</span></th>
                                        <th className="px-4 py-3 text-right border-b border-primary-200"><span className="block w-full text-right font-semibold text-gray-600 text-xs uppercase tracking-wide">Acciones</span></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.map((producto, idx) => (
                                        <tr key={producto.id} ref={el => { if (productRefs) productRefs.current[producto.id] = el; }}
                                            className={`transition-colors ${idx % 2 === 0 ? 'bg-white hover:bg-gray-50' : 'bg-gray-50/40 hover:bg-gray-50'}${idx !== 0 ? ' border-t-4 border-primary-200' : ''}`}>
                                            <td className="px-4 py-3 border-b border-primary-100">
                                                <div className="min-w-0">
                                                    <span className="font-semibold text-gray-800 text-sm truncate block">{producto.nombre}</span>
                                                    <span className="text-xs text-gray-500">
                                                        {producto.tipoVenta === 'porcion' ? `Rinde: ${Number(producto.porcionesRinde || 1).toFixed(0)}` : 'Completo'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-center border-b border-primary-100">
                                                {producto.sinPrecio
                                                    ? <span className="text-sm font-medium text-gray-400">Sin precio</span>
                                                    : <span className="text-base font-bold text-green-600">${formatCurrency(producto.precioVenta)}</span>}
                                                {producto.tipoVenta === 'porcion' && !producto.sinPrecio && <div className="text-[10px] text-gray-400">por porción</div>}
                                            </td>
                                            <td className="px-4 py-3 text-center border-b border-primary-100">
                                                <span className="text-sm font-semibold text-gray-700">${formatCurrency(producto.costo)}</span>
                                                {producto.tipoVenta === 'porcion' && <div className="text-[10px] text-gray-400">por porción</div>}
                                            </td>
                                            <td className="px-4 py-3 text-center border-b border-primary-100">
                                                {producto.sinPrecio
                                                    ? <span className="text-sm text-gray-400">—</span>
                                                    : <span className="text-sm font-bold text-primary-600">{(producto.ganancia || 0) < 0 ? '-' : ''}${formatCurrency(Math.abs(producto.ganancia || 0))}</span>}
                                                {producto.tipoVenta === 'porcion' && <div className="text-[10px] text-gray-400">por porción</div>}
                                            </td>
                                            <td className="px-4 py-3 text-center border-b border-primary-100">
                                                {producto.sinPrecio
                                                    ? <span className="text-sm text-gray-400">—</span>
                                                    : <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">{Number(producto.margen || 0).toFixed(1)}%</span>}
                                            </td>
                                            <td className="px-4 py-3 text-center border-b border-primary-100">
                                                <div className="flex items-center justify-center gap-2">
                                                    <span className="text-sm text-gray-700 font-medium">{producto.ingredientes?.length || 0}</span>
                                                    {producto.ingredientes?.length > 0 && (
                                                        <button onClick={() => onVerIngredientes(producto)} className="text-blue-500 hover:text-blue-700 transition-colors" title="Ver ingredientes"><Eye size={14} /></button>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 border-b border-primary-100">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button onClick={() => onDuplicar(producto)} className="text-green-600 hover:text-green-700 hover:bg-green-50 p-1.5 rounded-lg transition-colors" title="Duplicar"><Plus size={15} /></button>
                                                    <button onClick={() => onEditar(producto)} className="text-blue-500 hover:text-blue-700 hover:bg-blue-50 p-1.5 rounded-lg transition-colors" title="Editar"><Edit3 size={15} /></button>
                                                    {producto.ingredientes?.length > 0 && (
                                                        <button onClick={() => onExportarReceta(producto)} className="text-purple-500 hover:text-purple-700 hover:bg-purple-50 p-1.5 rounded-lg transition-colors" title="Exportar receta"><Download size={15} /></button>
                                                    )}
                                                    <button onClick={() => onEliminar(producto)} className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 rounded-lg transition-colors" title="Eliminar"><Trash2 size={15} /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            ))}
            {grouped.length === 0 && (
                <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                    <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-700 mb-2">No se encontraron productos</h3>
                    <p className="text-gray-500">Intentá con otros términos de búsqueda o filtros</p>
                </div>
            )}
        </div>
    );
}

// ─── Componente de paso numerado ──────────────────────────────────────────────

function StepHeader({ number, title, subtitle }) {
    return (
        <div className="flex items-center gap-3 mb-5">
            <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                {number}
            </div>
            <div>
                <h3 className="font-bold text-gray-800 text-sm sm:text-base">{title}</h3>
                {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
            </div>
        </div>
    );
}

// ─── Tarjeta de tipo de venta ─────────────────────────────────────────────────

function TipoVentaCard({ tipo, titulo, emoji, descripcion, ejemplo, tipoVenta, onSelect }) {
    const selected = tipoVenta === tipo;
    return (
        <button
            type="button"
            onClick={() => onSelect(tipo)}
            className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 ${selected
                ? 'border-primary-500 bg-primary-50 shadow-md'
                : 'border-gray-200 bg-white hover:border-primary-300 hover:bg-gray-50'
                }`}
        >
            <div className="flex items-start gap-3">
                <span className="text-2xl leading-none mt-0.5">{emoji}</span>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                        <span className={`font-bold text-sm sm:text-base ${selected ? 'text-primary-700' : 'text-gray-800'}`}>{titulo}</span>
                        <div className={`w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all ${selected ? 'border-primary-500 bg-primary-500' : 'border-gray-300'}`}>
                            {selected && <div className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{descripcion}</p>
                    <p className={`text-xs mt-2 font-medium ${selected ? 'text-primary-600' : 'text-gray-400'}`}>
                        Ej: {ejemplo}
                    </p>
                </div>
            </div>
        </button>
    );
}

// ─── Tarjeta de métrica financiera ────────────────────────────────────────────

function MetricCard({ label, value, color, prefix = "$" }) {
    const colors = {
        red: 'border-red-100 bg-red-50',
        green: 'border-green-100 bg-green-50',
        blue: 'border-blue-100 bg-blue-50',
        primary: 'border-primary-100 bg-primary-50',
    };
    const textColors = { red: 'text-red-600', green: 'text-green-600', blue: 'text-blue-600', primary: 'text-primary-600' };
    return (
        <div className={`rounded-xl p-4 ${colors[color]}`}>
            <div className="text-xs text-gray-500 mb-1.5 font-medium">{label}</div>
            <div className={`text-xl sm:text-2xl font-bold ${textColors[color]}`}>
                {prefix === '%'
                    ? `${typeof value === 'number' ? value.toFixed(1) : value}%`
                    : `${(parseFloat(value) || 0) < 0 ? '-' : ''}$${formatCurrency(Math.abs(parseFloat(value) || 0))}`}
            </div>
        </div>
    );
}

// ─── Componente principal ─────────────────────────────────────────────────────

export default function Productos() {
    const navigate = useNavigate();
    const { currentBusiness } = useBusiness();
    const { data: insumos, loading: loadingInsumos } = useInsumos();
    const { data: productos, addItem: addProducto, updateItem: updateProducto, deleteItem: deleteProducto, loading: loadingProductos } = useProductos();

    const [vistaActual, setVistaActual] = useState(() => {
        const saved = localStorage.getItem(PRODUCTOS_VIEW_STORAGE_KEY);
        return saved === 'table' ? 'table' : 'cards';
    });
    const [mostrarFormularioNuevo, setMostrarFormularioNuevo] = useState(true);
    // Categorías
    const [categorias, setCategorias] = useState(() => {
        const cached = sessionStorage.getItem(`categorias_productos_${currentBusiness?.id}`);
        return cached ? JSON.parse(cached) : [];
    });
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [newCategory, setNewCategory] = useState("");
    const [categoriasLoaded, setCategoriasLoaded] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);
    const [editCategoryName, setEditCategoryName] = useState("");

    // Formulario de producto
    const [nombreProducto, setNombreProducto] = useState("");
    const [tipoVenta, setTipoVenta] = useState("completo"); // "porcion" | "completo"
    const [porcionesReceta, setPortionesReceta] = useState("1");
    const [precioVentaPorcion, setPrecioVentaPorcion] = useState("");
    const [precioVentaCompleto, setPrecioVentaCompleto] = useState("");
    const [categoriaProducto, setCategoriaProducto] = useState("");
    const [ingredientes, setIngredientes] = useState([{ insumo: "", cantidad: "", unidad: "unidad" }]);

    const porcionesNum = parseFloat(porcionesReceta) || 1;

    // Filtros
    const [searchTerm, setSearchTerm] = useState("");
    const [categoriaFiltro, setCategoriaFiltro] = useState("");
    const [showSugerencias, setShowSugerencias] = useState({});
    const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);

    // Edición
    const [modoEdicion, setModoEdicion] = useState(false);
    const [productoEditando, setProductoEditando] = useState(null);
    const [showModalEditar, setShowModalEditar] = useState(false);

    // Modal ingredientes
    const [showIngredientesModal, setShowIngredientesModal] = useState(false);
    const [productoIngredientes, setProductoIngredientes] = useState(null);
    const [showExportarReceta, setShowExportarReceta] = useState(false);

    // Refs
    const productRefs = useRef({});

    // Modales
    const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: "", message: "", onConfirm: null, type: "warning" });
    const [alertModal, setAlertModal] = useState({ isOpen: false, title: "", message: "", type: "error" });
    const [showPriceWarningModal, setShowPriceWarningModal] = useState(false);
    const [pendingProductData, setPendingProductData] = useState(null);
    const [showInfoModal, setShowInfoModal] = useState(false);

    // Bloquear scroll cuando hay modal abierto
    useEffect(() => {
        const anyOpen = showInfoModal || showCategoryModal || confirmModal.isOpen || alertModal.isOpen || showIngredientesModal || showPriceWarningModal || showModalEditar || showExportarReceta;
        document.body.style.overflow = anyOpen ? 'hidden' : '';
        return () => { document.body.style.overflow = ''; };
    }, [showInfoModal, showCategoryModal, confirmModal.isOpen, alertModal.isOpen, showIngredientesModal, showPriceWarningModal, showModalEditar, showExportarReceta]);

    const showConfirm = (title, message, onConfirm, type = "warning") => setConfirmModal({ isOpen: true, title, message, onConfirm, type });
    const [aviso, mostrarAviso] = useAvisoBreve(); // aviso que se va solo (categoría creada)
    const showAlert = (title, message, type = "error") => setAlertModal({ isOpen: true, title, message, type });

    // Cerrar sugerencias al hacer click fuera
    useEffect(() => {
        const handler = (e) => {
            if (!e.target.closest('.ingrediente-input') && !e.target.closest('.search-input')) {
                setShowSugerencias({});
                setShowSearchSuggestions(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    useEffect(() => { localStorage.setItem(PRODUCTOS_VIEW_STORAGE_KEY, vistaActual); }, [vistaActual]);

    const scrollToProduct = (productId) => {
        const el = productRefs.current[productId];
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.style.backgroundColor = '#fef3c7';
            setTimeout(() => { el.style.backgroundColor = ''; }, 2000);
        }
    };

    // Cargar categorías
    useEffect(() => {
        const load = async () => {
            if (!currentBusiness?.id) { setCategoriasLoaded(true); return; }
            try {
                const snap = await getDoc(doc(db, 'businesses', currentBusiness.id));
                if (snap.exists()) {
                    let saved = snap.data().productosCategories || [];
                    // Negocio sin ninguna categoría (creado antes de que se precargaran): le cargamos las de su rubro
                    if (saved.length === 0) {
                        saved = categoriasProductosIniciales(snap.data().type);
                        updateDoc(doc(db, 'businesses', currentBusiness.id), { productosCategories: saved }).catch(e => console.error('Error guardando categorías iniciales:', e));
                    }
                    setCategorias(saved);
                    sessionStorage.setItem(`categorias_productos_${currentBusiness.id}`, JSON.stringify(saved));
                    if (saved.length > 0) setCategoriaProducto(saved[0]);
                }
            } catch (e) { console.error(e); }
            finally { setCategoriasLoaded(true); }
        };
        load();
    }, [currentBusiness?.id]);

    const categoriasUsadas = [...new Set(productos.map(p => p.categoria).filter(Boolean))];
    const todasLasCategorias = [...new Set([...categorias, ...categoriasUsadas])];

    // Categorías
    const guardarCategorias = async (nuevas) => {
        if (!currentBusiness?.id) return;
        try {
            await updateDoc(doc(db, 'businesses', currentBusiness.id), { productosCategories: nuevas });
            setCategorias(nuevas);
            sessionStorage.setItem(`categorias_productos_${currentBusiness.id}`, JSON.stringify(nuevas));
        } catch { showAlert("Error", "No se pudieron guardar las categorías."); }
    };

    const handleAddCategory = async () => {
        if (!newCategory.trim()) { showAlert("Campo vacío", "Por favor ingresá un nombre.", "warning"); return; }
        const nombre = newCategory.trim();
        if (categorias.some(c => normalizeText(c) === normalizeText(nombre))) { showAlert("Duplicada", "Ya existe una categoría con ese nombre.", "warning"); return; }
        const nuevas = [...categorias, nombre];
        await guardarCategorias(nuevas);
        if (!categoriaProducto) setCategoriaProducto(nombre);
        setNewCategory(""); setShowCategoryModal(false);
        mostrarAviso(`Categoría "${nombre}" creada`);
    };

    const handleEditCategory = async (oldName) => {
        if (!editCategoryName.trim()) { showAlert("Campo vacío", "El nombre no puede estar vacío.", "warning"); return; }
        const nuevoNombre = editCategoryName.trim();
        if (nuevoNombre !== oldName && categorias.some(c => normalizeText(c) === normalizeText(nuevoNombre))) { showAlert("Duplicada", "Ya existe una categoría con ese nombre.", "warning"); return; }
        const nuevas = categorias.map(c => c === oldName ? nuevoNombre : c);
        try {
            await guardarCategorias(nuevas);
            for (const p of productos.filter(p => p.categoria === oldName)) await updateProducto(p.id, { categoria: nuevoNombre });
            if (categoriaProducto === oldName) setCategoriaProducto(nuevoNombre);
            if (categoriaFiltro === oldName) setCategoriaFiltro(nuevoNombre);
            setEditingCategory(null); setEditCategoryName("");
            showAlert("¡Actualizada!", `"${oldName}" → "${nuevoNombre}"`, "success");
        } catch { showAlert("Error", "No se pudo actualizar la categoría."); }
    };

    const handleDeleteCategory = async (name) => {
        const count = productos.filter(p => p.categoria === name).length;
        if (count > 0) { showAlert("No se puede eliminar", `"${name}" tiene ${count} producto(s). Eliminá o reasigná los productos primero.`, "warning"); return; }
        showConfirm("¿Eliminar categoría?", `¿Eliminar "${name}"?`, async () => {
            const nuevas = categorias.filter(c => c !== name);
            await guardarCategorias(nuevas);
            if (categoriaProducto === name && nuevas.length > 0) setCategoriaProducto(nuevas[0]);
            if (categoriaFiltro === name) setCategoriaFiltro("");
            showAlert("Eliminada", `"${name}" fue eliminada.`, "success");
        });
    };

    // Cálculo de costos
    const mapInsumoUnit = (unit) => {
        const u = (unit || "").toLowerCase();
        if (u === "kg" || u === "kilo") return "kilo";
        if (u === "grs" || u === "g") return "grs";
        if (u === "litro" || u === "l") return "litro";
        if (u === "ml") return "ml";
        return "unidad";
    };

    const getAllowedUnits = (insumoName) => {
        const insumo = insumos.find(i => normalizeText(i.name || "") === normalizeText(insumoName || ""));
        if (!insumo) return unidadesDisponibles;
        const det = mapInsumoUnit(insumo.unit);
        if (det === "kilo" || det === "grs") return unidadesDisponibles.filter(u => u.value === "kilo" || u.value === "grs");
        if (det === "litro" || det === "ml") return unidadesDisponibles.filter(u => u.value === "litro" || u.value === "ml");
        return unidadesDisponibles.filter(u => u.value === "unidad");
    };

    // Misma cuenta que Ventas (utils/costos.js)
    const calcularCostoIngrediente = (ing) => costoIngrediente(ing, insumos);

    const calcularCostoTotal = (lista) => lista.reduce((sum, ing) => sum + calcularCostoIngrediente(ing), 0);

    // Recalcula costo/ganancia/margen con los precios ACTUALES de los insumos.
    // Los productos guardan estos valores como snapshot al crearlos/editarlos, y quedan
    // desactualizados si después cambia el precio de algún ingrediente. Acá los recalculamos
    // en vivo para mostrar siempre el margen real, sin tener que reabrir y regrabar cada producto.
    const calcularMetricasVivas = (producto) => {
        const costoRecetaVivo = calcularCostoTotal(producto.ingredientes || []);
        const porciones = producto.tipoVenta === 'porcion' ? (Number(producto.porcionesRinde) || 1) : 1;
        const costoVivo = producto.tipoVenta === 'porcion' ? costoRecetaVivo / porciones : costoRecetaVivo;
        const precio = Number(producto.precioVenta) || 0;
        const sinPrecio = precio <= 0;
        const gananciaViva = sinPrecio ? null : precio - costoVivo;
        const margenVivo = sinPrecio ? null : (gananciaViva / precio) * 100;
        return { ...producto, costoReceta: costoRecetaVivo, costo: costoVivo, ganancia: gananciaViva, margen: margenVivo, sinPrecio };
    };

    const productosVivos = productos.map(calcularMetricasVivas);
    const productosConPrecio = productosVivos.filter(p => !p.sinPrecio); // para los promedios

    const productosFiltrados = productosVivos.filter(p => {
        const matchSearch = normalizeText(p.nombre || "").includes(normalizeText(searchTerm)) || normalizeText(p.categoria || "").includes(normalizeText(searchTerm));
        const matchCat = !categoriaFiltro || p.categoria === categoriaFiltro;
        return matchSearch && matchCat;
    });

    const handleNumberInputWheel = (e) => e.currentTarget.blur();

    // Cálculos del preview en tiempo real
    const ingredientesValidos = ingredientes.filter(ing => ing.insumo && ing.cantidad && parseFloat(ing.cantidad) > 0);
    const costoRecetaTotal = calcularCostoTotal(ingredientesValidos);

    // Por porción
    const costoPorPorcion = costoRecetaTotal / (porcionesNum || 1);
    const precioVentaNum = parseFloat(precioVentaPorcion) || 0;
    const gananciaPorPorcion = precioVentaNum - costoPorPorcion;
    const margenPorPorcion = precioVentaNum > 0 ? (gananciaPorPorcion / precioVentaNum) * 100 : 0;

    // Completo
    const precioVentaCompletoNum = parseFloat(precioVentaCompleto) || 0;
    const gananciaCompleto = precioVentaCompletoNum - costoRecetaTotal;
    const margenCompleto = precioVentaCompletoNum > 0 ? (gananciaCompleto / precioVentaCompletoNum) * 100 : 0;

    // Ingredientes
    const agregarIngrediente = () => setIngredientes(prev => [...prev, { insumo: "", cantidad: "", unidad: "unidad" }]);
    const eliminarIngrediente = (idx) => setIngredientes(prev => prev.filter((_, i) => i !== idx));

    const actualizarIngrediente = (idx, campo, valor) => {
        setIngredientes(prev => {
            const next = [...prev];
            const actual = { ...next[idx], [campo]: valor };
            if (campo === 'insumo') {
                const found = insumos.find(i => normalizeText(i.name || "") === normalizeText(valor || ""));
                // Las recetas se escriben en gramos y ml: un insumo en kg arranca en gramos
                if (found) actual.unidad = unidadRecetaPorDefecto(found.unit);
            }
            const allowed = getAllowedUnits(actual.insumo).map(u => u.value);
            if (!allowed.includes(actual.unidad)) actual.unidad = allowed[0] || "unidad";
            next[idx] = actual;
            return next;
        });
    };

    const limpiarFormulario = () => {
        setNombreProducto(""); setTipoVenta("completo");
        setPrecioVentaPorcion(""); setPrecioVentaCompleto("");
        setPortionesReceta("1");
        setIngredientes([{ insumo: "", cantidad: "", unidad: "unidad" }]);
        setModoEdicion(false); setProductoEditando(null); setPendingProductData(null);
    };

    const guardarProducto = async (faltantesConfirmados = false) => {
        if (!nombreProducto.trim()) { showAlert("Falta el nombre", "Por favor completá el nombre del producto.", "warning"); return; }

        const ingsValidos = ingredientes.filter(ing => ing.insumo && ing.cantidad && parseFloat(ing.cantidad) > 0);
        if (ingsValidos.length === 0) { showAlert("Sin ingredientes", "Agregá al menos un ingrediente con nombre y cantidad válidos.", "warning"); return; }
        // Ingredientes que no están en Insumos (ej. agua): se avisa antes de guardarlos en $0
        const faltan = ingredientesQueFaltan(ingsValidos, insumos);
        if (faltan.length > 0 && !faltantesConfirmados) {
            showConfirm("Ingredientes que no están en Insumos",
                `Estos ingredientes no están en tu lista de Insumos, así que van a costar $0:\n\n${faltan.map(n => `• ${n}`).join("\n")}\n\nSi es un error, elegilos de la lista de sugerencias o cargalos en Insumos. Si está bien así (ej. el agua), confirmá.`,
                () => guardarProducto(true));
            return;
        }

        const duplicado = productos.find(p => normalizeText(p.nombre) === normalizeText(nombreProducto.trim()) && (!modoEdicion || p.id !== productoEditando?.id));
        if (duplicado) { showAlert("Producto duplicado", `Ya existe "${nombreProducto.trim()}". Usá un nombre diferente.`, "warning"); return; }

        let productoData = { nombre: nombreProducto.trim(), categoria: categoriaProducto, ingredientes: conNombresDeInsumos(ingsValidos, insumos), tipoVenta, costoReceta: costoRecetaTotal };

        if (tipoVenta === 'porcion') {
            // El precio es opcional: sin precio se guarda en 0 (se ve "Sin precio")
            const precio = String(precioVentaPorcion).trim() === "" ? 0 : parseFloat(precioVentaPorcion);
            if (isNaN(precio) || precio < 0) { showAlert("Precio inválido", "El precio no puede ser negativo. Si todavía no lo sabés, dejalo vacío.", "warning"); return; }
            if (isNaN(porcionesNum) || porcionesNum <= 0) { showAlert("Porciones inválidas", "Las porciones deben ser mayor que cero.", "warning"); return; }

            const costo = costoRecetaTotal / porcionesNum;
            const ganancia = precio > 0 ? precio - costo : 0;
            const margen = precio > 0 ? (ganancia / precio) * 100 : 0;

            productoData = { ...productoData, precioVenta: precio, porcionesRinde: porcionesNum, costo, ganancia, margen };

            if (modoEdicion && productoEditando?.precioVenta !== precio) {
                setPendingProductData(productoData); setShowPriceWarningModal(true); return;
            }
        } else {
            const precio = String(precioVentaCompleto).trim() === "" ? 0 : parseFloat(precioVentaCompleto);
            if (isNaN(precio) || precio < 0) { showAlert("Precio inválido", "El precio no puede ser negativo. Si todavía no lo sabés, dejalo vacío.", "warning"); return; }

            const ganancia = precio > 0 ? precio - costoRecetaTotal : 0;
            const margen = precio > 0 ? (ganancia / precio) * 100 : 0;

            productoData = { ...productoData, precioVenta: precio, costo: costoRecetaTotal, ganancia, margen };

            if (modoEdicion && productoEditando?.precioVenta !== precio) {
                setPendingProductData(productoData); setShowPriceWarningModal(true); return;
            }
        }

        await ejecutarGuardado(productoData);
    };

    const ejecutarGuardado = async (data) => {
        try {
            if (modoEdicion && productoEditando) {
                await updateProducto(productoEditando.id, data);
                showAlert("¡Actualizado!", `"${data.nombre}" fue actualizado exitosamente.`, "success");
            } else {
                await addProducto(data);
                showAlert("¡Creado!", `"${data.nombre}" fue creado exitosamente.`, "success");
            }
            limpiarFormulario();
        } catch { showAlert("Error", "No se pudo guardar el producto. Intentá nuevamente."); }
    };

    const iniciarEdicion = (producto) => {
        setProductoEditando(producto);
        setShowModalEditar(true);
    };

    const guardarEdicion = async (datosActualizados) => {
        try {
            await updateProducto(productoEditando.id, datosActualizados);
            showAlert("¡Actualizado!", `"${datosActualizados.nombre}" fue actualizado exitosamente.`, "success");
            setShowModalEditar(false);
            setProductoEditando(null);
        } catch {
            showAlert("Error", "No se pudo actualizar el producto. Intentá nuevamente.");
        }
    };

    const duplicarProducto = (producto) => {
        setModoEdicion(false); setProductoEditando(null);
        setNombreProducto(`${producto.nombre} (Copia)`);
        setTipoVenta(producto.tipoVenta || 'completo');
        setCategoriaProducto(producto.categoria);
        setIngredientes(producto.ingredientes || [{ insumo: "", cantidad: "", unidad: "unidad" }]);
        if ((producto.tipoVenta || 'completo') === 'porcion') {
            setPortionesReceta(String(Number(producto.porcionesRinde || producto.rindePorciones || 1)));
            setPrecioVentaPorcion(Number(producto.precioVenta) > 0 ? Number(producto.precioVenta) : "");
            setPrecioVentaCompleto("");
        } else {
            setPortionesReceta("1");
            setPrecioVentaPorcion("");
            setPrecioVentaCompleto(Number(producto.precioVenta) > 0 ? Number(producto.precioVenta) : "");
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        showAlert("Producto duplicado", `Los datos de "${producto.nombre}" se copiaron al formulario. Modificá lo que necesités antes de guardar.`, "info");
    };

    const eliminarProducto = (producto) => {
        showConfirm("¿Eliminar producto?", `¿Eliminar "${producto.nombre}"?\n\nEsta acción no se puede deshacer.`,
            async () => {
                try { await deleteProducto(producto.id); showAlert("Eliminado", `"${producto.nombre}" fue eliminado.`, "success"); }
                catch { showAlert("Error", "No se pudo eliminar el producto."); }
            }, "danger"
        );
    };

    if (loadingProductos || loadingInsumos) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-secondary-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary-500 border-t-transparent mx-auto mb-6"></div>
                    <p className="text-primary-600 font-semibold text-lg">Cargando productos...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="campos-celular min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 p-4 sm:p-6">
            {aviso}

            {/* ── Modales ── */}
            <ConfirmModal isOpen={confirmModal.isOpen} onClose={() => setConfirmModal(p => ({ ...p, isOpen: false }))} onConfirm={confirmModal.onConfirm} title={confirmModal.title} message={confirmModal.message} type={confirmModal.type} />
            <AlertModal isOpen={alertModal.isOpen} onClose={() => setAlertModal(p => ({ ...p, isOpen: false }))} title={alertModal.title} message={alertModal.message} type={alertModal.type} />
            <PriceUpdateWarningModal isOpen={showPriceWarningModal} onClose={() => { setShowPriceWarningModal(false); setPendingProductData(null); }} onConfirm={() => { if (pendingProductData) ejecutarGuardado(pendingProductData); }} productoName={nombreProducto} />
            <ModalEditarProducto isOpen={showModalEditar} onClose={() => setShowModalEditar(false)} producto={productoEditando} onGuardar={guardarEdicion} categorias={categorias} insumos={insumos} unidadesDisponibles={unidadesDisponibles} />
            <ModalExportarReceta isOpen={showExportarReceta} onClose={() => setShowExportarReceta(false)} producto={productoIngredientes} />
            <div className="max-w-7xl mx-auto">

                {/* ── Header ── */}
                <div className="bg-white rounded-2xl shadow-lg border border-primary-400 mb-6 overflow-hidden">
                    <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-4 sm:px-6 py-5 relative">
                        <div className="absolute inset-y-0 right-4 sm:right-6 flex items-center z-10">
                            <button onClick={() => setShowInfoModal(true)} className="bg-white bg-opacity-20 hover:bg-opacity-30 p-2 sm:p-3 rounded-xl transition-all group">
                                <Info className="h-5 w-5 sm:h-6 sm:w-6 text-white group-hover:scale-110 transition-transform" />
                            </button>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-white">Productos</h1>
                        <p className="text-gray-100 mt-1 text-xs sm:text-base">Gestiona tu catálogo de productos</p>
                    </div>
                    {productos.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-gray-200">
                            <div className="bg-white px-4 sm:px-6 py-4 text-center">
                                <div className="text-2xl sm:text-3xl font-bold text-primary-600 mb-1">{productos.length}</div>
                                <div className="text-gray-600 font-medium text-xs sm:text-sm">Total Productos</div>
                            </div>
                            <div className="bg-white px-4 sm:px-6 py-4 text-center">
                                <div className="text-2xl sm:text-3xl font-bold text-green-600 mb-1">
                                    ${formatCurrency(productosConPrecio.reduce((s, p) => s + (p.ganancia || 0), 0) / (productosConPrecio.length || 1))}
                                </div>
                                <div className="text-gray-600 font-medium text-xs sm:text-sm">Ganancia Promedio</div>
                            </div>
                            <div className="bg-white px-4 sm:px-6 py-4 text-center col-span-2 sm:col-span-1">
                                <div className="text-2xl sm:text-3xl font-bold text-blue-600 mb-1">
                                    {(productosConPrecio.reduce((s, p) => s + (p.margen || 0), 0) / (productosConPrecio.length || 1)).toFixed(1)}%
                                </div>
                                <div className="text-gray-600 font-medium text-xs sm:text-sm">Margen Promedio</div>
                            </div>
                        </div>
                    )}
                </div>

                {/* ── Empty state ── */}
                {categorias.length === 0 ? (
                    <EmptyStateCategories tipo="productos" onCreateCategory={() => setShowCategoryModal(true)} />
                ) : insumos.length === 0 && productos.length === 0 ? (
                    <div className="bg-white rounded-2xl shadow-lg border border-primary-400 p-8 sm:p-12 text-center mb-8">
                        <Package className="h-14 w-14 text-primary-300 mx-auto mb-4" />
                        <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-2">Primero cargá tus insumos</h3>
                        <p className="text-gray-500 text-sm sm:text-base mb-6 max-w-md mx-auto">
                            Para armar una receta necesitás tener ingredientes cargados (harina, leche, etc.). Andá a Insumos, agregalos, y volvé acá para crear tu primer producto.
                        </p>
                        <button
                            onClick={() => navigate('/app/insumos')}
                            className="bg-gradient-to-r from-primary-500 to-secondary-600 text-white px-6 py-3 rounded-xl hover:shadow-lg transition-all font-semibold text-sm sm:text-base"
                        >
                            Ir a Insumos
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Modal ingredientes */}
                        {showIngredientesModal && productoIngredientes && (
                            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                                <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[80vh] overflow-y-auto">
                                    <div className="p-6 border-b flex justify-between items-center sticky top-0 bg-white">
                                        <div>
                                            <h2 className="text-xl font-bold text-gray-800">Ingredientes</h2>
                                            <p className="text-sm text-gray-600 mt-1">{productoIngredientes.nombre}</p>
                                        </div>
                                        <button onClick={() => { setShowIngredientesModal(false); setProductoIngredientes(null); }} className="text-gray-400 hover:text-gray-600 transition-colors"><X size={24} /></button>
                                    </div>
                                    <div className="p-6">
                                        {productoIngredientes.ingredientes?.length > 0 ? (
                                            <div className="space-y-3">
                                                {productoIngredientes.ingredientes.map((ing, idx) => (
                                                    <div key={idx} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                                        <div>
                                                            <div className="font-medium text-gray-800">{ing.insumo}</div>
                                                            <div className="text-sm text-gray-500 mt-1">{ing.cantidad} {unidadesDisponibles.find(u => u.value === ing.unidad)?.label || ing.unidad}</div>
                                                        </div>
                                                        <div className="text-lg font-bold text-primary-600">${formatCurrency(calcularCostoIngrediente(ing))}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : <p className="text-gray-500 text-center py-8">No hay ingredientes registrados</p>}
                                    </div>
                                    <div className="p-6 border-t bg-gray-50 flex gap-3">
                                        <button onClick={() => { setShowIngredientesModal(false); setProductoIngredientes(null); }} className="flex-1 px-4 py-3 rounded-lg bg-gray-200 text-gray-700 font-semibold hover:bg-gray-300 transition-all">Cerrar</button>
                                        <button onClick={() => { setShowExportarReceta(true); }} className="flex-1 px-4 py-3 rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold hover:shadow-lg transition-all flex items-center justify-center gap-2">
                                            <Download size={16} />
                                            Exportar Receta
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}

                {/* ── Modal Categorías ── */}
                {showCategoryModal && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40 p-4">
                        <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
                            <div className="p-6 border-b flex justify-between items-center sticky top-0 bg-white">
                                <h2 className="text-2xl font-bold text-gray-800">Gestionar Categorías</h2>
                                <button onClick={() => { setShowCategoryModal(false); setEditingCategory(null); setEditCategoryName(""); setNewCategory(""); }}><X size={24} /></button>
                            </div>
                            <div className="p-6 space-y-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Nueva Categoría</label>
                                    <div className="flex gap-2">
                                        <input type="text" className="flex-1 border border-primary-200 p-3 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" placeholder="Ej: Tortas, Pasteles, Galletas..." value={newCategory} onChange={e => setNewCategory(e.target.value)} onKeyPress={e => e.key === 'Enter' && handleAddCategory()} />
                                        <button onClick={handleAddCategory} className="bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700 transition-colors font-medium">Agregar</button>
                                    </div>
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-800 mb-3">Categorías Existentes ({categorias.length})</h3>
                                    {categorias.length === 0 ? <p className="text-gray-500 text-center py-8">No hay categorías creadas aún</p> : (
                                        <div className="space-y-2">
                                            {categorias.map(cat => {
                                                const count = productos.filter(p => p.categoria === cat).length;
                                                const isEditing = editingCategory === cat;
                                                return (
                                                    <div key={cat} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                                                        {isEditing ? (
                                                            <input type="text" className="flex-1 border border-primary-300 p-2 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none mr-2" value={editCategoryName} onChange={e => setEditCategoryName(e.target.value)} onKeyPress={e => { if (e.key === 'Enter') handleEditCategory(cat); }} autoFocus />
                                                        ) : (
                                                            <div className="flex-1">
                                                                <span className="font-medium text-gray-800">{cat}</span>
                                                                <span className="ml-2 text-sm text-gray-500">({count} producto{count !== 1 ? 's' : ''})</span>
                                                            </div>
                                                        )}
                                                        <div className="flex gap-2">
                                                            {isEditing ? (
                                                                <>
                                                                    <button onClick={() => handleEditCategory(cat)} className="text-green-600 hover:text-green-700 p-2 rounded-lg hover:bg-green-50 transition-colors"><Save size={18} /></button>
                                                                    <button onClick={() => { setEditingCategory(null); setEditCategoryName(""); }} className="text-gray-600 p-2 rounded-lg hover:bg-gray-200 transition-colors"><X size={18} /></button>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <button onClick={() => { setEditingCategory(cat); setEditCategoryName(cat); }} className="text-blue-600 hover:text-blue-700 p-2 rounded-lg hover:bg-blue-50 transition-colors"><Edit3 size={18} /></button>
                                                                    <button onClick={() => handleDeleteCategory(cat)} className="text-red-600 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 transition-colors"><Trash2 size={18} /></button>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* ══════════════════════════════════════════════════════════
                    FORMULARIO REDISEÑADO
                ══════════════════════════════════════════════════════════ */}
                {((categorias.length > 0 && insumos.length > 0) || productos.length > 0) && (
                    <div className="bg-white rounded-2xl shadow-xl border border-primary-400 overflow-hidden mb-8">

                        {/* Header del formulario — plegable */}
                        <div
                            className="bg-gradient-to-r from-primary-500 to-secondary-600 px-4 py-4 sm:px-6 sm:py-5 cursor-pointer"
                            onClick={() => setMostrarFormularioNuevo(v => !v)}
                        >
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                <div className="flex items-center gap-2 text-white">
                                    {modoEdicion ? <Edit3 className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                                    <h2 className="text-lg sm:text-xl font-bold">
                                        {modoEdicion ? `Editando: ${productoEditando?.nombre}` : 'Agregar Nuevo Producto'}
                                    </h2>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button onClick={(e) => { e.stopPropagation(); setShowCategoryModal(true); }} className="bg-white text-primary-600 px-3 py-2 rounded-lg hover:bg-primary-50 transition-all font-medium flex items-center gap-2 shadow-md text-xs sm:text-sm">
                                        <Edit3 size={16} /> Gestionar Categorías
                                    </button>
                                    <ChevronDown className={`h-5 w-5 text-white transition-transform flex-shrink-0 ${mostrarFormularioNuevo ? 'rotate-180' : ''}`} />
                                </div>
                            </div>
                        </div>

                        {mostrarFormularioNuevo && (
                        <div className="px-4 py-6 sm:px-8 sm:py-8 space-y-8">

                            {/* ── PASO 1: Información básica ── */}
                            <div>
                                <StepHeader number="1" title="Información básica" subtitle="Nombre y categoría del producto" />
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-gray-700 text-xs sm:text-sm font-bold mb-2">
                                            Nombre del producto <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            className="w-full px-4 py-3 border-2 border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-sm"
                                            placeholder="Ej: Galletas de Chocolate"
                                            value={nombreProducto}
                                            onChange={e => setNombreProducto(e.target.value)}
                                        />
                                    </div>
                                    <FancyDropdown label="Categoría" value={categoriaProducto} onChange={setCategoriaProducto} options={categorias.map(c => ({ value: c, label: c }))} />
                                </div>
                            </div>

                            {/* Divisor */}
                            <div className="border-t border-gray-100" />

                            {/* ── PASO 2: Tipo de venta ── */}
                            <div>
                                <StepHeader number="2" title="¿Cómo vendés este producto?" subtitle="Esto define cómo se calcula la ganancia" />

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                                    <TipoVentaCard
                                        tipo="completo"
                                        titulo="Producto completo"
                                        descripcion="Para productos que se venden enteros, no por porción."
                                        ejemplo="Torta, pastafrola, budín"
                                        tipoVenta={tipoVenta}
                                        onSelect={setTipoVenta}
                                    />
                                    <TipoVentaCard
                                        tipo="porcion"
                                        titulo="Por porción"
                                        descripcion="Para recetas que rinden varias unidades y vendés por separado."
                                        ejemplo="Cookies, alfajores, macarons"
                                        tipoVenta={tipoVenta}
                                        onSelect={setTipoVenta}
                                    />
                                </div>

                                {/* Porciones (el precio va al final, después de ver el costo) */}
                                {tipoVenta === 'porcion' && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                                        <div className="bg-primary-50 border border-primary-200 rounded-xl p-4 flex flex-col justify-between h-full">
                                            <span className="font-semibold text-primary-700 mb-2">¿Cuántas porciones rinde la receta?</span>
                                            <div className="relative w-full">
                                                <input
                                                    type="number"
                                                    min="1"
                                                    step="1"
                                                    className="w-full text-center pl-4 pr-4 py-3 border-2 border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-lg font-semibold tracking-wide"
                                                    placeholder="Ej: 20"
                                                    value={porcionesReceta}
                                                    onChange={e => setPortionesReceta(e.target.value)}
                                                    onWheel={handleNumberInputWheel}
                                                />
                                            </div>
                                            <p className="text-xs text-gray-500 mt-2">Si la receta hace 20 galletas, poné 20. El costo se dividirá en partes iguales.</p>
                                        </div>
                                </div>
                                )}
                            </div>

                            {/* Divisor */}
                            <div className="border-t border-gray-100" />

                            {/* ── PASO 3: Ingredientes ── */}
                            <div>
                                <StepHeader
                                    number="3"
                                    title="Ingredientes de la receta"
                                    subtitle={tipoVenta === 'porcion'
                                        ? `Ingredientes para hacer las ${porcionesNum} porción${porcionesNum !== 1 ? 'es' : ''} completas`
                                        : 'Ingredientes para hacer el producto completo'
                                    }
                                />

                                {/* Headers desktop */}
                                <div className="hidden sm:grid sm:grid-cols-12 gap-2 mb-2 px-1">
                                    <div className="col-span-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Insumo</div>
                                    <div className="col-span-2 text-xs font-semibold text-gray-500 uppercase tracking-wide text-center">Cantidad</div>
                                    <div className="col-span-2 text-xs font-semibold text-gray-500 uppercase tracking-wide text-center">Unidad</div>
                                    <div className="col-span-3 text-xs font-semibold text-gray-500 uppercase tracking-wide text-center">Costo</div>
                                    <div className="col-span-1" />
                                </div>

                                <div className="space-y-3">
                                    {ingredientes.map((ing, idx) => {
                                        const costo = calcularCostoIngrediente(ing);
                                        const problema = problemaIngrediente(ing, insumos);
                                        const bordeInsumo = problema === "falta" ? "border-red-400 bg-red-50" : "border-primary-300";
                                        return (
                                            <div key={idx} className="ingrediente-input">
                                                {/* Mobile */}
                                                <div className="sm:hidden bg-gray-50 rounded-lg p-4 border border-gray-200">
                                                    <div className="space-y-3">
                                                        <div className="relative">
                                                            <label className="text-xs font-medium text-gray-600 block mb-1">Insumo</label>
                                                            <input type="text" className={`w-full border-2 ${bordeInsumo} px-3 py-2 rounded-lg outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm`} placeholder="Buscar insumo..." value={ing.insumo}
                                                                onChange={e => { actualizarIngrediente(idx, 'insumo', e.target.value); setShowSugerencias(p => ({ ...p, [idx]: true })); }}
                                                                onFocus={() => setShowSugerencias(p => ({ ...p, [idx]: true }))} />
                                                            {showSugerencias[idx] && ing.insumo && (
                                                                <div className="absolute z-20 w-full mt-1 bg-white border border-primary-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                                                                    {insumos.filter(i => normalizeText(i.name).includes(normalizeText(ing.insumo))).slice(0, 10).map(insumo => (
                                                                        <div key={insumo.id} className="p-3 hover:bg-primary-50 cursor-pointer border-b border-primary-100 last:border-b-0"
                                                                            onClick={() => { actualizarIngrediente(idx, 'insumo', insumo.name); setShowSugerencias(p => ({ ...p, [idx]: false })); }}>
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="font-medium text-gray-800 text-sm">{insumo.name}</span>
                                                                                <div className="text-right"><div className="text-xs font-semibold text-primary-600">${formatCurrency(insumo.cost)}</div><div className="text-[10px] text-gray-500">por {insumo.unit}</div></div>
                                                                            </div>
                                                                        </div>
                                                                    ))}
                                                                    {insumos.filter(i => normalizeText(i.name).includes(normalizeText(ing.insumo))).length === 0 && <div className="p-3 text-gray-500 text-xs">No se encontraron insumos</div>}
                                                                </div>
                                                            )}
                                                            <AvisoIngrediente problema={problema} />
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <div>
                                                                <label className="text-xs font-medium text-gray-600 block mb-1">Cantidad</label>
                                                                <input type="text" inputMode="decimal" className="w-full border-2 border-primary-300 px-3 py-2 rounded-lg outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm" placeholder="0" value={ing.cantidad} onChange={e => actualizarIngrediente(idx, 'cantidad', soloDecimal(e.target.value))} onWheel={handleNumberInputWheel} />
                                                            </div>
                                                            <div>
                                                                <label className="text-xs font-medium text-gray-600 block mb-1">Unidad</label>
                                                                <FancyDropdown label="Unidad" showLabel={false} compact menuMaxHeightClass="max-h-40" value={ing.unidad} onChange={v => actualizarIngrediente(idx, 'unidad', v)} options={getAllowedUnits(ing.insumo)} containerClassName="rounded-lg focus-within:ring-2 focus-within:ring-primary-500 focus-within:border-primary-500" />
                                                            </div>
                                                        </div>
                                                        <div className="flex gap-2 items-center justify-between">
                                                            <div className="flex-1">
                                                                <label className="text-xs font-medium text-gray-600 block mb-1">Costo</label>
                                                                <div className="px-3 py-2 rounded-lg text-center font-semibold text-sm border-2 border-primary-300 bg-primary-50 text-primary-700">${formatCurrency(costo)}</div>
                                                            </div>
                                                            <button onClick={() => eliminarIngrediente(idx)} className="text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg p-2 transition-colors mt-5"><Trash2 size={18} /></button>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Desktop */}
                                                <div className="hidden sm:grid sm:grid-cols-12 gap-2 items-center">
                                                    <div className="relative col-span-4">
                                                        <input type="text" className={`w-full border-2 ${bordeInsumo} px-3 py-2 rounded-lg outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm`} placeholder="Buscar insumo..." value={ing.insumo}
                                                            onChange={e => { actualizarIngrediente(idx, 'insumo', e.target.value); setShowSugerencias(p => ({ ...p, [idx]: true })); }}
                                                            onFocus={() => setShowSugerencias(p => ({ ...p, [idx]: true }))} />
                                                        {showSugerencias[idx] && ing.insumo && (
                                                            <div className="absolute z-20 w-full mt-1 bg-white border border-primary-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                                                                {insumos.filter(i => normalizeText(i.name).includes(normalizeText(ing.insumo))).slice(0, 10).map(insumo => (
                                                                    <div key={insumo.id} className="p-2 hover:bg-primary-50 cursor-pointer flex justify-between items-center border-b border-primary-100 last:border-b-0"
                                                                        onClick={() => { actualizarIngrediente(idx, 'insumo', insumo.name); setShowSugerencias(p => ({ ...p, [idx]: false })); }}>
                                                                        <span className="font-medium text-gray-800 text-xs">{insumo.name}</span>
                                                                        <div className="text-right"><div className="text-xs font-semibold text-primary-600">${formatCurrency(insumo.cost)}</div><div className="text-[10px] text-gray-500">{insumo.unit}</div></div>
                                                                    </div>
                                                                ))}
                                                                {insumos.filter(i => normalizeText(i.name).includes(normalizeText(ing.insumo))).length === 0 && <div className="p-2 text-gray-500 text-xs">No se encontraron insumos</div>}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <input type="text" inputMode="decimal" className="col-span-2 border-2 border-primary-300 px-2 py-2 rounded-lg outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm text-center" placeholder="0" value={ing.cantidad} onChange={e => actualizarIngrediente(idx, 'cantidad', soloDecimal(e.target.value))} onWheel={handleNumberInputWheel} />
                                                    <FancyDropdown label="Unidad" showLabel={false} compact containerClassName="col-span-2 rounded-lg focus-within:ring-2 focus-within:ring-primary-500 focus-within:border-primary-500" menuMaxHeightClass="max-h-40" value={ing.unidad} onChange={v => actualizarIngrediente(idx, 'unidad', v)} options={getAllowedUnits(ing.insumo)} />
                                                    <div className="col-span-3 px-3 py-2 rounded-lg text-center font-semibold text-sm border-2 border-primary-300 bg-primary-50 text-primary-700">${formatCurrency(costo)}</div>
                                                    <button onClick={() => eliminarIngrediente(idx)} className="col-span-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg p-1 transition-colors flex justify-center"><Trash2 size={16} /></button>
                                                </div>
                                                {problema && <div className="hidden sm:block"><AvisoIngrediente problema={problema} /></div>}
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Botón agregar */}
                                <button onClick={agregarIngrediente} className="w-full mt-4 py-2.5 border-2 border-dashed border-primary-300 rounded-xl hover:border-primary-500 hover:bg-primary-50 transition-all flex items-center justify-center text-primary-600 font-semibold text-sm">
                                    <Plus className="h-4 w-4 mr-2" /> Agregar otro ingrediente
                                </button>

                                {/* Lo que te cuesta: aparece apenas hay un ingrediente con cantidad */}
                                {ingredientesValidos.length > 0 && (
                                    <div className="mt-5 rounded-2xl border-2 border-red-200 bg-red-50 p-4 sm:p-5 text-center">
                                        <p className="text-sm font-semibold text-red-700">
                                            {tipoVenta === 'porcion' ? 'Cada porción te cuesta' : 'Hacer este producto te cuesta'}
                                        </p>
                                        <p className="mt-1 text-3xl sm:text-4xl font-extrabold text-red-600">
                                            ${formatCurrency(tipoVenta === 'porcion' ? costoPorPorcion : costoRecetaTotal)}
                                        </p>
                                        {tipoVenta === 'porcion' && (
                                            <p className="mt-1 text-xs text-red-700">
                                                La receta entera: ${formatCurrency(costoRecetaTotal)} ÷ {porcionesNum} porción{porcionesNum !== 1 ? 'es' : ''}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Divisor */}
                            <div className="border-t border-gray-100" />

                            {/* ── PASO 5: Resumen financiero ── */}
                            <div className="mt-1">
                                <StepHeader number="4" title="Precio de venta (opcional)" subtitle="Si todavía no sabés cuánto cobrar, guardala igual: el costo ya queda calculado" />

                                <div className="bg-primary-50 border border-primary-200 rounded-xl p-4 mb-4">
                                    <span className="block font-semibold text-primary-700 mb-2">
                                        {tipoVenta === 'porcion' ? 'Precio de venta por porción' : 'Precio de venta del producto'}
                                    </span>
                                    <div className="relative w-full">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-semibold text-lg">$</span>
                                        <input
                                            type="text" inputMode="decimal"
                                            className="w-full pl-9 pr-4 py-3 border-2 border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-base font-semibold"
                                            placeholder="Ej: 5000"
                                            value={tipoVenta === 'porcion' ? precioVentaPorcion : precioVentaCompleto}
                                            onChange={e => tipoVenta === 'porcion' ? setPrecioVentaPorcion(soloDecimal(e.target.value)) : setPrecioVentaCompleto(soloDecimal(e.target.value))}
                                            onWheel={handleNumberInputWheel}
                                        />
                                    </div>
                                    <p className="text-xs text-gray-500 mt-2">
                                        {tipoVenta === 'porcion'
                                            ? 'Lo que le cobrás al cliente por una porción'
                                            : 'Lo que le cobrás al cliente por el producto terminado'}
                                    </p>
                                </div>

                                {/* Alerta de pérdida */}
                                {((tipoVenta === 'porcion' && precioVentaNum > 0 && gananciaPorPorcion < 0) ||
                                    (tipoVenta === 'completo' && precioVentaCompletoNum > 0 && gananciaCompleto < 0)) && (
                                        <div className="mb-4 bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
                                            <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                                            <p className="text-sm text-red-700 font-medium">⚠️ El precio de venta está por debajo del costo. Estás perdiendo dinero en cada venta.</p>
                                        </div>
                                    )}

                                {tipoVenta === 'porcion' && precioVentaNum > 0 && (
                                    <div className="space-y-4">
                                        {/* Métricas por porción */}
                                        <div>
                                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Por cada porción que vendés</p>
                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                                <div className="border-2 border-red-300 rounded-xl p-2 bg-white"><MetricCard label="Costo" value={costoPorPorcion} color="red" /></div>
                                                <div className="border-2 border-green-300 rounded-xl p-2 bg-white"><MetricCard label="Precio venta" value={precioVentaNum} color="green" /></div>
                                                <div className="border-2 border-primary-300 rounded-xl p-2 bg-white"><MetricCard label="Ganancia" value={gananciaPorPorcion} color={gananciaPorPorcion >= 0 ? 'primary' : 'red'} /></div>
                                                <div className="border-2 border-blue-300 rounded-xl p-2 bg-white"><MetricCard label="Margen" value={margenPorPorcion} color="blue" prefix="%" /></div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {tipoVenta === 'completo' && precioVentaCompletoNum > 0 && (
                                    <div>
                                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Por cada producto que vendés</p>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                            <div className="border-2 border-red-300 rounded-xl p-2 bg-white"><MetricCard label="Costo total" value={costoRecetaTotal} color="red" /></div>
                                            <div className="border-2 border-green-300 rounded-xl p-2 bg-white"><MetricCard label="Precio venta" value={precioVentaCompletoNum} color="green" /></div>
                                            <div className="border-2 border-primary-300 rounded-xl p-2 bg-white"><MetricCard label="Ganancia" value={gananciaCompleto} color={gananciaCompleto >= 0 ? 'primary' : 'red'} /></div>
                                            <div className="border-2 border-blue-300 rounded-xl p-2 bg-white"><MetricCard label="Margen" value={margenCompleto} color="blue" prefix="%" /></div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* ── Botones ── */}
                            <div className="flex flex-col sm:flex-row gap-3 pt-2">
                                {modoEdicion && (
                                    <button onClick={limpiarFormulario} className="w-full sm:flex-1 bg-gray-200 text-gray-700 py-3 px-6 rounded-xl font-semibold text-sm sm:text-base hover:bg-gray-300 transition-all flex items-center justify-center gap-2">
                                        <X className="h-4 w-4" /> Cancelar edición
                                    </button>
                                )}
                                <button onClick={() => guardarProducto()} className={`w-full ${modoEdicion ? 'sm:flex-1' : ''} bg-gradient-to-r from-primary-500 to-secondary-600 text-white py-3 px-6 rounded-xl font-semibold text-sm sm:text-base hover:from-primary-600 hover:to-secondary-700 transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl`}>
                                    <Save className="h-4 w-4" />
                                    {modoEdicion ? 'Guardar Cambios' : 'Guardar Producto'}
                                </button>
                            </div>
                        </div>
                        )}
                    </div>
                )}

                {/* ── Filtros y búsqueda ── */}
                {productos.length > 0 && (
                    <div className="bg-white rounded-2xl shadow-lg border border-primary-400 mb-8">
                        <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-6 py-4 rounded-t-2xl">
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <div className="bg-white bg-opacity-20 p-2 rounded-lg"><Search className="h-5 w-5 text-white" /></div>
                                    <div>
                                        <h3 className="text-lg font-bold text-white">Buscar y Filtrar</h3>
                                        <p className="text-gray-100 text-sm">Encuentra productos específicos</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1 bg-white bg-opacity-15 rounded-xl p-1">
                                    <button onClick={() => setVistaActual('cards')} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all ${vistaActual === 'cards' ? 'bg-white text-primary-600 shadow-md' : 'text-white hover:bg-white hover:bg-opacity-20'}`} title="Vista tarjetas"><LayoutGrid size={16} /><span className="hidden sm:inline">Tarjetas</span></button>
                                    <button onClick={() => setVistaActual('table')} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all ${vistaActual === 'table' ? 'bg-white text-primary-600 shadow-md' : 'text-white hover:bg-white hover:bg-opacity-20'}`} title="Vista tabla"><List size={16} /><span className="hidden sm:inline">Tabla</span></button>
                                </div>
                            </div>
                        </div>
                        <div className="p-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <FancyDropdown label="Filtrar por categoría" value={categoriaFiltro} onChange={setCategoriaFiltro} placeholder="Ver todas las categorías"
                                    options={[{ value: "", label: "Ver todas las categorías" }, ...todasLasCategorias.map(cat => ({ value: cat, label: `${cat} (${productos.filter(p => p.categoria === cat).length})` }))]} />
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Buscar por nombre</label>
                                    <div className="relative search-input">
                                        <div className="flex items-center bg-white border border-primary-200 rounded-lg px-4 py-3 focus-within:ring-2 focus-within:ring-primary-500 focus-within:border-primary-500">
                                            <Search className="text-gray-400 mr-2 flex-shrink-0" size={20} />
                                            <input type="text" placeholder="Buscar productos..." className="flex-1 outline-none text-sm" value={searchTerm}
                                                onChange={e => { setSearchTerm(e.target.value); setShowSearchSuggestions(true); }}
                                                onFocus={() => setShowSearchSuggestions(true)} />
                                            {searchTerm && <button onClick={() => { setSearchTerm(""); setShowSearchSuggestions(false); }} className="text-gray-400 hover:text-gray-600 ml-2"><X size={16} /></button>}
                                        </div>
                                        {showSearchSuggestions && searchTerm && (
                                            <div className="absolute z-10 w-full mt-1 bg-white border border-primary-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                                                {productosFiltrados.filter(p => normalizeText(p.nombre).includes(normalizeText(searchTerm))).slice(0, 8).map(producto => (
                                                    <div key={producto.id} className="p-3 hover:bg-primary-50 cursor-pointer border-b border-primary-100 last:border-b-0 transition-colors"
                                                        onClick={() => { setSearchTerm(producto.nombre); setShowSearchSuggestions(false); scrollToProduct(producto.id); }}>
                                                        <div className="flex justify-between items-center">
                                                            <div><span className="font-medium text-gray-800">{producto.nombre}</span><span className="text-sm text-gray-500 ml-2">• {producto.categoria}</span></div>
                                                            <div className="text-right">{producto.sinPrecio ? <div className="text-sm text-gray-400">Sin precio</div> : <><div className="text-sm font-semibold text-green-600">${formatCurrency(producto.precioVenta)}</div><div className="text-xs text-gray-500">{producto.margen?.toFixed(1)}% margen</div></>}</div>
                                                        </div>
                                                    </div>
                                                ))}
                                                {productosFiltrados.filter(p => normalizeText(p.nombre).includes(normalizeText(searchTerm))).length === 0 && <div className="p-3 text-gray-500 text-sm text-center">No se encontraron productos</div>}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                            {(searchTerm || categoriaFiltro) && (
                                <div className="mt-4 p-3 bg-primary-50 rounded-lg border border-primary-200">
                                    <div className="flex items-center justify-between flex-wrap gap-2">
                                        <div className="flex items-center gap-2 text-sm text-primary-700">
                                            <Package size={16} />
                                            <span className="font-medium">{productosFiltrados.length} producto{productosFiltrados.length !== 1 ? 's' : ''} encontrado{productosFiltrados.length !== 1 ? 's' : ''}</span>
                                            {categoriaFiltro && <span className="text-primary-600">en "{categoriaFiltro}"</span>}
                                            {searchTerm && <span className="text-primary-600">que coinciden con "{searchTerm}"</span>}
                                        </div>
                                        <button onClick={() => { setSearchTerm(""); setCategoriaFiltro(""); setShowSearchSuggestions(false); }} className="text-sm text-primary-600 hover:text-primary-700 font-medium hover:underline">Limpiar filtros</button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* ── Vista tabla ── */}
                {vistaActual === 'table' && productos.length > 0 && (
                    <VistaTablaProductos categorias={todasLasCategorias} productosFiltrados={productosFiltrados}
                        onDuplicar={duplicarProducto} onEditar={iniciarEdicion} onEliminar={eliminarProducto}
                        onVerIngredientes={p => { setProductoIngredientes(p); setShowIngredientesModal(true); }}
                        onExportarReceta={p => { setProductoIngredientes(p); setShowExportarReceta(true); }}
                        productRefs={productRefs} />
                )}

                {/* ── Vista tarjetas ── */}
                {vistaActual === 'cards' && todasLasCategorias.map(cat => {
                    const productosCategoria = productosFiltrados.filter(p => p.categoria === cat).sort((a, b) => a.nombre.localeCompare(b.nombre));
                    if (productosCategoria.length === 0 && !searchTerm) return null;
                    return (
                        <div key={cat} className="mb-12">
                            <div className="mb-6 pb-3 border-b-2 border-primary-200">
                                <h2 className="text-2xl font-bold text-primary-700 flex items-center gap-3">
                                    <span className="w-2 h-8 bg-gradient-to-b from-primary-500 to-secondary-500 rounded-full"></span>
                                    {cat}
                                    <span className="text-sm font-normal text-gray-500 ml-2">({productosCategoria.length} {productosCategoria.length === 1 ? 'producto' : 'productos'})</span>
                                </h2>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {productosCategoria.length === 0 ? (
                                    <p className="col-span-full text-center text-gray-500 py-8 bg-gray-50 rounded-lg">No se encontraron productos en esta categoría</p>
                                ) : productosCategoria.map(producto => (
                                    <div key={producto.id} ref={el => productRefs.current[producto.id] = el}
                                        className="bg-white rounded-2xl shadow-lg border border-primary-400 overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 flex flex-col">
                                        <div className="bg-gradient-to-r from-primary-50 to-secondary-50 p-4 border-b border-primary-100">
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1 min-w-0">
                                                    <h3 className="text-lg font-bold text-gray-900 truncate">{producto.nombre}</h3>
                                                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                                                        <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-bold bg-gradient-to-r from-primary-400 to-secondary-400 text-white shadow-sm border border-primary-500 uppercase tracking-wide">
                                                            {producto.categoria}
                                                        </span>
                                                        {producto.tipoVenta === 'completo' ? (
                                                            <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700 shadow-sm border border-blue-200 uppercase tracking-wide">
                                                                Completo
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-bold bg-orange-100 text-orange-700 shadow-sm border border-orange-200 uppercase tracking-wide">
                                                                Por porción
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex items-center space-x-1 ml-2">
                                                    <button onClick={() => duplicarProducto(producto)} className="text-green-600 hover:text-green-700 p-2 rounded-lg hover:bg-green-50 transition-colors" title="Duplicar"><Plus size={18} /></button>
                                                    {/* Botón de descarga de receta, funcional en cards */}
                                                    {producto.ingredientes?.length > 0 && (
                                                        <button onClick={() => { setProductoIngredientes(producto); setShowExportarReceta(true); }} className="text-purple-500 hover:text-purple-700 p-2 rounded-lg hover:bg-purple-50 transition-colors" title="Exportar receta"><Download size={18} /></button>
                                                    )}
                                                    <button onClick={() => iniciarEdicion(producto)} className="text-blue-600 hover:text-blue-700 p-2 rounded-lg hover:bg-blue-50 transition-colors" title="Editar"><Edit3 size={18} /></button>
                                                    <button onClick={() => eliminarProducto(producto)} className="text-red-600 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 transition-colors" title="Eliminar"><Trash2 size={18} /></button>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="p-4 flex-1 flex flex-col">
                                            <div className="mb-4 flex items-center gap-2">
                                                <div>
                                                    <div className="text-xs text-gray-500 mb-0.5">
                                                        {producto.tipoVenta === 'porcion' ? 'Precio por porción' : 'Precio de venta'}
                                                    </div>
                                                    <div className="text-2xl font-bold text-green-600 flex items-center gap-2">
                                                        {producto.sinPrecio ? <span className="text-lg font-semibold text-gray-400">Sin precio</span> : `$${formatCurrency(producto.precioVenta)}`}
                                                        {producto.tipoVenta === 'porcion' && (
                                                            <span className="ml-3 text-sm text-primary-600 font-semibold bg-primary-50 px-2 py-0.5 rounded-full">Rinde {Number(producto.porcionesRinde || producto.rindePorciones || 1).toFixed(0)} porc.</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-3 gap-2 mb-4">
                                                <div className="flex flex-col justify-center items-center bg-red-50 rounded-xl border border-red-200 p-3 min-h-[70px]">
                                                    <div className="text-[11px] text-red-700 font-semibold uppercase tracking-wide mb-1">
                                                        {producto.tipoVenta === 'porcion' ? 'Costo/porc.' : 'Costo'}
                                                    </div>
                                                    <div className="text-base font-bold text-red-600">${formatCurrency(producto.costo)}</div>
                                                </div>
                                                <div className="flex flex-col justify-center items-center bg-green-50 rounded-xl border border-green-200 p-3 min-h-[70px]">
                                                    <div className="text-[11px] text-green-700 font-semibold uppercase tracking-wide mb-1">
                                                        {producto.tipoVenta === 'porcion' ? 'Gan./porc.' : 'Ganancia'}
                                                    </div>
                                                    <div className="text-base font-bold text-green-600">{producto.sinPrecio ? '—' : <>{(producto.ganancia || 0) < 0 ? '-' : ''}${formatCurrency(Math.abs(producto.ganancia || 0))}</>}</div>
                                                </div>
                                                <div className="flex flex-col justify-center items-center bg-blue-50 rounded-xl border border-blue-200 p-3 min-h-[70px]">
                                                    <div className="text-[11px] text-blue-700 font-semibold uppercase tracking-wide mb-1">Margen</div>
                                                    <div className="text-base font-bold text-blue-600">{producto.sinPrecio ? '—' : `${producto.margen?.toFixed(1)}%`}</div>
                                                </div>
                                            </div>
                                            {producto.ingredientes?.length > 0 && (
                                                <button onClick={() => { setProductoIngredientes(producto); setShowIngredientesModal(true); }}
                                                    className="mt-auto w-full bg-primary-100 text-primary-700 px-3 py-2 rounded-lg hover:bg-primary-200 transition-colors text-sm font-medium flex items-center justify-center gap-2">
                                                    <Package size={16} /> Ver {producto.ingredientes.length} ingrediente{producto.ingredientes.length !== 1 ? 's' : ''}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* ── Modal Info ── */}
            <InfoModalProductos isOpen={showInfoModal} onClose={() => setShowInfoModal(false)} />

            <style>{`
                @keyframes scale-in { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
                .animate-scale-in { animation: scale-in 0.2s ease-out; }
            `}</style>
        </div>
    );
}