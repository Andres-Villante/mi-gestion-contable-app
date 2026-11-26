// Insumos.jsx - Version Alfa

import React, { useState, useEffect, useRef } from "react";
import {
    Search, Edit3, Trash2, Package, MessageCircle, X, Save,
    DollarSign, AlertCircle, CheckCircle, AlertTriangle, Clock,
    Calendar, Eye, Info, Lightbulb, LayoutGrid, List,
    ChevronUp, ChevronDown, Users, Check
} from "lucide-react";
import { useBusiness } from "../../contexts/BusinessContext";
import { useInsumos } from "../../hooks/useBusinessData";
import { doc, getDoc, updateDoc, collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import EmptyStateCategories from '../../components/common/EmptyStateCategories';
import InfoModalInsumos from '../../components/infoModals/InfoModalInsumos';
import { convertirPrecio, nombreUnidadPrecio, unidadesCompatibles } from '../../utils/unidades';
import { CATEGORIAS_INSUMOS_INICIALES } from '../../utils/businessTypes';
import { soloDecimal } from '../../utils/numeros';
import { useAvisoBreve } from '../../components/common/AvisoBreve';

// ─────────────────────────────────────────────────────────────────────────────
// UTILS
// ─────────────────────────────────────────────────────────────────────────────

const getLocalDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const normalizeText = (text) =>
    text.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// Sin decimales, salvo los precios chicos (ej. $0,85 por gramo), que si no se verían $1
const formatCurrency = (value) => {
    const n = parseFloat(value) || 0;
    return n.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: Math.abs(n) < 100 ? 2 : 0 });
};

const formatearFecha = (fechaISO) => {
    if (!fechaISO) return "";
    const [year, month, day] = fechaISO.split("-");
    return `${day}/${month}/${year}`;
};

// ─────────────────────────────────────────────────────────────────────────────
// HOOK PRODUCTOS (local)
// ─────────────────────────────────────────────────────────────────────────────

const useProductos = () => {
    const { currentBusiness, getCollectionPath } = useBusiness();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!currentBusiness?.id) { setData([]); setLoading(false); return; }
        if (data.length === 0) setLoading(true);
        const collectionRef = collection(db, getCollectionPath('productos'));
        const unsubscribe = onSnapshot(collectionRef, (snapshot) => {
            setData(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            setLoading(false);
        });
        return () => unsubscribe();
    }, [currentBusiness?.id, getCollectionPath]);

    return { data, loading };
};

// ─────────────────────────────────────────────────────────────────────────────
// MODALES GENÉRICOS
// ─────────────────────────────────────────────────────────────────────────────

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
                    <button onClick={onClose} className="flex-1 bg-gray-200 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-300 transition-colors font-medium">
                        Cancelar
                    </button>
                    <button
                        onClick={() => { onConfirm(); onClose(); }}
                        className={`flex-1 px-4 py-3 rounded-lg transition-colors font-medium text-white ${type === 'danger' ? 'bg-red-500 hover:bg-red-600' : 'bg-primary-500 hover:bg-primary-600'}`}
                    >
                        Confirmar
                    </button>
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
                    <button onClick={onClose} className="w-full bg-primary-500 text-white px-4 py-3 rounded-lg hover:bg-primary-600 transition-colors font-medium">
                        Entendido
                    </button>
                </div>
            </div>
        </div>
    );
}

function PriceUpdateWarningModal({ isOpen, onClose, onConfirm, insumoName }) {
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
                    <h3 className="text-xl font-bold text-gray-800 text-center">Actualizar Precio de Insumo</h3>
                </div>
                <div className="p-6">
                    <div className="text-center mb-4">
                        <p className="text-gray-700 font-medium mb-2">
                            Estás por actualizar el precio de: <strong>{insumoName}</strong>
                        </p>
                    </div>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                        <div className="flex items-start">
                            <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5 mr-3 flex-shrink-0" />
                            <div className="text-sm text-yellow-800">
                                <p className="font-semibold mb-2">⚠️ Importante - Cómo funciona el costo:</p>
                                <ul className="space-y-1 list-disc list-inside">
                                    <li><strong>Costo actual:</strong> Es el último precio que cargues, aunque sea más bajo que el anterior</li>
                                    <li><strong>¿Te equivocaste?</strong> Si es el único precio, corregilo desde "Editar". Si hay varios, borrá el que está mal desde "Ver historial"</li>
                                    <li><strong>Ventas pasadas:</strong> Mantienen el precio con el que se registraron</li>
                                    <li><strong>Productos:</strong> Sus costos y márgenes se recalculan según el costo actual del insumo</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                    <p className="text-gray-600 text-sm text-center">¿Estás seguro que deseas continuar con la actualización?</p>
                </div>
                <div className="p-6 pt-0 flex gap-3">
                    <button onClick={onClose} className="flex-1 bg-gray-200 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-300 transition-colors font-medium">
                        Cancelar
                    </button>
                    <button
                        onClick={() => { onConfirm(); onClose(); }}
                        className="flex-1 bg-yellow-600 text-white px-4 py-3 rounded-lg hover:bg-yellow-700 transition-colors font-medium"
                    >
                        Actualizar Precio
                    </button>
                </div>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTES
// ─────────────────────────────────────────────────────────────────────────────

const unidadesInsumos = [
    { value: "kg", label: "Kilogramos (kg)" },
    { value: "litro", label: "Litros (L)" },
    { value: "unidad", label: "Unidad" },
    { value: "grs", label: "Gramos (g)" },
    { value: "ml", label: "Mililitros (ml)" }
];

const INSUMOS_VIEW_STORAGE_KEY = "insumos_vista_preferida";

function FancyDropdown({
    label,
    value,
    onChange,
    options,
    required = false,
    placeholder = "Seleccionar...",
    showLabel = true,
    compact = false,
    containerClassName = "",
    menuMaxHeightClass = "max-h-56"
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [openUpwards, setOpenUpwards] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        if (!isOpen) return;

        const updateDropdownDirection = () => {
            if (!containerRef.current) return;

            const rect = containerRef.current.getBoundingClientRect();
            const viewportHeight = window.innerHeight;
            const estimatedMenuHeight = Math.min(options.length * 42 + 8, 224) + 16;
            const spaceBelow = viewportHeight - rect.bottom;
            const spaceAbove = rect.top;

            setOpenUpwards(spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow);
        };

        updateDropdownDirection();
        window.addEventListener("resize", updateDropdownDirection);
        window.addEventListener("scroll", updateDropdownDirection, true);

        return () => {
            window.removeEventListener("resize", updateDropdownDirection);
            window.removeEventListener("scroll", updateDropdownDirection, true);
        };
    }, [isOpen, options.length]);

    const selectedOption = options.find((option) => option.value === value);

    return (
        <div ref={containerRef} className={`relative ${containerClassName}`}>
            {showLabel && (
                <label className="block text-gray-700 text-xs sm:text-sm font-bold mb-2">
                    {label} {required && <span className="text-red-500">*</span>}
                </label>
            )}

            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                className={`w-full flex items-center justify-between border-2 outline-none transition-all text-left ${compact ? "px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg text-xs" : "px-3 py-2 sm:px-4 sm:py-3 rounded-xl text-xs sm:text-sm"} ${
                    isOpen
                        ? "border-primary-500 ring-2 ring-primary-100 bg-white"
                        : "border-primary-200 bg-gradient-to-b from-white to-gray-50 hover:border-primary-400"
                }`}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
            >
                <span className={`truncate ${selectedOption ? "text-gray-800" : "text-gray-500"}`}>
                    {selectedOption?.label || placeholder}
                </span>
                <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180 text-primary-500" : "text-gray-500"}`} />
            </button>

            {isOpen && (
                <div className={`absolute z-40 w-full bg-white border border-primary-200 rounded-xl shadow-xl overflow-hidden ${openUpwards ? "bottom-full mb-2" : "top-full mt-2"}`}>
                    <div className={`${menuMaxHeightClass} overflow-y-auto py-1`}>
                        {options.map((option) => {
                            const isSelected = option.value === value;
                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => {
                                        onChange(option.value);
                                        setIsOpen(false);
                                    }}
                                    className={`w-full ${compact ? "px-2.5 sm:px-3 py-2 text-xs" : "px-3 sm:px-4 py-2.5 text-xs sm:text-sm"} text-left flex items-center justify-between transition-colors ${
                                        isSelected
                                            ? "bg-primary-50 text-primary-700 font-semibold"
                                            : "text-gray-700 hover:bg-gray-50"
                                    }`}
                                    role="option"
                                    aria-selected={isSelected}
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

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE VISTA TABLA (responsive con <table> real)
// ─────────────────────────────────────────────────────────────────────────────

function VistaTabla({ categorias, insumosFiltrados, onActualizarPrecioInline, onOpenPriceUpdateModal, onEliminar, onEditarInsumo, onVerHistorial, onVerComentario, showAlert, insumoRefs }) {
    const [sortConfig, setSortConfig] = useState({ key: 'name', dir: 'asc' });
    const [inlineEdit, setInlineEdit] = useState({});

    const handleSort = (key) => {
        setSortConfig(prev => ({ key, dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc' }));
    };

    const SortIcon = ({ col }) => {
        if (sortConfig.key !== col) return <ChevronUp className="h-3 w-3 text-gray-300" />;
        return sortConfig.dir === 'asc'
            ? <ChevronUp className="h-3 w-3 text-primary-500" />
            : <ChevronDown className="h-3 w-3 text-primary-500" />;
    };

    const sortedInsumos = [...insumosFiltrados].sort((a, b) => {
        let valA = a[sortConfig.key] ?? '';
        let valB = b[sortConfig.key] ?? '';
        if (sortConfig.key === 'cost') { valA = Number(valA); valB = Number(valB); }
        if (typeof valA === 'string') return sortConfig.dir === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
        return sortConfig.dir === 'asc' ? valA - valB : valB - valA;
    });

    const grouped = categorias.map(cat => ({
        cat,
        items: sortedInsumos.filter(i => i.category === cat)
    })).filter(g => g.items.length > 0);

    const ThBtn = ({ col, label, align = 'center' }) => {
        const alignClass = align === 'left' ? 'justify-start' : align === 'right' ? 'justify-end' : 'justify-center';
        return (
            <button
                onClick={() => handleSort(col)}
                className={`w-full flex items-center ${alignClass} gap-1 font-semibold text-gray-600 hover:text-primary-600 transition-colors text-xs uppercase tracking-wide whitespace-nowrap`}
            >
                {label} <SortIcon col={col} />
            </button>
        );
    };

    const cancelEdit = (id) => setInlineEdit(prev => { const n = { ...prev }; delete n[id]; return n; });

    return (
        <div className="space-y-0">
            {grouped.map(({ cat, items }) => (
                <div key={cat}>
                    {/* Encabezado de categoría */}
                    <div className="mb-4 pb-3 border-b-2 border-primary-200">
                        <h2 className="text-2xl font-bold text-primary-700 flex items-center gap-3">
                            <span className="w-2 h-8 bg-gradient-to-b from-primary-500 to-secondary-500 rounded-full"></span>
                            {cat}
                            <span className="text-sm font-normal text-gray-500 ml-2">
                                ({items.length} {items.length === 1 ? 'insumo' : 'insumos'})
                            </span>
                        </h2>
                    </div>

                    {/* Tabla con scroll horizontal en mobile */}
                    <div className="bg-white rounded-2xl shadow-lg border border-primary-400 overflow-hidden mb-12">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[780px] table-fixed border-separate border-spacing-0">
                                <colgroup>
                                    <col style={{ width: '24%' }} />
                                    <col style={{ width: '12%' }} />
                                    <col style={{ width: '10%' }} />
                                    <col style={{ width: '20%' }} />
                                    <col style={{ width: '12%' }} />
                                    <col style={{ width: '8%' }} />
                                    <col style={{ width: '14%' }} />
                                </colgroup>
                                <thead>
                                    <tr className="bg-gradient-to-r from-primary-100 via-primary-50 to-secondary-100 border-b-2 border-primary-200">
                                        <th className="px-4 py-3 text-left border-b border-gray-300"><ThBtn col="name" label="Nombre" align="left" /></th>
                                        <th className="px-4 py-3 text-center border-b border-gray-300"><ThBtn col="cost" label="Precio" /></th>
                                        <th className="px-4 py-3 text-center border-b border-gray-300"><ThBtn col="unit" label="Unidad" /></th>
                                        <th className="px-4 py-3 text-left border-b border-gray-300">
                                            <span className="block w-full text-left font-semibold text-gray-600 text-xs uppercase tracking-wide">Proveedor</span>
                                        </th>
                                        <th className="px-4 py-3 text-center border-b border-gray-300"><ThBtn col="ultimaFecha" label="Últ. compra" /></th>
                                        <th className="px-4 py-3 text-center border-b border-gray-300">
                                            <span className="block w-full text-center font-semibold text-gray-600 text-xs uppercase tracking-wide">Registros</span>
                                        </th>
                                        <th className="px-4 py-3 text-right border-b border-gray-300">
                                            <span className="block w-full text-right font-semibold text-gray-600 text-xs uppercase tracking-wide">Acciones</span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.map((insumo, idx) => {
                                        const isEditing = !!inlineEdit[insumo.id];
                                        const editData = inlineEdit[insumo.id];
                                        const tieneComentario = !!insumo.comentario;
                                        const tieneHistorial = insumo.historial?.length > 1;
                                        // Proveedor de la última entrada del historial
                                        const proveedorActual = insumo.historial?.slice(-1)[0]?.proveedor || null;

                                        return (
                                            <tr
                                                key={insumo.id}
                                                ref={(el) => { if (insumoRefs) insumoRefs.current[insumo.id] = el; }}
                                                className={`transition-colors ${isEditing
                                                    ? 'bg-primary-50'
                                                    : idx % 2 === 0
                                                        ? 'bg-white hover:bg-gray-50'
                                                        : 'bg-gray-50/40 hover:bg-gray-50'
                                                    }`}
                                            >
                                                {/* Nombre */}
                                                <td className="px-4 py-3 border-b border-primary-100">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-2 h-2 rounded-full bg-primary-400 flex-shrink-0"></div>
                                                        <span className="font-semibold text-gray-800 text-sm">{insumo.name}</span>
                                                        {tieneComentario && (
                                                            <div className="w-2 h-2 rounded-full bg-green-400 flex-shrink-0" title="Tiene comentario"></div>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Precio */}
                                                <td className="px-4 py-3 text-center border-b border-primary-100">
                                                    {isEditing ? (
                                                        <div className="flex items-center justify-center gap-1">
                                                            <span className="text-gray-400 text-sm">$</span>
                                                            <input
                                                                type="text" inputMode="decimal"
                                                                step="0.01"
                                                                autoFocus
                                                                className="w-24 border-2 border-primary-400 rounded-lg px-2 py-1 text-sm font-bold text-center outline-none focus:ring-2 focus:ring-primary-300"
                                                                value={editData.precio}
                                                                onChange={e => setInlineEdit(prev => ({ ...prev, [insumo.id]: { ...prev[insumo.id], precio: soloDecimal(e.target.value) } }))}
                                                                onKeyDown={e => e.key === 'Escape' && cancelEdit(insumo.id)}
                                                            />
                                                        </div>
                                                    ) : (
                                                        <span className="text-base font-bold text-green-600">${formatCurrency(insumo.cost)}</span>
                                                    )}
                                                </td>

                                                {/* Unidad */}
                                                <td className="px-4 py-3 text-center border-b border-primary-100">
                                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
                                                        {insumo.unit || 'u'}
                                                    </span>
                                                </td>

                                                {/* Proveedor */}
                                                <td className="px-4 py-3 border-b border-primary-100">
                                                    {isEditing ? (
                                                        <input
                                                            type="text"
                                                            placeholder="Proveedor..."
                                                            className="w-full border-2 border-primary-400 rounded-lg px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-primary-300 min-w-[120px]"
                                                            value={editData.proveedor || ''}
                                                            onChange={e => setInlineEdit(prev => ({ ...prev, [insumo.id]: { ...prev[insumo.id], proveedor: e.target.value } }))}
                                                        />
                                                    ) : (
                                                        proveedorActual
                                                            ? <span className="block text-sm text-gray-700 font-medium truncate" title={proveedorActual}>{proveedorActual}</span>
                                                            : <span className="text-gray-500 text-sm">No indicado</span>
                                                    )}
                                                </td>

                                                {/* Fecha */}
                                                <td className="px-4 py-3 text-center border-b border-primary-100">
                                                    {isEditing ? (
                                                        <input
                                                            type="date"
                                                            className="border-2 border-primary-400 rounded-lg px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-primary-300"
                                                            value={editData.fecha}
                                                            onChange={e => setInlineEdit(prev => ({ ...prev, [insumo.id]: { ...prev[insumo.id], fecha: e.target.value } }))}
                                                        />
                                                    ) : (
                                                        <span className="text-sm text-gray-500">
                                                            {insumo.ultimaFecha ? formatearFecha(insumo.ultimaFecha) : '—'}
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Registros */}
                                                <td className="px-4 py-3 text-center border-b border-primary-100">
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        <span className="text-sm text-gray-600 font-medium">{insumo.historial?.length || 0}</span>
                                                        {tieneHistorial && (
                                                            <button
                                                                onClick={() => onVerHistorial(insumo)}
                                                                className="text-blue-400 hover:text-blue-600 transition-colors"
                                                                title="Ver historial"
                                                            >
                                                                <Eye size={14} />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Acciones */}
                                                <td className="px-4 py-3 border-b border-primary-100">
                                                    <div className="flex items-center justify-end gap-1">
                                                        {isEditing ? (
                                                            <>
                                                                <button
                                                                    onClick={() => {
                                                                        const precioNum = parseFloat(editData.precio);
                                                                        if (isNaN(precioNum) || precioNum <= 0) {
                                                                            showAlert("Precio inválido", "Ingresá un precio válido mayor que cero.", "warning");
                                                                            return;
                                                                        }
                                                                        onActualizarPrecioInline(insumo, precioNum, editData.fecha, editData.proveedor || '');
                                                                        cancelEdit(insumo.id);
                                                                    }}
                                                                    className="bg-green-500 hover:bg-green-600 text-white p-1.5 rounded-lg transition-colors"
                                                                    title="Guardar"
                                                                >
                                                                    <Save size={14} />
                                                                </button>
                                                                <button
                                                                    onClick={() => cancelEdit(insumo.id)}
                                                                    className="bg-gray-200 hover:bg-gray-300 text-gray-600 p-1.5 rounded-lg transition-colors"
                                                                    title="Cancelar"
                                                                >
                                                                    <X size={14} />
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <button
                                                                    onClick={() => onOpenPriceUpdateModal(insumo)}
                                                                    className="text-green-600 hover:text-green-700 hover:bg-green-50 p-1.5 rounded-lg transition-colors"
                                                                    title="Actualizar precio"
                                                                >
                                                                    <DollarSign size={15} />
                                                                </button>
                                                                <button
                                                                    onClick={() => onEditarInsumo(insumo)}
                                                                    className="text-blue-500 hover:text-blue-700 hover:bg-blue-50 p-1.5 rounded-lg transition-colors"
                                                                    title="Editar insumo"
                                                                >
                                                                    <Edit3 size={15} />
                                                                </button>
                                                                <button
                                                                    onClick={() => onVerComentario(insumo)}
                                                                    className={`p-1.5 rounded-lg transition-colors ${tieneComentario ? 'text-green-600 hover:bg-green-50' : 'text-gray-400 hover:bg-gray-100'}`}
                                                                    title={tieneComentario ? "Ver/editar comentario" : "Agregar comentario"}
                                                                >
                                                                    <MessageCircle size={15} />
                                                                </button>
                                                                <button
                                                                    onClick={() => onEliminar(insumo)}
                                                                    className="text-red-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-colors"
                                                                    title="Eliminar"
                                                                >
                                                                    <Trash2 size={15} />
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            ))}

            {grouped.length === 0 && (
                <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                    <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-700 mb-2">No se encontraron insumos</h3>
                    <p className="text-gray-500">Intentá con otros términos de búsqueda o filtros</p>
                </div>
            )}
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────

export default function Insumos() {
    const { currentBusiness, getCollectionPath } = useBusiness();
    const { data: insumos, addInsumo, updateItem, deleteItem, loading } = useInsumos();
    const { data: productos } = useProductos();

    // Vista actual
    const [vistaActual, setVistaActual] = useState(() => {
        const savedView = localStorage.getItem(INSUMOS_VIEW_STORAGE_KEY);
        return savedView === 'table' ? 'table' : 'cards';
    });

    // Formulario nuevo insumo
    const [nombre, setNombre] = useState("");
    const [precio, setPrecio] = useState("");
    const [fecha, setFecha] = useState("");
    const [categoria, setCategoria] = useState("");
    const [comentario, setComentario] = useState("");
    const [unidad, setUnidad] = useState("kg");
    const [proveedor, setProveedor] = useState("");           // ← NUEVO

    // Filtros y búsqueda
    const [searchTerm, setSearchTerm] = useState("");
    const [categoriaFiltro, setCategoriaFiltro] = useState("");
    const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);

    // Sugerencias nombre
    const [nombreSuggestions, setNombreSuggestions] = useState([]);
    const [showNombreSuggestions, setShowNombreSuggestions] = useState(false);

    // Categorías
    const [categorias, setCategorias] = useState(() => {
        const cached = sessionStorage.getItem(`categorias_insumos_${currentBusiness?.id}`);
        return cached ? JSON.parse(cached) : [];
    });
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [newCategory, setNewCategory] = useState("");
    const [editingCategory, setEditingCategory] = useState(null);
    const [editCategoryName, setEditCategoryName] = useState("");

    // Editar insumo
    const [editingInsumo, setEditingInsumo] = useState(null);
    const [editInsumoData, setEditInsumoData] = useState({});
    const [showEditInsumoModal, setShowEditInsumoModal] = useState(false);
    const [selectedEditInsumoId, setSelectedEditInsumoId] = useState(null);

    // Actualizar precio
    const [showPriceUpdateModal, setShowPriceUpdateModal] = useState(false);
    const [selectedInsumoForPrice, setSelectedInsumoForPrice] = useState(null);
    const [newPrice, setNewPrice] = useState("");
    const [newPriceDate, setNewPriceDate] = useState("");
    const [newPriceProveedor, setNewPriceProveedor] = useState("");
    const [showPriceWarningModal, setShowPriceWarningModal] = useState(false);

    // Historial
    const [showHistorialModal, setShowHistorialModal] = useState(false);
    const [insumoHistorial, setInsumoHistorial] = useState(null);

    // Comentario
    const [showComentarioModal, setShowComentarioModal] = useState(false);
    const [insumoComentario, setInsumoComentario] = useState(null);
    const [comentarioEdit, setComentarioEdit] = useState("");

    // Modales genéricos
    const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: "", message: "", onConfirm: () => { }, type: "warning" });
    const [alertModal, setAlertModal] = useState({ isOpen: false, title: "", message: "", type: "error" });

    // Info modal
    const [showInfoModal, setShowInfoModal] = useState(false);

    // Aviso que se va solo (insumo y categoría creados)
    const [aviso, mostrarAviso] = useAvisoBreve();

    // Refs
    const nombreInputRef = useRef(null);
    const insumoRefs = useRef({});

    // ── Scroll a insumo ──────────────────────────────────────────────────────
    const scrollToInsumo = (insumoId) => {
        const element = insumoRefs.current[insumoId];
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            element.style.backgroundColor = '#fef3c7';
            setTimeout(() => { element.style.backgroundColor = ''; }, 2000);
        }
    };

    // ── Renombrar insumo en las recetas que lo usan (los ingredientes se guardan por nombre) ──
    const renombrarInsumoEnProductos = async (nombreAnterior, nombreNuevo) => {
        if (!currentBusiness?.id || nombreAnterior === nombreNuevo) return 0;
        const esEste = (i) => normalizeText(i.insumo || "") === normalizeText(nombreAnterior);
        const afectados = productos.filter(p => p.ingredientes?.some(esEste));
        for (const p of afectados) {
            const nuevosIngredientes = p.ingredientes.map(i => esEste(i) ? { ...i, insumo: nombreNuevo } : i);
            await updateDoc(doc(db, getCollectionPath('productos'), p.id), { ingredientes: nuevosIngredientes, updatedAt: new Date().toISOString() });
        }
        return afectados.length;
    };

    // ── Productos que usan un insumo ─────────────────────────────────────────
    const getProductosQueUsanInsumo = (nombreInsumo) =>
        productos.filter(p => p.ingredientes?.some(i => normalizeText(i.insumo || "") === normalizeText(nombreInsumo)));

    // ── Sugerencias de nombre ────────────────────────────────────────────────
    const buscarInsumosSimilares = (nombreBuscado) => {
        if (!nombreBuscado.trim() || nombreBuscado.trim().length < 3) return [];
        const nn = normalizeText(nombreBuscado);
        return insumos.filter(insumo => {
            const ni = normalizeText(insumo.name);
            if (ni === nn || ni.includes(nn) || nn.includes(ni)) return true;
            return nn.split(' ').some(p => p.length > 2 && ni.split(' ').some(q => q.includes(p) || p.includes(q)));
        });
    };

    useEffect(() => {
        if (nombre.trim().length >= 3) setNombreSuggestions(buscarInsumosSimilares(nombre));
        else setNombreSuggestions([]);
    }, [nombre, insumos]);

    useEffect(() => {
        localStorage.setItem(INSUMOS_VIEW_STORAGE_KEY, vistaActual);
    }, [vistaActual]);

    // ── Cargar categorías ────────────────────────────────────────────────────
    useEffect(() => {
        const cargarCategorias = async () => {
            if (!currentBusiness?.id) return;
            try {
                const docRef = doc(db, 'businesses', currentBusiness.id);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    let cats = data.categoriasInsumos || [];
                    // Negocio sin ninguna categoría (creado antes de que se precargaran): le cargamos las iniciales
                    if (cats.length === 0) {
                        cats = CATEGORIAS_INSUMOS_INICIALES;
                        updateDoc(docRef, { categoriasInsumos: cats }).catch(e => console.error('Error guardando categorías iniciales:', e));
                    }
                    setCategorias(cats);
                    sessionStorage.setItem(`categorias_insumos_${currentBusiness.id}`, JSON.stringify(cats));
                    if (cats.length > 0) setCategoria(cats[0]);
                }
            } catch (e) { console.error('Error cargando categorías:', e); }
        };
        cargarCategorias();
    }, [currentBusiness?.id]);

    useEffect(() => { if (!fecha) setFecha(getLocalDateString()); }, []);

    // ── Guardar categorías ───────────────────────────────────────────────────
    const guardarCategorias = async (nuevas) => {
        if (!currentBusiness?.id) return;
        const docRef = doc(db, 'businesses', currentBusiness.id);
        await updateDoc(docRef, { categoriasInsumos: nuevas });
        setCategorias(nuevas);
        sessionStorage.setItem(`categorias_insumos_${currentBusiness.id}`, JSON.stringify(nuevas));
    };

    // ── Helpers modales ──────────────────────────────────────────────────────
    const showConfirm = (title, message, onConfirm, type = "warning") =>
        setConfirmModal({ isOpen: true, title, message, onConfirm, type });

    const showAlert = (title, message, type = "error") =>
        setAlertModal({ isOpen: true, title, message, type });

    // ── Eliminar insumo ──────────────────────────────────────────────────────
    const handleEliminar = async (insumo) => {
        const productosQueLoUsan = getProductosQueUsanInsumo(insumo.name);
        if (productosQueLoUsan.length > 0) {
            const ejemplos = productosQueLoUsan.slice(0, 3).map(p => `• ${p.nombre}`).join('\n');
            const extra = productosQueLoUsan.length > 3 ? `\n...y ${productosQueLoUsan.length - 3} más.` : '';
            showAlert("No se puede eliminar el insumo",
                `El insumo "${insumo.name}" no puede ser eliminado porque es parte de los ingredientes de:\n\n${ejemplos}${extra}\n\nPrimero quítalo de esos productos.`,
                "warning");
            return;
        }
        showConfirm("¿Eliminar insumo?",
            `¿Estás seguro que deseas eliminar el insumo "${insumo.name}"?\n\nEsta acción no se puede deshacer.`,
            async () => {
                try {
                    await deleteItem(insumo.id);
                    showAlert("Insumo eliminado", `"${insumo.name}" fue eliminado exitosamente.`, "success");
                } catch {
                    showAlert("Error", "No se pudo eliminar el insumo.");
                }
            }, "danger");
    };

    // ── Crear insumo ─────────────────────────────────────────────────────────
    const crearNuevoInsumo = async () => {
        const precioNum = parseFloat(precio);
        try {
            await addInsumo({
                name: nombre.trim(),
                category: categoria,
                unit: unidad,
                cost: precioNum,
                ultimaFecha: fecha,
                historial: [{ precio: precioNum, fecha, proveedor: proveedor.trim() || null, tipo: 'compra' }], comentario: comentario.trim() || null
            });
            mostrarAviso(`Insumo "${nombre.trim()}" guardado`);
        } catch {
            showAlert("Error", "No se pudo agregar el insumo.");
        }
    };

    const handleAgregar = async () => {
        if (!nombre.trim() || !precio.trim() || !fecha.trim()) {
            showAlert("Campos incompletos", "Completá nombre, precio y fecha.", "warning");
            return;
        }
        const precioNum = parseFloat(precio);
        if (isNaN(precioNum) || precioNum <= 0) {
            showAlert("Precio inválido", "El precio debe ser mayor que cero.", "warning");
            return;
        }
        const duplicado = insumos.find(i => normalizeText(i.name) === normalizeText(nombre.trim()));
        if (duplicado) {
            showAlert("Nombre duplicado",
                `Ya existe un insumo con el nombre "${duplicado.name}".\n\nUsa el botón "Actualizar" para cambiar el precio.`,
                "warning");
            nombreInputRef.current?.focus();
            return;
        }
        await crearNuevoInsumo();
        // Fecha vuelve a "hoy" en vez de vaciarse: el useEffect que la completa
        // solo corre una vez al montar la página, así que si se vaciara acá
        // quedaría en blanco para el segundo insumo que cargues en la misma visita.
        setNombre(""); setPrecio(""); setFecha(getLocalDateString()); setComentario("");
        setUnidad("kg"); setProveedor("");                               // ← reset proveedor
        setShowNombreSuggestions(false); setNombreSuggestions([]);
    };

    // ── Editar insumo ────────────────────────────────────────────────────────
    const startEditInsumo = (insumo) => {
        setSelectedEditInsumoId(insumo.id);
        setEditInsumoData({ name: insumo.name, category: insumo.category, unit: insumo.unit || "kg", comentario: insumo.comentario || "", precio: String(insumo.cost ?? ""), unPrecio: (insumo.historial?.length || 0) <= 1 });
        setShowEditInsumoModal(true);
    };

    // Si cambia la unidad entre kg y gramos (o litro y ml), el precio y el
    // historial se pasan solos a la nueva unidad: así las recetas siguen dando
    // el mismo costo. Si no se puede convertir (ej. kg → unidad), avisa antes.
    const saveEditInsumo = async (insumoId, unidadConfirmada = false) => {
        if (!editInsumoData.name.trim()) { showAlert("Campo vacío", "El nombre no puede estar vacío.", "warning"); return; }
        const duplicado = insumos.find(i => i.id !== insumoId && normalizeText(i.name) === normalizeText(editInsumoData.name.trim()));
        if (duplicado) { showAlert("Nombre duplicado", `Ya existe "${editInsumoData.name.trim()}".`, "warning"); return; }
        const insumo = insumos.find(i => i.id === insumoId);
        const nombreAnterior = insumo?.name;
        const nombreNuevo = editInsumoData.name.trim();
        const cambios = { name: nombreNuevo, category: editInsumoData.category, unit: editInsumoData.unit, comentario: editInsumoData.comentario.trim() || null };

        const unidadAnterior = insumo?.unit || "kg";
        const unidadNueva = editInsumoData.unit;
        let avisoUnidad = "";

        // Con un solo precio cargado se puede corregir acá (si te equivocaste al cargarlo).
        // Ese precio ya está en la unidad nueva, así que no se convierte.
        const corrigePrecio = insumo && (insumo.historial?.length || 0) <= 1 && editInsumoData.precio !== String(insumo.cost ?? "");
        if (corrigePrecio) {
            const precioNum = parseFloat(editInsumoData.precio);
            if (isNaN(precioNum) || precioNum <= 0) { showAlert("Precio inválido", "El precio debe ser mayor que cero.", "warning"); return; }
            const registro = insumo.historial?.[0] || { fecha: insumo.ultimaFecha || getLocalDateString(), proveedor: null, tipo: 'compra' };
            cambios.cost = precioNum;
            cambios.historial = [{ ...registro, precio: precioNum }];
        } else if (insumo && unidadNueva !== unidadAnterior) {
            if (unidadesCompatibles(unidadAnterior, unidadNueva)) {
                const convertir = (p) => Math.round(convertirPrecio(Number(p) || 0, unidadAnterior, unidadNueva) * 10000) / 10000;
                cambios.cost = convertir(insumo.cost);
                cambios.historial = (insumo.historial || []).map(h => ({ ...h, precio: convertir(h.precio) }));
                avisoUnidad = `\n\nPasamos el precio a la nueva unidad: $${formatCurrency(insumo.cost)} por ${nombreUnidadPrecio(unidadAnterior)} = $${formatCurrency(cambios.cost)} por ${nombreUnidadPrecio(unidadNueva)}.`;
            } else if (!unidadConfirmada) {
                const recetas = getProductosQueUsanInsumo(nombreAnterior).length;
                showConfirm("Revisá el precio",
                    `De ${nombreUnidadPrecio(unidadAnterior)} a ${nombreUnidadPrecio(unidadNueva)} el precio no se puede pasar solo.\n\nVa a quedar en $${formatCurrency(insumo.cost)} por ${nombreUnidadPrecio(unidadNueva)}: después actualizalo con el precio correcto.` +
                    (recetas > 0 ? `\n\nRevisá también ${recetas === 1 ? "la receta que lo usa" : `las ${recetas} recetas que lo usan`}.` : "") +
                    `\n\n¿Guardás igual?`,
                    () => saveEditInsumo(insumoId, true));
                return;
            }
        }

        try {
            await updateItem(insumoId, cambios);
            let recetasActualizadas = 0;
            if (nombreAnterior && nombreAnterior !== nombreNuevo) {
                recetasActualizadas = await renombrarInsumoEnProductos(nombreAnterior, nombreNuevo);
            }
            setEditingInsumo(null);
            setShowEditInsumoModal(false);
            setSelectedEditInsumoId(null);
            setEditInsumoData({});
            showAlert("¡Insumo actualizado!", (recetasActualizadas > 0
                ? `Los cambios se guardaron. Actualizamos el nombre en ${recetasActualizadas} receta${recetasActualizadas !== 1 ? 's' : ''} que lo usaban, para que no pierdan el costo.`
                : "Los cambios se guardaron.") + avisoUnidad, "success");
        } catch { showAlert("Error", "No se pudo actualizar el insumo."); }
    };

    // ── Precio — modal con advertencia ───────────────────────────────────────
    const openPriceUpdateModal = (insumo) => {
        setSelectedInsumoForPrice(insumo);
        setNewPrice(""); setNewPriceDate(getLocalDateString()); setNewPriceProveedor("");
        setShowPriceWarningModal(true);
    };

    const confirmarActualizacionPrecio = () => {
        setShowPriceWarningModal(false);
        setShowPriceUpdateModal(true);
    };

    const handleUpdatePrice = async () => {
        if (!newPrice.trim() || !newPriceDate.trim()) {
            showAlert("Campos incompletos", "Completá el precio y la fecha.", "warning");
            return;
        }
        const precioNum = parseFloat(newPrice);
        if (isNaN(precioNum) || precioNum <= 0) {
            showAlert("Precio inválido", "El precio debe ser mayor que cero.", "warning");
            return;
        }

        // El costo es siempre el último precio cargado (no el más alto)
        const nuevaEntrada = { precio: precioNum, fecha: newPriceDate, proveedor: newPriceProveedor.trim() || null };
        const nuevoHistorial = [...(selectedInsumoForPrice.historial || []), nuevaEntrada];

        try {
            await updateItem(selectedInsumoForPrice.id, {
                cost: precioNum,
                ultimaFecha: newPriceDate,
                historial: nuevoHistorial
            });
            const unidadPrecio = nombreUnidadPrecio(selectedInsumoForPrice.unit);
            setShowPriceUpdateModal(false);
            setSelectedInsumoForPrice(null);
            setNewPrice(""); setNewPriceDate(""); setNewPriceProveedor("");
            showAlert("¡Precio actualizado!", `El costo del insumo ahora es ${formatCurrency(precioNum)} por ${unidadPrecio}. Tus recetas y las ventas nuevas usan este precio.`, "success");
        } catch {
            showAlert("Error", "No se pudo actualizar el precio.");
        }
    };

    // ── Precio inline (desde VistaTabla) ─────────────────────────────────────
    // Ahora acepta proveedor como 4to argumento
    const actualizarPrecioInline = async (insumo, precioNum, fechaStr, proveedorStr = '') => {
        const nuevaEntrada = { precio: precioNum, fecha: fechaStr, proveedor: proveedorStr.trim() || null };
        const nuevoHistorial = [...(insumo.historial || []), nuevaEntrada];
        try {
            await updateItem(insumo.id, { cost: precioNum, ultimaFecha: fechaStr, historial: nuevoHistorial });
            showAlert("¡Precio actualizado!", `El costo del insumo ahora es ${formatCurrency(precioNum)} por ${nombreUnidadPrecio(insumo.unit)}. Tus recetas y las ventas nuevas usan este precio.`, "success");
        } catch {
            showAlert("Error", "No se pudo actualizar el precio.");
        }
    };

    // ── Eliminar entrada de historial ────────────────────────────────────────
    const eliminarCompra = async (insumo, compraIdx) => {
        const compra = insumo.historial[compraIdx];
        showConfirm("¿Eliminar registro?",
            `¿Eliminar esta entrada del historial?\n\nInsumo: ${insumo.name}\nPrecio: $${compra.precio}\nFecha: ${formatearFecha(compra.fecha)}\n\nEsta acción no se puede deshacer.`,
            async () => {
                const nuevoHistorial = (insumo.historial || []).filter((_, i) => i !== compraIdx);
                if (nuevoHistorial.length === 0) {
                    setShowHistorialModal(false); setInsumoHistorial(null);
                    showConfirm("Historial vacío", `El historial quedará vacío. ¿Eliminás el insumo "${insumo.name}"?`,
                        async () => await handleEliminar(insumo), "danger");
                    return;
                }
                const ultima = nuevoHistorial[nuevoHistorial.length - 1];
                try {
                    await updateItem(insumo.id, { cost: ultima.precio, ultimaFecha: ultima.fecha, historial: nuevoHistorial });
                    setInsumoHistorial({ ...insumo, cost: ultima.precio, ultimaFecha: ultima.fecha, historial: nuevoHistorial });
                    showAlert("Registro eliminado", "El registro se eliminó del historial.", "success");
                } catch { showAlert("Error", "No se pudo actualizar el historial."); }
            }, "danger");
    };

    // ── Categorías CRUD ──────────────────────────────────────────────────────
    const handleCreateCategory = async () => {
        if (!newCategory.trim()) { showAlert("Campo vacío", "El nombre no puede estar vacío.", "warning"); return; }
        const cat = newCategory.trim();
        if (categorias.some(c => normalizeText(c) === normalizeText(cat))) {
            showAlert("Categoría duplicada", "Ya existe una categoría con ese nombre.", "warning"); return;
        }
        const nuevas = [...categorias, cat];
        await guardarCategorias(nuevas);
        if (!categoria) setCategoria(cat);
        setNewCategory(""); setShowCategoryModal(false);
        mostrarAviso(`Categoría "${cat}" creada`);
    };

    const handleEditCategory = async (oldName) => {
        if (!editCategoryName.trim()) { showAlert("Campo vacío", "El nombre no puede estar vacío.", "warning"); return; }
        const nuevoNombre = editCategoryName.trim();
        if (nuevoNombre !== oldName && categorias.some(c => normalizeText(c) === normalizeText(nuevoNombre))) {
            showAlert("Categoría duplicada", "Ya existe una categoría con ese nombre.", "warning"); return;
        }
        const nuevas = categorias.map(c => c === oldName ? nuevoNombre : c);
        try {
            await guardarCategorias(nuevas);
            for (const ins of insumos.filter(i => i.category === oldName)) {
                await updateItem(ins.id, { category: nuevoNombre });
            }
            if (categoria === oldName) setCategoria(nuevoNombre);
            if (categoriaFiltro === oldName) setCategoriaFiltro(nuevoNombre);
            setEditingCategory(null); setEditCategoryName("");
            showAlert("¡Categoría actualizada!", `"${oldName}" → "${nuevoNombre}"`, "success");
        } catch { showAlert("Error", "No se pudo actualizar la categoría."); }
    };

    const handleDeleteCategory = async (cat) => {
        const insumosEn = insumos.filter(i => i.category === cat);
        if (insumosEn.length > 0) {
            showAlert("No se puede eliminar",
                `La categoría "${cat}" tiene ${insumosEn.length} insumo(s).\n\nPrimero eliminá o reasigná esos insumos.`,
                "warning"); return;
        }
        showConfirm("¿Eliminar categoría?", `¿Eliminar la categoría "${cat}"?`,
            async () => {
                const nuevas = categorias.filter(c => c !== cat);
                await guardarCategorias(nuevas);
                if (categoria === cat && nuevas.length > 0) setCategoria(nuevas[0]);
                if (categoriaFiltro === cat) setCategoriaFiltro("");
                showAlert("Categoría eliminada", `"${cat}" fue eliminada.`, "success");
            });
    };

    // ── Filtrar insumos ──────────────────────────────────────────────────────
    const insumosFiltrados = insumos.filter(i => {
        const match = normalizeText(i.name || "").includes(normalizeText(searchTerm)) ||
            normalizeText(i.category || "").includes(normalizeText(searchTerm));
        const catMatch = !categoriaFiltro || i.category === categoriaFiltro;
        return match && catMatch;
    });

    // ── Loading ──────────────────────────────────────────────────────────────
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-secondary-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary-500 border-t-transparent mx-auto mb-6"></div>
                    <p className="text-primary-600 font-semibold text-lg">Cargando insumos...</p>
                </div>
            </div>
        );
    }

    // ────────────────────────────────────────────────────────────────────────
    // RENDER
    // ────────────────────────────────────────────────────────────────────────
    return (
        <div className="campos-celular min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 p-4 sm:p-6">

            {aviso}

            {/* Modales genéricos */}
            {(confirmModal.isOpen || alertModal.isOpen) && <style>{`body { overflow: hidden !important; }`}</style>}
            <ConfirmModal
                isOpen={confirmModal.isOpen}
                onClose={() => { setConfirmModal({ ...confirmModal, isOpen: false }); document.body.style.overflow = ''; }}
                onConfirm={confirmModal.onConfirm}
                title={confirmModal.title} message={confirmModal.message} type={confirmModal.type}
            />
            <AlertModal
                isOpen={alertModal.isOpen}
                onClose={() => { setAlertModal({ ...alertModal, isOpen: false }); document.body.style.overflow = ''; }}
                title={alertModal.title} message={alertModal.message} type={alertModal.type}
            />

            {showPriceWarningModal && <style>{`body { overflow: hidden !important; }`}</style>}
            <PriceUpdateWarningModal
                isOpen={showPriceWarningModal}
                onClose={() => { setShowPriceWarningModal(false); document.body.style.overflow = ''; }}
                onConfirm={confirmarActualizacionPrecio}
                insumoName={selectedInsumoForPrice?.name}
            />

            <div className="max-w-7xl mx-auto">

                {/* ── HEADER ─────────────────────────────────────────────── */}
                <div className="bg-white rounded-2xl shadow-lg border border-primary-400 mb-6 overflow-hidden">
                    <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-4 sm:px-6 py-5 relative">
                        <div className="absolute inset-y-0 right-4 sm:right-6 flex items-center z-10">
                            <button
                                onClick={() => setShowInfoModal(true)}
                                className="bg-white bg-opacity-20 hover:bg-opacity-30 p-2 sm:p-3 rounded-xl transition-all duration-200 group"
                                title="Cómo usar Insumos"
                            >
                                <Info className="h-5 w-5 sm:h-6 sm:w-6 text-white group-hover:scale-110 transition-transform" />
                            </button>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight">Insumos</h1>
                        <p className="text-gray-100 mt-1 text-xs sm:text-base">Gestiona ingredientes y materias primas</p>
                    </div>

                    {insumos.length > 0 && (
                        <div className="grid grid-cols-2 divide-x divide-gray-200">
                            <div className="bg-white px-3 sm:px-6 py-4 sm:py-5 text-center">
                                <div className="text-xl sm:text-3xl font-bold text-primary-600 mb-1">{insumos.length}</div>
                                <div className="text-gray-600 font-medium text-xs sm:text-sm">Total Insumos</div>
                            </div>
                            <div className="bg-white px-3 sm:px-6 py-4 sm:py-5 text-center">
                                <div className="text-xl sm:text-3xl font-bold text-secondary-600 mb-1">{categorias.length}</div>
                                <div className="text-gray-600 font-medium text-xs sm:text-sm">Categorías</div>
                            </div>
                        </div>
                    )}
                </div>

                {/* ── EMPTY STATE ─────────────────────────────────────────── */}
                {categorias.length === 0 ? (
                    <EmptyStateCategories tipo="insumos" onCreateCategory={() => setShowCategoryModal(true)} />
                ) : (
                    <>
                        {/* ── FORMULARIO NUEVO INSUMO ─────────────────────── */}
                        <div className="bg-white rounded-2xl shadow-xl border border-primary-400 overflow-visible mb-8">
                            <div className="bg-gradient-to-r from-primary-500 to-secondary-600 rounded-t-2xl px-4 py-4 sm:px-6 sm:py-6">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between text-white gap-2">
                                    <div>
                                        <h2 className="text-lg sm:text-xl font-bold">Agregar Nuevo Insumo</h2>
                                        <p className="text-gray-100 text-xs sm:text-sm">Registra un nuevo ingrediente o materia prima</p>
                                    </div>
                                    <button
                                        onClick={() => setShowCategoryModal(true)}
                                        className="bg-white text-primary-600 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg hover:bg-primary-50 transition-all font-medium flex items-center gap-2 shadow-md text-xs sm:text-base"
                                    >
                                        <Edit3 size={16} /> Gestionar Categorías
                                    </button>
                                </div>
                            </div>

                            <div className="px-3 py-4 sm:p-8">
                                {/* En la compu: arriba nombre, unidad y precio; abajo categoría, proveedor, fecha y comentario (todo en dos filas) */}
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-12 lg:gap-6">

                                    {/* Nombre */}
                                    <div className="relative lg:col-span-4">
                                        <label className="block text-gray-700 text-xs sm:text-sm font-bold mb-2">
                                            Nombre del Insumo <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            ref={nombreInputRef}
                                            type="text"
                                            className="w-full px-3 py-2 sm:px-4 sm:py-3 border-2 border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-xs sm:text-sm"
                                            placeholder="Ej: Harina 0000, Leche, Azúcar..."
                                            value={nombre}
                                            onChange={(e) => setNombre(e.target.value)}
                                        />
                                    </div>

                                    {/* Unidad: va antes del precio, porque el precio es "por" esta unidad */}
                                    <div className="lg:col-span-4">
                                        <FancyDropdown
                                            label="¿En qué unidad lo comprás?"
                                            value={unidad}
                                            onChange={setUnidad}
                                            options={unidadesInsumos}
                                        />
                                    </div>

                                    {/* Precio */}
                                    <div className="lg:col-span-4">
                                        <label className="block text-gray-700 text-xs sm:text-sm font-bold mb-2">
                                            Precio por {nombreUnidadPrecio(unidad)} <span className="text-red-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <span className="absolute left-2 top-2 sm:left-3 sm:top-3 text-gray-500">$</span>
                                            <input
                                                type="text" inputMode="decimal"
                                                className="w-full pl-7 pr-3 py-2 sm:pl-8 sm:pr-4 sm:py-3 border-2 border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-xs sm:text-sm"
                                                placeholder="0.00" value={precio}
                                                onChange={(e) => setPrecio(soloDecimal(e.target.value))}
                                            />
                                        </div>
                                    </div>

                                    {/* Categoría */}
                                    <div className="lg:col-span-3">
                                        <FancyDropdown
                                            label="Categoría"
                                            required
                                            value={categoria}
                                            onChange={setCategoria}
                                            options={categorias.map((cat) => ({ value: cat, label: cat }))}
                                        />
                                    </div>

                                    {/* Proveedor ← NUEVO */}
                                    <div className="lg:col-span-3">
                                        <label className="block text-gray-700 text-xs sm:text-sm font-bold mb-2">
                                            Proveedor
                                        </label>
                                        <input
                                            type="text"
                                            className="w-full px-3 py-2 sm:px-4 sm:py-3 border-2 border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-xs sm:text-sm"
                                            placeholder="Ej: Distribuidora García..."
                                            value={proveedor}
                                            onChange={(e) => setProveedor(e.target.value)}
                                        />
                                    </div>

                                    {/* Fecha */}
                                    <div className="lg:col-span-3">
                                        <label className="block text-gray-700 text-xs sm:text-sm font-bold mb-2">
                                            Fecha <span className="text-red-500">*</span>
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="date"
                                                className="w-full px-3 py-2 sm:px-4 sm:py-3 border-2 border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-xs sm:text-sm bg-white"
                                                value={fecha}
                                                onChange={(e) => setFecha(e.target.value)}
                                                aria-label="Fecha"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setFecha(getLocalDateString())}
                                                className="absolute right-2 top-1/2 -translate-y-1/2 bg-primary-500 text-white px-2 py-1 rounded-lg hover:bg-primary-600 transition-colors text-xs font-medium"
                                            >
                                                Hoy
                                            </button>
                                        </div>
                                    </div>

                                    {/* Comentario */}
                                    <div className="lg:col-span-3">
                                        <label className="block text-gray-700 text-xs sm:text-sm font-bold mb-2">Comentario</label>
                                        <input
                                            type="text"
                                            className="w-full px-3 py-2 sm:px-4 sm:py-3 border-2 border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-xs sm:text-sm"
                                            placeholder="Comentario opcional..."
                                            value={comentario} onChange={(e) => setComentario(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="mt-6 sm:mt-8">
                                    <button
                                        onClick={handleAgregar}
                                        className="w-full bg-gradient-to-r from-primary-500 to-secondary-600 text-white py-3 px-6 sm:py-4 sm:px-8 rounded-xl font-semibold text-base sm:text-lg hover:from-primary-600 hover:to-secondary-700 transition-all duration-200 flex items-center justify-center shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                                    >
                                        <Save className="h-4 w-4 mr-2 sm:h-5 sm:w-5 sm:mr-3" />
                                        Guardar Insumo
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* ── FILTROS + TOGGLE VISTA + PDF ────────────────── */}
                        {insumos.length > 0 && (
                            <div className="bg-white rounded-2xl shadow-lg border border-primary-400 mb-8">
                                <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-4 sm:px-6 py-4 rounded-t-2xl">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-3">
                                            <div className="bg-white bg-opacity-20 p-2 rounded-lg">
                                                <Search className="h-5 w-5 text-white" />
                                            </div>
                                            <div>
                                                <h3 className="text-base sm:text-lg font-bold text-white">Buscar y Filtrar</h3>
                                                <p className="text-gray-100 text-xs sm:text-sm hidden sm:block">Encuentra insumos específicos</p>
                                            </div>
                                        </div>

                                        {/* Controles: toggle vista */}
                                        <div className="flex items-center gap-2">
                                            {/* Toggle tarjetas / tabla */}
                                            <div className="flex items-center gap-1 bg-white bg-opacity-15 rounded-xl p-1">
                                                <button
                                                    onClick={() => setVistaActual('cards')}
                                                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all ${vistaActual === 'cards' ? 'bg-white text-primary-600 shadow-md' : 'text-white hover:bg-white hover:bg-opacity-20'}`}
                                                    title="Vista tarjetas"
                                                >
                                                    <LayoutGrid size={16} />
                                                    <span className="hidden sm:inline">Tarjetas</span>
                                                </button>
                                                <button
                                                    onClick={() => setVistaActual('table')}
                                                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all ${vistaActual === 'table' ? 'bg-white text-primary-600 shadow-md' : 'text-white hover:bg-white hover:bg-opacity-20'}`}
                                                    title="Vista tabla"
                                                >
                                                    <List size={16} />
                                                    <span className="hidden sm:inline">Tabla</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="p-4 sm:p-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                                        <div>
                                            <FancyDropdown
                                                label="Filtrar por categoría"
                                                value={categoriaFiltro}
                                                onChange={setCategoriaFiltro}
                                                placeholder="Ver todas las categorías"
                                                options={[
                                                    { value: "", label: "Ver todas las categorías" },
                                                    ...categorias.map(cat => ({ value: cat, label: `${cat} (${insumos.filter(i => i.category === cat).length})` }))
                                                ]}
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">Buscar por nombre</label>
                                            <div className="relative">
                                                <div className="flex items-center bg-white border border-primary-200 rounded-lg px-4 py-3 shadow-sm focus-within:ring-2 focus-within:ring-primary-500 focus-within:border-primary-500">
                                                    <Search className="text-gray-400 mr-2 flex-shrink-0" size={20} />
                                                    <input
                                                        type="text"
                                                        placeholder="Buscar insumos por nombre..."
                                                        className="flex-1 outline-none"
                                                        value={searchTerm}
                                                        onChange={(e) => { setSearchTerm(e.target.value); setShowSearchSuggestions(true); }}
                                                        onFocus={() => setShowSearchSuggestions(true)}
                                                    />
                                                    {searchTerm && (
                                                        <button onClick={() => { setSearchTerm(""); setShowSearchSuggestions(false); }} className="text-gray-400 hover:text-gray-600 ml-2">
                                                            <X size={16} />
                                                        </button>
                                                    )}
                                                </div>
                                                {showSearchSuggestions && searchTerm && (
                                                    <div className="absolute z-10 w-full mt-1 bg-white border border-primary-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                                                        {insumosFiltrados.filter(i => normalizeText(i.name).includes(normalizeText(searchTerm))).slice(0, 8).map(insumo => (
                                                            <div
                                                                key={insumo.id}
                                                                className="p-3 hover:bg-primary-50 cursor-pointer border-b border-primary-100 last:border-b-0 transition-colors"
                                                                onClick={() => { setSearchTerm(insumo.name); setShowSearchSuggestions(false); scrollToInsumo(insumo.id); }}
                                                            >
                                                                <div className="flex justify-between items-center">
                                                                    <div>
                                                                        <span className="font-medium text-gray-800">{insumo.name}</span>
                                                                        <span className="text-sm text-gray-500 ml-2">• {insumo.category}</span>
                                                                    </div>
                                                                    <div className="text-right">
                                                                        <div className="text-sm font-semibold text-green-600">${formatCurrency(insumo.cost)}</div>
                                                                        <div className="text-xs text-gray-500">por {insumo.unit}</div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                        {insumosFiltrados.filter(i => normalizeText(i.name).includes(normalizeText(searchTerm))).length === 0 && (
                                                            <div className="p-3 text-gray-500 text-sm text-center">No se encontraron insumos</div>
                                                        )}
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
                                                    <span className="font-medium">{insumosFiltrados.length} insumo{insumosFiltrados.length !== 1 ? 's' : ''} encontrado{insumosFiltrados.length !== 1 ? 's' : ''}</span>
                                                    {categoriaFiltro && <span className="text-primary-600">en "{categoriaFiltro}"</span>}
                                                    {searchTerm && <span className="text-primary-600">con "{searchTerm}"</span>}
                                                </div>
                                                <button onClick={() => { setSearchTerm(""); setCategoriaFiltro(""); setShowSearchSuggestions(false); }} className="text-sm text-primary-600 hover:text-primary-700 font-medium hover:underline">
                                                    Limpiar filtros
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* ── VISTA TABLA ─────────────────────────────────── */}
                        {vistaActual === 'table' && insumos.length > 0 && (
                            <VistaTabla
                                categorias={categorias}
                                insumosFiltrados={insumosFiltrados}
                                onActualizarPrecioInline={actualizarPrecioInline}
                                onOpenPriceUpdateModal={openPriceUpdateModal}
                                onEliminar={handleEliminar}
                                onEditarInsumo={startEditInsumo}
                                onVerHistorial={(insumo) => { setInsumoHistorial(insumo); setShowHistorialModal(true); }}
                                onVerComentario={(insumo) => { setInsumoComentario(insumo); setComentarioEdit(insumo.comentario || ""); setShowComentarioModal(true); }}
                                showAlert={showAlert}
                                insumoRefs={insumoRefs}
                            />
                        )}

                        {/* ── VISTA CARDS ─────────────────────────────────── */}
                        {vistaActual === 'cards' && (
                            <>
                                {categorias.map(cat => {
                                    const insumosCategoria = insumosFiltrados.filter(i => i.category === cat).sort((a, b) => a.name.localeCompare(b.name));
                                    if (insumosCategoria.length === 0 && !searchTerm) return null;
                                    return (
                                        <div key={cat} className="mb-12">
                                            <div className="mb-6 pb-3 border-b-2 border-primary-200">
                                                <h2 className="text-2xl font-bold text-primary-700 flex items-center gap-3">
                                                    <span className="w-2 h-8 bg-gradient-to-b from-primary-500 to-secondary-500 rounded-full"></span>
                                                    {cat}
                                                    <span className="text-sm font-normal text-gray-500 ml-2">({insumosCategoria.length} {insumosCategoria.length === 1 ? 'insumo' : 'insumos'})</span>
                                                </h2>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                                {insumosCategoria.length === 0 ? (
                                                    <p className="col-span-full text-center text-gray-500 py-8 bg-gray-50 rounded-lg">No se encontraron insumos en esta categoría</p>
                                                ) : (
                                                    insumosCategoria.map(insumo => {
                                                        const proveedorActual = insumo.historial?.slice(-1)[0]?.proveedor || null;
                                                        return (
                                                            <div
                                                                key={insumo.id}
                                                                ref={(el) => insumoRefs.current[insumo.id] = el}
                                                                className="bg-white rounded-2xl shadow-lg border border-primary-400 overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 flex flex-col"
                                                            >
                                                                {/* Header tarjeta */}
                                                                <div className="bg-gradient-to-r from-primary-50 to-secondary-50 p-4 border-b border-primary-100">
                                                                    <div className="flex items-start justify-between">
                                                                        <div className="flex-1 min-w-0">
                                                                            {editingInsumo === insumo.id ? (
                                                                                <input
                                                                                    type="text"
                                                                                    className="w-full border border-primary-300 p-2 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none font-bold text-gray-900"
                                                                                    value={editInsumoData.name}
                                                                                    onChange={(e) => setEditInsumoData({ ...editInsumoData, name: e.target.value })}
                                                                                    autoFocus
                                                                                />
                                                                            ) : (
                                                                                <h3 className="text-lg font-bold text-gray-900 truncate">{insumo.name}</h3>
                                                                            )}
                                                                            <div className="flex items-center mt-1">
                                                                                {editingInsumo === insumo.id ? (
                                                                                    <FancyDropdown
                                                                                        label="Categoría"
                                                                                        showLabel={false}
                                                                                        compact
                                                                                        menuMaxHeightClass="max-h-40"
                                                                                        containerClassName="w-40"
                                                                                        value={editInsumoData.category}
                                                                                        onChange={(newValue) => setEditInsumoData({ ...editInsumoData, category: newValue })}
                                                                                        options={categorias.map(c => ({ value: c, label: c }))}
                                                                                    />
                                                                                ) : (
                                                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
                                                                                        {insumo.category}
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                        <div className="flex items-center space-x-1 ml-2">
                                                                            {editingInsumo === insumo.id ? (
                                                                                <>
                                                                                    <button onClick={() => saveEditInsumo(insumo.id)} className="text-green-600 hover:text-green-700 p-2 rounded-lg hover:bg-green-50 transition-colors" title="Guardar"><Save size={18} /></button>
                                                                                    <button onClick={() => { setEditingInsumo(null); setEditInsumoData({}); }} className="text-gray-600 hover:text-gray-700 p-2 rounded-lg hover:bg-gray-200 transition-colors" title="Cancelar"><X size={18} /></button>
                                                                                </>
                                                                            ) : (
                                                                                <>
                                                                                    <button onClick={() => startEditInsumo(insumo)} className="text-blue-600 hover:text-blue-700 p-2 rounded-lg hover:bg-blue-50 transition-colors" title="Editar"><Edit3 size={18} /></button>
                                                                                    <button onClick={() => handleEliminar(insumo)} className="text-red-600 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 transition-colors" title="Eliminar"><Trash2 size={18} /></button>
                                                                                </>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                {/* Contenido tarjeta */}
                                                                <div className="p-4 flex-1">
                                                                    <div className="mb-3">
                                                                        <div className="text-sm text-gray-500 mb-1">Precio actual</div>
                                                                        <div className="text-2xl font-bold text-green-600">
                                                                            ${formatCurrency(insumo.cost)}
                                                                            <span className="text-sm text-gray-500 ml-2">
                                                                                por {editingInsumo === insumo.id ? (
                                                                                    <FancyDropdown
                                                                                        label="Unidad"
                                                                                        showLabel={false}
                                                                                        compact
                                                                                        menuMaxHeightClass="max-h-40"
                                                                                        containerClassName="inline-block w-28 align-middle"
                                                                                        value={editInsumoData.unit}
                                                                                        onChange={(newValue) => setEditInsumoData({ ...editInsumoData, unit: newValue })}
                                                                                        options={unidadesInsumos.map(u => ({ value: u.value, label: u.value }))}
                                                                                    />
                                                                                ) : (insumo.unit || "unidad")}
                                                                            </span>
                                                                        </div>
                                                                    </div>

                                                                    <div className="space-y-1.5 text-sm mb-4">
                                                                        {/* Proveedor ← NUEVO en cards */}
                                                                        <div className="flex items-center justify-between gap-3">
                                                                            <span className="text-gray-600">Proveedor:</span>
                                                                            <span className={`${proveedorActual ? 'font-medium text-gray-900' : 'font-normal text-gray-500'} text-right max-w-[60%] truncate`} title={proveedorActual || 'No indicado'}>{proveedorActual || 'No indicado'}</span>
                                                                        </div>
                                                                        <div className="flex items-center justify-between">
                                                                            <span className="text-gray-600">Última compra:</span>
                                                                            <span className="font-medium text-gray-900">{insumo.ultimaFecha ? formatearFecha(insumo.ultimaFecha) : "N/A"}</span>
                                                                        </div>
                                                                        <div className="flex items-center justify-between">
                                                                            <span className="text-gray-600">Registros:</span>
                                                                            <span className="font-medium text-gray-900">{insumo.historial?.length || 0} precio(s)</span>
                                                                        </div>
                                                                    </div>

                                                                    {editingInsumo !== insumo.id && (
                                                                        <div className="flex gap-2">
                                                                            <button
                                                                                onClick={() => openPriceUpdateModal(insumo)}
                                                                                className="flex-1 bg-primary-100 text-primary-700 px-3 py-2 rounded-lg hover:bg-primary-200 transition-colors text-sm font-medium flex items-center justify-center gap-1"
                                                                            >
                                                                                <DollarSign size={16} /> Actualizar
                                                                            </button>
                                                                            {insumo.historial?.length > 1 && (
                                                                                <button
                                                                                    onClick={() => { setInsumoHistorial(insumo); setShowHistorialModal(true); }}
                                                                                    className="bg-blue-100 text-blue-700 p-2 rounded-lg hover:bg-blue-200 transition-colors"
                                                                                    title="Ver historial"
                                                                                >
                                                                                    <Eye size={16} />
                                                                                </button>
                                                                            )}
                                                                            <button
                                                                                onClick={() => { setInsumoComentario(insumo); setComentarioEdit(insumo.comentario || ""); setShowComentarioModal(true); }}
                                                                                className={`p-2 rounded-lg transition-colors ${insumo.comentario ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                                                                                title={insumo.comentario ? "Ver comentario" : "Agregar comentario"}
                                                                            >
                                                                                <MessageCircle size={16} />
                                                                            </button>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}

                                {insumosFiltrados.length === 0 && (
                                    <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                                        <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                                        <h3 className="text-xl font-semibold text-gray-700 mb-2">
                                            {searchTerm || categoriaFiltro ? "No se encontraron insumos" : "No tenés insumos agregados"}
                                        </h3>
                                        <p className="text-gray-500">
                                            {searchTerm || categoriaFiltro ? "Intentá con otros filtros" : "Creá tu primer insumo arriba"}
                                        </p>
                                        {(searchTerm || categoriaFiltro) && (
                                            <button onClick={() => { setSearchTerm(""); setCategoriaFiltro(""); }} className="mt-4 text-primary-600 hover:text-primary-700 font-medium">
                                                Limpiar filtros
                                            </button>
                                        )}
                                    </div>
                                )}
                            </>
                        )}
                    </>
                )}

                {/* ── MODAL CATEGORÍAS ────────────────────────────────────── */}
                {showCategoryModal && (
                    <React.Fragment>
                        <style>{`body { overflow: hidden !important; }`}</style>
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xs sm:max-w-lg max-h-[80vh] overflow-y-auto">
                                <div className="px-4 py-4 sm:px-6 sm:py-6 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white">
                                    <h2 className="text-lg sm:text-2xl font-bold text-gray-800">Gestionar Categorías</h2>
                                    <button onClick={() => { setShowCategoryModal(false); setEditingCategory(null); setEditCategoryName(""); setNewCategory(""); }} className="text-gray-400 hover:text-gray-600 transition-colors p-1 sm:p-2">
                                        <X size={20} />
                                    </button>
                                </div>
                                <div className="px-4 py-4 sm:px-6 sm:py-6 space-y-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Nueva Categoría</label>
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                className="flex-1 border border-primary-200 px-2 py-2 sm:px-3 sm:py-3 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none text-xs sm:text-sm"
                                                placeholder="Ej: Harinas, Lácteos..."
                                                value={newCategory} onChange={(e) => setNewCategory(e.target.value)}
                                                onKeyPress={(e) => e.key === 'Enter' && handleCreateCategory()}
                                            />
                                            <button onClick={handleCreateCategory} className="bg-primary-600 text-white px-3 py-2 sm:px-6 sm:py-3 rounded-lg hover:bg-primary-700 transition-colors font-medium text-xs sm:text-base">
                                                Agregar
                                            </button>
                                        </div>
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-800 mb-3">Categorías Existentes ({categorias.length})</h3>
                                        {categorias.length === 0 ? (
                                            <p className="text-gray-500 text-center py-8">No hay categorías creadas aún</p>
                                        ) : (
                                            <div className="space-y-2">
                                                {categorias.map(cat => {
                                                    const count = insumos.filter(i => i.category === cat).length;
                                                    const isEd = editingCategory === cat;
                                                    return (
                                                        <div key={cat} className="flex items-center justify-between px-2 py-2 sm:p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors gap-2">
                                                            {isEd ? (
                                                                <input
                                                                    type="text"
                                                                    className="flex-1 border border-primary-300 px-2 py-1 sm:p-2 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none mr-1 sm:mr-2 text-xs sm:text-sm"
                                                                    value={editCategoryName}
                                                                    onChange={(e) => setEditCategoryName(e.target.value)}
                                                                    onKeyPress={(e) => { if (e.key === 'Enter') handleEditCategory(cat); }}
                                                                    autoFocus
                                                                />
                                                            ) : (
                                                                <div className="flex-1">
                                                                    <span className="font-medium text-gray-800 text-xs sm:text-base">{cat}</span>
                                                                    <span className="ml-2 text-xs sm:text-sm text-gray-500">({count} insumo{count !== 1 ? 's' : ''})</span>
                                                                </div>
                                                            )}
                                                            <div className="flex gap-1 sm:gap-2">
                                                                {isEd ? (
                                                                    <>
                                                                        <button onClick={() => handleEditCategory(cat)} className="text-green-600 hover:text-green-700 p-1 sm:p-2 rounded-lg hover:bg-green-50 transition-colors"><Save size={14} /></button>
                                                                        <button onClick={() => { setEditingCategory(null); setEditCategoryName(""); }} className="text-gray-600 hover:text-gray-700 p-1 sm:p-2 rounded-lg hover:bg-gray-200 transition-colors"><X size={14} /></button>
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <button onClick={() => { setEditingCategory(cat); setEditCategoryName(cat); }} className="text-blue-600 hover:text-blue-700 p-1 sm:p-2 rounded-lg hover:bg-blue-50 transition-colors"><Edit3 size={14} /></button>
                                                                        <button onClick={() => handleDeleteCategory(cat)} className="text-red-600 hover:text-red-700 p-1 sm:p-2 rounded-lg hover:bg-red-50 transition-colors"><Trash2 size={14} /></button>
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
                    </React.Fragment>
                )}

                {/* ── MODAL ACTUALIZAR PRECIO ──────────────────────────────── */}
                {showPriceUpdateModal && selectedInsumoForPrice && (
                    <>
                        <style>{`body { overflow: hidden !important; }`}</style>
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
                                <div className="p-6 border-b border-gray-200">
                                    <h2 className="text-xl font-bold text-gray-800">Registrar precio</h2>
                                    <p className="text-gray-600 text-sm mt-1">{selectedInsumoForPrice.name}</p>
                                </div>
                                <div className="p-6 space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Precio por {nombreUnidadPrecio(selectedInsumoForPrice.unit)}</label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-3 text-gray-500">$</span>
                                            <input
                                                type="text" inputMode="decimal" autoFocus
                                                className="w-full pl-8 pr-4 py-3 border border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                                                placeholder="0.00" value={newPrice}
                                                onChange={(e) => setNewPrice(soloDecimal(e.target.value))}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Proveedor</label>
                                        <input
                                            type="text"
                                            className="w-full px-4 py-3 border border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                                            placeholder="Nombre del proveedor (opcional)"
                                            value={newPriceProveedor}
                                            onChange={(e) => setNewPriceProveedor(e.target.value)}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Fecha</label>
                                        <input
                                            type="date"
                                            className="w-full px-4 py-3 border border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                                            value={newPriceDate}
                                            onChange={(e) => setNewPriceDate(e.target.value)}
                                        />
                                    </div>

                                    <div className="flex gap-3 pt-2">
                                        <button
                                            onClick={() => {
                                                setShowPriceUpdateModal(false);
                                                setSelectedInsumoForPrice(null);
                                                setNewPrice(""); setNewPriceDate("");
                                                setNewPriceProveedor("");
                                                document.body.style.overflow = '';
                                            }}
                                            className="flex-1 bg-gray-200 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                                        >
                                            Cancelar
                                        </button>
                                        <button
                                            onClick={handleUpdatePrice}
                                            className="flex-1 py-3 px-4 rounded-lg transition-colors font-medium text-white bg-primary-500 hover:bg-primary-600"
                                        >
                                            Actualizar precio
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {/* ── MODAL EDITAR INSUMO (desde tabla) ───────────────────── */}
                {showEditInsumoModal && (
                    <>
                        <style>{`body { overflow: hidden !important; }`}</style>
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] overflow-hidden flex flex-col">
                                <div className="p-4 sm:p-6 border-b border-gray-200 flex-shrink-0">
                                    <h2 className="text-xl font-bold text-gray-800">Editar Insumo</h2>
                                </div>
                                <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Nombre</label>
                                        <input
                                            type="text"
                                            autoFocus
                                            className="w-full px-4 py-3 border border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                                            value={editInsumoData.name || ""}
                                            onChange={(e) => setEditInsumoData({ ...editInsumoData, name: e.target.value })}
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <FancyDropdown
                                                label="Categoría"
                                                value={editInsumoData.category || ""}
                                                onChange={(newValue) => setEditInsumoData({ ...editInsumoData, category: newValue })}
                                                options={categorias.map(c => ({ value: c, label: c }))}
                                            />
                                        </div>
                                        <div>
                                            <FancyDropdown
                                                label="Unidad"
                                                value={editInsumoData.unit || "kg"}
                                                onChange={(newValue) => {
                                                    // Con el campo de precio a la vista, el precio se pasa a la nueva unidad en pantalla
                                                    const convertido = editInsumoData.unPrecio ? convertirPrecio(parseFloat(editInsumoData.precio) || 0, editInsumoData.unit || "kg", newValue) : null;
                                                    setEditInsumoData({
                                                        ...editInsumoData,
                                                        unit: newValue,
                                                        ...(convertido !== null && editInsumoData.precio ? { precio: String(Math.round(convertido * 10000) / 10000) } : {}),
                                                    });
                                                }}
                                                options={unidadesInsumos}
                                            />
                                        </div>
                                    </div>
                                    {editInsumoData.unPrecio && (
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">Precio por {nombreUnidadPrecio(editInsumoData.unit)}</label>
                                            <div className="relative">
                                                <span className="absolute left-3 top-3 text-gray-500">$</span>
                                                <input
                                                    type="text" inputMode="decimal"
                                                    className="w-full pl-8 pr-4 py-3 border border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                                                    value={editInsumoData.precio || ""}
                                                    onChange={(e) => setEditInsumoData({ ...editInsumoData, precio: soloDecimal(e.target.value) })}
                                                />
                                            </div>
                                            <p className="mt-1.5 text-xs text-gray-500">Si te equivocaste al cargarlo, corregilo acá. Cuando el precio cambie de verdad, usá "Actualizar" para que quede en el historial.</p>
                                        </div>
                                    )}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Comentario</label>
                                        <textarea
                                            className="w-full px-4 py-3 border border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none resize-none"
                                            rows={3}
                                            value={editInsumoData.comentario || ""}
                                            onChange={(e) => setEditInsumoData({ ...editInsumoData, comentario: e.target.value })}
                                        />
                                    </div>
                                    <div className="flex gap-3 pt-2">
                                        <button
                                            onClick={() => {
                                                setShowEditInsumoModal(false);
                                                setSelectedEditInsumoId(null);
                                                setEditInsumoData({});
                                                document.body.style.overflow = '';
                                            }}
                                            className="flex-1 bg-gray-200 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                                        >
                                            Cancelar
                                        </button>
                                        <button
                                            onClick={() => saveEditInsumo(selectedEditInsumoId)}
                                            className="flex-1 bg-primary-500 text-white py-3 px-4 rounded-lg hover:bg-primary-600 transition-colors font-medium"
                                        >
                                            Guardar cambios
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {/* ── MODAL HISTORIAL ──────────────────────────────────────── */}
                {showHistorialModal && insumoHistorial && (
                    <>
                        <style>{`body { overflow: hidden !important; }`}</style>
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
                                <div className="p-6 border-b border-gray-200 flex justify-between items-center flex-shrink-0">
                                    <div>
                                        <h2 className="text-xl font-bold text-gray-800">Historial de Precios</h2>
                                        <p className="text-gray-600 text-sm mt-1">{insumoHistorial.name}</p>
                                    </div>
                                    <button
                                        onClick={() => { setShowHistorialModal(false); setInsumoHistorial(null); document.body.style.overflow = ''; }}
                                        className="text-gray-400 hover:text-gray-600 transition-colors"
                                    >
                                        <X size={24} />
                                    </button>
                                </div>

                                <div className="p-6 overflow-y-auto flex-1">
                                    {(() => {
                                        const historial = (insumoHistorial.historial || []).filter(entry => Number.isFinite(Number(entry?.precio)));
                                        if (historial.length === 0) return null;

                                        const precioMin = Math.min(...historial.map(entry => Number(entry.precio)));
                                        const entradasMin = historial.filter(entry => Number(entry.precio) === precioMin);
                                        const entradaMinReciente = [...entradasMin].sort((a, b) => new Date(b.fecha) - new Date(a.fecha))[0];

                                        const precioActual = Number(insumoHistorial.cost || 0);
                                        const entradaActualReciente = historial[historial.length - 1];

                                        return (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                                                <div className="rounded-xl border border-green-200 bg-green-50 p-4">
                                                    <div className="text-xs font-semibold uppercase tracking-wide text-green-700 mb-1">Mejor precio</div>
                                                    <div className="text-2xl font-bold text-green-700">${formatCurrency(precioMin)}</div>
                                                    <div className="text-sm text-green-800 mt-1">
                                                        {entradaMinReciente?.proveedor ? `Proveedor: ${entradaMinReciente.proveedor}` : 'Proveedor: No indicado'}
                                                    </div>
                                                    <div className="text-xs text-green-700 mt-1">
                                                        {entradaMinReciente?.fecha ? `Fecha: ${formatearFecha(entradaMinReciente.fecha)}` : 'Sin fecha'}
                                                    </div>
                                                </div>

                                                <div className="rounded-xl border border-primary-200 bg-primary-50 p-4">
                                                    <div className="text-xs font-semibold uppercase tracking-wide text-primary-700 mb-1">Costo actual del sistema</div>
                                                    <div className="text-2xl font-bold text-primary-700">${formatCurrency(precioActual)}</div>
                                                    <div className="text-sm text-primary-800 mt-1">
                                                        {entradaActualReciente?.proveedor ? `Proveedor: ${entradaActualReciente.proveedor}` : 'Proveedor: No indicado'}
                                                    </div>
                                                    <div className="text-xs text-primary-700 mt-1">
                                                        {entradaActualReciente?.fecha ? `Fecha: ${formatearFecha(entradaActualReciente.fecha)}` : 'Sin fecha'}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    {/* ── Entradas del historial ── */}
                                    {insumoHistorial.historial?.length > 0 ? (
                                        <div className="space-y-3">
                                            {insumoHistorial.historial
                                                .map((entrada, idx) => ({ ...entrada, originalIdx: idx }))
                                                .sort((a, b) => new Date(b.fecha) - new Date(a.fecha))
                                                .map((entrada) => {
                                                    const { precio, fecha, proveedor: prov, originalIdx } = entrada;
                                                    const isLatest = originalIdx === insumoHistorial.historial.length - 1; // el último cargado es el costo actual
                                                    return (
                                                        <div
                                                            key={originalIdx}
                                                            className={`flex items-center justify-between p-4 rounded-lg border-2 ${isLatest ? 'border-primary-200 bg-primary-50' : 'border-gray-200 bg-gray-50'}`}
                                                        >
                                                            <div className="flex items-center space-x-4 min-w-0">
                                                                <div className={`w-3 h-3 rounded-full flex-shrink-0 ${isLatest ? 'bg-primary-500' : 'bg-gray-400'}`}></div>
                                                                <div className="min-w-0">
                                                                    <div className={`text-lg font-bold ${isLatest ? 'text-primary-700' : 'text-gray-700'}`}>
                                                                        ${formatCurrency(precio)}
                                                                    </div>
                                                                    <div className="text-sm text-gray-500 flex items-center gap-2 flex-wrap">
                                                                        <span className="flex items-center gap-1">
                                                                            <Calendar className="h-4 w-4" /> {formatearFecha(fecha)}
                                                                        </span>
                                                                        {/* Proveedor ← NUEVO en historial */}
                                                                        {prov && (
                                                                            <span className="flex items-center gap-1 text-blue-600 font-medium">
                                                                                <Users className="h-3 w-3" /> {prov}
                                                                            </span>
                                                                        )}
                                                                        {isLatest && <span className="text-primary-600 font-medium">(Actual)</span>}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <button
                                                                onClick={() => eliminarCompra(insumoHistorial, originalIdx)}
                                                                className="text-red-600 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 transition-colors flex-shrink-0"
                                                                title="Eliminar registro"
                                                            >
                                                                <Trash2 size={18} />
                                                            </button>
                                                        </div>
                                                    );
                                                })}
                                        </div>
                                    ) : (
                                        <p className="text-gray-500 text-center py-8">No hay historial registrado</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {/* ── MODAL COMENTARIO ─────────────────────────────────────── */}
                {showComentarioModal && insumoComentario && (
                    <>
                        <style>{`body { overflow: hidden !important; }`}</style>
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
                                <div className="p-6 border-b border-gray-200">
                                    <h2 className="text-xl font-bold text-gray-800">Comentario</h2>
                                    <p className="text-gray-600 text-sm mt-1">{insumoComentario.name}</p>
                                </div>
                                <div className="p-6">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Agregar o editar comentario</label>
                                    <textarea
                                        className="w-full px-4 py-3 border border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none resize-none"
                                        placeholder="Escribe un comentario sobre este insumo..."
                                        value={comentarioEdit} onChange={(e) => setComentarioEdit(e.target.value)}
                                        rows={4} autoFocus
                                    />
                                    <div className="flex gap-3 mt-4">
                                        <button
                                            onClick={() => { setShowComentarioModal(false); setInsumoComentario(null); setComentarioEdit(""); document.body.style.overflow = ''; }}
                                            className="flex-1 bg-gray-200 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                                        >
                                            Cancelar
                                        </button>
                                        <button
                                            onClick={async () => {
                                                try {
                                                    await updateItem(insumoComentario.id, { comentario: comentarioEdit.trim() || null });
                                                    setShowComentarioModal(false); setInsumoComentario(null); setComentarioEdit("");
                                                    document.body.style.overflow = '';
                                                    showAlert("¡Comentario guardado!", "El comentario se actualizó correctamente.", "success");
                                                } catch { showAlert("Error", "No se pudo guardar el comentario."); }
                                            }}
                                            className="flex-1 bg-primary-500 text-white py-3 px-4 rounded-lg hover:bg-primary-600 transition-colors font-medium"
                                        >
                                            Guardar
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}

            </div>

            {/* ── MODAL INFO ───────────────────────────────────────────────── */}
            <InfoModalInsumos isOpen={showInfoModal} onClose={() => { setShowInfoModal(false); document.body.style.overflow = ''; }} />

            <style>{`
                @keyframes scale-in {
                    from { opacity: 0; transform: scale(0.9); }
                    to { opacity: 1; transform: scale(1); }
                }
                .animate-scale-in { animation: scale-in 0.2s ease-out; }
            `}</style>
        </div>
    );
}