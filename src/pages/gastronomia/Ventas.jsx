// Ventas.jsx - Completo con fecha sin hora y botón "Hoy"

import React, { useState, useEffect, useRef } from "react";
import { DollarSign, Plus, Trash2, ShoppingCart, AlertCircle, CheckCircle, AlertTriangle, Calculator, Receipt, User, CreditCard, Package, Percent, FileText, Clock, Calendar, Info, Lightbulb } from "lucide-react";
import { ChevronDown, Check } from "lucide-react";
import { useBusiness } from "../../contexts/BusinessContext";
import { useInsumos } from "../../hooks/useBusinessData";
import { registrarHito } from "../../utils/medicion";
import { collection, addDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import InfoModalVentas from '../../components/infoModals/InfoModalVentas';
import { construirItemsConSnapshot, calcularTotalesVenta } from '../../utils/ventasCalculos';

const normalizeText = (text) =>
    text.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const formatCurrency = (value) =>
    (parseFloat(value) || 0).toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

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
                className={`w-full flex items-center justify-between border-2 outline-none transition-all text-left ${compact ? "px-3 py-3 rounded-lg text-sm" : "px-3 py-3 rounded-lg text-sm"} ${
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
                                    className={`w-full px-3 py-2.5 text-sm text-left flex items-center justify-between transition-colors ${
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

// ✅ FIX: Usa fecha local del dispositivo, no UTC
const getLocalDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

// Componente de Modal de Confirmación Personalizado
function ConfirmModal({ isOpen, onClose, onConfirm, title, message, type = "warning" }) {
    if (!isOpen) return null;

    const handleConfirm = async () => {
        onClose(); // Cerrar modal primero
        if (onConfirm) {
            await onConfirm(); // Luego ejecutar la acción
        }
    };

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
                    <button
                        onClick={onClose}
                        className="flex-1 bg-gray-200 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={handleConfirm}
                        className={`flex-1 px-4 py-3 rounded-lg transition-colors font-medium text-white ${type === 'danger'
                            ? 'bg-red-500 hover:bg-red-600'
                            : 'bg-primary-500 hover:bg-primary-600'
                            }`}
                    >
                        Confirmar
                    </button>
                </div>
            </div>
        </div>
    );
}

// Componente de Modal de Alerta Personalizado
function AlertModal({ isOpen, onClose, title, message, type = "error" }) {
    if (!isOpen) return null;

    const icons = {
        error: <AlertCircle className="h-12 w-12 text-red-500" />,
        success: <CheckCircle className="h-12 w-12 text-green-500" />,
        warning: <AlertTriangle className="h-12 w-12 text-yellow-500" />,
        info: <AlertCircle className="h-12 w-12 text-blue-500" />
    };

    const colors = {
        error: "bg-red-50 border-red-200",
        success: "bg-green-50 border-green-200",
        warning: "bg-yellow-50 border-yellow-200",
        info: "bg-blue-50 border-blue-200"
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-scale-in">
                <div className={`p-6 ${colors[type]} border-b`}>
                    <div className="flex flex-col items-center text-center">
                        {icons[type]}
                        <h3 className="text-xl font-bold text-gray-800 mt-4">{title}</h3>
                    </div>
                </div>

                <div className="p-6">
                    <p className="text-gray-600 text-center whitespace-pre-line">{message}</p>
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

// Hook para productos
const useProductos = () => {
    const { currentBusiness, getCollectionPath } = useBusiness();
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

export default function Ventas() {
    const { currentBusiness, user, getCollectionPath } = useBusiness();
    const { data: productos, loading: loadingProductos } = useProductos();
    const { data: insumos, loading: loadingInsumos } = useInsumos();

    // Estados para el formulario de nueva venta
    const [itemsVenta, setItemsVenta] = useState([{ producto: "", cantidad: "", precio: 0 }]);
    const [clienteNombre, setClienteNombre] = useState(""); // nombre del cliente
    const [metodoPago, setMetodoPago] = useState(""); // opcional
    const [descuento, setDescuento] = useState(0); // opcional
    const [tipoDescuento, setTipoDescuento] = useState("porcentaje"); // "porcentaje" o "monto"
    const [notas, setNotas] = useState("");

    // ✅ FIX: Usa getLocalDateString() en lugar de new Date().toISOString().split('T')[0]
    const [fechaVenta, setFechaVenta] = useState(getLocalDateString());

    // Estados para sugerencias de productos
    const [showSugerencias, setShowSugerencias] = useState({});
    const [registrandoVenta, setRegistrandoVenta] = useState(false);

    // Estados para modales personalizados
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

    const metodosPago = [
        { value: "efectivo", label: "Efectivo" },
        { value: "tarjeta", label: "Tarjeta" },
        { value: "transferencia", label: "Transferencia" },
        { value: "mercadopago", label: "MercadoPago" }
    ];

    // Cerrar sugerencias de producto al tocar fuera (si no, quedan flotando tapando otros campos)
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (!e.target.closest('.producto-search-container')) {
                setShowSugerencias({});
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Funciones helper para modales
    const showConfirm = (title, message, onConfirm, type = "warning") => {
        setConfirmModal({ isOpen: true, title, message, onConfirm, type });
    };

    const showAlert = (title, message, type = "error") => {
        setAlertModal({ isOpen: true, title, message, type });
    };

    // ✅ FIX: Usa getLocalDateString() en lugar de new Date().toISOString().split('T')[0]
    const limpiarFormulario = () => {
        setItemsVenta([{ producto: "", cantidad: "", precio: 0 }]);
        setClienteNombre("");
        setDescuento(0);
        setTipoDescuento("porcentaje");
        setNotas("");
        setMetodoPago("efectivo");
        setFechaVenta(getLocalDateString());
        setShowSugerencias({});
    };

    // Agregar item a la venta
    const agregarItemVenta = () => {
        setItemsVenta([...itemsVenta, { producto: "", cantidad: "", precio: 0 }]);
    };

    // Eliminar item de la venta
    const eliminarItemVenta = (index) => {
        if (itemsVenta.length > 1) {
            const nuevosItems = itemsVenta.filter((_, i) => i !== index);
            setItemsVenta(nuevosItems);
        }
    };

    // Actualizar item de venta
    const actualizarItemVenta = (index, campo, valor) => {
        const nuevosItems = [...itemsVenta];

        // Si es cantidad, asegurar que sea número entero
        if (campo === "cantidad") {
            const cantidad = parseInt(valor) || 0;
            nuevosItems[index] = { ...nuevosItems[index], [campo]: cantidad };
        } else {
            nuevosItems[index] = { ...nuevosItems[index], [campo]: valor };
        }

        // Si es un producto seleccionado, actualizar el precio automáticamente.
        // Si se borra/cambia el texto y ya no matchea un producto real, el precio
        // vuelve a $0 — evita que quede un precio "fantasma" sumando al total.
        if (campo === "producto") {
            const productoSeleccionado = valor ? productos.find(p => p.nombre === valor) : null;
            nuevosItems[index].precio = productoSeleccionado ? parseFloat(productoSeleccionado.precioVenta) || 0 : 0;
        }

        setItemsVenta(nuevosItems);
        setShowSugerencias(prev => ({ ...prev, [index]: false }));
    };

    const { subtotal, descuentoMonto, total, costoTotal, gananciaTotal } =
        calcularTotalesVenta(itemsVenta, productos, insumos, descuento, tipoDescuento);

    // Registrar venta
    const registrarVenta = async () => {
        // Validar que haya items válidos
        const itemsValidos = itemsVenta.filter(item =>
            item.producto &&
            parseFloat(item.cantidad) > 0 &&
            parseFloat(item.precio) > 0
        );

        if (itemsValidos.length === 0) {
            showAlert("Productos requeridos", "Agrega al menos un producto válido con cantidad y precio.", "warning");
            return;
        }

        if (total < 0) {
            showAlert("Total inválido", "El total de la venta no puede ser negativo.", "warning");
            return;
        }

        // Validar fecha no sea futura
        if (fechaVenta > getLocalDateString()) {
            showAlert("Fecha inválida", "No podés registrar ventas con fecha futura.", "warning");
            return;
        }

        // Crear items con snapshot completo del producto
        const itemsConSnapshot = construirItemsConSnapshot(itemsValidos, productos, insumos);

        // Validar que todos los productos existan
        const productosInvalidos = itemsConSnapshot.filter(item => !item.productoSnapshot);
        if (productosInvalidos.length > 0) {
            showAlert(
                "Productos no encontrados",
                `Algunos productos ya no existen en el sistema:\n${productosInvalidos.map(p => `• ${p.producto}`).join('\n')}\n\nPor favor, eliminá estos productos de la venta.`,
                "warning"
            );
            return;
        }

        // Modal de confirmación antes de registrar
        const nombreCliente = clienteNombre.trim() || "Cliente";
        showConfirm(
            "¿Confirmar venta?",
            `Cliente: ${nombreCliente}\nTotal: $${formatCurrency(total)}\nGanancia: ${gananciaTotal < 0 ? '-' : ''}$${formatCurrency(Math.abs(gananciaTotal))}\nProductos: ${itemsConSnapshot.length}\n\n¿Deseas registrar esta venta?`,
            async () => {
                setRegistrandoVenta(true);

                const ventaData = {
                    cliente: nombreCliente,
                    metodoPago,
                    items: itemsConSnapshot,
                    subtotal,
                    descuento: parseFloat(descuento) || 0,
                    tipoDescuento,
                    descuentoMonto,
                    total,
                    costoTotal,
                    gananciaTotal,
                    notas: notas.trim() || null,
                    productosCount: itemsConSnapshot.reduce((sum, item) => sum + item.cantidad, 0),
                    // Quién registró la venta (hoy siempre el dueño del negocio).
                    vendedorUid: user.uid,
                    vendedorRole: 'owner',
                    businessId: currentBusiness.id,
                    // Guardar la fecha ajustada a mediodía local para evitar desfase de zona horaria
                    fecha: new Date(fechaVenta + 'T12:00:00').toISOString(),
                    createdAt: new Date().toISOString()
                };

                try {
                    const collectionRef = collection(db, getCollectionPath('ventas'));
                    await addDoc(collectionRef, ventaData);
                    registrarHito(currentBusiness.id, 'primeraVenta');

                    limpiarFormulario();

                    showAlert(
                        "¡Venta registrada exitosamente!",
                        `Venta registrada para: ${nombreCliente}\nTotal: $${formatCurrency(total)}\nGanancia: ${gananciaTotal < 0 ? '-' : ''}$${formatCurrency(Math.abs(gananciaTotal))}\nMétodo: ${metodosPago.find(m => m.value === ventaData.metodoPago)?.label}`,
                        "success"
                    );
                } catch (error) {
                    console.error("Error registrando venta:", error);
                    showAlert("Error", "No se pudo registrar la venta. Por favor, intenta nuevamente.", "error");
                } finally {
                    setRegistrandoVenta(false);
                }
            }
        );
    };

    // Filtrar productos para sugerencias
    const filtrarProductos = (termino) => {
        if (!termino) return [];

        return productos.filter(producto =>
            normalizeText(producto.nombre).includes(normalizeText(termino))
        ).slice(0, 5);
    };

    // Calcular estadísticas rápidas
    const totalItems = itemsVenta.filter(item => item.producto && parseFloat(item.cantidad) > 0).length;
    const totalProductos = itemsVenta.reduce((sum, item) => sum + (parseFloat(item.cantidad) || 0), 0);

    if (loadingProductos || loadingInsumos) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-secondary-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary-500 border-t-transparent mx-auto mb-6"></div>
                    <p className="text-primary-600 font-semibold text-lg">Cargando datos...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 p-4 sm:p-6">
            {/* Modales personalizados */}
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

            <div className="max-w-7xl mx-auto">
                {/* Formulario de nueva venta */}
                <div className="bg-white rounded-2xl shadow-xl border border-primary-400 overflow-visible">
                    {/* Header del formulario */}
                    <div className="bg-gradient-to-r from-primary-500 to-secondary-600 p-6">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div>
                                    <h1 className="text-2xl font-bold text-white">Nueva Venta</h1>
                                    <p className="text-primary-50 text-sm">Registra ventas de manera rápida y eficiente</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowInfoModal(true)}
                                className="bg-white bg-opacity-20 hover:bg-opacity-30 p-3 rounded-xl transition-all duration-200 group"
                                title="Cómo usar Ventas"
                            >
                                <Info className="h-6 w-6 text-white group-hover:scale-110 transition-transform" />
                            </button>
                        </div>
                    </div>

                    <div className="p-6">
                        {/* Productos */}
                        <div className="mb-8">
                            <div className="flex items-center mb-6">
                                <Package className="h-5 w-5 text-primary-600 mr-2" />
                                <h3 className="text-xl font-bold text-gray-800">Productos</h3>
                            </div>

                            <div className="space-y-4">
                                {itemsVenta.map((item, index) => (
                                    <div key={index} className="bg-gray-50 rounded-xl p-4 border-2 border-primary-200 hover:border-primary-400 transition-colors relative">
                                        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
                                            {/* Producto */}
                                            <div className="md:col-span-2 relative producto-search-container">
                                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                    Producto
                                                </label>
                                                <input
                                                    type="text"
                                                    value={item.producto}
                                                    onChange={(e) => {
                                                        actualizarItemVenta(index, "producto", e.target.value);
                                                        setShowSugerencias(prev => ({ ...prev, [index]: e.target.value.length > 0 }));
                                                    }}
                                                    placeholder="Buscar producto..."
                                                    className="w-full p-3 border border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                                                />

                                                {/* Sugerencias */}
                                                {showSugerencias[index] && item.producto && (
                                                    <div className="absolute z-10 w-full mt-1 bg-white border border-primary-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                                                        {filtrarProductos(item.producto).map((producto, i) => (
                                                            <button
                                                                key={i}
                                                                onClick={() => actualizarItemVenta(index, "producto", producto.nombre)}
                                                                className="w-full text-left px-4 py-3 hover:bg-primary-50 transition-colors border-b border-primary-100 last:border-b-0"
                                                            >
                                                                <div className="font-semibold text-gray-800">{producto.nombre}</div>
                                                                <div className="flex items-center gap-2">
                                                                    {Number(producto.precioVenta) > 0
                                                                        ? <span className="text-sm text-primary-600 font-medium">${formatCurrency(producto.precioVenta)}</span>
                                                                        : <span className="text-sm text-gray-400">Sin precio</span>}
                                                                    {producto.tipoVenta === 'porcion' && (
                                                                        <span className="text-xs bg-primary-100 text-primary-700 px-1.5 py-0.5 rounded font-medium">por porción</span>
                                                                    )}
                                                                </div>
                                                            </button>
                                                        ))}
                                                        {filtrarProductos(item.producto).length === 0 && (
                                                            <div className="px-4 py-3 text-gray-500 text-sm text-center">
                                                                No se encontraron productos
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Cantidad */}
                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                    Cantidad
                                                </label>
                                                <input
                                                    type="number"
                                                    value={item.cantidad}
                                                    onChange={(e) => actualizarItemVenta(index, "cantidad", e.target.value)}
                                                    placeholder="0"
                                                    min="0"
                                                    step="1"
                                                    className="w-full p-3 border border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all text-center font-semibold"
                                                />
                                            </div>

                                            {/* Precio fijo */}
                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                    Precio c/u
                                                </label>
                                                <div className="w-full p-3 bg-gray-100 border border-primary-200 rounded-lg text-center font-bold text-gray-700">
                                                    ${formatCurrency(item.precio)}
                                                    {item.producto && productos.find(p => p.nombre === item.producto)?.tipoVenta === 'porcion' && (
                                                        <div className="text-xs text-primary-600 font-medium mt-0.5">por porción</div>
                                                    )}
                                                </div>
                                                {item.producto && !productos.find(p => p.nombre === item.producto) && !showSugerencias[index] && (
                                                    <p className="text-xs text-orange-600 mt-1">Producto no encontrado</p>
                                                )}
                                                {/* Los productos se pueden guardar sin precio (Productos): para venderlos hay que ponérselo */}
                                                {item.producto && Number(productos.find(p => p.nombre === item.producto)?.precioVenta) === 0 && (
                                                    <p className="text-xs text-orange-600 mt-1">Este producto no tiene precio: ponéselo en Productos para poder venderlo.</p>
                                                )}
                                            </div>

                                            {/* Subtotal */}
                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                                    Subtotal
                                                </label>
                                                <div className="p-3 bg-primary-50 rounded-lg text-primary-700 font-bold text-center border-2 border-primary-100">
                                                    ${formatCurrency((parseFloat(item.cantidad) || 0) * (parseFloat(item.precio) || 0))}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Botón eliminar - posición absoluta en desktop */}
                                        {itemsVenta.length > 1 && (
                                            <div className="flex justify-end mt-3 md:absolute md:top-3 md:right-3 md:mt-0">
                                                <button
                                                    onClick={() => eliminarItemVenta(index)}
                                                    className="p-2 text-red-500 hover:bg-red-100 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
                                                    title="Eliminar producto"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                    <span className="md:hidden">Eliminar</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Botón agregar producto */}
                        <div className="mb-8 pb-6 border-b border-primary-100">
                            <button
                                onClick={agregarItemVenta}
                                className="w-full py-4 border-2 border-dashed border-primary-300 rounded-xl hover:border-primary-500 hover:bg-primary-50 transition-all duration-200 flex items-center justify-center text-primary-600 hover:text-primary-700 font-semibold"
                            >
                                <Plus className="h-5 w-5 mr-2" />
                                Agregar otro producto
                            </button>
                        </div>

                        {/* Cliente, método de pago y fecha */}
                        <div className="mb-8">
                            <div className="flex items-center mb-6">
                                <CreditCard className="h-5 w-5 text-primary-600 mr-2" />
                                <h3 className="text-xl font-bold text-gray-800">Información de la venta</h3>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div>
                                    <label className="flex items-center text-sm font-semibold text-gray-700 mb-2">
                                        <Calendar className="h-4 w-4 mr-2" />
                                        Fecha de venta
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="date"
                                            value={fechaVenta}
                                            onChange={(e) => setFechaVenta(e.target.value)}
                                            className="w-full px-4 py-2.5 border-2 border-primary-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                        />
                                        {/* ✅ FIX: Botón "Hoy" usa getLocalDateString() */}
                                        <button
                                            type="button"
                                            onClick={() => setFechaVenta(getLocalDateString())}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 bg-primary-500 text-white px-3 py-1 rounded-lg hover:bg-primary-600 transition-colors text-sm font-medium"
                                        >
                                            Hoy
                                        </button>
                                    </div>
                                </div>
                                <div>
                                    <label className="flex items-center text-sm font-semibold text-gray-700 mb-2">
                                        <CreditCard className="h-4 w-4 mr-2" />
                                        Método de pago (opcional)
                                    </label>
                                    <FancyDropdown
                                        showLabel={false}
                                        value={metodoPago}
                                        onChange={setMetodoPago}
                                        options={[
                                            { value: "", label: "Seleccionar método" },
                                            ...metodosPago
                                        ]}
                                        placeholder="Seleccionar método"
                                    />
                                </div>
                                <div>
                                    <label className="flex items-center text-sm font-semibold text-gray-700 mb-2">
                                        <Percent className="h-4 w-4 mr-2" />
                                        Descuento (opcional)
                                    </label>
                                    <div className="flex gap-2">
                                        <FancyDropdown
                                            showLabel={false}
                                            compact
                                            containerClassName="w-24"
                                            value={tipoDescuento}
                                            onChange={(value) => {
                                                setTipoDescuento(value);
                                                setDescuento(0); // Resetear al cambiar tipo
                                            }}
                                            options={[
                                                { value: "porcentaje", label: "%" },
                                                { value: "monto", label: "$" }
                                            ]}
                                        />
                                        <input
                                            type="number"
                                            value={descuento}
                                            onChange={(e) => setDescuento(e.target.value)}
                                            placeholder="0"
                                            min="0"
                                            max={tipoDescuento === "porcentaje" ? "100" : undefined}
                                            step={tipoDescuento === "porcentaje" ? "1" : "0.01"}
                                            className="flex-1 p-3 border border-primary-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                                        />
                                    </div>
                                    {descuento > 0 && descuentoMonto > 0 && (
                                        <p className="text-sm text-orange-600 mt-1 font-medium">
                                            Descuento: -${formatCurrency(descuentoMonto)} {tipoDescuento === "porcentaje" && `(${descuento}%)`}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Resumen de totales */}
                        <div className="bg-gradient-to-r from-primary-50 to-secondary-50 rounded-2xl p-6 mb-8 border-2 border-primary-100">
                            <div className="flex items-center mb-6">
                                <Calculator className="h-6 w-6 text-primary-600 mr-3" />
                                <h3 className="text-lg sm:text-2xl font-bold text-gray-800">Resumen de la venta</h3>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="bg-white rounded-xl p-4 text-center shadow-md">
                                    <div className="text-sm text-gray-600 mb-2 font-medium">Subtotal</div>
                                    <div className="text-xl sm:text-2xl font-bold text-gray-800">${formatCurrency(subtotal)}</div>
                                </div>
                                <div className="bg-white rounded-xl p-4 text-center shadow-md">
                                    <div className="text-sm text-gray-600 mb-2 font-medium">Descuento</div>
                                    <div className="text-xl sm:text-2xl font-bold text-orange-600">-${formatCurrency(descuentoMonto)}</div>
                                </div>
                                <div className="bg-white rounded-xl p-4 text-center shadow-md border-2 border-primary-200">
                                    <div className="text-sm text-primary-600 mb-2 font-bold">TOTAL</div>
                                    <div className="text-2xl sm:text-3xl font-bold text-primary-600">${formatCurrency(total)}</div>
                                </div>
                                <div className="bg-white rounded-xl p-4 text-center shadow-md">
                                    <div className="text-sm text-gray-600 mb-2 font-medium">Ganancia</div>
                                    <div className={`text-xl sm:text-2xl font-bold ${gananciaTotal >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {gananciaTotal < 0 ? '-' : ''}${formatCurrency(Math.abs(gananciaTotal))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Botones de acción */}
                        <div className="flex flex-col sm:flex-row gap-4">
                            <button
                                onClick={limpiarFormulario}
                                className="flex-1 bg-gray-200 text-gray-700 py-3 sm:py-4 px-4 sm:px-6 rounded-xl font-semibold text-base sm:text-lg hover:bg-gray-300 transition-all duration-200 flex items-center justify-center"
                            >
                                <Trash2 className="h-5 w-5 mr-3" />
                                Limpiar formulario
                            </button>

                            <button
                                onClick={registrarVenta}
                                disabled={registrandoVenta || totalItems === 0 || total < 0}
                                className="sm:flex-[2] bg-gradient-to-r from-primary-500 to-secondary-600 text-white py-3 sm:py-4 px-6 sm:px-8 rounded-xl font-semibold text-base sm:text-lg hover:from-primary-600 hover:to-secondary-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                            >
                                {registrandoVenta ? (
                                    <>
                                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-3"></div>
                                        Registrando venta...
                                    </>
                                ) : (
                                    <>
                                        <ShoppingCart className="h-5 w-5 mr-3" />
                                        Registrar venta - ${formatCurrency(total)}
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Modal de información/ayuda */}
                <InfoModalVentas isOpen={showInfoModal} onClose={() => { setShowInfoModal(false); document.body.style.overflow = ''; }} />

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
        </div>
    );
}