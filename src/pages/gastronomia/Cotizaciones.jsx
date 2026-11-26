// Utilidad para obtener fecha local YYYY-MM-DD
function getFechaLocal(date = new Date()) {
    const d = date instanceof Date ? date : new Date(date);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}
// Revertir conversión a venta
// Mover esta función después de showAlert para asegurar el scope

// Cotizaciones.jsx - Sistema completo de gestión de cotizaciones con conversión a ventas
import React, { useState, useEffect, useRef } from "react";
import {
    ShoppingCart, Plus, Search, Edit3, Trash2, Package,
    User, Calendar, FileText, Download, Copy,
    Check, X, Save, AlertCircle, ChevronDown, ChevronUp,
    Clock, CheckCircle, Cake, DollarSign, Calculator, Percent, TrendingUp,
    Info, Lightbulb, Phone, Filter, Tag, MoreVertical, Share2,
    LayoutGrid, List
} from "lucide-react";
import { useBusiness } from "../../contexts/BusinessContext";
import { registrarHito } from "../../utils/medicion";
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, serverTimestamp, getDoc, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import jsPDF from 'jspdf';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../../firebase';
import QRCode from 'qrcode';
import ModalQRCompartir from './ModalQRCompartir';
import { useNavigate, useLocation } from 'react-router-dom';
import ModalCotizacionPro from '../../components/cotizaciones/ModalCotizacionPro';
import InfoModalCotizaciones from '../../components/infoModals/InfoModalCotizaciones';

const COTIZACIONES_VIEW_KEY = "cotizaciones_vista_preferida";

// Función para normalizar texto (igual que en Productos.jsx)
const normalizeText = (text) =>
    (typeof text === 'string' ? text : String(text || "")).trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// Hook para productos
const useProductos = () => {
    const { currentBusiness, getCollectionPath, user } = useBusiness();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!currentBusiness?.id) {
            setData([]);
            setLoading(false);
            return;
        }

        // Solo mostrar loading si NO hay datos previos (primera carga)
        if (Array.isArray(data) && data.length === 0) {
            setLoading(true);
        }

        const collectionRef = collection(db, getCollectionPath('productos'));
        const unsubscribe = onSnapshot(collectionRef, (snapshot) => {
            const productos = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setData(productos);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [currentBusiness?.id, getCollectionPath]);

    return { data, loading };
};

// Hook para insumos
const useInsumos = () => {
    const { currentBusiness, getCollectionPath, user } = useBusiness();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!currentBusiness?.id) {
            setData([]);
            setLoading(false);
            return;
        }

        // Solo mostrar loading si NO hay datos previos (primera carga)
        if (data.length === 0) {
            setLoading(true);
        }

        const collectionRef = collection(db, getCollectionPath('insumos'));
        const unsubscribe = onSnapshot(collectionRef, (snapshot) => {
            const insumos = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setData(insumos);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [currentBusiness?.id, getCollectionPath]);

    return { data, loading };
};

// Hook para cotizaciones
const useCotizaciones = () => {
    const { currentBusiness, getCollectionPath, user } = useBusiness();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!currentBusiness?.id) {
            setData([]);
            setLoading(false);
            return;
        }

        // Solo mostrar loading si NO hay datos previos (primera carga)
        if (data.length === 0) {
            setLoading(true);
        }

        const collectionRef = collection(db, getCollectionPath('cotizaciones'));
        const unsubscribe = onSnapshot(collectionRef, (snapshot) => {
            const cotizaciones = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setData(cotizaciones.sort((a, b) => {
                const getTs = (c) => {
                    if (c.createdAt?.seconds) return c.createdAt.seconds;
                    if (c.createdAt) return new Date(c.createdAt).getTime() / 1000;
                    return 0;
                };
                return getTs(b) - getTs(a);
            })); setLoading(false);
        });

        return () => unsubscribe();
    }, [currentBusiness?.id, getCollectionPath]);

    const addCotizacion = async (cotizacion) => {
        const collectionRef = collection(db, getCollectionPath('cotizaciones'));
        const docRef = await addDoc(collectionRef, {
            ...cotizacion,
            createdAt: serverTimestamp()
        });
        registrarHito(currentBusiness?.id, 'primeraCotizacion');
        return docRef;
    };

    const updateCotizacion = async (id, cotizacion) => {
        const docRef = doc(db, getCollectionPath('cotizaciones'), id);
        return await updateDoc(docRef, cotizacion);
    };

    const deleteCotizacion = async (id) => {
        const docRef = doc(db, getCollectionPath('cotizaciones'), id);
        return await deleteDoc(docRef);
    };

    return { data, loading, addCotizacion, updateCotizacion, deleteCotizacion };
};

// Componente de Modal de Confirmación
function ConfirmModal({ isOpen, onClose, onConfirm, title, message, type = "warning" }) {
    // Evita que un doble-tap dispare onConfirm dos veces (ej: convertir una cotización
    // en venta dos veces) antes de que el modal alcance a cerrarse.
    // Usamos un ref (no solo el estado) porque React agrupa las actualizaciones de estado:
    // dos clics disparados en el mismo tick podrían leer "isConfirming" viejo antes de que
    // se re-renderice. El ref se actualiza al instante, así que sí corta el segundo clic.
    const [isConfirming, setIsConfirming] = useState(false);
    const confirmandoRef = useRef(false);
    useEffect(() => { if (isOpen) { confirmandoRef.current = false; setIsConfirming(false); } }, [isOpen]);

    if (!isOpen) return null;

    const getIcon = () => {
        switch (type) {
            case "danger": return <AlertCircle className="h-12 w-12 text-red-500" />;
            case "success": return <CheckCircle className="h-12 w-12 text-green-500" />;
            default: return <AlertCircle className="h-12 w-12 text-yellow-500" />;
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-scale-in">
                <div className="p-6 text-center">
                    <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-gray-100 mb-4">
                        {getIcon()}
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">{title}</h3>
                    <p className="text-gray-600 whitespace-pre-line">{message}</p>
                </div>
                <div className="p-6 pt-0 flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 bg-gray-200 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                    >
                        Cancelar
                    </button>
                    <button
                        disabled={isConfirming}
                        onClick={() => {
                            if (confirmandoRef.current) return;
                            confirmandoRef.current = true;
                            setIsConfirming(true);
                            onConfirm();
                            onClose();
                        }}
                        className={`flex-1 px-4 py-3 rounded-lg transition-colors font-medium text-white disabled:opacity-60 disabled:cursor-not-allowed ${type === "danger" ? "bg-red-600 hover:bg-red-700" : "bg-primary-600 hover:bg-primary-700"
                            }`}
                    >
                        Confirmar
                    </button>
                </div>
            </div>
        </div>
    );
}

// Componente de Alerta
function AlertModal({ isOpen, onClose, title, message, type = "error" }) {
    if (!isOpen) return null;

    const getIcon = () => {
        switch (type) {
            case "success": return <CheckCircle className="h-12 w-12 text-green-500" />;
            case "error": return <AlertCircle className="h-12 w-12 text-red-500" />;
            default: return <AlertCircle className="h-12 w-12 text-yellow-500" />;
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-scale-in">
                <div className="p-6 text-center">
                    <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-gray-100 mb-4">
                        {getIcon()}
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">{title}</h3>
                    <p className="text-gray-600 whitespace-pre-line">{message}</p>
                </div>
                <div className="p-6 pt-0">
                    <button
                        onClick={onClose}
                        className="w-full bg-primary-500 text-white px-4 py-3 rounded-lg hover:bg-primary-600 transition-colors font-medium"
                    >
                        Entendido
                    </button>
                </div>
            </div>
        </div>
    );
}

function FancyDropdown({
    label,
    value,
    onChange,
    options,
    placeholder = "Seleccionar...",
    required = false,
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
                className={`w-full flex items-center justify-between border-2 outline-none transition-all text-left ${compact ? "px-3 py-3 rounded-lg text-sm" : "px-3 py-2 sm:px-4 sm:py-3 rounded-xl text-xs sm:text-sm"} ${isOpen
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
                <div className={`absolute z-[80] w-full bg-white border border-primary-200 rounded-xl shadow-xl overflow-hidden ${openUpwards ? "bottom-full mb-2" : "top-full mt-2"}`}>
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
                                    className={`w-full ${compact ? "px-3 py-2 text-sm" : "px-3 sm:px-4 py-2.5 text-xs sm:text-sm"} text-left flex items-center justify-between transition-colors ${isSelected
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

// Modal de Selector de Productos
function SelectorProductos({ isOpen, onClose, productos, onSeleccionar, onEditar, productoEditar }) {
    const [searchTerm, setSearchTerm] = useState("");
    const [categoriaFiltro, setCategoriaFiltro] = useState("todas");
    const [cantidad, setCantidad] = useState(1);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const searchInputRef = useRef(null);

    useEffect(() => {
        if (productoEditar) {
            setCantidad(productoEditar.cantidad);
        } else {
            setCantidad(1);
        }
    }, [productoEditar]);

    useEffect(() => {
        if (isOpen && !productoEditar) {
            setSearchTerm("");
            setCantidad(1);
            setCategoriaFiltro("todas");
        }
    }, [isOpen, productoEditar]);

    if (!isOpen) return null;

    // Obtener categorías únicas
    const categorias = ["todas", ...new Set(productos.filter(p => p.categoria).map(p => p.categoria))];

    // Filtrar productos
    const productosFiltrados = productos.filter(p => {
        const coincideCategoria = categoriaFiltro === "todas" || p.categoria === categoriaFiltro;
        const coincideBusqueda = searchTerm === "" ||
            normalizeText(p.nombre).includes(normalizeText(searchTerm)) ||
            (p.categoria && normalizeText(p.categoria).includes(normalizeText(searchTerm)));
        return coincideCategoria && coincideBusqueda;
    });

    // Agrupar por categorías
    const productosAgrupados = productosFiltrados.reduce((acc, producto) => {
        const cat = producto.categoria || "Sin categoría";
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(producto);
        return acc;
    }, {});

    // Productos para sugerencias (solo cuando hay búsqueda)
    const sugerencias = searchTerm.length > 0
        ? productos.filter(p => normalizeText(p.nombre).includes(normalizeText(searchTerm))).slice(0, 5)
        : [];

    const handleAgregar = (producto) => {
        if (productoEditar && onEditar) {
            onEditar(cantidad);
            setCantidad(1);
            setSearchTerm("");
            setShowSuggestions(false);
            onClose();
            return;
        }
        onSeleccionar({
            tipo: 'catalogo',
            productoId: producto.id,
            nombre: producto.nombre,
            precioUnitario: parseFloat(String(producto.precioVenta ?? producto.precio ?? 0).toString().replace(',', '.')) || 0,
            cantidad: cantidad,
            subtotal: (parseFloat(String(producto.precioVenta ?? producto.precio ?? 0).toString().replace(',', '.')) || 0) * cantidad
        });
        setCantidad(1);
        setSearchTerm("");
        setShowSuggestions(false);
        // No cerramos: para pedidos con varios productos (catering, cumpleaños) sería
        // mucho ir abriendo el selector de nuevo por cada producto.
        searchInputRef.current?.focus();
    };

    const productoActual = productoEditar ? productos.find(p => p.id === productoEditar.productoId) : null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] flex flex-col animate-scale-in">
                <div className="bg-gradient-to-r from-primary-500 to-secondary-600 p-4 sm:p-6">
                    <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0 pr-2">
                            <h2 className="text-lg sm:text-2xl font-bold text-white truncate">
                                {productoEditar ? "Editar Cantidad" : "Seleccionar Productos"}
                            </h2>
                            <p className="text-white text-opacity-90 text-xs sm:text-base">
                                {productoEditar ? "Modificá la cantidad del producto" : "Elegí productos del catálogo"}
                            </p>
                        </div>
                        <button onClick={onClose} className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors flex-shrink-0">
                            <X size={20} className="sm:w-6 sm:h-6" />
                        </button>
                    </div>
                </div>

                {productoEditar && productoActual ? (
                    <div className="p-6">
                        <div className="bg-gray-50 rounded-xl p-6 border-2 border-gray-200">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h3 className="text-xl font-bold text-gray-900">{productoActual.nombre}</h3>
                                    <p className="text-sm text-gray-500">{productoActual.categoria}</p>
                                </div>
                                <span className="text-2xl font-bold text-primary-600">
                                    ${Math.round(parseFloat(String(productoActual.precioVenta ?? productoActual.precio ?? 0).replace(',', '.')) || 0).toLocaleString('es-AR')}
                                </span>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="flex flex-col sm:flex-row w-full gap-2 sm:gap-4 mt-2">
                                    <div className="w-full sm:flex-1 bg-gray-50 rounded-2xl p-3 sm:p-5 flex flex-col items-center">
                                        <span className="text-xs sm:text-sm text-gray-500 mb-1 sm:mb-2">Precio unitario</span>
                                        <span className="text-lg sm:text-2xl font-extrabold text-primary-700">${Math.round(parseFloat(String(productoActual.precioVenta ?? productoActual.precio ?? 0).replace(',', '.')) || 0).toLocaleString('es-AR')}</span>
                                    </div>
                                    <div className="w-full sm:flex-1 bg-gray-50 rounded-2xl p-3 sm:p-5 flex flex-col items-center">
                                        <span className="text-xs sm:text-sm text-gray-500 mb-1 sm:mb-2">Cantidad</span>
                                        <input
                                            type="number"
                                            min="1"
                                            value={cantidad}
                                            onChange={(e) => setCantidad(parseInt(e.target.value) || 1)}
                                            className="w-16 sm:w-20 px-2 sm:px-4 py-2 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 text-center font-extrabold text-xl sm:text-2xl"
                                        />
                                    </div>
                                    <div className="w-full sm:flex-1 bg-primary-50 rounded-2xl p-3 sm:p-5 flex flex-col items-center">
                                        <span className="text-xs sm:text-sm text-primary-600 mb-1 sm:mb-2">Subtotal</span>
                                        <span className="text-xl sm:text-3xl font-extrabold text-primary-600">${Math.round((parseFloat(String(productoActual.precioVenta ?? productoActual.precio ?? 0).replace(',', '.')) || 0) * cantidad).toLocaleString('es-AR')}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={onClose}
                                className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={() => handleAgregar(productoActual)}
                                className="flex-1 bg-primary-500 text-white py-3 rounded-lg hover:bg-primary-600 transition-colors font-medium"
                            >
                                Actualizar
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Buscador y filtros */}
                        <div className="p-6 border-b space-y-4">
                            {/* Campo de búsqueda con sugerencias */}
                            <div className="relative">
                                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                                <input
                                    ref={searchInputRef}
                                    type="text"
                                    placeholder="Buscar producto..."
                                    value={searchTerm}
                                    onChange={(e) => {
                                        setSearchTerm(e.target.value);
                                        setShowSuggestions(true);
                                    }}
                                    onFocus={() => setShowSuggestions(true)}
                                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                                    className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                />

                                {/* Sugerencias de búsqueda */}
                                {showSuggestions && sugerencias.length > 0 && (
                                    <div className="absolute z-10 w-full mt-2 bg-white border-2 border-gray-200 rounded-xl shadow-lg max-h-64 overflow-y-auto">
                                        {sugerencias.map(producto => {
                                            const precio = parseFloat(String(producto.precioVenta ?? producto.precio ?? 0).replace(',', '.')) || 0;
                                            return (
                                                <div
                                                    key={producto.id}
                                                    onClick={() => {
                                                        setSearchTerm(producto.nombre);
                                                        setShowSuggestions(false);
                                                    }}
                                                    className="p-3 hover:bg-primary-50 cursor-pointer border-b border-gray-100 last:border-b-0 flex justify-between items-center group"
                                                >
                                                    <div>
                                                        <p className="font-semibold text-gray-900 group-hover:text-primary-600">{producto.nombre}</p>
                                                        <p className="text-xs text-gray-500">{producto.categoria}</p>
                                                    </div>
                                                    <span className="text-lg font-bold text-primary-600">{Math.round(precio).toLocaleString('es-AR')}</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Filtros de categoría */}
                            <div className="flex items-center gap-2 flex-wrap">
                                <Filter size={18} className="text-gray-500" />
                                {categorias.map(cat => (
                                    <button
                                        key={cat}
                                        onClick={() => setCategoriaFiltro(cat)}
                                        className={`px-4 py-2 rounded-lg font-medium transition-all ${categoriaFiltro === cat
                                            ? 'bg-primary-500 text-white shadow-md'
                                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                            }`}
                                    >
                                        {cat === "todas" ? "Todas" : cat}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Lista de productos agrupados por categoría */}
                        <div className="flex-1 overflow-y-auto p-6">
                            {productosFiltrados.length === 0 ? (
                                <div className="text-center py-12">
                                    <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                                    <p className="text-gray-500">No se encontraron productos</p>
                                </div>
                            ) : (
                                <div className="space-y-8">
                                    {Object.entries(productosAgrupados).map(([categoria, prods]) => (
                                        <div key={categoria}>
                                            <div className="flex items-center gap-2 mb-4">
                                                <Tag size={20} className="text-primary-500" />
                                                <h3 className="text-xl font-bold text-gray-900">{categoria}</h3>
                                                <span className="text-sm text-gray-500">({prods.length})</span>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                                {prods.map(producto => {
                                                    const precioProducto = parseFloat(String(producto.precioVenta ?? producto.precio ?? 0).replace(',', '.')) || 0;
                                                    return (
                                                        <div key={producto.id} className="border-2 border-primary-400 rounded-xl p-4 hover:border-primary-500 transition-all hover:shadow-md bg-white flex flex-col h-full">
                                                            <div className="flex-1 flex flex-col justify-between">
                                                                <h3 className="font-bold text-gray-900 mb-1 truncate" title={producto.nombre}>{producto.nombre}</h3>
                                                                <p className="text-lg font-bold text-primary-600 mt-2">
                                                                    {Math.round(precioProducto).toLocaleString('es-AR')}
                                                                </p>
                                                            </div>
                                                            <button
                                                                onClick={() => handleAgregar(producto)}
                                                                className="w-full bg-primary-500 text-white py-2 rounded-lg hover:bg-primary-600 transition-colors font-medium flex items-center justify-center gap-2 mt-4"
                                                            >
                                                                <Plus size={16} /> Agregar x{cantidad}
                                                            </button>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Footer con cantidad */}
                        <div className="p-4 sm:p-6 border-t border-primary-100 bg-gray-50">
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4">
                                    <label className="text-xs sm:text-sm font-medium text-gray-700">Cantidad por defecto:</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={cantidad}
                                        onChange={(e) => setCantidad(parseInt(e.target.value) || 1)}
                                        className="w-16 sm:w-20 px-3 py-2 border-2 border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 text-center font-bold"
                                    />
                                    <span className="text-xs text-gray-500 hidden sm:inline">Los productos se agregarán con esta cantidad</span>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="bg-gray-200 text-gray-700 px-4 sm:px-6 py-2 rounded-lg hover:bg-gray-300 transition-colors font-medium text-sm sm:text-base w-full sm:w-auto"
                                >
                                    Cerrar
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

// Modal de Producto Personalizado con Insumos y PRECIO DE VENTA - COLORES CORREGIDOS
function ModalProductoPersonalizado({ isOpen, onClose, insumos, onAgregar, productoEditar, indexEditar, onShowAlert }) {
    const [nombre, setNombre] = useState("");
    const [descripcion, setDescripcion] = useState("");
    const [cantidad, setCantidad] = useState(1);
    const [ingredientes, setIngredientes] = useState([{ insumo: "", cantidad: "", unidad: "unidad" }]);
    const [showSugerencias, setShowSugerencias] = useState({});

    // ESTADOS PARA PRECIO
    const [metodoPrecio, setMetodoPrecio] = useState("markup"); // "markup" o "margen"
    const [factorMarkup, setFactorMarkup] = useState(4); // 4x por defecto
    const [margenPorcentaje, setMargenPorcentaje] = useState(75); // 75% por defecto
    const [precioVentaManual, setPrecioVentaManual] = useState("");
    const [modoManual, setModoManual] = useState(false);

    // Unidades disponibles
    const unidadesDisponibles = [
        { value: "kg", label: "Kilogramos (kg)" },
        { value: "grs", label: "Gramos (g)" },
        { value: "litro", label: "Litros (L)" },
        { value: "ml", label: "Mililitros (ml)" },
        { value: "unidad", label: "Unidad" }
    ];

    useEffect(() => {
        if (productoEditar) {
            setNombre(productoEditar.nombre || "");
            setDescripcion(productoEditar.descripcion || "");
            setCantidad(Number(productoEditar.cantidad) || 1);
            if (productoEditar.ingredientes && productoEditar.ingredientes.length > 0) {
                setIngredientes(productoEditar.ingredientes.map(ing => ({
                    insumo: ing.insumo || "",
                    cantidad: ing.cantidad || "",
                    unidad: ing.unidad || "unidad"
                })));
            }
            if (productoEditar.precioVenta) {
                setPrecioVentaManual(String(productoEditar.precioVenta));
                setModoManual(true);
            }
        } else {
            setNombre("");
            setDescripcion("");
            setCantidad(1);
            setIngredientes([{ insumo: "", cantidad: "", unidad: "unidad" }]);
            setModoManual(false);
            setPrecioVentaManual("");
        }
    }, [productoEditar, isOpen]);

    const agregarIngrediente = () => {
        setIngredientes([...ingredientes, { insumo: "", cantidad: "", unidad: "unidad" }]);
    };

    const eliminarIngrediente = (index) => {
        setIngredientes(ingredientes.filter((_, i) => i !== index));
    };

    const actualizarIngrediente = (index, campo, valor) => {
        const nuevos = [...ingredientes];
        nuevos[index][campo] = valor;
        // Al elegir el insumo, usamos la unidad en la que realmente está cargado su precio
        // (evita que quede seleccionada una unidad incompatible que arruina el cálculo de costo).
        if (campo === 'insumo') {
            const insumoSeleccionado = insumos.find(i => i.name === valor);
            const unidadesValidas = ["kg", "grs", "litro", "ml", "unidad"];
            nuevos[index].unidad = insumoSeleccionado && unidadesValidas.includes(insumoSeleccionado.unit)
                ? insumoSeleccionado.unit
                : "unidad";
        }
        setIngredientes(nuevos);
    };

    const calcularCostoIngrediente = (ingrediente) => {
        const insumo = insumos.find(i => i.name === ingrediente.insumo);
        if (!insumo || !ingrediente.cantidad || parseFloat(ingrediente.cantidad) <= 0) return 0;

        const cantidadNecesaria = parseFloat(ingrediente.cantidad);
        const precioInsumo = parseFloat(insumo.cost) || 0;
        // El precio del insumo está cargado en SU unidad (insumo.unit), no necesariamente en la
        // que esté elegida acá — convertimos según corresponda en vez de asumir que coinciden.
        const unit = (insumo.unit || "").toLowerCase().trim();

        if (ingrediente.unidad === "unidad") {
            return precioInsumo * cantidadNecesaria;
        }
        if (ingrediente.unidad === "grs") {
            return (unit === "kg" || unit === "kilo") ? (precioInsumo / 1000) * cantidadNecesaria : precioInsumo * cantidadNecesaria;
        }
        if (ingrediente.unidad === "kg") {
            return (unit === "grs" || unit === "g") ? (precioInsumo * 1000) * cantidadNecesaria : precioInsumo * cantidadNecesaria;
        }
        if (ingrediente.unidad === "ml") {
            return (unit === "litro" || unit === "l") ? (precioInsumo / 1000) * cantidadNecesaria : precioInsumo * cantidadNecesaria;
        }
        if (ingrediente.unidad === "litro") {
            return (unit === "ml") ? (precioInsumo * 1000) * cantidadNecesaria : precioInsumo * cantidadNecesaria;
        }
        return 0;
    };

    const calcularCosto = () => {
        return ingredientes.reduce((total, ing) => {
            return total + calcularCostoIngrediente(ing);
        }, 0);
    };

    const calcularPrecioVenta = () => {
        if (modoManual) {
            // Si está vacío, devolver 0
            const valor = (precioVentaManual || "").toString().replace(',', '.');
            return valor === '' ? 0 : parseFloat(valor) || 0;
        } else {
            // Porcentaje de ganancia basado en el costo
            const costo = calcularCosto();
            if (costo === 0) return 0;
            const margen = margenPorcentaje === '' ? 0 : parseFloat(String(margenPorcentaje).replace(',', '.')) / 100;
            return costo * (1 + margen);
        }
    };

    const calcularGanancia = () => {
        const precioVenta = calcularPrecioVenta();
        const costo = calcularCosto();
        return (Number(precioVenta) || 0) - (Number(costo) || 0);
    };

    const calcularMargenReal = () => {
        const precioVenta = calcularPrecioVenta();
        const costo = calcularCosto();
        if (!precioVenta || Number(precioVenta) === 0) return 0;
        return (((Number(precioVenta) || 0) - (Number(costo) || 0)) / Number(precioVenta)) * 100;
    };

    const handleAgregar = () => {
        if (!nombre.trim()) {
            onShowAlert("Nombre requerido", "Debés ingresar un nombre para el producto personalizado.", "warning");
            return;
        }

        const ingredientesValidos = ingredientes.filter(ing => ing.insumo && ing.cantidad);

        if (ingredientesValidos.length === 0) {
            onShowAlert(
                "Ingredientes requeridos",
                "Debés agregar al menos un ingrediente con insumo y cantidad para calcular el costo del producto personalizado.",
                "warning"
            );
            return;
        }

        const costo = calcularCosto();
        const precioVenta = calcularPrecioVenta();

        if (precioVenta <= 0) {
            onShowAlert(
                "Precio inválido",
                "El precio de venta debe ser mayor a 0",
                "warning"
            );
            return;
        }

        onAgregar({
            nombre,
            descripcion,
            precio: precioVenta,
            costo: costo,
            cantidad,
            ingredientes: ingredientesValidos.map(ing => ({
                insumo: ing.insumo,
                cantidad: ing.cantidad,
                unidad: ing.unidad
            })),
            precioVenta: precioVenta,
            ganancia: calcularGanancia(),
            margen: calcularMargenReal(),
            esPersonalizado: true
        });

        onClose();
    };

    if (!isOpen) return null;

    const costoCalculado = calcularCosto();
    const precioVentaCalculado = calcularPrecioVenta();
    const gananciaCalculada = calcularGanancia();
    const margenReal = calcularMargenReal();

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto animate-scale-in">
                <div className="bg-gradient-to-r from-secondary-500 to-primary-600 p-4 sm:p-6 sticky top-0 z-10">
                    <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0 pr-2">
                            <h2 className="text-lg sm:text-2xl font-bold text-white truncate">
                                {productoEditar ? "Editar Producto Personalizado" : "Producto Personalizado"}
                            </h2>
                            <p className="text-white text-opacity-90 text-xs sm:text-base">
                                {productoEditar ? "Modificá el producto personalizado" : "Creá un producto único con insumos"}
                            </p>
                        </div>
                        <button onClick={onClose} className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors flex-shrink-0">
                            <X size={20} className="sm:w-6 sm:h-6" />
                        </button>
                    </div>
                </div>

                <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Nombre del Producto *</label>
                            <input
                                type="text"
                                value={nombre}
                                onChange={(e) => setNombre(e.target.value)}
                                className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-secondary-500"
                                placeholder="Ej: Torta 3 pisos personalizada"
                            />
                            {/* Info extra debajo del nombre */}
                            <div className="mt-3 mb-2">
                                <div className="h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent mb-2"></div>
                                {productoEditar?.categoria && (
                                    <div className="text-xs text-gray-500 mb-1">Categoría: {productoEditar.categoria}</div>
                                )}
                                {productoEditar?.descripcion && (
                                    <div className="text-xs text-gray-500">{productoEditar.descripcion}</div>
                                )}
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Cantidad</label>
                            <input
                                type="number"
                                min="1"
                                value={cantidad}
                                onChange={(e) => setCantidad(parseInt(e.target.value) || 1)}
                                className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-secondary-500"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Descripción</label>
                        <textarea
                            value={descripcion}
                            onChange={(e) => setDescripcion(e.target.value)}
                            rows={2}
                            className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-secondary-500"
                            placeholder="Detalles especiales del producto..."
                        />
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <h4 className="font-semibold text-gray-800">Ingredientes / Insumos</h4>
                            <button
                                onClick={agregarIngrediente}
                                className="bg-secondary-500 text-white px-3 py-1 rounded-lg hover:bg-secondary-600 transition-colors text-sm flex items-center gap-1"
                            >
                                <Plus size={16} /> Agregar
                            </button>
                        </div>
                        <div className="space-y-3">
                            {ingredientes.map((ing, idx) => {
                                const costoIndividual = calcularCostoIngrediente(ing);

                                return (
                                    <div key={idx} className="mb-3">
                                        {/* Vista Mobile */}
                                        <div className="sm:hidden bg-gray-50 rounded-lg p-4 border border-gray-200">
                                            <div className="space-y-3">
                                                {/* Insumo */}
                                                <div>
                                                    <label className="text-xs font-medium text-gray-600 block mb-1">
                                                        Insumo
                                                    </label>
                                                    <div className="relative">
                                                        <input
                                                            type="text"
                                                            className="w-full border border-gray-300 px-3 py-2 rounded-lg outline-none focus:ring-2 focus:ring-secondary-500 text-sm"
                                                            placeholder="Buscar insumo..."
                                                            value={ing.insumo}
                                                            onChange={(e) => {
                                                                actualizarIngrediente(idx, 'insumo', e.target.value);
                                                                setShowSugerencias({ ...showSugerencias, [idx]: true });
                                                            }}
                                                            onFocus={() => setShowSugerencias({ ...showSugerencias, [idx]: true })}
                                                        />

                                                        {showSugerencias[idx] && ing.insumo && (
                                                            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                                                                {insumos
                                                                    .filter((insumo) =>
                                                                        normalizeText(insumo.name).includes(normalizeText(ing.insumo))
                                                                    )
                                                                    .slice(0, 10)
                                                                    .map((insumo) => (
                                                                        <div
                                                                            key={insumo.id}
                                                                            className="p-3 hover:bg-secondary-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                                                                            onClick={() => {
                                                                                actualizarIngrediente(idx, 'insumo', insumo.name);
                                                                                setShowSugerencias({ ...showSugerencias, [idx]: false });
                                                                            }}
                                                                        >
                                                                            <div className="flex justify-between items-center">
                                                                                <span className="font-medium text-gray-800 text-sm">{insumo.name}</span>
                                                                                <div className="text-right">
                                                                                    <div className="text-xs font-semibold text-secondary-600">
                                                                                        ${insumo.cost}
                                                                                    </div>
                                                                                    <div className="text-[10px] text-gray-500">
                                                                                        por {unidadesDisponibles.find(u => u.value === insumo.unit)?.label || insumo.unit}
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    ))}
                                                                {insumos.filter((insumo) =>
                                                                    normalizeText(insumo.name).includes(normalizeText(ing.insumo))
                                                                ).length === 0 && (
                                                                        <div className="p-3 text-gray-500 text-xs">
                                                                            No se encontraron insumos
                                                                        </div>
                                                                    )}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Cantidad y Unidad en fila */}
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div>
                                                        <label className="text-xs font-medium text-gray-600 block mb-1">
                                                            Cantidad
                                                        </label>
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            className="w-full border border-gray-300 px-3 py-2 rounded-lg outline-none focus:ring-2 focus:ring-secondary-500 text-sm"
                                                            placeholder="0"
                                                            value={ing.cantidad}
                                                            onChange={(e) => actualizarIngrediente(idx, 'cantidad', e.target.value)}
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="text-xs font-medium text-gray-600 block mb-1">
                                                            Unidad
                                                        </label>
                                                        <select
                                                            className="w-full border border-gray-300 px-2 py-2 rounded-lg outline-none focus:ring-2 focus:ring-secondary-500 text-xs"
                                                            value={ing.unidad}
                                                            onChange={(e) => actualizarIngrediente(idx, 'unidad', e.target.value)}
                                                        >
                                                            {unidadesDisponibles.map((u) => (
                                                                <option key={u.value} value={u.value}>
                                                                    {u.label}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                </div>

                                                {/* Costo y Botón eliminar */}
                                                <div className="flex gap-2 items-center justify-between">
                                                    <div className="flex-1">
                                                        <label className="text-xs font-medium text-gray-600 block mb-1">
                                                            Costo
                                                        </label>
                                                        <div className={`px-3 py-2 rounded-lg text-center font-semibold text-sm ${costoIndividual > 0
                                                            ? 'bg-green-50 text-green-700 border border-green-200'
                                                            : 'bg-gray-100 text-gray-500 border border-gray-300'
                                                            }`}>
                                                            ${Math.round(costoIndividual).toLocaleString('es-AR')}
                                                        </div>
                                                    </div>
                                                    <button
                                                        onClick={() => eliminarIngrediente(idx)}
                                                        className="text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg p-2 transition-colors mt-6"
                                                        title="Eliminar ingrediente"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Vista Desktop */}
                                        <div className="hidden sm:grid sm:grid-cols-12 gap-2 items-center">
                                            {/* Insumo */}
                                            <div className="col-span-4 relative">
                                                <input
                                                    type="text"
                                                    className="w-full border border-gray-300 p-2 rounded-lg outline-none focus:ring-2 focus:ring-secondary-500"
                                                    placeholder="Buscar insumo..."
                                                    value={ing.insumo}
                                                    onChange={(e) => {
                                                        actualizarIngrediente(idx, 'insumo', e.target.value);
                                                        setShowSugerencias({ ...showSugerencias, [idx]: true });
                                                    }}
                                                    onFocus={() => setShowSugerencias({ ...showSugerencias, [idx]: true })}
                                                />

                                                {showSugerencias[idx] && ing.insumo && (
                                                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                                                        {insumos
                                                            .filter((insumo) =>
                                                                normalizeText(insumo.name).includes(normalizeText(ing.insumo))
                                                            )
                                                            .slice(0, 10)
                                                            .map((insumo) => (
                                                                <div
                                                                    key={insumo.id}
                                                                    className="p-2 hover:bg-secondary-50 cursor-pointer flex justify-between items-center border-b border-gray-100 last:border-b-0"
                                                                    onClick={() => {
                                                                        actualizarIngrediente(idx, 'insumo', insumo.name);
                                                                        setShowSugerencias({ ...showSugerencias, [idx]: false });
                                                                    }}
                                                                >
                                                                    <span className="font-medium text-gray-800">{insumo.name}</span>
                                                                    <div className="text-right">
                                                                        <div className="text-sm font-semibold text-secondary-600">
                                                                            ${insumo.cost}
                                                                        </div>
                                                                        <div className="text-xs text-gray-500">
                                                                            por {unidadesDisponibles.find(u => u.value === insumo.unit)?.label || insumo.unit}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        {insumos.filter((insumo) =>
                                                            normalizeText(insumo.name).includes(normalizeText(ing.insumo))
                                                        ).length === 0 && (
                                                                <div className="p-2 text-gray-500 text-sm">
                                                                    No se encontraron insumos
                                                                </div>
                                                            )}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Cantidad */}
                                            <input
                                                type="number"
                                                step="0.01"
                                                className="col-span-2 border border-gray-300 p-2 rounded-lg outline-none focus:ring-2 focus:ring-secondary-500"
                                                placeholder="Cant."
                                                value={ing.cantidad}
                                                onChange={(e) => actualizarIngrediente(idx, 'cantidad', e.target.value)}
                                            />

                                            {/* Unidad */}
                                            <select
                                                className="col-span-2 border border-gray-300 p-2 rounded-lg outline-none focus:ring-2 focus:ring-secondary-500 text-sm"
                                                value={ing.unidad}
                                                onChange={(e) => actualizarIngrediente(idx, 'unidad', e.target.value)}
                                            >
                                                {unidadesDisponibles.map((u) => (
                                                    <option key={u.value} value={u.value}>
                                                        {u.label}
                                                    </option>
                                                ))}
                                            </select>

                                            {/* Costo */}
                                            <div className="col-span-3 flex items-center justify-center">
                                                <div className={`px-3 py-2 rounded-lg text-center font-semibold text-sm ${costoIndividual > 0
                                                    ? 'bg-green-50 text-green-700 border border-green-200'
                                                    : 'bg-gray-50 text-gray-500 border border-gray-200'
                                                    }`}>
                                                    ${Math.round(costoIndividual).toLocaleString('es-AR')}
                                                </div>
                                            </div>

                                            {/* Botón eliminar */}
                                            <button
                                                onClick={() => eliminarIngrediente(idx)}
                                                className="col-span-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors flex items-center justify-center"
                                                title="Eliminar ingrediente"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* SECCIÓN: CONFIGURACIÓN DE PRECIO DE VENTA SOLO MANUAL Y MARGEN */}
                    <div className="bg-gradient-to-br from-primary-50 to-secondary-50 rounded-xl p-6 border-2 border-primary-200">
                        <h4 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <Calculator className="text-primary-600" size={20} />
                            Configuración de Precio de Venta
                        </h4>
                        <div className="flex flex-col sm:flex-row items-stretch gap-2 sm:gap-4 mb-4 sm:mb-6">
                            <button
                                onClick={() => {
                                    setModoManual(true);
                                    setPrecioVentaManual("");
                                    setMargenPorcentaje("");
                                }}
                                className={`flex-1 py-2 px-3 sm:px-4 rounded-lg font-medium transition-all text-xs sm:text-base ${modoManual
                                    ? 'bg-primary-600 text-white shadow-md'
                                    : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
                                    }`}
                            >
                                Precio manual
                            </button>
                            <button
                                onClick={() => {
                                    setModoManual(false);
                                    setPrecioVentaManual("");
                                    setMargenPorcentaje("");
                                }}
                                className={`flex-1 py-2 px-3 sm:px-4 rounded-lg font-medium transition-all text-xs sm:text-base ${!modoManual
                                    ? 'bg-primary-600 text-white shadow-md'
                                    : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
                                    }`}
                            >
                                % de ganancia
                            </button>
                        </div>
                        {modoManual ? (
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Precio de venta (manual)
                                </label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-bold">$</span>
                                    <input
                                        type="text"
                                        inputMode="decimal"
                                        value={precioVentaManual}
                                        onChange={e => setPrecioVentaManual(e.target.value.replace(/[^\d.,]/g, ''))}
                                        className="w-full pl-8 pr-4 py-2.5 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 font-bold text-lg"
                                        placeholder="Ej: 15000"
                                    />
                                </div>
                            </div>
                        ) : (
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Margen de ganancia (%)
                                </label>
                                <input
                                    type="number"
                                    step="1"
                                    min="0"
                                    value={margenPorcentaje}
                                    onChange={e => setMargenPorcentaje(e.target.value === '' ? '' : parseFloat(e.target.value) || 0)}
                                    className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 font-bold text-lg"
                                    placeholder="Ej: 70"
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                    Valores comunes: 60% (bajo), 70% (medio), 75-80% (alto)
                                </p>
                            </div>
                        )}
                    </div>

                    {/* RESUMEN FINAL - USANDO COLORES DEL TEMA */}
                    <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 border-2 border-gray-300">
                        <h4 className="font-bold text-gray-900 mb-4">Resumen del Producto</h4>
                        <div className="space-y-3">
                            <div className="flex justify-between items-center">
                                <span className="text-gray-700">Costo de insumos:</span>
                                <span className="text-xl font-bold text-secondary-600">${Math.round(costoCalculado).toLocaleString('es-AR')}</span>
                            </div>
                            <div className="h-px bg-gray-300"></div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-700">Precio de venta (x unidad):</span>
                                <span className="text-2xl font-bold text-primary-600">${Math.round(precioVentaCalculado).toLocaleString('es-AR')}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-700">Ganancia (x unidad):</span>
                                <span className="text-xl font-bold text-primary-700">${Math.round(gananciaCalculada).toLocaleString('es-AR')}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-700">Margen real:</span>
                                <span className="text-lg font-bold text-secondary-700">{margenReal.toFixed(1)}%</span>
                            </div>
                            <div className="h-px bg-gray-300"></div>
                            <div className="flex justify-between items-center bg-primary-100 rounded-lg p-3 border border-primary-300">
                                <span className="font-bold text-gray-900">Total en cotización:</span>
                                <span className="text-2xl font-bold text-primary-700">
                                    ${Math.round(precioVentaCalculado * cantidad).toLocaleString('es-AR')}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="p-4 sm:p-6 pt-0 flex gap-2 sm:gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 bg-gray-200 text-gray-700 py-2.5 sm:py-3 rounded-lg hover:bg-gray-300 transition-colors font-medium text-sm sm:text-base"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={handleAgregar}
                        className="flex-1 bg-gradient-to-r from-secondary-500 to-primary-600 text-white py-2.5 sm:py-3 rounded-lg hover:from-secondary-600 hover:to-primary-700 transition-all font-medium flex items-center justify-center gap-1 sm:gap-2 text-sm sm:text-base"
                    >
                        <Plus size={16} className="sm:w-[18px] sm:h-[18px]" />
                        {productoEditar ? "Actualizar" : "Agregar"}
                    </button>
                </div>
            </div>
        </div>
    );
}

function VistaTablaCotizaciones({ cotizaciones, productos, onAbrirCotizacion, onEditar, onEliminar, onDuplicar, onConvertir, onRevertir, onCambiarEstado, showConfirm, cotizacionRefs, cotizacionResaltada }) {
    const [sortConfig, setSortConfig] = useState({ key: 'createdAt', dir: 'desc' });

    const handleSort = (key) => {
        setSortConfig(prev => ({ key, dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc' }));
    };

    const SortIcon = ({ col }) => {
        if (sortConfig.key !== col) return <ChevronDown className="h-3 w-3 text-gray-300" />;
        return sortConfig.dir === 'asc'
            ? <ChevronUp className="h-3 w-3 text-primary-500" />
            : <ChevronDown className="h-3 w-3 text-primary-500" />;
    };

    const sorted = [...cotizaciones].sort((a, b) => {
        let vA, vB;
        if (sortConfig.key === 'cliente') { vA = a.cliente?.nombre || ''; vB = b.cliente?.nombre || ''; }
        else if (sortConfig.key === 'total') { vA = a.total || 0; vB = b.total || 0; }
        else if (sortConfig.key === 'fechaEntrega') { vA = a.fechaEntrega || ''; vB = b.fechaEntrega || ''; }
        else if (sortConfig.key === 'estado') { vA = a.estado || ''; vB = b.estado || ''; }
        else { vA = a.createdAt?.seconds || 0; vB = b.createdAt?.seconds || 0; }

        if (typeof vA === 'string') return sortConfig.dir === 'asc' ? vA.localeCompare(vB) : vB.localeCompare(vA);
        return sortConfig.dir === 'asc' ? vA - vB : vB - vA;
    });

    const ThBtn = ({ col, label, align = 'center' }) => {
        const cls = align === 'left' ? 'justify-start' : align === 'right' ? 'justify-end' : 'justify-center';
        return (
            <button onClick={() => handleSort(col)}
                className={`w-full flex items-center ${cls} gap-1 font-semibold text-gray-600 hover:text-primary-600 transition-colors text-xs uppercase tracking-wide whitespace-nowrap`}>
                {label} <SortIcon col={col} />
            </button>
        );
    };

    const getEstadoStyle = (estado, convertidoAVenta) => {
        if (convertidoAVenta) return { bg: 'bg-green-100', text: 'text-green-800', label: 'Entregada' };
        const map = {
            pendiente: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Pendiente' },
            confirmado: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Confirmado' },
            entregado: { bg: 'bg-green-100', text: 'text-green-800', label: 'Entregado' },
        };
        return map[estado] || map.pendiente;
    };

    if (cotizaciones.length === 0) {
        return (
            <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-700 mb-2">No se encontraron cotizaciones</h3>
                <p className="text-gray-500">Intentá con otros filtros</p>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl shadow-lg border border-primary-400 overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full min-w-[800px] table-fixed border-separate border-spacing-0">
                    <colgroup>
                        <col style={{ width: '20%' }} />
                        <col style={{ width: '12%' }} />
                        <col style={{ width: '12%' }} />
                        <col style={{ width: '11%' }} />
                        <col style={{ width: '11%' }} />
                        <col style={{ width: '10%' }} />
                        <col style={{ width: '24%' }} />
                    </colgroup>
                    <thead>
                        <tr className="bg-gradient-to-r from-primary-100 via-primary-50 to-secondary-100 border-b-2 border-primary-200">
                            <th className="px-4 py-3 text-left border-b border-gray-300"><ThBtn col="cliente" label="Cliente" align="left" /></th>
                            <th className="px-4 py-3 text-center border-b border-gray-300"><ThBtn col="fechaEntrega" label="Entrega" /></th>
                            <th className="px-4 py-3 text-center border-b border-gray-300"><ThBtn col="estado" label="Estado" /></th>
                            <th className="px-4 py-3 text-center border-b border-gray-300"><ThBtn col="total" label="Total" /></th>
                            <th className="px-4 py-3 text-center border-b border-gray-300">
                                <span className="block w-full text-center font-semibold text-gray-600 text-xs uppercase tracking-wide">Productos</span>
                            </th>
                            <th className="px-4 py-3 text-center border-b border-gray-300">
                                <span className="block w-full text-center font-semibold text-gray-600 text-xs uppercase tracking-wide">Pago</span>
                            </th>
                            <th className="px-4 py-3 text-right border-b border-gray-300">
                                <span className="block w-full text-right font-semibold text-gray-600 text-xs uppercase tracking-wide">Acciones</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {sorted.map((cotizacion, idx) => {
                            const esResaltado = cotizacionResaltada === cotizacion.id;
                            const estadoStyle = getEstadoStyle(cotizacion.estado, cotizacion.convertidoAVenta);
                            const totalProductos = (cotizacion.productosCatalogo?.length || 0) + (cotizacion.productosPersonalizados?.length || 0);
                            const tieneProductoEliminado = cotizacion.productosCatalogo?.some(p => !productos.some(prod => prod.id === p.productoId));

                            return (
                                <tr
                                    key={cotizacion.id}
                                    ref={el => { if (cotizacionRefs) cotizacionRefs.current[cotizacion.id] = el; }}
                                    className={`transition-colors ${esResaltado ? 'bg-yellow-50 ring-2 ring-yellow-300' : idx % 2 === 0 ? 'bg-white hover:bg-gray-50' : 'bg-gray-50/40 hover:bg-gray-50'}`}
                                >
                                    {/* Cliente */}
                                    <td className="px-4 py-3 border-b border-primary-100">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className="w-7 h-7 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                                                <User size={13} className="text-primary-600" />
                                            </div>
                                            <div className="min-w-0">
                                                <span className="font-semibold text-gray-800 text-sm truncate block">{cotizacion.cliente?.nombre}</span>
                                                {cotizacion.numeroTelefono && (
                                                    <span className="text-xs text-gray-500 truncate block">{cotizacion.numeroTelefono}</span>
                                                )}
                                            </div>
                                        </div>
                                    </td>

                                    {/* Fecha entrega */}
                                    <td className="px-4 py-3 text-center border-b border-primary-100">
                                        <span className="text-sm text-gray-700 font-medium">{cotizacion.fechaEntrega || '—'}</span>
                                    </td>

                                    {/* Estado */}
                                    <td className="px-4 py-3 text-center border-b border-primary-100">
                                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${estadoStyle.bg} ${estadoStyle.text}`}>
                                            {estadoStyle.label}
                                        </span>
                                        {cotizacion.convertidoAVenta && (
                                            <div className="text-[10px] text-green-600 font-medium mt-0.5">Venta ✓</div>
                                        )}
                                    </td>

                                    {/* Total */}
                                    <td className="px-4 py-3 text-center border-b border-primary-100">
                                        <span className="text-base font-bold text-primary-600">${Math.round(cotizacion.total || 0).toLocaleString('es-AR')}</span>
                                    </td>

                                    {/* Productos */}
                                    <td className="px-4 py-3 text-center border-b border-primary-100">
                                        <div className="flex items-center justify-center gap-1">
                                            <span className="text-sm text-gray-700 font-medium">{totalProductos}</span>
                                            {tieneProductoEliminado && (
                                                <AlertCircle size={13} className="text-red-500" title="Tiene productos eliminados" />
                                            )}
                                        </div>
                                    </td>

                                    {/* Método de pago */}
                                    <td className="px-4 py-3 text-center border-b border-primary-100">
                                        <span className="text-xs text-gray-600 capitalize">{(cotizacion.metodoPago || 'efectivo').replace(/_/g, ' ')}</span>
                                    </td>

                                    {/* Acciones */}
                                    <td className="px-4 py-3 border-b border-primary-100">
                                        <div className="flex items-center justify-end gap-1 flex-wrap">
                                            {/* Cambiar estado */}
                                            <select
                                                value={cotizacion.convertidoAVenta ? 'confirmado' : cotizacion.estado}
                                                onChange={(e) => onCambiarEstado(cotizacion.id, e.target.value)}
                                                disabled={cotizacion.convertidoAVenta}
                                                className="text-xs border border-primary-200 rounded-lg px-1.5 py-1 focus:ring-1 focus:ring-primary-500 outline-none bg-white disabled:opacity-50"
                                            >
                                                <option value="pendiente">Pendiente</option>
                                                <option value="confirmado">Confirmado</option>
                                                <option value="entregado">Entregado</option>
                                            </select>

                                            {/* Ver PDF */}
                                            <button onClick={() => onAbrirCotizacion(cotizacion)}
                                                className="p-1.5 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors" title="Ver PDF">
                                                <Download size={14} />
                                            </button>

                                            {/* Convertir/Revertir */}
                                            <button
                                                onClick={() => {
                                                    if (cotizacion.convertidoAVenta) {
                                                        showConfirm(
                                                            'Revertir conversión',
                                                            '¿Seguro que quieres revertir la conversión a venta?',
                                                            () => onRevertir(cotizacion),
                                                            'danger'
                                                        );
                                                    } else {
                                                        showConfirm(
                                                            'Convertir a Venta',
                                                            `¿Convertir la cotización de ${cotizacion.cliente?.nombre} en una venta?`,
                                                            () => onConvertir(cotizacion),
                                                            'success'
                                                        );
                                                    }
                                                }}
                                                className={`p-1.5 rounded-lg transition-colors ${cotizacion.convertidoAVenta ? 'text-red-500 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'}`}
                                                title={cotizacion.convertidoAVenta ? 'Revertir venta' : 'Convertir a venta'}
                                            >
                                                {cotizacion.convertidoAVenta ? <X size={14} /> : <TrendingUp size={14} />}
                                            </button>

                                            {/* Editar */}
                                            <button onClick={() => onEditar(cotizacion)}
                                                className="p-1.5 text-yellow-600 hover:text-yellow-700 hover:bg-yellow-50 rounded-lg transition-colors" title="Editar">
                                                <Edit3 size={14} />
                                            </button>

                                            {/* Duplicar */}
                                            <button onClick={() => onDuplicar(cotizacion)}
                                                className="p-1.5 text-purple-500 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition-colors" title="Duplicar">
                                                <Copy size={14} />
                                            </button>

                                            {/* Eliminar */}
                                            <button onClick={() => onEliminar(cotizacion.id)}
                                                className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Eliminar">
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default function Cotizaciones() {
    const navigate = useNavigate();
    const location = useLocation();
    const { currentBusiness, getCollectionPath, user } = useBusiness();
    const { data: productos, loading: loadingProductos } = useProductos();
    const { data: insumos, loading: loadingInsumos } = useInsumos();
    const { data: cotizaciones, loading: loadingCotizaciones, addCotizacion, updateCotizacion, deleteCotizacion } = useCotizaciones();

    const [clienteNombre, setClienteNombre] = useState("");
    const [fechaEntrega, setFechaEntrega] = useState("");
    const [numeroTelefono, setNumeroTelefono] = useState("");
    const [notas, setNotas] = useState("");
    const [metodoPago, setMetodoPago] = useState("efectivo");

    const [productosCatalogo, setProductosCatalogo] = useState([]);
    const [productosPersonalizados, setProductosPersonalizados] = useState([]);
    const [productoPersonalizadoEditando, setProductoPersonalizadoEditando] = useState(null);

    const [showSelectorProductos, setShowSelectorProductos] = useState(false);
    const [showProductoPersonalizado, setShowProductoPersonalizado] = useState(false);
    const [showCotizacionModal, setShowCotizacionModal] = useState(false);
    const [cotizacionParaModal, setCotizacionParaModal] = useState(null);
    const [showModalQR, setShowModalQR] = useState(false);
    const [cotizacionParaQR, setCotizacionParaQR] = useState(null);
    const [productoEditando, setProductoEditando] = useState(null);

    const [searchTerm, setSearchTerm] = useState("");
    const [estadoFiltro, setEstadoFiltro] = useState("");
    const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
    const [vistaActual, setVistaActual] = useState(() =>
        localStorage.getItem(COTIZACIONES_VIEW_KEY) === 'table' ? 'table' : 'cards'
    );

    useEffect(() => {
        localStorage.setItem(COTIZACIONES_VIEW_KEY, vistaActual);
    }, [vistaActual]);

    // Refs para scroll a cotizaciones
    const cotizacionRefs = useRef({});

    const [modoEdicion, setModoEdicion] = useState(null);
    const [cotizacionEditando, setCotizacionEditando] = useState(null);

    // Estado para resaltar cotización cuando viene desde Resumen
    const [cotizacionResaltada, setCotizacionResaltada] = useState(null);

    const [confirmModal, setConfirmModal] = useState({
        isOpen: false,
        title: "",
        message: "",
        onConfirm: () => { },
        type: "warning"
    });

    const [alertModal, setAlertModal] = useState({
        isOpen: false,
        title: "",
        message: "",
        type: "error"
    });


    // Estado para modal de información/ayuda
    const [showInfoModal, setShowInfoModal] = useState(false);
    const [userData, setUserData] = useState(null);

    useEffect(() => {
        const loadUserData = async () => {
            if (!user?.uid) return;
            try {
                const userDoc = await getDoc(doc(db, 'users', user.uid));
                if (userDoc.exists()) {
                    setUserData(userDoc.data());
                }
            } catch (error) {
                console.error('Error cargando usuario:', error);
            }
        };
        loadUserData();
    }, [user]);
    const [menuAbierto, setMenuAbierto] = useState({});
    const [menuDirection, setMenuDirection] = useState({});


    // Bloquear scroll del body al abrir modales relevantes o menú de acciones
    useEffect(() => {
        const body = document.body;
        // Verificar si algún menú de acciones está abierto
        const isMenuAbierto = Object.values(menuAbierto).some(Boolean);
        // Modales que deben fijar el scroll
        const isModalFijarScroll =
            showSelectorProductos ||
            showProductoPersonalizado ||
            confirmModal.isOpen ||
            isMenuAbierto ||
            showCotizacionModal ||
            showModalQR;
        if (isModalFijarScroll) {
            body.style.overflow = 'hidden';
        } else {
            body.style.overflow = '';
        }
        // Limpiar en unmount
        return () => {
            body.style.overflow = '';
        };
    }, [showSelectorProductos, showProductoPersonalizado, confirmModal.isOpen, menuAbierto, showCotizacionModal, showModalQR]);

    const calcularTotal = () => {
        const totalCatalogo = productosCatalogo.reduce((sum, p) => sum + (parseFloat(p.subtotal) || 0), 0);
        const totalPersonalizados = productosPersonalizados.reduce((sum, p) => sum + ((parseFloat(p.precio) || 0) * p.cantidad), 0);
        return totalCatalogo + totalPersonalizados;
    };

    // Función para scroll suave a una cotización
    const scrollToCotizacion = (cotizacionId) => {
        const element = cotizacionRefs.current[cotizacionId];
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            element.style.backgroundColor = '#fef3c7';
            setTimeout(() => {
                element.style.backgroundColor = '';
            }, 1000);
        }
    };

    const showAlert = (title, message, type = "error") => {
        setAlertModal({ isOpen: true, title, message, type });
    };

    const showConfirm = (title, message, onConfirm, type = "warning") => {
        setConfirmModal({ isOpen: true, title, message, onConfirm, type });
    };

    const setFechaHoy = () => {
        setFechaEntrega(getFechaLocal());
    };

    // Detectar si se debe editar una cotización específica (viene desde Resumen)
    useEffect(() => {
        if (location.state?.editarCotizacionId && cotizaciones.length > 0) {
            const cotizacion = cotizaciones.find(c => c.id === location.state.editarCotizacionId);
            if (cotizacion) {
                // Iniciar edición de la cotización (cargar en el formulario)
                handleEditarCotizacion(cotizacion);
                // Resaltar la cotización
                setCotizacionResaltada(cotizacion.id);
                // Scroll hacia la cotización después de un pequeño delay
                setTimeout(() => {
                    const element = cotizacionRefs.current[cotizacion.id];
                    if (element) {
                        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                }, 100);
                // Quitar el resaltado después de 3 segundos
                setTimeout(() => {
                    setCotizacionResaltada(null);
                }, 3000);
                // Limpiar el state para evitar que se ejecute de nuevo
                navigate(location.pathname, { replace: true, state: {} });
            }
        }
    }, [location.state, cotizaciones]);

    // Detectar si se debe resaltar una cotización (viene desde Resumen/HistorialVentas)
    useEffect(() => {
        if (location.state?.highlightCotizacionId && cotizaciones.length > 0) {
            const cotizacionId = location.state.highlightCotizacionId;
            const cotizacion = cotizaciones.find(c => c.id === cotizacionId);
            if (cotizacion) {
                // Resaltar la cotización
                setCotizacionResaltada(cotizacionId);
                // Scroll hacia la cotización después de un pequeño delay
                setTimeout(() => {
                    const element = cotizacionRefs.current[cotizacionId];
                    if (element) {
                        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                }, 100);
                // Quitar el resaltado despuÃ©s de 1 segundo
                setTimeout(() => {
                    setCotizacionResaltada(null);
                }, 1000);
                // Limpiar el state para evitar que se ejecute de nuevo
                navigate(location.pathname, { replace: true, state: {} });
            }
        }
    }, [location.state, cotizaciones, navigate]);

    // FUNCIÃ“N NUEVA: Convertir cotizaciÃ³n a venta
    // El descuento que se aplica al generar el PDF vivía solo en memoria del modal de PDF
    // y nunca se guardaba en la cotización: si el cliente aceptaba el presupuesto con
    // descuento, al convertirlo en venta se cobraba el precio SIN descuento. Esto lo persiste.
    const handleDescuentoAplicado = async (cotizacionId, nuevoTotal, descuentoAplicado) => {
        try {
            await updateCotizacion(cotizacionId, { total: nuevoTotal, descuentoAplicado });
        } catch (e) {
            console.error('No se pudo guardar el descuento de la cotización:', e);
        }
    };

    const convertirCotizacionEnVenta = async (cotizacion) => {
        try {
            // Validar que no estÃ© ya convertida
            if (cotizacion.convertidoAVenta) {
                showAlert(
                    "Ya convertida",
                    "Esta cotización ya fue convertida a venta anteriormente.",
                    "error"
                );
                return;
            }

            // 1. Preparar items con cÃ¡lculo de costos
            const itemsVenta = [];
            let costoTotal = 0;

            // Productos del catÃ¡logo
            if (cotizacion.productosCatalogo && cotizacion.productosCatalogo.length > 0) {
                for (const producto of cotizacion.productosCatalogo) {
                    // Buscar el producto actual en el catÃ¡logo
                    const productoData = productos.find(p => p.id === producto.productoId);

                    // Si el producto existe actualmente
                    if (productoData) {
                        const costoUnitario = productoData.costo || 0;
                        costoTotal += costoUnitario * producto.cantidad;

                        itemsVenta.push({
                            producto: producto.nombre,
                            productoId: productoData.id,
                            cantidad: producto.cantidad,
                            precio: producto.precioUnitario,
                            precioUnitario: producto.precioUnitario,
                            subtotal: producto.subtotal,
                            productoSnapshot: {
                                nombre: productoData.nombre,
                                categoria: productoData.categoria,
                                precioVenta: productoData.precioVenta,
                                costo: productoData.costo,
                                ganancia: productoData.ganancia,
                                margen: productoData.margen,
                                ingredientes: productoData.ingredientes || []
                            },
                            productoEliminado: false
                        });
                    } else {
                        // El producto fue eliminado - usar datos del snapshot si existe
                        const snapshot = producto.productoSnapshot;
                        const costoUnitario = snapshot?.costo || 0;
                        costoTotal += costoUnitario * producto.cantidad;

                        itemsVenta.push({
                            producto: producto.nombre,
                            productoId: null,
                            cantidad: producto.cantidad,
                            precio: producto.precioUnitario,
                            precioUnitario: producto.precioUnitario,
                            subtotal: producto.subtotal,
                            productoSnapshot: snapshot,
                            productoEliminado: true
                        });
                    }
                }
            }

            // Productos personalizados
            if (cotizacion.productosPersonalizados && cotizacion.productosPersonalizados.length > 0) {
                for (const producto of cotizacion.productosPersonalizados) {
                    // Usar el costo real del producto personalizado
                    const costoUnitario = producto.costo || 0;
                    costoTotal += costoUnitario * producto.cantidad;

                    itemsVenta.push({
                        producto: `${producto.nombre} (Personalizado)`,
                        productoId: null,
                        cantidad: producto.cantidad,
                        precio: producto.precio,
                        precioUnitario: producto.precio,
                        subtotal: producto.precio * producto.cantidad,
                        costo: costoUnitario,
                        ingredientes: producto.ingredientes || [],
                        descripcion: producto.descripcion || '',
                        productoSnapshot: null,
                        productoEliminado: false
                    });
                }
            }

            // 2. Calcular totales
            const subtotal = cotizacion.total || 0;
            const total = subtotal;
            const gananciaTotal = total - costoTotal;

            // 3. Crear la venta
            const ventaData = {
                fecha: new Date(getFechaLocal() + 'T12:00:00').toISOString(),
                cliente: cotizacion.cliente.nombre || 'Cliente',  // Mantener para compatibilidad
                nombreCliente: cotizacion.cliente.nombre || 'Cliente',  // ✅ Agregar campo explícito
                numeroTelefono: cotizacion.numeroTelefono || '',  // ✅ Agregar teléfono
                items: itemsVenta,
                subtotal: subtotal,
                descuento: cotizacion.descuentoAplicado || 0,
                total: total,
                costoTotal: costoTotal,
                gananciaTotal: gananciaTotal,
                metodoPago: cotizacion.metodoPago || 'efectivo',
                notas: `Generado desde cotización - Entrega: ${cotizacion.fechaEntrega}${cotizacion.numeroTelefono ? ` - Teléfono: ${cotizacion.numeroTelefono}` : ''}${cotizacion.notas ? `\nNotas: ${cotizacion.notas}` : ''}`,
                productosCount: itemsVenta.reduce((sum, item) => sum + (parseFloat(item.cantidad) || 0), 0),
                origenCotizacion: true,
                cotizacionId: cotizacion.id,
                createdAt: new Date().toISOString()
            };

            // 4. Guardar en Firebase
            const ventasRef = collection(db, getCollectionPath('ventas'));
            await addDoc(ventasRef, ventaData);
            registrarHito(currentBusiness?.id, 'primeraVenta');

            // 5. Actualizar estado de la cotización a "entregado" y marcar como convertida
            await updateCotizacion(cotizacion.id, {
                estado: 'entregado',
                convertidoAVenta: true,
                fechaConversionVenta: new Date().toISOString()
            });

            // 6. Mostrar Ã©xito y redirigir
            showAlert(
                "¡Venta registrada!",
                `La cotización de ${cotizacion.cliente.nombre} se convirtió en venta.\n\nTotal: $${Math.round(total).toLocaleString('es-AR')}\nGanancia: $${Math.round(gananciaTotal).toLocaleString('es-AR')}\n\n¿Querés ir a ver el resumen?`,
                "success"
            );

            // Opcional: navegar a Resumen despuÃ©s de un delay
            setTimeout(() => {
                navigate('/app/resumen');
            }, 2000);

        } catch (error) {
            console.error("Error convirtiendo cotizaciÃ³n a venta:", error);
            showAlert("Error", "No se pudo convertir la cotización en venta. Intentá nuevamente.", "error");
        }
    };

    // Función para revertir la conversión de una cotización a venta
    const revertirConversionVenta = async (cotizacion) => {
        try {
            const ventasRef = collection(db, getCollectionPath('ventas'));
            const ventasQuery = await getDocs(ventasRef);
            const ventaEncontrada = ventasQuery.docs.find(
                ventaDoc => ventaDoc.data().cotizacionId === cotizacion.id
            );

            if (!ventaEncontrada) {
                showAlert(
                    "Error",
                    "No se encontró la venta asociada a esta cotización.",
                    "error"
                );
                return;
            }

            await deleteDoc(doc(db, getCollectionPath('ventas'), ventaEncontrada.id));

            await updateCotizacion(cotizacion.id, {
                estado: 'pendiente',
                convertidoAVenta: false,
                fechaConversionVenta: null
            });

            showAlert(
                "Conversión revertida",
                `La venta de ${cotizacion.cliente.nombre} se eliminó y la cotización volvió a estado pendiente.`,
                "success"
            );

        } catch (error) {
            console.error("Error revirtiendo conversión:", error);
            showAlert(
                "Error",
                "No se pudo revertir la conversión. Intentá nuevamente.",
                "error"
            );
        }
    };

    const handleAgregarProductoCatalogo = (producto) => {
        const productoData = productos.find(p => p.id === producto.productoId);

        if (!productoData) {
            showAlert("Error", "No se encontró el producto", "error");
            return;
        }

        const precioNumerico = parseFloat(productoData?.precioVenta || productoData?.precio || productoData?.price || 0);

        // Crear snapshot del producto
        const snapshot = {
            nombre: productoData.nombre,
            categoria: productoData.categoria,
            precioVenta: productoData.precioVenta,
            costo: productoData.costo,
            ingredientes: productoData.ingredientes || []
        };

        const existe = productosCatalogo.find(p => p.productoId === producto.productoId);
        if (existe) {
            setProductosCatalogo(productosCatalogo.map(p =>
                p.productoId === producto.productoId
                    ? {
                        ...p,
                        cantidad: p.cantidad + producto.cantidad,
                        precioUnitario: precioNumerico,
                        subtotal: (p.cantidad + producto.cantidad) * precioNumerico,
                        productoSnapshot: snapshot // Actualizar snapshot tambiÃ©n
                    }
                    : p
            ));
        } else {
            setProductosCatalogo([...productosCatalogo, {
                ...producto,
                precioUnitario: precioNumerico,
                subtotal: producto.cantidad * precioNumerico,
                productoSnapshot: snapshot
            }]);
        }
        showAlert("Producto agregado", "El producto se agregó correctamente a la cotización", "success");
    };

    const handleEditarProductoCatalogo = (index) => {
        const producto = productosCatalogo[index];
        setProductoEditando({ ...producto, index });
        setShowSelectorProductos(true);
    };

    const handleActualizarCantidad = (nuevaCantidad) => {
        if (productoEditando) {
            const nuevosProductos = [...productosCatalogo];
            nuevosProductos[productoEditando.index] = {
                ...nuevosProductos[productoEditando.index],
                cantidad: nuevaCantidad,
                subtotal: nuevaCantidad * nuevosProductos[productoEditando.index].precioUnitario
            };
            setProductosCatalogo(nuevosProductos);
            setProductoEditando(null);
            showAlert("Cantidad actualizada", "La cantidad se actualizó correctamente", "success");
        }
    };

    const handleEditarProductoPersonalizado = (index) => {
        const producto = productosPersonalizados[index];
        setProductoPersonalizadoEditando(index);
        setShowProductoPersonalizado(true);
    };

    const handleAgregarProductoPersonalizado = (producto) => {
        if (productoPersonalizadoEditando !== null) {
            const nuevosProductos = [...productosPersonalizados];
            nuevosProductos[productoPersonalizadoEditando] = producto;
            setProductosPersonalizados(nuevosProductos);
            setProductoPersonalizadoEditando(null);
            showAlert("Producto actualizado", "El producto personalizado se actualizó correctamente", "success");
        } else {
            setProductosPersonalizados([...productosPersonalizados, producto]);
            showAlert("Producto agregado", "El producto personalizado se agregó correctamente", "success");
        }
    };

    const eliminarProductoCatalogo = (index) => {
        const producto = productosCatalogo[index];
        showConfirm(
            "Eliminar Producto",
            `¿Estás seguro de que querés eliminar "${producto.nombre}" de la cotización?`,
            () => {
                setProductosCatalogo(productosCatalogo.filter((_, i) => i !== index));
                showAlert("Producto eliminado", "El producto se eliminó de la cotización", "success");
            },
            "danger"
        );
    };

    const eliminarProductoPersonalizado = (index) => {
        const producto = productosPersonalizados[index];
        showConfirm(
            "Eliminar Producto Personalizado",
            `¿Estás seguro de que querés eliminar "${producto.nombre}" de la cotización?`,
            () => {
                setProductosPersonalizados(productosPersonalizados.filter((_, i) => i !== index));
                showAlert("Producto eliminado", "El producto personalizado se eliminó de la cotización", "success");
            },
            "danger"
        );
    };

    const handleGuardarCotizacion = async () => {
        if (!clienteNombre.trim()) {
            showAlert("Datos incompletos", "El nombre del cliente es obligatorio");
            return;
        }

        if (!fechaEntrega) {
            showAlert("Datos incompletos", "La fecha de entrega es obligatoria");
            return;
        }

        if (!numeroTelefono.trim()) {
            showAlert("Datos incompletos", "El número de teléfono es obligatorio para poder contactar al cliente.");
            return;
        }

        if (productosCatalogo.length === 0 && productosPersonalizados.length === 0) {
            showAlert("Sin productos", "Agregá al menos un producto a la cotización");
            return;
        }

        const cotizacion = {
            cliente: {
                nombre: clienteNombre
            },
            fechaEntrega,
            numeroTelefono,
            notas,
            metodoPago,
            productosCatalogo,
            productosPersonalizados,
            total: calcularTotal(),
            estado: modoEdicion ? cotizacionEditando.estado : 'pendiente',
            // Mantener campos de conversiÃ³n si existen
            ...(modoEdicion && cotizacionEditando.convertidoAVenta && {
                convertidoAVenta: cotizacionEditando.convertidoAVenta,
                fechaConversionVenta: cotizacionEditando.fechaConversionVenta
            })
        };

        try {
            if (modoEdicion) {
                await updateCotizacion(cotizacionEditando.id, cotizacion);
                // Si la cotizaciÃ³n ya fue convertida a venta, actualizar tambiÃ©n la venta
                if (cotizacionEditando.convertidoAVenta) {
                    try {
                        // Buscar la venta que tiene este cotizacionId
                        const ventasRef = collection(db, getCollectionPath('ventas'));
                        const ventasQuery = await getDocs(ventasRef);
                        const ventaEncontrada = ventasQuery.docs.find(
                            ventaDoc => ventaDoc.data().cotizacionId === cotizacionEditando.id
                        );
                        if (ventaEncontrada) {
                            // Actualizar solo los campos editables de la venta
                            await updateDoc(doc(db, getCollectionPath('ventas'), ventaEncontrada.id), {
                                metodoPago: cotizacion.metodoPago,
                                notas: cotizacion.notas,
                                cliente: cotizacion.cliente.nombre
                            });
                        }
                    } catch (ventaError) {
                        console.error("Error al actualizar venta asociada:", ventaError);
                        // No fallar si no se puede actualizar la venta
                    }
                }
                showAlert("Cotización actualizada", "La cotización se actualizó correctamente", "success");
            } else {
                await addCotizacion(cotizacion);
                showAlert("Cotización creada", "La cotización se creó correctamente", "success");
            }
            limpiarFormulario();
        } catch (error) {
            showAlert("Error", "No se pudo guardar la cotización");
        }
    };

    const limpiarFormulario = () => {
        setClienteNombre("");
        setFechaEntrega("");
        setNumeroTelefono("");
        setNotas("");
        setMetodoPago("efectivo");
        setProductosCatalogo([]);
        setProductosPersonalizados([]);
        setModoEdicion(null);
        setCotizacionEditando(null);
    };

    const handleEditarCotizacion = (cotizacion) => {
        if (cotizacion.convertidoAVenta) {
            setAlertModal({
                isOpen: true,
                title: "Edición no permitida",
                message: "Esta cotización ya fue convertida a venta y no puede ser editada.",
                type: "error"
            });
            return;
        }
        setClienteNombre(cotizacion.cliente.nombre);
        setFechaEntrega(cotizacion.fechaEntrega);
        setNumeroTelefono(cotizacion.numeroTelefono || "");
        setNotas(cotizacion.notas || "");
        setMetodoPago(cotizacion.metodoPago || "efectivo");
        // Asegurar que los productos del catálogo tengan snapshots
        const productosCatalogoConSnapshot = (cotizacion.productosCatalogo || []).map(p => {
            if (!p.productoSnapshot && p.productoId) {
                const productoData = productos.find(prod => prod.id === p.productoId);
                if (productoData) {
                    return {
                        ...p,
                        productoSnapshot: {
                            nombre: productoData.nombre,
                            categoria: productoData.categoria,
                            precioVenta: productoData.precioVenta,
                            costo: productoData.costo,
                            ingredientes: productoData.ingredientes || []
                        }
                    };
                }
            }
            return p;
        });
        setProductosCatalogo(productosCatalogoConSnapshot);
        setProductosPersonalizados(cotizacion.productosPersonalizados || []);
        setModoEdicion(true);
        setCotizacionEditando(cotizacion);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDuplicarCotizacion = (cotizacion) => {
        // Si se estaba editando otra cotización, hay que salir de ese modo antes de
        // cargar los datos de la duplicada — si no, "Guardar" termina pisando la que
        // se estaba editando en vez de crear una nueva.
        setModoEdicion(null);
        setCotizacionEditando(null);
        setClienteNombre(cotizacion.cliente.nombre);
        setNumeroTelefono(cotizacion.numeroTelefono || "");
        setNotas(cotizacion.notas || "");
        setMetodoPago(cotizacion.metodoPago || "efectivo");
        setProductosCatalogo(cotizacion.productosCatalogo || []);
        setProductosPersonalizados(cotizacion.productosPersonalizados || []);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleEliminarCotizacion = (id) => {
        const cotizacion = cotizaciones.find(c => c.id === id);
        if (cotizacion?.convertidoAVenta) {
            showAlert(
                "No se puede eliminar",
                "Esta cotización ya se convirtió en una venta. Si la eliminás, el botón \"Ver cotización\" de esa venta va a quedar roto.\n\nSi igual necesitás borrarla, primero eliminá la venta correspondiente desde el Historial de Ventas.",
                "warning"
            );
            return;
        }
        showConfirm(
            "Eliminar Cotización",
            "¿Estás seguro de que querés eliminar esta cotización? Esta acción no se puede deshacer.",
            async () => {
                try {
                    await deleteCotizacion(id);
                    showAlert("Cotización eliminada", "La cotización se eliminó correctamente", "success");
                } catch (error) {
                    showAlert("Error", "No se pudo eliminar la cotización");
                }
            },
            "danger"
        );
    };

    const handleCambiarEstado = async (id, nuevoEstado) => {
        try {
            await updateCotizacion(id, { estado: nuevoEstado });
        } catch (error) {
            showAlert("Error", "No se pudo actualizar el estado");
        }
    };

    const abrirCotizacion = (cotizacion) => {
        setCotizacionParaModal(cotizacion);
        setShowCotizacionModal(true);
    };

    const generarPDF = (cotizacionConPDF) => {
        // PDF generado correctamente
    };

    // PAGINACIÓN
    const cotizacionesFiltradas = cotizaciones.filter(cotizacion => {
        const normalizedSearch = normalizeText(searchTerm);
        // Buscar en nombre del cliente
        const matchCliente = normalizeText(cotizacion.cliente.nombre).includes(normalizedSearch);
        // Buscar en productos del catálogo
        const matchProductosCatalogo = cotizacion.productosCatalogo?.some(prod =>
            normalizeText(prod.nombre).includes(normalizedSearch)
        );
        // Buscar en productos personalizados
        const matchProductosPersonalizados = cotizacion.productosPersonalizados?.some(prod =>
            normalizeText(prod.nombre).includes(normalizedSearch)
        );
        // Buscar en notas
        const matchNotas = cotizacion.notas && normalizeText(cotizacion.notas).includes(normalizedSearch);
        const matchSearch = matchCliente || matchProductosCatalogo || matchProductosPersonalizados || matchNotas;
        const matchEstado = estadoFiltro === "" || cotizacion.estado === estadoFiltro;
        return matchSearch && matchEstado;
    });

    // Estado de paginación
    const [paginaActual, setPaginaActual] = useState(1);
    const cotizacionesPorPagina = 10;
    const totalPaginas = Math.ceil(cotizacionesFiltradas.length / cotizacionesPorPagina);
    const inicio = (paginaActual - 1) * cotizacionesPorPagina;
    const fin = inicio + cotizacionesPorPagina;
    const cotizacionesPaginadas = cotizacionesFiltradas.slice(inicio, fin);

    // Resetear página al filtrar/buscar
    useEffect(() => {
        setPaginaActual(1);
    }, [searchTerm, estadoFiltro, cotizaciones.length]);

    const getEstadoBadge = (estado, convertidoAVenta = false) => {
        const badges = {
            pendiente: { bg: "bg-yellow-100", text: "text-yellow-800", label: "Pendiente", icon: Clock },
            confirmado: { bg: "bg-blue-100", text: "text-blue-800", label: "Confirmado", icon: CheckCircle },
            entregado: { bg: "bg-green-100", text: "text-green-800", label: "Entregado", icon: Check }
        };
        const badge = convertidoAVenta ? badges.entregado : (badges[estado] || badges.pendiente);
        const Icon = badge.icon;
        return (
            <span className={`${badge.bg} ${badge.text} px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1`}>
                <Icon size={14} /> {badge.label}
            </span>
        );
    };

    if (loadingCotizaciones || loadingProductos || loadingInsumos) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-primary-50 via-secondary-50 to-white p-2 sm:p-4 md:p-8">
            <div className="max-w-7xl mx-auto">
                <div className="bg-white rounded-2xl shadow-lg border border-primary-400 mb-8 overflow-visible">
                    <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-4 py-4 sm:px-6 sm:py-6">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 sm:gap-4">
                                <div>
                                    <h1 className="text-xl sm:text-3xl font-bold text-white">
                                        {modoEdicion ? "Editar Cotización" : "Nueva Cotización"}
                                    </h1>
                                    <p className="text-white text-opacity-90 text-xs sm:text-base">
                                        Gestioná tus cotizaciones
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowInfoModal(true)}
                                className="bg-white bg-opacity-20 hover:bg-opacity-30 p-3 rounded-xl transition-all duration-200 group"
                                title="Cómo usar Cotizaciones"
                            >
                                <Info className="h-6 w-6 text-white group-hover:scale-110 transition-transform" />
                            </button>
                        </div>
                    </div>

                    <div className="p-6 space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Nombre del Cliente *
                                </label>
                                <input
                                    type="text"
                                    value={clienteNombre}
                                    onChange={(e) => setClienteNombre(e.target.value)}
                                    className="w-full px-4 py-2.5 border-2 border-primary-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                    placeholder="Nombre completo del cliente"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Fecha de Entrega *
                                </label>
                                <div className="relative">
                                    <input
                                        type="date"
                                        value={fechaEntrega}
                                        onChange={(e) => setFechaEntrega(e.target.value)}
                                        className="w-full px-4 py-2.5 border-2 border-primary-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                    />
                                    <button
                                        type="button"
                                        onClick={setFechaHoy}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-primary-500 text-white px-3 py-1 rounded-lg hover:bg-primary-600 transition-colors text-sm font-medium"
                                    >
                                        Hoy
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                    <DollarSign size={16} className="text-primary-500" />
                                    Método de Pago
                                </label>
                                <FancyDropdown
                                    showLabel={false}
                                    value={metodoPago}
                                    onChange={setMetodoPago}
                                    options={[
                                        { value: "efectivo", label: "Efectivo" },
                                        { value: "transferencia", label: "Transferencia" },
                                        { value: "tarjeta_debito", label: "Tarjeta de Débito" },
                                        { value: "tarjeta_credito", label: "Tarjeta de Crédito" },
                                        { value: "mercadopago", label: "Mercado Pago" },
                                        { value: "otro", label: "Otro" }
                                    ]}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Número de Teléfono *
                                </label>
                                <input
                                    type="tel"
                                    value={numeroTelefono}
                                    onChange={(e) => setNumeroTelefono(e.target.value)}
                                    className="w-full px-4 py-2.5 border-2 border-primary-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                    placeholder="Ej: +54 9 11 1234-5678"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Notas adicionales
                            </label>
                            <textarea
                                value={notas}
                                onChange={(e) => setNotas(e.target.value)}
                                rows={2}
                                className="w-full px-4 py-2.5 border-2 border-primary-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                                placeholder="Detalles especiales..."
                            />
                        </div>

                        {/* LÍNEA DIVISORA */}
                        <div className="h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent my-8"></div>

                        {/* PRODUCTOS EN LAYOUT DE DOS COLUMNAS - ALINEADO CON FORMULARIO */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* COLUMNA IZQUIERDA: Productos del Catálogo */}
                            <div>
                                <div className="flex items-center justify-between mb-4">
                                    <h4 className="font-bold text-lg text-primary-700 tracking-wide">
                                        Productos del Catálogo
                                    </h4>
                                    <button
                                        onClick={() => {
                                            setProductoEditando(null);
                                            setShowSelectorProductos(true);
                                        }}
                                        className="bg-primary-500 text-white px-4 py-2 rounded-lg hover:bg-primary-600 transition-colors flex items-center gap-2 font-medium text-sm"
                                    >
                                        <Plus size={16} /> Agregar
                                    </button>
                                </div>

                                {productosCatalogo.length > 0 ? (
                                    <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
                                        {productosCatalogo.map((producto, index) => (
                                            <div key={index} className="bg-white shadow-sm rounded-lg border border-primary-200 p-3 flex items-center justify-between mb-2">
                                                <div className="flex-1 min-w-0 flex flex-col justify-center">
                                                    <div className="flex flex-col items-center w-full">
                                                        <p className="font-bold text-lg text-primary-700 mb-2 truncate text-center w-full">{producto.nombre}</p>
                                                        <p className="text-xs text-gray-600 mb-2 w-full text-center" style={{ minHeight: '1.25em' }}>
                                                            {producto.descripcion ? producto.descripcion : ''}
                                                        </p>
                                                    </div>
                                                    <div className="flex flex-col sm:flex-row w-full gap-2 sm:gap-3 mt-2 items-center justify-center">
                                                        <div className="w-full sm:flex-1 bg-gray-50 rounded-xl p-2 flex flex-col items-center">
                                                            <span className="text-xs text-gray-500 mb-1">Unitario</span>
                                                            <span className="text-sm sm:text-lg font-bold text-primary-700 flex items-center gap-1">
                                                                <DollarSign size={14} className="text-primary-500 sm:w-4 sm:h-4" />
                                                                {producto.precioUnitario != null ? Math.round(producto.precioUnitario).toLocaleString('es-AR') : '0'}
                                                            </span>
                                                        </div>
                                                        <div className="w-full sm:flex-1 bg-gray-50 rounded-xl p-2 flex flex-col items-center">
                                                            <span className="text-xs text-gray-500 mb-1">Cantidad</span>
                                                            <span className="text-sm sm:text-lg font-bold text-primary-700">{producto.cantidad}</span>
                                                        </div>
                                                        <div className="w-full sm:flex-1 bg-primary-50 rounded-xl p-2 flex flex-col items-center">
                                                            <span className="text-xs text-primary-600 mb-1">Subtotal</span>
                                                            <span className="text-lg sm:text-xl font-bold text-primary-600">${producto.subtotal != null ? Math.round(producto.subtotal).toLocaleString('es-AR') : '0'}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex flex-col gap-2 ml-4 justify-center items-center">
                                                    <button
                                                        onClick={() => handleEditarProductoCatalogo(index)}
                                                        className="bg-blue-100 hover:bg-blue-200 text-blue-600 rounded-full p-2 transition-colors"
                                                        title="Editar"
                                                    >
                                                        <Edit3 size={22} />
                                                    </button>
                                                    <button
                                                        onClick={() => eliminarProductoCatalogo(index)}
                                                        className="bg-red-100 hover:bg-red-200 text-red-600 rounded-full p-2 transition-colors"
                                                        title="Eliminar"
                                                    >
                                                        <Trash2 size={22} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="p-6 bg-primary-50 rounded-lg border-2 border-primary-200 text-center">
                                        <ShoppingCart className="h-12 w-12 text-gray-300 mx-auto mb-2" />
                                        <p className="text-gray-500 text-sm">Sin productos</p>
                                    </div>
                                )}
                            </div>

                            {/* COLUMNA DERECHA: Productos Personalizados */}
                            <div>
                                <div className="flex items-center justify-between mb-4">
                                    <h4 className="font-bold text-lg text-primary-700 tracking-wide">
                                        Productos Personalizados
                                    </h4>
                                    <button
                                        onClick={() => {
                                            setProductoPersonalizadoEditando(null);
                                            setShowProductoPersonalizado(true);
                                        }}
                                        className="bg-primary-500 text-white px-4 py-2 rounded-lg hover:bg-primary-600 transition-colors flex items-center gap-2 font-medium text-sm"
                                    >
                                        <Plus size={16} /> Agregar
                                    </button>
                                </div>

                                {productosPersonalizados.length > 0 ? (
                                    <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
                                        {productosPersonalizados.map((producto, index) => (
                                            <div
                                                key={index}
                                                className="bg-white shadow-sm rounded-lg border border-primary-200 p-3 flex items-center justify-between mb-2"
                                            >
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex flex-col items-center w-full">
                                                        <p className="font-bold text-lg text-primary-700 mb-2 truncate text-center w-full">{producto.nombre}</p>
                                                        <p className="text-xs text-gray-600 mb-2 w-full text-center" style={{ minHeight: '1.25em' }}>
                                                            {producto.descripcion ? producto.descripcion : ''}
                                                        </p>
                                                        <div className="flex flex-col sm:flex-row w-full gap-2 sm:gap-3 mt-2 items-center justify-center">
                                                            <div className="w-full sm:flex-1 bg-gray-50 rounded-xl p-2 flex flex-col items-center">
                                                                <span className="text-xs text-gray-500 mb-1">Unitario</span>
                                                                <span className="text-sm sm:text-lg font-bold text-primary-700 flex items-center gap-1">
                                                                    <DollarSign size={14} className="text-primary-500 sm:w-4 sm:h-4" />
                                                                    {producto.precio != null ? Math.round(producto.precio).toLocaleString('es-AR') : '0'}
                                                                </span>
                                                            </div>
                                                            <div className="w-full sm:flex-1 bg-gray-50 rounded-xl p-2 flex flex-col items-center">
                                                                <span className="text-xs text-gray-500 mb-1">Cantidad</span>
                                                                <span className="text-sm sm:text-lg font-bold text-primary-700">{producto.cantidad}</span>
                                                            </div>
                                                            <div className="w-full sm:flex-1 bg-primary-50 rounded-xl p-2 flex flex-col items-center">
                                                                <span className="text-xs text-primary-600 mb-1">Subtotal</span>
                                                                <span className="text-lg sm:text-xl font-bold text-primary-600">${Math.round((producto.precio || 0) * producto.cantidad).toLocaleString('es-AR')}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex flex-col gap-2 ml-4">
                                                    <div className="flex flex-col gap-2 justify-center items-center h-full">
                                                        <button
                                                            onClick={() => handleEditarProductoPersonalizado(index)}
                                                            className="bg-blue-100 hover:bg-blue-200 text-blue-600 rounded-full p-2 transition-colors"
                                                            title="Editar"
                                                        >
                                                            <Edit3 size={22} />
                                                        </button>
                                                        <button
                                                            onClick={() => eliminarProductoPersonalizado(index)}
                                                            className="bg-red-100 hover:bg-red-200 text-red-600 rounded-full p-2 transition-colors"
                                                            title="Eliminar"
                                                        >
                                                            <Trash2 size={22} />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="p-6 bg-primary-50 rounded-lg border-2 border-primary-200 text-center">
                                        <ShoppingCart className="h-12 w-12 text-gray-300 mx-auto mb-2" />
                                        <p className="text-gray-500 text-sm">Sin productos</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="border-t-2 border-primary-100 pt-6">
                            <div className="flex items-center justify-between mb-6">
                                <span className="text-xl sm:text-2xl font-bold text-gray-900">Total:</span>
                                <span className="text-2xl sm:text-3xl font-bold text-primary-600">${Math.round(calcularTotal()).toLocaleString('es-AR')}</span>
                            </div>

                            <div className="flex gap-3">
                                {modoEdicion && (
                                    <button
                                        onClick={limpiarFormulario}
                                        className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                                    >
                                        Cancelar
                                    </button>
                                )}
                                <button
                                    onClick={handleGuardarCotizacion}
                                    className="flex-1 bg-gradient-to-r from-primary-500 to-secondary-600 text-white py-3 rounded-lg hover:from-primary-600 hover:to-secondary-700 transition-all font-medium flex items-center justify-center gap-2"
                                >
                                    <Save size={18} />
                                    {modoEdicion ? "Actualizar Cotización" : "Guardar Cotización"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {cotizaciones.length > 0 && (
                    <div className="bg-white rounded-2xl shadow-lg border border-primary-400 mb-8 overflow-visible">
                        <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-6 py-4">
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <div className="bg-white bg-opacity-20 p-2 rounded-lg">
                                        <Search className="h-5 w-5 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-white">Buscar y Filtrar</h3>
                                        <p className="text-gray-100 text-sm">Encuentra cotizaciones específicas</p>
                                    </div>
                                </div>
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

                        <div className="p-3 sm:p-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="relative">
                                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                                    <input
                                        type="text"
                                        placeholder="Buscar por cliente, productos, notas..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        onFocus={() => setShowSearchSuggestions(true)}
                                        onBlur={() => setTimeout(() => setShowSearchSuggestions(false), 200)}
                                        className="w-full pl-12 pr-10 py-3 border-2 border-primary-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                    />
                                    {searchTerm && (
                                        <button
                                            onClick={() => setSearchTerm("")}
                                            className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        >
                                            <X size={20} />
                                        </button>
                                    )}

                                    {/* Sugerencias de bÃºsqueda */}
                                    {showSearchSuggestions && searchTerm && cotizacionesFiltradas.length > 0 && (
                                        <div className="absolute z-50 w-full mt-2 bg-white border-2 border-primary-200 rounded-xl shadow-lg max-h-64 overflow-y-auto">
                                            {cotizacionesFiltradas.slice(0, 8).map(cotizacion => (
                                                <div
                                                    key={cotizacion.id}
                                                    onClick={() => {
                                                        scrollToCotizacion(cotizacion.id);
                                                        setShowSearchSuggestions(false);
                                                    }}
                                                    className="p-3 hover:bg-primary-50 cursor-pointer border-b border-primary-100 last:border-b-0"
                                                >
                                                    <div className="font-semibold text-gray-900 truncate max-w-[250px]">{cotizacion.cliente.nombre}</div>
                                                    <div className="text-sm text-gray-500">
                                                        {new Date(cotizacion.fechaEntrega).toLocaleDateString()} - ${Math.round(cotizacion.total).toLocaleString('es-AR')}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <FancyDropdown
                                    showLabel={false}
                                    compact
                                    value={estadoFiltro}
                                    onChange={setEstadoFiltro}
                                    options={[
                                        { value: "", label: "Todos los estados" },
                                        { value: "pendiente", label: "Pendiente" },
                                        { value: "confirmado", label: "Confirmado" },
                                        { value: "entregado", label: "Entregado" }
                                    ]}
                                    placeholder="Todos los estados"
                                />
                            </div>

                            {/* Panel de resultados */}
                            {(searchTerm || estadoFiltro) && (
                                <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-primary-200 flex items-center justify-between">
                                    <div className="text-sm text-gray-700">
                                        <span className="font-semibold">{cotizacionesFiltradas.length}</span> cotización(es) encontrada(s)
                                        {searchTerm && <span className="ml-2">con término "{searchTerm}"</span>}
                                        {estadoFiltro && <span className="ml-2">con estado "{estadoFiltro}"</span>}
                                    </div>
                                    <button
                                        onClick={() => {
                                            setSearchTerm("");
                                            setEstadoFiltro("");
                                        }}
                                        className="flex items-center gap-2 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-sm font-medium"
                                    >
                                        <X size={16} />
                                        Limpiar filtros
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {cotizacionesFiltradas.length > 0 ? (
                    <>
                        {/* Título y paginación mejorados */}
                        <div className="mb-6 sm:mb-8 text-center">
                            <h2 className="text-2xl sm:text-4xl font-extrabold text-primary-700 mb-2 tracking-tight">Cotizaciones</h2>
                            <div className="flex flex-col items-center gap-2">
                                <span className="text-xs sm:text-lg font-semibold text-gray-700 bg-primary-50 px-3 sm:px-4 py-2 rounded-xl shadow-sm">
                                    <span className="hidden sm:inline">Mostrando </span><span className="text-primary-600">{cotizacionesPaginadas.length}</span> de <span className="text-primary-600">{cotizacionesFiltradas.length}</span><span className="hidden sm:inline"> cotizaciones</span>, pág <span className="text-primary-600">{paginaActual}</span>/<span className="text-primary-600">{totalPaginas}</span>
                                </span>
                                {totalPaginas > 1 && (
                                    <div className="flex gap-2 mt-1">
                                        <button
                                            className="px-4 py-2 rounded-lg bg-primary-500 text-white font-bold shadow hover:bg-primary-600 transition disabled:opacity-50"
                                            onClick={() => setPaginaActual(p => Math.max(1, p - 1))}
                                            disabled={paginaActual === 1}
                                        >Anterior</button>
                                        <span className="px-3 py-2 text-primary-700 font-bold">{paginaActual} / {totalPaginas}</span>
                                        <button
                                            className="px-4 py-2 rounded-lg bg-primary-500 text-white font-bold shadow hover:bg-primary-600 transition disabled:opacity-50"
                                            onClick={() => setPaginaActual(p => Math.min(totalPaginas, p + 1))}
                                            disabled={paginaActual === totalPaginas}
                                        >Siguiente</button>
                                    </div>
                                )}
                            </div>
                        </div>
                        {vistaActual === 'table' ? (
                            <VistaTablaCotizaciones
                                cotizaciones={cotizacionesPaginadas}
                                productos={productos}
                                onAbrirCotizacion={abrirCotizacion}
                                onEditar={handleEditarCotizacion}
                                onEliminar={handleEliminarCotizacion}
                                onDuplicar={handleDuplicarCotizacion}
                                onConvertir={convertirCotizacionEnVenta}
                                onRevertir={revertirConversionVenta}
                                onCambiarEstado={handleCambiarEstado}
                                showConfirm={showConfirm}
                                cotizacionRefs={cotizacionRefs}
                                cotizacionResaltada={cotizacionResaltada}
                            />
                        ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {cotizacionesPaginadas.map(cotizacion => {
                                const esResaltado = cotizacionResaltada === cotizacion.id;
                                return (
                                    <div
                                        key={cotizacion.id}
                                        ref={el => cotizacionRefs.current[cotizacion.id] = el}
                                        className={`bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-lg border overflow-visible transition-all duration-500 hover:shadow-2xl ${esResaltado
                                            ? 'border-yellow-400 border-4 shadow-2xl ring-4 ring-yellow-200 bg-yellow-50'
                                            : 'border-primary-400'
                                            }`}
                                    >
                                        {/* Header más limpio con precio integrado */}
                                        <div className="bg-gradient-to-r from-primary-500 to-secondary-600 p-3 sm:p-5 rounded-t-2xl">
                                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 gap-2">
                                                <div className="flex items-center gap-2">
                                                    <div className="bg-white bg-opacity-20 p-1.5 sm:p-2 rounded-lg">
                                                        <User className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                                                    </div>
                                                    <h3 className="text-lg sm:text-2xl font-bold text-white truncate max-w-[180px] sm:max-w-[280px]">{cotizacion.cliente.nombre}</h3>
                                                </div>
                                                <div className="text-left sm:text-right flex flex-col sm:items-end justify-end">
                                                    <p className="text-2xl sm:text-3xl font-black text-white drop-shadow-lg">${cotizacion.total != null ? Math.round(cotizacion.total).toLocaleString('es-AR') : '0'}</p>
                                                    <p className="text-white text-opacity-80 text-xs font-medium mt-0.5">
                                                        {(cotizacion.productosCatalogo?.length || 0) + (cotizacion.productosPersonalizados?.length || 0)} productos
                                                        {cotizacion.productosPersonalizados?.length > 0 && (
                                                            <span className="block mt-1 text-secondary-200 text-xs font-semibold">
                                                                {cotizacion.productosPersonalizados.length} producto{cotizacion.productosPersonalizados.length > 1 ? 's' : ''} personalizado{cotizacion.productosPersonalizados.length > 1 ? 's' : ''}
                                                            </span>
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap gap-1.5 sm:gap-2 mt-2">
                                                {getEstadoBadge(cotizacion.estado, cotizacion.convertidoAVenta)}
                                                <span className="bg-emerald-100 text-emerald-800 px-2 sm:px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 shadow-md">
                                                    <DollarSign size={12} />
                                                    {cotizacion.metodoPago?.replace(/_/g, ' ')}
                                                </span>
                                                {cotizacion.convertidoAVenta && (
                                                    <span className="bg-green-500 bg-opacity-90 text-white px-2 py-1 rounded-full text-xs font-semibold flex items-center gap-1 shadow-md">
                                                        <CheckCircle size={12} />
                                                        Convertido a Venta
                                                    </span>
                                                )}
                                                {cotizacion.productosCatalogo?.some(p => !productos.some(prod => prod.id === p.productoId)) && (
                                                    <span className="bg-red-500 bg-opacity-90 text-white px-2 py-1 rounded-full text-xs font-semibold flex items-center gap-1 shadow-md">
                                                        <AlertCircle size={12} />
                                                        Producto eliminado
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Body con información */}
                                        <div className="p-6">
                                            {/* Info cards CON BORDE COMPLETO */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 mb-4">
                                                <div className="bg-primary-50 border-2 border-primary-500 rounded-xl p-2 sm:p-3 flex items-center gap-2 sm:gap-3 hover:shadow-md transition-shadow">
                                                    <div className="bg-primary-500 p-2 sm:p-2.5 rounded-lg shadow-sm">
                                                        <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-xs text-primary-600 font-semibold uppercase tracking-wide">Entrega</p>
                                                        <p className="text-xs sm:text-sm font-bold text-primary-900 truncate">{cotizacion.fechaEntrega}</p>
                                                    </div>
                                                </div>

                                                {cotizacion.numeroTelefono && (
                                                    <div className="bg-secondary-50 border-2 border-secondary-500 rounded-xl p-2 sm:p-3 flex items-center gap-2 sm:gap-3 hover:shadow-md transition-shadow">
                                                        <div className="bg-secondary-500 p-2 sm:p-2.5 rounded-lg shadow-sm">
                                                            <Phone className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-xs text-secondary-600 font-semibold uppercase tracking-wide">Teléfono</p>
                                                            <p className="text-xs sm:text-sm font-bold text-secondary-900 truncate">{cotizacion.numeroTelefono}</p>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Productos SIN ICONOS */}
                                            <details className="mb-4 group">
                                                <summary className="cursor-pointer bg-gradient-to-r from-primary-50 to-secondary-50 p-3 rounded-lg font-semibold text-gray-800 hover:from-primary-100 hover:to-secondary-100 transition-all flex items-center justify-between">
                                                    <span>
                                                        Ver productos ({(cotizacion.productosCatalogo?.length || 0) + (cotizacion.productosPersonalizados?.length || 0)})
                                                    </span>
                                                    <ChevronDown className="group-open:rotate-180 transition-transform text-primary-600" size={18} />
                                                </summary>
                                                <div className="mt-3 space-y-2 pl-2">
                                                    {cotizacion.productosCatalogo?.map((p, i) => {
                                                        const productoExiste = productos.some(prod => prod.id === p.productoId);
                                                        return (
                                                            <div key={i} className={`flex justify-between items-center text-sm p-3 rounded-lg border-l-4 ${productoExiste
                                                                ? 'bg-gray-50 border-primary-500'
                                                                : 'bg-red-50 border-red-500'
                                                                }`} style={productoExiste ? { backgroundColor: '#f9fafb', borderLeftColor: 'var(--color-primary, #22c55e)' } : {}}>
                                                                <div className="flex items-center gap-2">
                                                                    <span className="font-medium text-primary-700">{p.nombre} <span className="text-gray-500">x{p.cantidad}</span></span>
                                                                    {!productoExiste && (
                                                                        <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                                                                            <AlertCircle size={10} />
                                                                            Eliminado
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <span className="font-bold text-primary-700">${p.subtotal != null ? Math.round(p.subtotal).toLocaleString('es-AR') : '0'}</span>
                                                            </div>
                                                        );
                                                    })}
                                                    {cotizacion.productosPersonalizados?.map((p, i) => (
                                                        <div key={i} className="flex justify-between items-center text-sm p-3 bg-gray-50 rounded-lg border-l-4 border-primary-500">
                                                            <div>
                                                                <div className="flex items-center gap-2">
                                                                    <span className="font-bold">{p.nombre}</span>
                                                                    <span className="text-gray-500">x{p.cantidad}</span>
                                                                </div>
                                                                {p.descripcion && <p className="text-xs text-gray-600 mt-1">{p.descripcion}</p>}
                                                            </div>
                                                            <span className="font-bold text-primary-700">${Math.round((p.precio || 0) * p.cantidad).toLocaleString('es-AR')}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </details>

                                            {/* Botones de acción */}
                                            <div className="flex flex-wrap gap-2">
                                                {/* Selector de Estado */}
                                                <select
                                                    value={cotizacion.convertidoAVenta ? "confirmado" : cotizacion.estado}
                                                    onChange={(e) => handleCambiarEstado(cotizacion.id, e.target.value)}
                                                    className="px-2 sm:px-3 py-2 border-2 border-primary-200 rounded-lg text-xs sm:text-sm focus:ring-2 focus:ring-primary-500 font-medium bg-white hover:border-primary-400 transition-colors flex-1 sm:flex-none"
                                                    disabled={cotizacion.convertidoAVenta}
                                                >
                                                    <option value="pendiente">Pendiente</option>
                                                    <option value="confirmado">Confirmado</option>
                                                    <option value="entregado">Entregado</option>
                                                </select>

                                                {/* Botón Convertir/Revertir Venta */}
                                                <button
                                                    onClick={() => {
                                                        if (cotizacion.convertidoAVenta) {
                                                            showConfirm(
                                                                'Revertir conversión',
                                                                '¿Seguro que quieres revertir la conversión a venta? Esto eliminará la venta y volverá la cotización a estado pendiente.',
                                                                () => revertirConversionVenta(cotizacion),
                                                                'danger'
                                                            );
                                                        } else {
                                                            showConfirm(
                                                                "Convertir a Venta",
                                                                `¿Convertir la cotización de ${cotizacion.cliente.nombre} en una venta?\n\nEsto registrará la venta en el sistema y marcará la cotización como entregada.`,
                                                                () => convertirCotizacionEnVenta(cotizacion),
                                                                "success"
                                                            );
                                                        }
                                                    }}
                                                    className={`px-2 sm:px-4 py-2 rounded-lg transition-all flex items-center gap-1 sm:gap-2 font-medium text-xs sm:text-sm shadow-md hover:shadow-lg flex-1 sm:flex-none justify-center ${cotizacion.convertidoAVenta
                                                        ? 'bg-red-500 text-white hover:bg-red-600'
                                                        : 'bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:from-green-600 hover:to-emerald-700'
                                                        }`}
                                                >
                                                    {cotizacion.convertidoAVenta ? (
                                                        <>
                                                            <X size={14} className="sm:w-4 sm:h-4" /> <span className="hidden sm:inline">Revertir</span><span className="sm:hidden">Rev.</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <TrendingUp size={14} className="sm:w-4 sm:h-4" /> <span className="hidden sm:inline">Convertir a Venta</span><span className="sm:hidden">Venta</span>
                                                        </>
                                                    )}
                                                </button>

                                                {/* Menú desplegable */}
                                                <div className="relative">
                                                    <button
                                                        onClick={() => {
                                                            const nuevoEstado = { ...menuAbierto };
                                                            nuevoEstado[cotizacion.id] = !nuevoEstado[cotizacion.id];
                                                            setMenuAbierto(nuevoEstado);

                                                            // Detectar dirección del menú después de abrir
                                                            if (!menuAbierto[cotizacion.id]) {
                                                                setTimeout(() => {
                                                                    const button = document.querySelector(`[data-menu-btn="${cotizacion.id}"]`);
                                                                    if (button) {
                                                                        const rect = button.getBoundingClientRect();
                                                                        const espacioAbajo = window.innerHeight - rect.bottom;
                                                                        const nuevaDir = { ...menuDirection };
                                                                        nuevaDir[cotizacion.id] = espacioAbajo < 250 ? 'up' : 'down';
                                                                        setMenuDirection(nuevaDir);
                                                                    }
                                                                }, 0);
                                                            }
                                                        }}
                                                        data-menu-btn={cotizacion.id}
                                                        className="px-2 sm:px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors flex items-center gap-1 sm:gap-2 font-medium text-xs sm:text-sm border-2 border-primary-200 shadow-sm hover:shadow-md"
                                                    >
                                                        <MoreVertical size={14} className="sm:w-4 sm:h-4" />
                                                        <span className="hidden sm:inline">Acciones</span>
                                                    </button>

                                                    {menuAbierto[cotizacion.id] && (
                                                        <>
                                                            {/* Overlay para cerrar al hacer clic fuera */}
                                                            <div
                                                                className="fixed inset-0 z-[100] bg-black bg-opacity-10"
                                                                onClick={() => setMenuAbierto({ ...menuAbierto, [cotizacion.id]: false })}
                                                            />

                                                            {/* Menú */}
                                                            <div className={`absolute right-0 w-56 bg-white rounded-xl shadow-2xl border-2 border-primary-200 py-2 z-[110] ${menuDirection[cotizacion.id] === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                                                                }`}>
                                                                <button
                                                                    onClick={() => {
                                                                        abrirCotizacion(cotizacion);
                                                                        setMenuAbierto({ ...menuAbierto, [cotizacion.id]: false });
                                                                    }}
                                                                    className="w-full px-4 py-3 text-left hover:bg-blue-50 transition-colors flex items-center gap-3 text-blue-600 font-medium"
                                                                >
                                                                    <Download size={18} /> Cotización PDF
                                                                </button>
                                                                <div className="h-px bg-gray-200 my-1"></div>
                                                                <button
                                                                    onClick={() => {
                                                                        handleEditarCotizacion(cotizacion);
                                                                        setMenuAbierto({ ...menuAbierto, [cotizacion.id]: false });
                                                                    }}
                                                                    className={`w-full px-4 py-3 text-left hover:bg-yellow-50 transition-colors flex items-center gap-3 text-yellow-600 font-medium ${esResaltado ? 'bg-yellow-50 font-bold' : ''
                                                                        }`}
                                                                >
                                                                    <Edit3 size={18} /> Editar
                                                                </button>
                                                                <button
                                                                    onClick={() => {
                                                                        handleDuplicarCotizacion(cotizacion);
                                                                        setMenuAbierto({ ...menuAbierto, [cotizacion.id]: false });
                                                                    }}
                                                                    className="w-full px-4 py-3 text-left hover:bg-purple-50 transition-colors flex items-center gap-3 text-purple-600 font-medium"
                                                                >
                                                                    <Copy size={18} /> Duplicar
                                                                </button>
                                                                <div className="h-px bg-gray-200 my-1"></div>
                                                                <button
                                                                    onClick={() => {
                                                                        handleEliminarCotizacion(cotizacion.id);
                                                                        setMenuAbierto({ ...menuAbierto, [cotizacion.id]: false });
                                                                    }}
                                                                    className="w-full px-4 py-3 text-left hover:bg-red-50 transition-colors flex items-center gap-3 text-red-600 font-medium"
                                                                >
                                                                    <Trash2 size={18} /> Eliminar
                                                                </button>
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        )}
                    </>
                ) : (
                    <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                        <ShoppingCart className="h-20 w-20 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-2xl font-bold text-gray-900 mb-2">No hay cotizaciones</h3>
                        <p className="text-gray-600">Creá tu primera cotización usando el formulario de arriba</p>
                    </div>
                )}
            </div>

            <SelectorProductos
                isOpen={showSelectorProductos}
                onClose={() => {
                    setShowSelectorProductos(false);
                    setProductoEditando(null);
                }}
                productos={productos}
                onSeleccionar={handleAgregarProductoCatalogo}
                productoEditar={productoEditando}
                onEditar={handleActualizarCantidad}
            />

            <ModalProductoPersonalizado
                isOpen={showProductoPersonalizado}
                onClose={() => {
                    setShowProductoPersonalizado(false);
                    setProductoPersonalizadoEditando(null);
                }}
                insumos={insumos}
                onAgregar={handleAgregarProductoPersonalizado}
                productoEditar={productoPersonalizadoEditando !== null ? productosPersonalizados[productoPersonalizadoEditando] : null}
                indexEditar={productoPersonalizadoEditando}
                onShowAlert={showAlert}
            />

            <ModalCotizacionPro
                isOpen={showCotizacionModal}
                onClose={() => setShowCotizacionModal(false)}
                cotizacion={cotizacionParaModal}
                currentBusiness={currentBusiness}
                userData={userData}
                setCotizacionParaQR={setCotizacionParaQR}
                setShowModalQR={setShowModalQR}
                onDescuentoAplicado={handleDescuentoAplicado}
            />

            <ConfirmModal
                isOpen={confirmModal.isOpen}
                onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
                onConfirm={confirmModal.onConfirm}
                title={confirmModal.title}
                message={confirmModal.message}
                type={confirmModal.type}
            />

            <AlertModal
                isOpen={alertModal.isOpen}
                onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
                title={alertModal.title}
                message={alertModal.message}
                type={alertModal.type}
            />

            <ModalQRCompartir
                isOpen={showModalQR}
                onClose={() => {
                    setShowModalQR(false);
                    setCotizacionParaQR(null);
                }}
                cotizacion={cotizacionParaQR}
                currentBusiness={currentBusiness}
                userData={userData}
            />

            {/* Modal de información/ayuda - 100% responsive, igual a Productos.jsx */}
            <InfoModalCotizaciones isOpen={showInfoModal} onClose={() => { setShowInfoModal(false); document.body.style.overflow = ''; }} />

            <style>{`
                @keyframes scale-in {
                    from {
                        opacity: 0;
                        transform: scale(0.9);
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
        </div>
    );
}