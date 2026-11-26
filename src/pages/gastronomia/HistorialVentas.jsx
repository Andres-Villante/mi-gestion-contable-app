// HistorialVentas.jsx

import React, { useState, useEffect, useMemo } from "react";
import { TrendingUp, ShoppingCart, X, Eye, BarChart3, Package, Clock, Filter, PieChart, ArrowLeft, Download, Edit3, Trash2, AlertTriangle, ExternalLink, Info, Lightbulb, Share2, ChevronLeft, ChevronRight, FileText, Calendar, ChevronDown, ChevronUp } from "lucide-react"; import { useBusiness } from "../../contexts/BusinessContext";
import { useNavigate } from 'react-router-dom';
import { collection, onSnapshot, query, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../../firebase';
import ModalQRCompartir from './ModalQRCompartir';
import { useTheme } from "../../contexts/ThemeContext";
import { useCostosFijos } from './Costosfijos';

// ✅ FIX: Helper para obtener fecha local YYYY-MM-DD de un objeto Date
const getLocalDateStr = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

// ✅ FIX: Normalizar fecha — soporta ISO string, número (ms) y Firestore Timestamp
const toDate = (value) => {
    if (!value) return null;
    // Firestore Timestamp: { seconds, nanoseconds }
    if (typeof value === 'object' && value.seconds !== undefined) {
        return new Date(value.seconds * 1000);
    }
    return new Date(value);
};

// ✅ FIX: Helper para leer fecha local YYYY-MM-DD, soporta Firestore Timestamp
const getFechaStrLocal = (isoString) => {
    if (!isoString) return "";
    const d = toDate(isoString);
    if (!d || isNaN(d.getTime())) return "";
    return getLocalDateStr(d);
};

// ✅ FIX: Función para calcular costos fijos proporcionales a un período,
// respetando fechaInicio y fechaFin de cada costo individual.
function calcularCostosFijosParaPeriodoLocal(costos, fechaDesdeStr, fechaHastaStr) {
    if (!costos.length || !fechaDesdeStr || !fechaHastaStr) return 0;

    const inicioDelDia = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const diasCalendarioInclusivos = (inicio, fin) => {
        const inicioNormalizado = inicioDelDia(inicio);
        const finNormalizado = inicioDelDia(fin);
        return Math.round((finNormalizado - inicioNormalizado) / (1000 * 60 * 60 * 24)) + 1;
    };

    const desde = new Date(fechaDesdeStr + 'T00:00:00');
    const hasta = new Date(fechaHastaStr + 'T23:59:59');

    return costos.reduce((total, costo) => {
        const costoDesde = costo.fechaInicio
            ? new Date(costo.fechaInicio + 'T00:00:00')
            : null;
        const costoHasta = costo.fechaFin
            ? new Date(costo.fechaFin + 'T23:59:59')
            : null;

        const inicioEfectivo = costoDesde && costoDesde > desde ? costoDesde : desde;
        const finEfectivo = costoHasta && costoHasta < hasta ? costoHasta : hasta;

        if (inicioEfectivo > finEfectivo) return total;

        let subtotalCosto = 0;
        let cursor = new Date(inicioEfectivo);
        cursor.setHours(0, 0, 0, 0);

        while (cursor <= finEfectivo) {
            const finMes = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0, 23, 59, 59, 999);
            const finTramo = finMes < finEfectivo ? finMes : finEfectivo;
            const diasActivosTramo = diasCalendarioInclusivos(cursor, finTramo);
            const diasDelMes = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();

            subtotalCosto += ((costo.montoCalculado ?? costo.monto ?? 0) / diasDelMes) * diasActivosTramo;

            cursor = new Date(finTramo);
            cursor.setDate(cursor.getDate() + 1);
            cursor.setHours(0, 0, 0, 0);
        }

        return total + subtotalCosto;
    }, 0);
}

// Modal de confirmación reutilizable
function ConfirmModal({ isOpen, onClose, onConfirm, title, message }) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[70] p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-scale-in">
                <div className="p-6 border-b border-primary-200 rounded-t-2xl">
                    <h3 className="text-xl font-bold text-gray-800 mb-2">{title || '¿Estás seguro?'}</h3>
                    <p className="text-gray-600 whitespace-pre-line">{message || 'Confirma la acción.'}</p>
                    <div className="flex justify-end gap-2 mt-6">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 rounded-lg bg-gray-200 text-gray-700 font-medium hover:bg-gray-300 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            onClick={() => { onConfirm && onConfirm(); onClose(); }}
                            className="px-4 py-2 rounded-lg bg-red-500 text-white font-medium hover:bg-red-600 transition-colors"
                        >
                            Confirmar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
// Modal de error reutilizable
function ErrorModal({ isOpen, onClose, message }) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[80] p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-scale-in">
                <div className="p-6 border-b border-red-200 rounded-t-2xl">
                    <h3 className="text-xl font-bold text-red-600 mb-2">¡Error!</h3>
                    <p className="text-gray-700 whitespace-pre-line">{message || 'Ha ocurrido un error inesperado.'}</p>
                </div>
                <div className="flex justify-end p-6">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg bg-red-500 text-white font-medium hover:bg-red-600 transition-colors"
                    >
                        Cerrar
                    </button>
                </div>
            </div>
        </div>
    );
}

// ✅ HELPER: Detectar si un producto fue eliminado
const esProductoEliminado = (item, productos) => {
    return item.productoEliminado === true ||
        (item.productoId && !productos.some(p => p.id === item.productoId));
};

// ✅ HELPER: Validar rango de fechas
const validarRangoFechas = (desde, hasta) => {
    // ✅ FIX: forzar hora local (evita que "YYYY-MM-DD" se interprete como UTC
    // y deje pasar el día siguiente como si no fuera "futuro" en Argentina/UTC-3)
    const fechaDesde = new Date(desde + 'T00:00:00');
    const fechaHasta = new Date(hasta + 'T00:00:00');

    if (fechaDesde > fechaHasta) {
        return {
            valido: false,
            error: "La fecha inicial no puede ser posterior a la fecha final"
        };
    }

    const hoy = new Date();
    hoy.setHours(23, 59, 59, 999);

    if (fechaHasta > hoy) {
        return {
            valido: false,
            error: "No puedes seleccionar fechas futuras"
        };
    }

    return { valido: true };
};

const normalizeText = (text) =>
    text.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const formatearFecha = (timestamp) => {
    if (!timestamp) return "";
    const fecha = toDate(timestamp);
    if (!fecha || isNaN(fecha.getTime())) return "";
    const hoy = new Date();
    const ayer = new Date(hoy);
    ayer.setDate(ayer.getDate() - 1);

    if (fecha.toDateString() === hoy.toDateString()) return "Hoy";
    if (fecha.toDateString() === ayer.toDateString()) return "Ayer";

    return fecha.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
};

const formatearFechaCompleta = (timestamp) => {
    if (!timestamp) return "";

    if (typeof timestamp === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(timestamp)) {
        const [anio, mes, dia] = timestamp.split('-');
        return `${dia}/${mes}/${anio}`;
    }

    const fecha = toDate(timestamp);
    if (!fecha || isNaN(fecha.getTime())) return "";

    const dia = fecha.getDate().toString().padStart(2, '0');
    const mes = (fecha.getMonth() + 1).toString().padStart(2, '0');
    const anio = fecha.getFullYear();

    return `${dia}/${mes}/${anio}`;
};

const formatearHora = (timestamp) => {
    if (!timestamp) return "";
    const d = toDate(timestamp);
    if (!d || isNaN(d.getTime())) return "";
    return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
};

// Modal de éxito
function SuccessModal({ isOpen, onClose, title, message }) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-scale-in">
                <div className="p-6 bg-green-50 border-b border-green-200 rounded-t-2xl">
                    <div className="flex flex-col items-center text-center">
                        <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mb-4">
                            <Download className="h-8 w-8 text-white" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800">{title}</h3>
                    </div>
                </div>
                <div className="p-6">
                    <p className="text-gray-600 text-center whitespace-pre-line">{message}</p>
                </div>
                <div className="p-6 pt-0">
                    <button
                        onClick={onClose}
                        className="w-full bg-green-500 text-white px-4 py-3 rounded-lg hover:bg-green-600 transition-colors font-medium"
                    >
                        Entendido
                    </button>
                </div>
            </div>
        </div>
    );
}

// Modal de información de períodos
function InfoModal({ isOpen, onClose }) {
    if (!isOpen) return null;
    const { currentTheme } = useTheme();
    let themeGradient = 'bg-blue-500';
    if (currentTheme === 'rosa') themeGradient = 'bg-pink-500';
    else if (currentTheme === 'azul') themeGradient = 'bg-blue-500';
    else if (currentTheme === 'verde') themeGradient = 'bg-green-500';
    else if (currentTheme === 'naranja') themeGradient = 'bg-orange-500';
    else if (currentTheme === 'gris') themeGradient = 'bg-gray-700';
    return (
        <>
            <style>{`body { overflow: hidden !important; }`}</style>
            <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[80] p-4">
                <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full my-8 animate-scale-in max-h-[90vh] overflow-y-auto flex flex-col" style={{ overscrollBehavior: 'contain' }}>
                    <div className={`${themeGradient} px-5 py-6 text-center flex items-center justify-between sticky top-0 z-10`}>
                        <div className="flex items-center gap-3">
                            <Info className="h-8 w-8 text-white" />
                            <h2 className="text-2xl font-bold text-white">Cómo usar Historial de Ventas</h2>
                        </div>
                        <button onClick={onClose} className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors">
                            <X size={28} />
                        </button>
                    </div>
                    <div className="px-5 py-6">
                        <div className="space-y-6 mb-8">
                            <div className="flex items-start gap-3">
                                <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                    <Clock className="h-5 w-5 text-indigo-600" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-800 mb-1 text-base">Botones rápidos</h3>
                                    <p className="text-gray-600 text-base">Filtra tus ventas usando los botones <span className="text-indigo-600 font-semibold">Esta semana</span>, <span className="text-indigo-600 font-semibold">Este mes</span> y <span className="text-indigo-600 font-semibold">Este año</span>.</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="w-8 h-8 bg-pink-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                    <BarChart3 className="h-5 w-5 text-pink-600" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-800 mb-1 text-base">Selección manual</h3>
                                    <p className="text-gray-600 text-base">Selecciona las fechas directamente en el calendario o escríbelas manualmente.</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                    <Package className="h-5 w-5 text-green-600" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-800 mb-1 text-base">Visualización inteligente</h3>
                                    <p className="text-gray-600 text-base">El sistema detecta el rango y elige la mejor forma de agrupar los datos: por día, semana, mes o año.</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                    <BarChart3 className="h-5 w-5 text-red-600" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-800 mb-1 text-base">La ganancia neta ya está completa</h3>
                                    <p className="text-gray-600 text-base">El desglose de cada período descuenta automáticamente los costos fijos proporcionales a esos días (alquiler, sueldos, etc.) además del costo de los insumos — no hace falta restar nada a mano.</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                    <TrendingUp className="h-5 w-5 text-yellow-600" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-800 mb-1 text-base">Consejos para el análisis</h3>
                                    <ul className="text-gray-600 text-base list-disc pl-5 space-y-1">
                                        <li>Compara diferentes períodos para identificar tendencias.</li>
                                        <li>Tocá una venta para ver el detalle completo, o "Exportar PDF" para un reporte del período.</li>
                                        <li>Eliminar una venta es definitivo — no se puede deshacer.</li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-center">
                            <button
                                onClick={onClose}
                                className={`${themeGradient} text-white px-8 py-3 rounded-xl hover:brightness-90 transition-all duration-200 font-semibold shadow-lg`}
                            >
                                ¡Listo, entendido!
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

function ModalConfigPDFMejorado({
    isOpen,
    onClose,
    onGenerar,
    currentBusiness,
    ventas,
    fechaPrimeraVenta,
    themeColor
}) {
    const handleClickDiaCalendarioModal = (fecha) => {
        if (!esFechaValidaCalendario(fecha)) return;
        if (!rangoCalendario.inicio || (rangoCalendario.inicio && rangoCalendario.fin)) {
            setRangoCalendario({ inicio: fecha, fin: null });
        } else if (rangoCalendario.inicio && !rangoCalendario.fin) {
            if (fecha >= rangoCalendario.inicio) {
                setRangoCalendario({ ...rangoCalendario, fin: fecha });
                // ✅ FIX: usar getLocalDateStr en lugar de toISOString
                setFechaDesde(getLocalDateStr(rangoCalendario.inicio));
                setFechaHasta(getLocalDateStr(fecha));
            } else {
                setRangoCalendario({ inicio: fecha, fin: rangoCalendario.inicio });
                setFechaDesde(getLocalDateStr(fecha));
                setFechaHasta(getLocalDateStr(rangoCalendario.inicio));
            }
        }
    };

    const limpiarSeleccionCalendario = () => {
        setRangoCalendario({ inicio: null, fin: null });
    };

    const esFechaValidaCalendario = (fecha) => {
        const hoy = new Date();
        hoy.setHours(23, 59, 59, 999);
        if (fecha > hoy) return false;
        if (fechaPrimeraVenta) {
            const primeraVenta = new Date(fechaPrimeraVenta);
            if (fecha < primeraVenta) return false;
        }
        return true;
    };

    const generarDiasCalendario = (mes) => {
        const primerDia = new Date(mes.getFullYear(), mes.getMonth(), 1);
        const ultimoDia = new Date(mes.getFullYear(), mes.getMonth() + 1, 0);
        const diasMesAnterior = primerDia.getDay() === 0 ? 6 : primerDia.getDay() - 1;
        const dias = [];
        for (let i = diasMesAnterior - 1; i >= 0; i--) {
            const fecha = new Date(primerDia);
            fecha.setDate(fecha.getDate() - (i + 1));
            dias.push({ fecha, mesActual: false });
        }
        for (let i = 1; i <= ultimoDia.getDate(); i++) {
            const fecha = new Date(mes.getFullYear(), mes.getMonth(), i);
            dias.push({ fecha, mesActual: true });
        }
        const diasRestantes = 42 - dias.length;
        for (let i = 1; i <= diasRestantes; i++) {
            const fecha = new Date(ultimoDia);
            fecha.setDate(fecha.getDate() + i);
            dias.push({ fecha, mesActual: false });
        }
        return dias;
    };

    const [fechaDesde, setFechaDesde] = useState(() => {
        const hace30dias = new Date();
        hace30dias.setDate(hace30dias.getDate() - 30);
        // ✅ FIX
        return getLocalDateStr(hace30dias);
    });

    // ✅ FIX
    const [fechaHasta, setFechaHasta] = useState(getLocalDateStr(new Date()));
    const [mesCalendario, setMesCalendario] = useState(new Date());
    const [rangoCalendario, setRangoCalendario] = useState({ inicio: null, fin: null });
    const [showCalendario, setShowCalendario] = useState(false);
    const [nombreArchivo, setNombreArchivo] = useState("Reporte_Ventas");
    const [colorPDF, setColorPDF] = useState(themeColor);
    const [periodoRapidoActivo, setPeriodoRapidoActivo] = useState("este-mes");
    const { currentTheme } = useTheme();
    const themeMainColor = {
        rosa: '#ec4899',
        azul: '#3b82f6',
        verde: '#10b981',
        naranja: '#f97316',
        gris: '#64748b'
    }[currentTheme] || '#3b82f6';

    const setRangoEstaSemana = () => {
        const hoy = new Date();
        const diaSemana = hoy.getDay();
        const diasDesdeInicio = diaSemana === 0 ? 6 : diaSemana - 1;
        const inicioSemana = new Date(hoy);
        inicioSemana.setDate(hoy.getDate() - diasDesdeInicio);
        // ✅ FIX
        setFechaDesde(getLocalDateStr(inicioSemana));
        setFechaHasta(getLocalDateStr(hoy));
        setRangoCalendario({ inicio: null, fin: null });
        setPeriodoRapidoActivo("esta-semana");
    };

    const setRangoEsteMes = () => {
        const hoy = new Date();
        const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        // ✅ FIX
        setFechaDesde(getLocalDateStr(inicioMes));
        setFechaHasta(getLocalDateStr(hoy));
        setRangoCalendario({ inicio: null, fin: null });
        setPeriodoRapidoActivo("este-mes");
    };

    const setRangoEsteAnio = () => {
        const hoy = new Date();
        if (ventas.length === 0) return;
        const fechas = ventas.map(v => new Date(v.fecha).getTime());
        const fechaMasAntigua = new Date(Math.min(...fechas));
        const anioVentaAntigua = fechaMasAntigua.getFullYear();
        let inicioAnio = anioVentaAntigua === hoy.getFullYear()
            ? new Date(hoy.getFullYear(), 0, 1)
            : new Date(anioVentaAntigua, 0, 1);
        // ✅ FIX
        setFechaDesde(getLocalDateStr(inicioAnio));
        setFechaHasta(getLocalDateStr(hoy));
        setRangoCalendario({ inicio: null, fin: null });
        setPeriodoRapidoActivo("este-anio");
    };

    const setRangoTodos = () => {
        if (ventas.length === 0) return;
        const fechas = ventas.map(v => new Date(v.fecha).getTime());
        const fechaMasAntigua = new Date(Math.min(...fechas));
        const hoy = new Date();
        // ✅ FIX
        setFechaDesde(getLocalDateStr(fechaMasAntigua));
        setFechaHasta(getLocalDateStr(hoy));
        setRangoCalendario({ inicio: null, fin: null });
        setPeriodoRapidoActivo("todos");
    };

    if (!isOpen) return null;

    return (
        <>
            <style>{`body { overflow: hidden !important; }`}</style>
            <div className="fixed inset-0 bg-black bg-opacity-60 flex items-end sm:items-center justify-center z-[70] p-4">
                <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-2xl my-0 sm:my-8 animate-scale-in max-h-[90vh] overflow-hidden flex flex-col">

                    <div className="px-4 sm:px-6 py-5 flex items-center justify-between flex-shrink-0"
                        style={{ background: themeMainColor }}
                    >
                        <div className="flex items-center gap-3">
                            <div className="bg-white bg-opacity-20 p-2.5 rounded-xl">
                                <Download className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <h3 className="text-lg sm:text-2xl font-bold text-white">Exportar PDF</h3>
                                <p className="text-white text-xs sm:text-sm opacity-80">Crea un reporte profesional de ventas</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors"
                            style={{ border: `2px solid ${themeColor}` }}
                        >
                            <X size={24} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">

                        <div className="space-y-3">
                            <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Período rápido</h4>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {[
                                    { key: "esta-semana", label: "Esta semana", icon: <Clock size={16} className="mx-auto mb-1" />, fn: setRangoEstaSemana },
                                    { key: "este-mes", label: "Este mes", icon: <BarChart3 size={16} className="mx-auto mb-1" />, fn: setRangoEsteMes },
                                    { key: "este-anio", label: "Este año", icon: <Package size={16} className="mx-auto mb-1" />, fn: setRangoEsteAnio },
                                    { key: "todos", label: "Todos", icon: <TrendingUp size={16} className="mx-auto mb-1" />, fn: setRangoTodos },
                                ].map(btn => (
                                    <button
                                        key={btn.key}
                                        onClick={btn.fn}
                                        className="group relative px-3 py-3 rounded-lg font-medium text-sm transition-all overflow-hidden border-2 active:scale-95"
                                        style={{
                                            borderColor: periodoRapidoActivo === btn.key ? themeMainColor : '#e5e7eb',
                                            backgroundColor: periodoRapidoActivo === btn.key ? `${themeMainColor}15` : 'transparent',
                                            color: periodoRapidoActivo === btn.key ? themeMainColor : '#6b7280'
                                        }}
                                    >
                                        {btn.icon}
                                        <span className="block text-xs">{btn.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Selección personalizada</h4>
                                <button
                                    onClick={() => setShowCalendario(!showCalendario)}
                                    className="text-xs font-medium px-3 py-1.5 rounded-lg transition-all flex items-center gap-1"
                                    style={{ backgroundColor: `${themeMainColor}15`, color: themeMainColor }}
                                >
                                    <Calendar size={14} />
                                    {showCalendario ? 'Ocultar' : 'Ver'} calendario
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-2">Desde</label>
                                    <input
                                        type="date"
                                        value={fechaDesde}
                                        max={fechaHasta || getLocalDateStr(new Date())}
                                        onChange={(e) => { setFechaDesde(e.target.value); setPeriodoRapidoActivo(null); }}
                                        className="w-full px-4 py-2.5 rounded-lg border-2 border-primary-200 focus:border-blue-400 focus:outline-none font-medium"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-2">Hasta</label>
                                    <input
                                        type="date"
                                        value={fechaHasta}
                                        min={fechaDesde || undefined}
                                        max={getLocalDateStr(new Date())}
                                        onChange={(e) => { setFechaHasta(e.target.value); setPeriodoRapidoActivo(null); }}
                                        className="w-full px-4 py-2.5 rounded-lg border-2 border-primary-200 focus:border-blue-400 focus:outline-none font-medium"
                                    />
                                </div>
                            </div>

                            {showCalendario && (
                                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-40">
                                    <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md mx-2 animate-scale-in relative">
                                        <button onClick={() => setShowCalendario(false)} className="absolute top-3 right-3 transition-colors p-2 rounded-lg" style={{ color: '#9ca3af', backgroundColor: 'transparent' }}><X size={20} /></button>
                                        <h5 className="font-semibold text-gray-800 text-base mb-2 text-center">Selecciona período en calendario</h5>
                                        <div className="flex flex-col items-center">
                                            <div className="flex items-center justify-between w-full mb-2">
                                                <button onClick={() => setMesCalendario(new Date(mesCalendario.getFullYear(), mesCalendario.getMonth() - 1, 1))} className="p-1 rounded transition-colors hover:bg-gray-200"><ChevronLeft size={18} /></button>
                                                <span className="font-semibold text-gray-700">{mesCalendario.toLocaleString('es-AR', { month: 'long', year: 'numeric' }).replace(' de ', ' ')}</span>
                                                <button onClick={() => setMesCalendario(new Date(mesCalendario.getFullYear(), mesCalendario.getMonth() + 1, 1))} className="p-1 rounded transition-colors hover:bg-gray-200"><ChevronRight size={18} /></button>
                                            </div>
                                            <div className="grid grid-cols-7 gap-1 w-full text-xs mb-1">
                                                {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(d => (
                                                    <div key={d} className="text-center font-medium text-gray-500">{d}</div>
                                                ))}
                                            </div>
                                            <div className="grid grid-cols-7 gap-2 w-full">
                                                {generarDiasCalendario(mesCalendario).map(({ fecha, mesActual }, idx) => {
                                                    // ✅ FIX: usar getLocalDateStr
                                                    const fechaStr = getLocalDateStr(fecha);
                                                    const isSelected = (rangoCalendario.inicio && fechaStr === getLocalDateStr(rangoCalendario.inicio)) || (rangoCalendario.fin && fechaStr === getLocalDateStr(rangoCalendario.fin));
                                                    const inRange = rangoCalendario.inicio && rangoCalendario.fin && fecha >= rangoCalendario.inicio && fecha <= rangoCalendario.fin;
                                                    // ✅ FIX: usar getLocalDateStr
                                                    const isToday = fechaStr === getLocalDateStr(new Date());
                                                    return (
                                                        <button
                                                            key={idx}
                                                            onClick={() => handleClickDiaCalendarioModal(new Date(fecha))}
                                                            disabled={!mesActual || !esFechaValidaCalendario(fecha)}
                                                            className={`h-10 w-10 rounded-full flex items-center justify-center transition-all text-base
                                                                ${!mesActual ? 'text-gray-300' : ''}
                                                                ${isSelected ? 'text-white font-bold' : inRange ? 'text-white font-semibold' : ''}
                                                                ${isToday ? 'border-2' : ''}
                                                                ${!esFechaValidaCalendario(fecha) ? 'opacity-40 cursor-not-allowed' : 'hover:opacity-80'}
                                                            `}
                                                            style={{
                                                                backgroundColor: isSelected ? themeMainColor : inRange ? `${themeMainColor}40` : 'transparent',
                                                                borderColor: isToday ? themeMainColor : 'transparent',
                                                                outline: isSelected ? `2px solid ${themeMainColor}` : undefined
                                                            }}
                                                        >
                                                            {fecha.getDate()}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            <div className="flex gap-3 mt-4 w-full">
                                                <button onClick={limpiarSeleccionCalendario} className="flex-1 text-sm px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 font-medium transition-colors">Limpiar</button>
                                                <button onClick={() => setShowCalendario(false)} className="flex-1 text-sm px-4 py-2 rounded-lg text-white hover:brightness-90 font-medium transition-all" style={{ backgroundColor: themeMainColor }}>Listo</button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="p-3 rounded-lg" style={{ background: `${themeMainColor}15`, borderLeft: `4px solid ${themeMainColor}` }}>
                                <p className="text-xs font-medium" style={{ color: themeMainColor }}>
                                    📊 {ventas.filter(v => {
                                        // ✅ FIX
                                        const f = getFechaStrLocal(v.fecha);
                                        return f >= fechaDesde && f <= fechaHasta;
                                    }).length} ventas en este rango
                                </p>
                            </div>
                        </div>

                        <div className="space-y-3 pt-2 border-t border-primary-200">
                            <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Opciones del PDF</h4>

                            <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-2">Nombre del archivo</label>
                                <input
                                    type="text"
                                    value={nombreArchivo}
                                    onChange={(e) => setNombreArchivo(e.target.value)}
                                    placeholder="Ej: Reporte_Ventas_Enero"
                                    className="w-full px-4 py-2.5 rounded-lg border-2 border-primary-200 focus:border-blue-400 focus:outline-none text-sm"
                                />
                                <p className="text-xs text-gray-500 mt-1">Se agregará .pdf automáticamente</p>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-600 mb-2">Color principal</label>
                                <div className="flex gap-2 flex-wrap">
                                    {['#ec4899', '#3b82f6', '#10b981', '#f97316', '#64748b'].map(color => (
                                        <button
                                            key={color}
                                            onClick={() => setColorPDF(color)}
                                            className={`w-10 h-10 rounded-lg transition-all border-2 ${colorPDF === color ? 'border-primary-600 scale-110' : 'border-transparent hover:scale-105'}`}
                                            style={{ backgroundColor: color }}
                                            title={`Color ${color}`}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex-shrink-0 bg-gray-50 border-t border-primary-200 px-4 sm:px-6 py-4 flex gap-3">
                        <button
                            onClick={onClose}
                            className="flex-1 px-4 py-3 rounded-lg border-2 border-primary-200 text-gray-700 font-semibold hover:bg-gray-100 transition-all active:scale-95"
                        >
                            Cancelar
                        </button>
                        <button
                            onClick={() => { onGenerar(fechaDesde, fechaHasta, colorPDF, nombreArchivo); }}
                            className="flex-1 text-white px-6 py-3 rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all active:scale-95 flex items-center justify-center gap-2"
                            style={{ background: themeMainColor }}
                        >
                            <Download size={18} />
                            Generar PDF
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}


// Hooks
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

const useVentas = () => {
    const { currentBusiness, getCollectionPath } = useBusiness();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!currentBusiness?.id) {
            setData([]);
            setLoading(false);
            return;
        }

        if (data.length === 0) {
            setLoading(true);
        }

        const collectionRef = collection(db, getCollectionPath('ventas'));

        const unsubscribe = onSnapshot(collectionRef, (snapshot) => {
            const ventas = snapshot.docs
                .map(doc => ({ id: doc.id, ...doc.data() }))
                .sort((a, b) => {
                    // Ordenar por createdAt si existe, si no por fecha, si no por id
                    const getTs = (v) => {
                        if (v.createdAt?.seconds) return v.createdAt.seconds;
                        if (v.createdAt) return new Date(v.createdAt).getTime() / 1000;
                        if (v.fecha?.seconds) return v.fecha.seconds;
                        if (v.fecha) return new Date(v.fecha).getTime() / 1000;
                        return 0;
                    };
                    return getTs(b) - getTs(a);
                });
            setData(ventas);
            setLoading(false);
            setError(null);
        }, (err) => {
            console.error('Error cargando ventas:', err);
            setError(err.message);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [currentBusiness?.id, getCollectionPath]);

    const deleteVenta = async (id) => {
        if (!currentBusiness?.id) throw new Error('No hay negocio seleccionado');
        const docRef = doc(db, getCollectionPath('ventas'), id);
        return await deleteDoc(docRef);
    };

    return { data, loading, error, deleteVenta };
};

export default function HistorialVentas() {
    const { data: ventas, deleteVenta, loading: loadingVentas, error } = useVentas();

    const [mesCalendario, setMesCalendario] = useState(new Date());
    const [rangoCalendario, setRangoCalendario] = useState({ inicio: null, fin: null });
    const [modoFlexibilidad, setModoFlexibilidad] = useState('exactas');
    const [hoveredDate, setHoveredDate] = useState(null);

    // ✅ FIX: ventasPorDia usa getFechaStrLocal para indexar correctamente
    const ventasPorDia = useMemo(() => {
        const map = {};
        ventas.forEach(venta => {
            const fecha = getFechaStrLocal(venta.fecha);
            if (!map[fecha]) {
                map[fecha] = { total: 0, directas: 0, cotizaciones: 0, ingresos: 0 };
            }
            map[fecha].total++;
            map[fecha].ingresos += parseFloat(venta.total) || 0;
            if (venta.origenCotizacion) {
                map[fecha].cotizaciones++;
            } else {
                map[fecha].directas++;
            }
        });
        return map;
    }, [ventas]);

    const maxVentasDia = useMemo(() => {
        return Math.max(...Object.values(ventasPorDia).map(d => d.total), 1);
    }, [ventasPorDia]);

    const totalesRangoCalendario = useMemo(() => {
        if (!rangoCalendario.inicio || !rangoCalendario.fin) {
            return { total: 0, directas: 0, cotizaciones: 0 };
        }
        // ✅ FIX
        const inicio = getLocalDateStr(rangoCalendario.inicio);
        const fin = getLocalDateStr(rangoCalendario.fin);
        const ventasRango = ventas.filter(v => {
            const fechaVenta = getFechaStrLocal(v.fecha);
            return fechaVenta >= inicio && fechaVenta <= fin;
        });
        return {
            total: ventasRango.length,
            directas: ventasRango.filter(v => !v.origenCotizacion).length,
            cotizaciones: ventasRango.filter(v => v.origenCotizacion).length
        };
    }, [rangoCalendario, ventas]);

    const generarDiasCalendario = (mes) => {
        const primerDia = new Date(mes.getFullYear(), mes.getMonth(), 1);
        const ultimoDia = new Date(mes.getFullYear(), mes.getMonth() + 1, 0);
        const diasMesAnterior = primerDia.getDay() === 0 ? 6 : primerDia.getDay() - 1;
        const dias = [];
        for (let i = diasMesAnterior - 1; i >= 0; i--) {
            const fecha = new Date(primerDia);
            fecha.setDate(fecha.getDate() - (i + 1));
            dias.push({ fecha, mesActual: false });
        }
        for (let i = 1; i <= ultimoDia.getDate(); i++) {
            const fecha = new Date(mes.getFullYear(), mes.getMonth(), i);
            dias.push({ fecha, mesActual: true });
        }
        const diasRestantes = 42 - dias.length;
        for (let i = 1; i <= diasRestantes; i++) {
            const fecha = new Date(ultimoDia);
            fecha.setDate(fecha.getDate() + i);
            dias.push({ fecha, mesActual: false });
        }
        return dias;
    };

    const mesAnteriorCalendario = () => {
        setMesCalendario(new Date(mesCalendario.getFullYear(), mesCalendario.getMonth() - 1, 1));
    };
    const mesSiguienteCalendario = () => {
        setMesCalendario(new Date(mesCalendario.getFullYear(), mesCalendario.getMonth() + 1, 1));
    };
    const esFechaValidaCalendario = (fecha) => {
        const hoy = new Date();
        hoy.setHours(23, 59, 59, 999);
        if (fecha > hoy) return false;
        if (fechaPrimeraVenta) {
            const primeraVenta = new Date(fechaPrimeraVenta);
            if (fecha < primeraVenta) return false;
        }
        return true;
    };
    const handleClickDiaCalendario = (fecha) => {
        if (!esFechaValidaCalendario(fecha)) return;
        if (modoFlexibilidad === 'exactas') {
            if (!rangoCalendario.inicio || (rangoCalendario.inicio && rangoCalendario.fin)) {
                setRangoCalendario({ inicio: fecha, fin: null });
            } else if (rangoCalendario.inicio && !rangoCalendario.fin) {
                if (fecha >= rangoCalendario.inicio) {
                    setRangoCalendario({ ...rangoCalendario, fin: fecha });
                    aplicarRangoCalendario(rangoCalendario.inicio, fecha);
                } else {
                    setRangoCalendario({ inicio: fecha, fin: rangoCalendario.inicio });
                    aplicarRangoCalendario(fecha, rangoCalendario.inicio);
                }
            }
        } else {
            const dias = parseInt(modoFlexibilidad.replace('dias', ''));
            const inicio = new Date(fecha);
            inicio.setDate(inicio.getDate() - dias);
            const fin = new Date(fecha);
            fin.setDate(fin.getDate() + dias);
            setRangoCalendario({ inicio, fin });
            aplicarRangoCalendario(inicio, fin);
        }
    };
    const aplicarRangoCalendario = (inicio, fin) => {
        // ✅ FIX
        const fechaInicioStr = getLocalDateStr(inicio);
        const fechaFinStr = getLocalDateStr(fin);
        const validacion = validarRangoFechas(fechaInicioStr, fechaFinStr);
        if (!validacion.valido) {
            setErrorModal({ isOpen: true, message: validacion.error });
            return;
        }
        setFechaDesde(fechaInicioStr);
        setFechaHasta(fechaFinStr);
        setOrigenRango('personalizado');
    };
    const estaEnRangoCalendario = (fecha) => {
        if (!rangoCalendario.inicio) return false;
        const fin = rangoCalendario.fin || hoveredDate;
        if (!fin) return fecha.toDateString() === rangoCalendario.inicio.toDateString();
        const fechaNormalizada = new Date(fecha);
        fechaNormalizada.setHours(0, 0, 0, 0);
        const inicioNormalizado = new Date(rangoCalendario.inicio);
        inicioNormalizado.setHours(0, 0, 0, 0);
        const finNormalizado = new Date(fin);
        finNormalizado.setHours(0, 0, 0, 0);
        const menor = inicioNormalizado < finNormalizado ? inicioNormalizado : finNormalizado;
        const mayor = inicioNormalizado > finNormalizado ? inicioNormalizado : finNormalizado;
        return fechaNormalizada >= menor && fechaNormalizada <= mayor;
    };
    const esInicioRangoCalendario = (fecha) => {
        if (!rangoCalendario.inicio) return false;
        return fecha.toDateString() === rangoCalendario.inicio.toDateString();
    };
    const esFinRangoCalendario = (fecha) => {
        if (!rangoCalendario.fin) return false;
        return fecha.toDateString() === rangoCalendario.fin.toDateString();
    };
    const getIntensidadColor = (fecha) => {
        // ✅ FIX
        const fechaStr = getLocalDateStr(fecha);
        const datos = ventasPorDia[fechaStr];
        if (!datos) return null;
        const intensidad = datos.total / maxVentasDia;
        const opacity = 0.2 + (intensidad * 0.6);
        return {
            backgroundColor: `${themeColor}${Math.round(opacity * 255).toString(16).padStart(2, '0')}`,
            ventas: datos
        };
    };
    const limpiarSeleccionCalendario = () => {
        setRangoCalendario({ inicio: null, fin: null });
        setModoFlexibilidad('exactas');
        setOrigenRango(null);
    };
    const setRangoEstaSemana = () => {
        const hoy = new Date();
        const diaSemana = hoy.getDay();
        const diasDesdeInicio = diaSemana === 0 ? 6 : diaSemana - 1;
        const inicioSemana = new Date(hoy);
        inicioSemana.setDate(hoy.getDate() - diasDesdeInicio);
        // ✅ FIX
        setFechaDesde(getLocalDateStr(inicioSemana));
        setFechaHasta(getLocalDateStr(hoy));
        setRangoCalendario({ inicio: null, fin: null });
        setModoFlexibilidad('exactas');
        setOrigenRango('esta-semana');
    };
    const setRangoEsteMes = () => {
        const hoy = new Date();
        const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        // ✅ FIX
        setFechaDesde(getLocalDateStr(inicioMes));
        setFechaHasta(getLocalDateStr(hoy));
        setRangoCalendario({ inicio: null, fin: null });
        setModoFlexibilidad('exactas');
        setOrigenRango('este-mes');
    };
    const setRangoEsteAnio = () => {
        const hoy = new Date();
        if (ventas.length === 0) return;
        const fechas = ventas.map(v => new Date(v.fecha).getTime());
        const fechaMasAntigua = new Date(Math.min(...fechas));
        const anioVentaAntigua = fechaMasAntigua.getFullYear();
        let inicioAnio;
        if (anioVentaAntigua === hoy.getFullYear()) {
            inicioAnio = new Date(hoy.getFullYear(), 0, 1);
        } else {
            inicioAnio = new Date(anioVentaAntigua, 0, 1);
        }
        // ✅ FIX
        setFechaDesde(getLocalDateStr(inicioAnio));
        setFechaHasta(getLocalDateStr(hoy));
        setRangoCalendario({ inicio: null, fin: null });
        setModoFlexibilidad('exactas');
        setOrigenRango('este-anio');
    };
    const { currentBusiness } = useBusiness();
    const { currentTheme, themes } = useTheme();
    const themeColor = {
        rosa: '#ec4899',
        azul: '#3b82f6',
        verde: '#10b981',
        naranja: '#f97316',
        gris: '#64748b'
    }[currentTheme] || '#3b82f6';
    const { data: productos, loading: loadingProductos } = useProductos();
    const { data: costosFijos } = useCostosFijos();
    const navigate = useNavigate();

    const [showCalendario, setShowCalendario] = useState(false);
    // ✅ FIX: fechaDesde inicial con fecha local
    const [fechaDesde, setFechaDesde] = useState(() => {
        const hoy = new Date();
        const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        return getLocalDateStr(inicioMes);
    });
    // ✅ FIX: fechaHasta inicial con fecha local
    const [fechaHasta, setFechaHasta] = useState(getLocalDateStr(new Date()));
    const [tabActiva, setTabActiva] = useState("todas");
    const [tipoGraficoTorta, setTipoGraficoTorta] = useState("tipo");
    const [origenRango, setOrigenRango] = useState('este-mes');
    const [ventaDetalle, setVentaDetalle] = useState(null);
    const [showDetalleModal, setShowDetalleModal] = useState(false);
    const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: "", message: "", onConfirm: null });
    const [successModal, setSuccessModal] = useState({ isOpen: false, title: "", message: "" });
    const [showModalPDF, setShowModalPDF] = useState(false);
    const [showInfoModal, setShowInfoModal] = useState(false);
    const [errorModal, setErrorModal] = useState({ isOpen: false, message: "" });
    const [showModalQR, setShowModalQR] = useState(false);
    const [reporteParaQR, setReporteParaQR] = useState(null);
    const [showDesglosePeriodo, setShowDesglosePeriodo] = useState(false);

    const [paginaActual, setPaginaActual] = useState(1);
    const [filaExpandida, setFilaExpandida] = useState(null);
    const VENTAS_POR_PAGINA = 20;

    const handleFechaDesdeChange = (e) => {
        const nuevaFecha = e.target.value;
        const validacion = validarRangoFechas(nuevaFecha, fechaHasta);
        if (!validacion.valido) {
            setErrorModal({ isOpen: true, message: validacion.error });
            return;
        }
        setFechaDesde(nuevaFecha);
    };

    const handleFechaHastaChange = (e) => {
        const nuevaFecha = e.target.value;
        const validacion = validarRangoFechas(fechaDesde, nuevaFecha);
        if (!validacion.valido) {
            setErrorModal({ isOpen: true, message: validacion.error });
            return;
        }
        setFechaHasta(nuevaFecha);
    };

    const generarPDFProfesional = async (fechaDesde, fechaHasta, colorPDF, nombreArchivo) => {
        try {
            // ✅ FIX: usar getFechaStrLocal para filtrar ventas del PDF
            const ventasFiltradas = ventas.filter(venta => {
                const fechaVenta = getFechaStrLocal(venta.fecha);
                return fechaVenta >= fechaDesde && fechaVenta <= fechaHasta;
            });

            if (ventasFiltradas.length === 0) {
                setSuccessModal({ isOpen: true, title: "Sin datos", message: "No hay ventas en el rango de fechas seleccionado." });
                setShowModalPDF(false);
                return;
            }

            const doc = new jsPDF();
            const hexToRgb = (hex) => {
                const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
                return result ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)] : [59, 130, 246];
            };
            const colorRGB = hexToRgb(colorPDF);
            const marginLeft = 15;
            const marginRight = 15;
            const contentWidth = 180;

            doc.setFillColor(...colorRGB);
            doc.rect(0, 0, 210, 50, 'F');

            const logoUrl = currentBusiness?.logoUrl;
            if (logoUrl && window.location.hostname !== 'localhost') {
                try {
                    const img = new Image();
                    img.crossOrigin = 'anonymous';
                    await new Promise((resolve, reject) => {
                        const timeout = setTimeout(() => reject(new Error('Timeout')), 3000);
                        img.onload = () => { clearTimeout(timeout); try { doc.addImage(img, 'PNG', marginLeft, 10, 30, 30); resolve(); } catch (e) { reject(e); } };
                        img.onerror = () => { clearTimeout(timeout); reject(); };
                        img.src = logoUrl;
                    });
                } catch (e) { }
            }

            doc.setTextColor(255, 255, 255);
            doc.setFontSize(24);
            doc.setFont(undefined, 'bold');
            const xTitulo = logoUrl ? 50 : marginLeft;
            doc.text(currentBusiness?.name?.toUpperCase() || 'MI NEGOCIO', xTitulo, 22);
            doc.setFontSize(14);
            doc.setFont(undefined, 'normal');
            doc.text('REPORTE DE VENTAS', xTitulo, 33);
            const fechaGeneracion = new Date().toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' });
            doc.setFontSize(9);
            doc.text(`Generado: ${fechaGeneracion}`, 195, 43, { align: 'right' });

            let y = 60;

            doc.setFillColor(...colorRGB);
            doc.roundedRect(marginLeft, y, contentWidth, 24, 3, 3, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(13);
            doc.setFont(undefined, 'bold');
            doc.text('PERÍODO DE ANÁLISIS', marginLeft + contentWidth / 2, y + 8, { align: 'center' });
            doc.text(`${formatearFechaCompleta(fechaDesde)} - ${formatearFechaCompleta(fechaHasta)}`, marginLeft + contentWidth / 2, y + 18, { align: 'center' });
            y += 32;

            const totalVentas = ventasFiltradas.reduce((sum, v) => sum + (v.total || 0), 0);
            const totalGanancias = ventasFiltradas.reduce((sum, v) => sum + (v.gananciaTotal || 0), 0);
            const totalCostos = ventasFiltradas.reduce((sum, v) => sum + (v.costoTotal || 0), 0);
            const cantidadVentas = ventasFiltradas.length;
            const ventasDirectas = ventasFiltradas.filter(v => !v.origenCotizacion).length;
            const ventasCotizaciones = ventasFiltradas.filter(v => v.origenCotizacion).length;

            autoTable(doc, {
                startY: y,
                head: [[{ content: 'RESUMEN GENERAL', colSpan: 2, styles: { halign: 'center', fillColor: colorRGB, textColor: [255, 255, 255], fontSize: 13, fontStyle: 'bold', cellPadding: 5 } }]],
                body: [
                    ['Total de Ventas', cantidadVentas.toString()],
                    ['Ventas Directas', ventasDirectas.toString()],
                    ['Cotizaciones', ventasCotizaciones.toString()],
                    ['Ingresos Totales', `${Math.round(totalVentas).toLocaleString('es-AR')}`],
                    ['Costos Totales', `${Math.round(totalCostos).toLocaleString('es-AR')}`],
                    ['Ganancia Total', `${Math.round(totalGanancias).toLocaleString('es-AR')}`],
                    ['Promedio por Venta', `${Math.round(totalVentas / cantidadVentas).toLocaleString('es-AR')}`],
                    ['Margen de Ganancia', `${((totalGanancias / totalVentas) * 100).toFixed(1)}%`]
                ],
                theme: 'grid',
                headStyles: { fillColor: colorRGB, halign: 'center', fontSize: 16, fontStyle: 'bold', textColor: [255, 255, 255], cellPadding: 10 },
                bodyStyles: { fontSize: 11, cellPadding: 4, halign: 'center', valign: 'middle', fontStyle: 'bold', textColor: [60, 60, 60] },
                columnStyles: {
                    0: { cellWidth: contentWidth * 0.5, halign: 'center', fontStyle: 'bold', textColor: [60, 60, 60] },
                    1: { cellWidth: contentWidth * 0.5, halign: 'center', fontStyle: 'bold', textColor: colorRGB }
                },
                margin: { left: marginLeft, right: marginRight },
                tableWidth: contentWidth
            });

            const dividerY = doc.lastAutoTable.finalY + 8;
            doc.setDrawColor(...colorRGB);
            doc.setLineWidth(1.2);
            doc.line(marginLeft, dividerY, marginLeft + contentWidth, dividerY);
            y = doc.lastAutoTable.finalY + 20;

            const ventasDirectasPDF = ventasFiltradas.filter(v => !v.origenCotizacion).sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
            const tableDirectas = [];
            ventasDirectasPDF.forEach((venta) => {
                const productosTexto = (venta.items || []).map(item => `${item.producto || '-'} x${item.cantidad?.toString() || '1'}`).join('\n');
                const totalVenta = (venta.items || []).reduce((sum, item) => sum + (item.subtotal || (item.precioUnitario * item.cantidad) || item.total || 0), 0);
                const costoTotalVenta = (venta.items || []).reduce((sum, item) => { const costoUnitario = item.productoSnapshot?.costo || item.costo || 0; return sum + (costoUnitario * (item.cantidad || 1)); }, 0);
                const gananciaVenta = totalVenta - costoTotalVenta;
                tableDirectas.push([formatearFechaCompleta(venta.fecha), productosTexto, (venta.metodoPago || 'Efectivo').charAt(0).toUpperCase() + (venta.metodoPago || 'Efectivo').slice(1), `$${Math.round(totalVenta).toLocaleString('es-AR')}`, `$${Math.round(costoTotalVenta).toLocaleString('es-AR')}`, `$${Math.round(gananciaVenta).toLocaleString('es-AR')}`]);
            });

            doc.addPage();
            y = 20;
            const fontSize = 14;
            doc.setFontSize(fontSize);
            doc.setFont(undefined, 'bold');
            const textDims = doc.getTextDimensions('VENTAS DIRECTAS');
            const textHeight = textDims.h;
            const boxHeight = textHeight + 4;
            doc.setFillColor(...colorRGB);
            doc.roundedRect(marginLeft, y, contentWidth, boxHeight, 3, 3, 'F');
            doc.setTextColor(255, 255, 255);
            doc.text('VENTAS DIRECTAS', marginLeft + contentWidth / 2, y + (boxHeight / 2) + (textHeight / 2) - 1, { align: 'center' });
            y = y + boxHeight + 8;

            autoTable(doc, {
                startY: y,
                head: [[{ content: 'DETALLE DE VENTAS DIRECTAS', colSpan: 6, styles: { halign: 'center', fillColor: colorRGB, textColor: [255, 255, 255], fontSize: 11, fontStyle: 'bold', cellPadding: 2 } }], ['Fecha', 'Producto', 'Pago', 'Total', 'Costo', 'Ganancia']],
                body: tableDirectas,
                theme: 'grid',
                headStyles: { fillColor: colorRGB, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9, cellPadding: 2, halign: 'center', valign: 'middle' },
                bodyStyles: { fontSize: 9, textColor: [31, 41, 55], cellPadding: 2, lineColor: [220, 220, 220], lineWidth: 0.3, valign: 'middle', halign: 'center' },
                alternateRowStyles: { fillColor: [249, 250, 251] },
                columnStyles: { 0: { cellWidth: contentWidth * 0.15, halign: 'center', fontStyle: 'bold', fontSize: 9 }, 1: { cellWidth: contentWidth * 0.32, halign: 'center', fontSize: 9 }, 2: { cellWidth: contentWidth * 0.13, halign: 'center', fontSize: 9 }, 3: { cellWidth: contentWidth * 0.13, halign: 'center', fontStyle: 'bold', textColor: [16, 185, 129], fontSize: 9 }, 4: { cellWidth: contentWidth * 0.13, halign: 'center', textColor: [220, 38, 38], fontSize: 9 }, 5: { cellWidth: contentWidth * 0.14, halign: 'center', fontStyle: 'bold', textColor: [34, 197, 94], fontSize: 9 } },
                margin: { left: marginLeft, right: marginRight },
                tableWidth: contentWidth,
                didDrawCell: (data) => { if (data.section === 'head' && data.row.index === 0) { doc.setDrawColor(255, 255, 255); doc.setLineWidth(1); doc.line(data.cell.x, data.cell.y + data.cell.height, data.cell.x + data.cell.width, data.cell.y + data.cell.height); } }
            });

            const ventasDirectasData = ventasFiltradas.filter(v => !v.origenCotizacion);
            const totalVentasDirectas = ventasDirectasData.length;
            const ingresosDirectos = ventasDirectasData.reduce((sum, v) => sum + (v.total || 0), 0);
            const costosDirectos = ventasDirectasData.reduce((sum, v) => sum + (v.costoTotal || 0), 0);
            const gananciasDirectas = ventasDirectasData.reduce((sum, v) => sum + (v.gananciaTotal || 0), 0);
            const promedioDirectas = totalVentasDirectas > 0 ? (ingresosDirectos / totalVentasDirectas) : 0;
            const margenDirectas = ingresosDirectos > 0 ? ((gananciasDirectas / ingresosDirectos) * 100) : 0;

            y = doc.lastAutoTable.finalY + 10;
            autoTable(doc, {
                startY: y,
                head: [[{ content: 'RESUMEN DE VENTAS DIRECTAS', colSpan: 6, styles: { halign: 'center', fillColor: colorRGB, textColor: [255, 255, 255], fontSize: 11, fontStyle: 'bold', cellPadding: 2 } }], ['Ventas', 'Ingresos', 'Costos', 'Ganancia', 'Promedio', 'Margen']],
                body: [[totalVentasDirectas.toString(), `$${Math.round(ingresosDirectos).toLocaleString('es-AR')}`, `$${Math.round(costosDirectos).toLocaleString('es-AR')}`, `$${Math.round(gananciasDirectas).toLocaleString('es-AR')}`, `$${Math.round(promedioDirectas).toLocaleString('es-AR')}`, `${margenDirectas.toFixed(1)}%`]],
                theme: 'grid',
                headStyles: { fillColor: colorRGB, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9, cellPadding: 2, halign: 'center', valign: 'middle' },
                bodyStyles: { fontSize: 9, textColor: [31, 41, 55], cellPadding: 2, lineColor: [220, 220, 220], lineWidth: 0.3, valign: 'middle', halign: 'center', fontStyle: 'bold' },
                columnStyles: { 0: { cellWidth: contentWidth * 0.15, halign: 'center', textColor: colorRGB, fontSize: 9 }, 1: { cellWidth: contentWidth * 0.18, halign: 'center', textColor: [16, 185, 129], fontSize: 9 }, 2: { cellWidth: contentWidth * 0.17, halign: 'center', textColor: [220, 38, 38], fontSize: 9 }, 3: { cellWidth: contentWidth * 0.17, halign: 'center', textColor: [34, 197, 94], fontSize: 9 }, 4: { cellWidth: contentWidth * 0.17, halign: 'center', textColor: colorRGB, fontSize: 9 }, 5: { cellWidth: contentWidth * 0.16, halign: 'center', textColor: colorRGB, fontSize: 9 } },
                margin: { left: marginLeft, right: marginRight },
                tableWidth: contentWidth,
                didDrawCell: (data) => { if (data.section === 'head' && data.row.index === 0) { doc.setDrawColor(255, 255, 255); doc.setLineWidth(1); doc.line(data.cell.x, data.cell.y + data.cell.height, data.cell.x + data.cell.width, data.cell.y + data.cell.height); } }
            });

            let dividerY2 = doc.lastAutoTable.finalY + 10;
            doc.setDrawColor(...colorRGB);
            doc.setLineWidth(1.2);
            doc.line(marginLeft, dividerY2, marginLeft + contentWidth, dividerY2);

            let yCot = dividerY2 + 10;
            doc.setFontSize(fontSize);
            doc.setFont(undefined, 'bold');
            const textDimsCot = doc.getTextDimensions('COTIZACIONES');
            const textHeightCot = textDimsCot.h;
            const boxHeightCot = textHeightCot + 4;
            doc.setFillColor(...colorRGB);
            doc.roundedRect(marginLeft, yCot, contentWidth, boxHeightCot, 3, 3, 'F');
            doc.setTextColor(255, 255, 255);
            doc.text('COTIZACIONES', marginLeft + contentWidth / 2, yCot + (boxHeightCot / 2) + (textHeightCot / 2) - 1, { align: 'center' });
            yCot = yCot + boxHeightCot + 8;

            const ventasCotizacionesPDF = ventasFiltradas.filter(v => v.origenCotizacion).sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
            ventasCotizacionesPDF.forEach((venta, idx) => {
                const tableCotizacion = [];
                (venta.items || []).forEach(item => {
                    const precioTotal = item.subtotal || (item.precioUnitario * item.cantidad) || item.total || 0;
                    const costoUnitario = item.productoSnapshot?.costo || item.costo || 0;
                    const costoTotal = costoUnitario * (item.cantidad || 1);
                    const ganancia = precioTotal - costoTotal;
                    tableCotizacion.push([formatearFechaCompleta(venta.fecha), `${item.producto || item.nombre} x${item.cantidad?.toString() || '1'}`, (venta.metodoPago || 'Efectivo').charAt(0).toUpperCase() + (venta.metodoPago || 'Efectivo').slice(1), `$${Math.round(precioTotal).toLocaleString('es-AR')}`, `$${Math.round(costoTotal).toLocaleString('es-AR')}`, `$${Math.round(ganancia).toLocaleString('es-AR')}`]);
                });
                if (tableCotizacion.length > 0) {
                    let nombreCliente = venta.nombreCliente && venta.nombreCliente !== 'Cliente' ? venta.nombreCliente : (venta.cliente?.nombre || 'Cliente');
                    let telefonoCliente = venta.numeroTelefono || venta.cliente?.numeroTelefono || '';
                    autoTable(doc, {
                        startY: yCot,
                        head: [[{ content: `DETALLE DE COTIZACIÓN - ${nombreCliente}${telefonoCliente ? ' (' + telefonoCliente + ')' : ''}`, colSpan: 6, styles: { halign: 'center', fillColor: colorRGB, textColor: [255, 255, 255], fontSize: 11, fontStyle: 'bold', cellPadding: 2 } }], ['Fecha', 'Producto', 'Pago', 'Total', 'Costo', 'Ganancia']],
                        body: tableCotizacion,
                        theme: 'grid',
                        headStyles: { fillColor: colorRGB, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9, cellPadding: 2, halign: 'center', valign: 'middle' },
                        bodyStyles: { fontSize: 9, textColor: [31, 41, 55], cellPadding: 2, lineColor: [220, 220, 220], lineWidth: 0.3, valign: 'middle', halign: 'center' },
                        alternateRowStyles: { fillColor: [249, 250, 251] },
                        columnStyles: { 0: { cellWidth: contentWidth * 0.15, halign: 'center', fontStyle: 'bold', fontSize: 9 }, 1: { cellWidth: contentWidth * 0.32, halign: 'center', fontSize: 9 }, 2: { cellWidth: contentWidth * 0.13, halign: 'center', fontSize: 9 }, 3: { cellWidth: contentWidth * 0.13, halign: 'center', fontStyle: 'bold', textColor: [16, 185, 129], fontSize: 9 }, 4: { cellWidth: contentWidth * 0.13, halign: 'center', textColor: [220, 38, 38], fontSize: 9 }, 5: { cellWidth: contentWidth * 0.14, halign: 'center', fontStyle: 'bold', textColor: [34, 197, 94], fontSize: 9 } },
                        margin: { left: marginLeft, right: marginRight },
                        tableWidth: contentWidth,
                        didDrawCell: (data) => { if (data.section === 'head' && data.row.index === 0) { doc.setDrawColor(255, 255, 255); doc.setLineWidth(1); doc.line(data.cell.x, data.cell.y + data.cell.height, data.cell.x + data.cell.width, data.cell.y + data.cell.height); } }
                    });
                    yCot = doc.lastAutoTable.finalY + 10;
                }
            });

            const totalCotizaciones = ventasCotizacionesPDF.length;
            const ingresosCot = ventasCotizacionesPDF.reduce((sum, v) => sum + (v.total || 0), 0);
            const costosCot = ventasCotizacionesPDF.reduce((sum, v) => sum + (v.costoTotal || 0), 0);
            const gananciasCot = ventasCotizacionesPDF.reduce((sum, v) => sum + (v.gananciaTotal || 0), 0);
            const promedioCot = totalCotizaciones > 0 ? (ingresosCot / totalCotizaciones) : 0;
            const margenCot = ingresosCot > 0 ? ((gananciasCot / ingresosCot) * 100) : 0;

            autoTable(doc, {
                startY: yCot,
                head: [[{ content: 'RESUMEN DE COTIZACIONES', colSpan: 6, styles: { halign: 'center', fillColor: colorRGB, textColor: [255, 255, 255], fontSize: 11, fontStyle: 'bold', cellPadding: 2 } }], ['Ventas', 'Ingresos', 'Costos', 'Ganancia', 'Promedio', 'Margen']],
                body: [[totalCotizaciones.toString(), `$${Math.round(ingresosCot).toLocaleString('es-AR')}`, `$${Math.round(costosCot).toLocaleString('es-AR')}`, `$${Math.round(gananciasCot).toLocaleString('es-AR')}`, `$${Math.round(promedioCot).toLocaleString('es-AR')}`, `${margenCot.toFixed(1)}%`]],
                theme: 'grid',
                headStyles: { fillColor: colorRGB, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9, cellPadding: 2, halign: 'center', valign: 'middle' },
                bodyStyles: { fontSize: 9, textColor: [31, 41, 55], cellPadding: 2, lineColor: [220, 220, 220], lineWidth: 0.3, valign: 'middle', halign: 'center', fontStyle: 'bold' },
                columnStyles: { 0: { cellWidth: contentWidth * 0.15, halign: 'center', textColor: colorRGB, fontSize: 9 }, 1: { cellWidth: contentWidth * 0.18, halign: 'center', textColor: [16, 185, 129], fontSize: 9 }, 2: { cellWidth: contentWidth * 0.17, halign: 'center', textColor: [220, 38, 38], fontSize: 9 }, 3: { cellWidth: contentWidth * 0.17, halign: 'center', textColor: [34, 197, 94], fontSize: 9 }, 4: { cellWidth: contentWidth * 0.17, halign: 'center', textColor: colorRGB, fontSize: 9 }, 5: { cellWidth: contentWidth * 0.16, halign: 'center', textColor: colorRGB, fontSize: 9 } },
                margin: { left: marginLeft, right: marginRight },
                tableWidth: contentWidth,
                didDrawCell: (data) => { if (data.section === 'head' && data.row.index === 0) { doc.setDrawColor(255, 255, 255); doc.setLineWidth(1); doc.line(data.cell.x, data.cell.y + data.cell.height, data.cell.x + data.cell.width, data.cell.y + data.cell.height); } }
            });

            const totalPages = doc.internal.pages.length - 1;
            for (let i = 1; i <= totalPages; i++) {
                doc.setPage(i);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(9);
                doc.setTextColor(128, 128, 128);
                doc.text(`Página ${i} de ${totalPages}`, 210 / 2, 285, { align: 'center' });
            }

            const pdfBlob = doc.output('blob');
            const storagePath = `reportes/${currentBusiness?.id || 'negocio'}/${nombreArchivo}.pdf`;
            const pdfRef = ref(storage, storagePath);
            let pdfUrl = '';
            try {
                await uploadBytes(pdfRef, pdfBlob);
                pdfUrl = await getDownloadURL(pdfRef);
            } catch (err) {
                console.error('Error subiendo PDF a Storage:', err);
                setErrorModal({ isOpen: true, message: "No se pudo subir el PDF. Por favor, intentá nuevamente." });
                setShowModalPDF(false);
                return;
            }

            setReporteParaQR({ pdfUrl, nombreArchivo, fechaDesde, fechaHasta, ventasIncluidas: ventasFiltradas.length });
            setShowModalQR(true);
            setShowModalPDF(false);
        } catch (error) {
            console.error('Error generando PDF:', error);
            setErrorModal({ isOpen: true, message: "No se pudo generar el PDF. Por favor, intentá nuevamente." });
            setShowModalPDF(false);
        }
    };

    // ✅ FIX: fechaPrimeraVenta usando getFechaStrLocal
    const fechaPrimeraVenta = useMemo(() => {
        if (ventas.length === 0) return null;
        const fechas = ventas.map(v => new Date(v.fecha).getTime());
        const fechaMasAntigua = new Date(Math.min(...fechas));
        return getLocalDateStr(fechaMasAntigua);
    }, [ventas]);

    // ✅ FIX: ventasFiltradas usando getFechaStrLocal
    const ventasFiltradas = useMemo(() => {
        if (loadingVentas) return [];

        return ventas.filter(venta => {
            const fechaVenta = getFechaStrLocal(venta.fecha);
            const coincideFecha = fechaVenta >= fechaDesde && fechaVenta <= fechaHasta;

            const coincideTab = tabActiva === "todas" ||
                (tabActiva === "productos" && !venta.origenCotizacion) ||
                (tabActiva === "cotizaciones" && venta.origenCotizacion);

            return coincideFecha && coincideTab;
        });
    }, [ventas, fechaDesde, fechaHasta, tabActiva, loadingVentas]);

    const ingresosTotalesPeriodo = useMemo(() =>
        ventasFiltradas.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0),
        [ventasFiltradas]
    );
    const gananciaBrutaPeriodo = useMemo(() =>
        ventasFiltradas.reduce((sum, v) => sum + (v.gananciaTotal || 0), 0),
        [ventasFiltradas]
    );
    // ✅ FIX: costosFijosPeriodo ahora respeta fechaInicio/fechaFin de cada costo individual
    const costosFijosPeriodo = useMemo(() => {
        return calcularCostosFijosParaPeriodoLocal(costosFijos, fechaDesde, fechaHasta);
    }, [costosFijos, fechaDesde, fechaHasta]);
    const composicionPeriodo = useMemo(() => {
        const ventasDirectas = ventasFiltradas.filter(v => !v.origenCotizacion);
        const ventasCotizaciones = ventasFiltradas.filter(v => v.origenCotizacion);

        return {
            cantidadDirectas: ventasDirectas.length,
            cantidadCotizaciones: ventasCotizaciones.length,
            ingresosDirectas: ventasDirectas.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0),
            ingresosCotizaciones: ventasCotizaciones.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0),
        };
    }, [ventasFiltradas]);
    const costosProductosPeriodo = Math.max(ingresosTotalesPeriodo - gananciaBrutaPeriodo, 0);
    const costosTotalesPeriodo = costosFijosPeriodo + costosProductosPeriodo;
    const gananciaNetaPeriodo = gananciaBrutaPeriodo - costosFijosPeriodo;

    // Datos para gráfico de TORTA
    const datosTorta = useMemo(() => {
        if (tipoGraficoTorta === "tipo") {
            const ventasDirectas = ventasFiltradas.filter(v => !v.origenCotizacion);
            const ventasCotizaciones = ventasFiltradas.filter(v => v.origenCotizacion);
            const ingresosDirectos = ventasDirectas.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0);
            const ingresosCotizaciones = ventasCotizaciones.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0);
            if (ingresosDirectos === 0 && ingresosCotizaciones === 0) return [];
            return [
                { nombre: "Ventas Directas", valor: ingresosDirectos, color: "#3b82f6", cantidad: ventasDirectas.length },
                { nombre: "Cotizaciones", valor: ingresosCotizaciones, color: "#f97316", cantidad: ventasCotizaciones.length }
            ].filter(item => item.valor > 0);
        } else if (tipoGraficoTorta === "categoria") {
            const categorias = {};
            let tieneVentas = false;
            ventasFiltradas.forEach(venta => {
                venta.items?.forEach(item => {
                    let nombreCategoria;
                    const producto = productos.find(p => p.id === item.productoId || p.nombre === item.producto || p.nombre?.toLowerCase() === item.producto?.toLowerCase());
                    if (producto?.categoria) { nombreCategoria = producto.categoria; }
                    else if (item.esPersonalizado || item.tipo === 'personalizado') { nombreCategoria = "Productos Personalizados"; }
                    else { nombreCategoria = "Sin categoría"; }
                    const cantidad = parseFloat(item.cantidad) || 0;
                    const precio = parseFloat(item.precio || item.precioUnitario || item.precioVenta) || 0;
                    const ingresos = cantidad * precio;
                    if (ingresos > 0) {
                        tieneVentas = true;
                        if (!categorias[nombreCategoria]) { categorias[nombreCategoria] = { valor: 0, cantidad: 0 }; }
                        categorias[nombreCategoria].valor += ingresos;
                        categorias[nombreCategoria].cantidad += 1;
                    }
                });
            });
            if (!tieneVentas) return [];
            const colores = ["#3b82f6", "#f97316", "#8b5cf6", "#10b981", "#f59e0b", "#ec4899", "#06b6d4", "#ef4444", "#a855f7", "#14b8a6"];
            const resultado = Object.entries(categorias).filter(([_, data]) => data.valor > 0).sort((a, b) => b[1].valor - a[1].valor).map(([nombre, data], idx) => ({ nombre, valor: data.valor, cantidad: data.cantidad, color: colores[idx % colores.length] }));
            if (resultado.length === 1 && resultado[0].nombre === "Sin categoría") { resultado[0].sinCategoria = true; }
            return resultado;
        } else if (tipoGraficoTorta === "metodoPago") {
            const metodos = {};
            ventasFiltradas.forEach(venta => {
                const metodo = venta.metodoPago || "efectivo";
                if (!metodos[metodo]) { metodos[metodo] = { valor: 0, cantidad: 0 }; }
                metodos[metodo].valor += parseFloat(venta.total) || 0;
                metodos[metodo].cantidad += 1;
            });
            const coloresMetodo = { "efectivo": "#10b981", "tarjeta": "#3b82f6", "transferencia": "#8b5cf6", "mercadopago": "#06b6d4" };
            return Object.entries(metodos).filter(([_, data]) => data.valor > 0).map(([nombre, data]) => ({ nombre: nombre.charAt(0).toUpperCase() + nombre.slice(1), valor: data.valor, cantidad: data.cantidad, color: coloresMetodo[nombre] || "#6b7280" }));
        }
        return [];
    }, [ventasFiltradas, tipoGraficoTorta, productos]);

    const totalTorta = datosTorta.reduce((sum, item) => sum + item.valor, 0);

    // ✅ FIX: datosGrafico — todas las comparaciones de fecha usan getFechaStrLocal y getLocalDateStr
    const datosGrafico = useMemo(() => {
        if (!origenRango || !fechaDesde || !fechaHasta) return [];
        if (loadingVentas || ventasFiltradas.length === 0) return [];

        const desde = new Date(fechaDesde);
        const hasta = new Date(fechaHasta);
        const diffDias = Math.ceil((hasta - desde) / (1000 * 60 * 60 * 24)) + 1;

        if (origenRango === 'esta-semana') {
            const datosSemanales = [];
            const hoy = new Date();
            const diaSemana = hoy.getDay();
            const diasDesdeInicio = diaSemana === 0 ? 6 : diaSemana - 1;
            const inicioSemana = new Date(hoy);
            inicioSemana.setDate(hoy.getDate() - diasDesdeInicio);

            for (let i = 0; i < 7; i++) {
                const fecha = new Date(inicioSemana);
                fecha.setDate(inicioSemana.getDate() + i);
                // ✅ FIX: getLocalDateStr en lugar de toISOString
                const fechaStr = getLocalDateStr(fecha);

                const ventasDelDia = ventasFiltradas.filter(v => {
                    // ✅ FIX: getFechaStrLocal en lugar de toISOString
                    const fechaVenta = getFechaStrLocal(v.fecha);
                    return fechaVenta === fechaStr;
                });

                const nombresDias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
                datosSemanales.push({
                    periodo: fechaStr,
                    label: nombresDias[i],
                    tipo: 'dia',
                    ventasDirectas: ventasDelDia.filter(v => !v.origenCotizacion),
                    ventasCotizaciones: ventasDelDia.filter(v => v.origenCotizacion)
                });
            }
            return datosSemanales;
        }

        if (origenRango === 'este-mes') {
            const datos = [];
            // ✅ FIX: forzar hora local — si no, el 1° del mes se parsea como UTC
            // y cae en el mes anterior en Argentina, dejando el gráfico vacío.
            const hastaFecha = new Date(fechaHasta + 'T00:00:00');
            const mesInicio = hastaFecha.getMonth();
            const anioInicio = hastaFecha.getFullYear();
            const ultimoDiaDelMes = new Date(anioInicio, mesInicio + 1, 0).getDate();
            const semanasDefinicion = [
                { inicio: 1, fin: 7, label: '1-7' },
                { inicio: 8, fin: 14, label: '8-14' },
                { inicio: 15, fin: 21, label: '15-21' },
                { inicio: 22, fin: ultimoDiaDelMes, label: `22-${ultimoDiaDelMes}` }
            ];

            semanasDefinicion.forEach(semana => {
                const semanaInicio = new Date(anioInicio, mesInicio, semana.inicio);
                semanaInicio.setHours(0, 0, 0, 0);
                const semanaFin = new Date(anioInicio, mesInicio, semana.fin);
                semanaFin.setHours(23, 59, 59, 999);

                const ventasSemana = ventasFiltradas.filter(v => {
                    // ✅ FIX: comparar strings locales
                    const fechaVentaStr = getFechaStrLocal(v.fecha);
                    const inicioStr = getLocalDateStr(semanaInicio);
                    const finStr = getLocalDateStr(semanaFin);
                    return fechaVentaStr >= inicioStr && fechaVentaStr <= finStr;
                });

                datos.push({ periodo: `semana-${semana.inicio}`, label: semana.label, tipo: 'semana', ventasDirectas: ventasSemana.filter(v => !v.origenCotizacion), ventasCotizaciones: ventasSemana.filter(v => v.origenCotizacion) });
            });
            return datos;
        }

        if (origenRango === 'este-anio') {
            const datosAnnuales = [];
            const anioSeleccionado = new Date(fechaHasta + 'T00:00:00').getFullYear();
            for (let mes = 0; mes < 12; mes++) {
                const inicioMes = new Date(anioSeleccionado, mes, 1);
                const finMes = new Date(anioSeleccionado, mes + 1, 0);
                const ventasMes = ventasFiltradas.filter(v => {
                    // ✅ FIX
                    const fechaVentaStr = getFechaStrLocal(v.fecha);
                    const inicioStr = getLocalDateStr(inicioMes);
                    const finStr = getLocalDateStr(finMes);
                    return fechaVentaStr >= inicioStr && fechaVentaStr <= finStr;
                });
                const nombreMes = inicioMes.toLocaleDateString('es-AR', { month: 'short' }).toUpperCase();
                datosAnnuales.push({ periodo: `${anioSeleccionado}-${String(mes + 1).padStart(2, '0')}`, label: nombreMes, tipo: 'mes', ventasDirectas: ventasMes.filter(v => !v.origenCotizacion), ventasCotizaciones: ventasMes.filter(v => v.origenCotizacion) });
            }
            return datosAnnuales;
        }

        if (origenRango === 'personalizado') {
            if (diffDias <= 7) {
                const datos = [];
                const fechaInicio = new Date(fechaDesde + 'T00:00:00');
                const fechaFin = new Date(fechaHasta + 'T00:00:00');
                let fechaActual = new Date(fechaInicio);
                while (fechaActual <= fechaFin) {
                    // ✅ FIX
                    const fechaStr = getLocalDateStr(fechaActual);
                    const ventasDia = ventasFiltradas.filter(v => getFechaStrLocal(v.fecha) === fechaStr);
                    datos.push({ periodo: fechaStr, label: fechaActual.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }), tipo: 'dia', ventasDirectas: ventasDia.filter(v => !v.origenCotizacion), ventasCotizaciones: ventasDia.filter(v => v.origenCotizacion) });
                    fechaActual.setDate(fechaActual.getDate() + 1);
                }
                return datos;
            } else if (diffDias <= 30) {
                const datos = [];
                const fechaInicio = new Date(fechaDesde + 'T00:00:00');
                const fechaFin = new Date(fechaHasta + 'T23:59:59');
                let fechaActual = new Date(fechaInicio);
                while (fechaActual <= fechaFin) {
                    const diaSemana = fechaActual.getDay();
                    const diasDesdeInicio = diaSemana === 0 ? 6 : diaSemana - 1;
                    const inicioSemana = new Date(fechaActual);
                    inicioSemana.setDate(fechaActual.getDate() - diasDesdeInicio);
                    inicioSemana.setHours(0, 0, 0, 0);
                    const finSemana = new Date(inicioSemana);
                    finSemana.setDate(inicioSemana.getDate() + 6);
                    finSemana.setHours(23, 59, 59, 999);
                    const inicioReal = inicioSemana < fechaInicio ? fechaInicio : inicioSemana;
                    const finReal = finSemana > fechaFin ? fechaFin : finSemana;
                    // ✅ FIX
                    const inicioRealStr = getLocalDateStr(inicioReal);
                    const finRealStr = getLocalDateStr(finReal);
                    const ventasSemana = ventasFiltradas.filter(v => { const fv = getFechaStrLocal(v.fecha); return fv >= inicioRealStr && fv <= finRealStr; });
                    const labelInicio = inicioReal.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
                    const labelFin = finReal.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
                    datos.push({ periodo: `${inicioRealStr}_${finRealStr}`, label: `${labelInicio} - ${labelFin}`, tipo: 'semana', ventasDirectas: ventasSemana.filter(v => !v.origenCotizacion), ventasCotizaciones: ventasSemana.filter(v => v.origenCotizacion) });
                    fechaActual = new Date(finSemana);
                    fechaActual.setDate(fechaActual.getDate() + 1);
                }
                return datos;
            } else if (diffDias <= 365) {
                const meses = {};
                const fechaInicio = new Date(fechaDesde + 'T00:00:00');
                const fechaFin = new Date(fechaHasta + 'T00:00:00');
                const mesIterador = new Date(fechaInicio.getFullYear(), fechaInicio.getMonth(), 1);
                const mesFinal = fechaFin.getFullYear() * 12 + fechaFin.getMonth();
                while ((mesIterador.getFullYear() * 12 + mesIterador.getMonth()) <= mesFinal) {
                    const mesKey = `${mesIterador.getFullYear()}-${String(mesIterador.getMonth() + 1).padStart(2, '0')}`;
                    meses[mesKey] = { periodo: mesKey, label: mesIterador.toLocaleDateString('es-AR', { month: 'short', year: 'numeric' }), tipo: 'mes', ventasDirectas: [], ventasCotizaciones: [] };
                    mesIterador.setMonth(mesIterador.getMonth() + 1);
                }
                ventasFiltradas.forEach(venta => {
                    // ✅ FIX
                    const fechaVentaStr = getFechaStrLocal(venta.fecha);
                    const [anio, mes] = fechaVentaStr.split('-');
                    const mesKey = `${anio}-${mes}`;
                    if (meses[mesKey]) {
                        if (venta.origenCotizacion) { meses[mesKey].ventasCotizaciones.push(venta); }
                        else { meses[mesKey].ventasDirectas.push(venta); }
                    }
                });
                return Object.values(meses).sort((a, b) => a.periodo.localeCompare(b.periodo));
            } else {
                const anios = {};
                const fechaInicio = new Date(fechaDesde + 'T00:00:00');
                const fechaFin = new Date(fechaHasta + 'T00:00:00');
                for (let anio = fechaInicio.getFullYear(); anio <= fechaFin.getFullYear(); anio++) {
                    anios[anio.toString()] = { periodo: anio.toString(), label: anio.toString(), tipo: 'anio', ventasDirectas: [], ventasCotizaciones: [] };
                }
                ventasFiltradas.forEach(venta => {
                    // ✅ FIX
                    const anioKey = getFechaStrLocal(venta.fecha).split('-')[0];
                    if (anios[anioKey]) {
                        if (venta.origenCotizacion) { anios[anioKey].ventasCotizaciones.push(venta); }
                        else { anios[anioKey].ventasDirectas.push(venta); }
                    }
                });
                return Object.values(anios).sort((a, b) => a.periodo.localeCompare(b.periodo));
            }
        }

        return [];
    }, [ventasFiltradas, fechaDesde, fechaHasta, loadingVentas, origenRango]);

    const maxIngresosGrafico = useMemo(() => {
        return Math.max(...datosGrafico.map(dato => {
            const ingresosDirectos = dato.ventasDirectas.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0);
            const ingresosCotizaciones = dato.ventasCotizaciones.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0);
            return ingresosDirectos + ingresosCotizaciones;
        }), 0);
    }, [datosGrafico]);

    const eliminarVenta = (id, cliente) => {
        setConfirmModal({
            isOpen: true,
            title: "¿Eliminar venta?",
            message: `¿Estás seguro que deseas eliminar la venta de '${cliente}'?\n\nEsta acción no se puede deshacer.`,
            onConfirm: async () => {
                try {
                    await deleteVenta(id);
                    setSuccessModal({ isOpen: true, title: "¡Venta eliminada!", message: `La venta de ${cliente} fue eliminada exitosamente.` });
                } catch (error) {
                    setErrorModal({ isOpen: true, message: "No se pudo eliminar la venta. Por favor, intentá nuevamente." });
                }
            }
        });
    };

    const verDetalle = (venta) => {
        setVentaDetalle(venta);
        setShowDetalleModal(true);
    };

    const ventasPaginadas = useMemo(() => {
        const inicio = (paginaActual - 1) * VENTAS_POR_PAGINA;
        const fin = inicio + VENTAS_POR_PAGINA;
        return ventasFiltradas.slice(inicio, fin);
    }, [ventasFiltradas, paginaActual]);

    const totalPaginas = Math.ceil(ventasFiltradas.length / VENTAS_POR_PAGINA);

    // Si se borra la última venta de la última página (o cambia el filtrado), no dejar
    // la paginación apuntando a una página que ya no existe — se ve la tabla en blanco.
    useEffect(() => {
        if (totalPaginas > 0 && paginaActual > totalPaginas) {
            setPaginaActual(totalPaginas);
        } else if (totalPaginas === 0 && paginaActual !== 1) {
            setPaginaActual(1);
        }
    }, [totalPaginas, paginaActual]);

    const cambiarPagina = (nuevaPagina) => {
        setPaginaActual(nuevaPagina);
        setFilaExpandida(null);
    };

    useEffect(() => {
        setPaginaActual(1);
        setFilaExpandida(null);
    }, [fechaDesde, fechaHasta, tabActiva]);

    if (loadingVentas || loadingProductos) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-secondary-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary-500 border-t-transparent mx-auto mb-6"></div>
                    <p className="text-primary-600 font-semibold text-lg">Cargando historial...</p>
                </div>
            </div>
        );
    }

    if (error && ventas.length === 0 && !loadingVentas) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-secondary-50 p-4">
                <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md text-center">
                    <AlertTriangle className="h-16 w-16 text-red-400 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">No se pudo cargar el historial</h2>
                    <p className="text-gray-600 mb-6">Hubo un problema de conexión o permisos al traer tus ventas. Probá recargar la página.</p>
                    <button onClick={() => window.location.reload()} className="bg-primary-500 text-white px-6 py-3 rounded-lg hover:bg-primary-600 transition-all font-medium">Reintentar</button>
                </div>
            </div>
        );
    }

    if (ventas.length === 0 && !loadingVentas) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-secondary-50 p-4">
                <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md text-center">
                    <ShoppingCart className="h-16 w-16 text-primary-300 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">Aún no hay ventas</h2>
                    <p className="text-gray-600 mb-6">Registrá tu primera venta para comenzar a ver el historial y análisis.</p>
                    <button onClick={() => navigate('/app/ventas')} className="bg-primary-500 text-white px-6 py-3 rounded-lg hover:bg-primary-600 transition-all font-medium">Ir a Ventas</button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 p-4 sm:p-6">
            <ConfirmModal isOpen={confirmModal.isOpen} onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })} onConfirm={confirmModal.onConfirm} title={confirmModal.title} message={confirmModal.message} />
            <SuccessModal isOpen={successModal.isOpen} onClose={() => setSuccessModal({ ...successModal, isOpen: false })} title={successModal.title} message={successModal.message} />
            <ErrorModal isOpen={errorModal.isOpen} onClose={() => setErrorModal({ ...errorModal, isOpen: false })} message={errorModal.message} />
            <InfoModal isOpen={showInfoModal} onClose={() => setShowInfoModal(false)} />
            <ModalConfigPDFMejorado isOpen={showModalPDF} onClose={() => setShowModalPDF(false)} onGenerar={generarPDFProfesional} currentBusiness={currentBusiness} ventas={ventas} fechaPrimeraVenta={fechaPrimeraVenta} themeColor={themeColor} />
            <ModalQRCompartir isOpen={showModalQR} onClose={() => setShowModalQR(false)} cotizacion={reporteParaQR} currentBusiness={currentBusiness} />

            <div className="max-w-7xl mx-auto">
                {error && (
                    <div className="mb-4 flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                        <AlertTriangle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-red-800">
                            <span className="font-semibold">Hubo un problema actualizando el historial en vivo.</span> Lo que ves puede estar desactualizado — probá recargar la página.
                        </p>
                    </div>
                )}

                {/* HEADER */}
                <div className="bg-white rounded-2xl shadow-lg border border-primary-400 mb-6 overflow-hidden">
                    <div className="sm:hidden flex items-center gap-2 px-4 py-3 border-b border-primary-100">
                        <button onClick={() => navigate('/app/resumen')} className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors">
                            <ArrowLeft className="h-5 w-5" />
                            <span className="text-sm font-medium">Volver</span>
                        </button>
                    </div>

                    <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-4 sm:px-6 py-4 sm:py-5">
                        <div className="sm:hidden">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h1 className="text-xl font-bold text-white">Historial de Ventas</h1>
                                    <p className="text-primary-50 text-xs">Análisis completo y detallado</p>
                                </div>
                                <button onClick={() => setShowInfoModal(true)} className="bg-white bg-opacity-20 hover:bg-opacity-30 p-2.5 rounded-lg transition-all" title="Cómo usar Historial">
                                    <Info className="h-5 w-5 text-white" />
                                </button>
                            </div>
                        </div>
                        <div className="hidden sm:flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <button onClick={() => navigate('/app/resumen')} className="bg-white bg-opacity-20 hover:bg-opacity-30 p-3 rounded-xl transition-all duration-200 group">
                                    <ArrowLeft className="h-6 w-6 text-white group-hover:scale-110 transition-transform" />
                                </button>
                                <div>
                                    <h1 className="text-2xl font-bold text-white">Historial de Ventas</h1>
                                    <p className="text-primary-50 text-sm">Análisis completo y detallado</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button onClick={() => setShowInfoModal(true)} className="bg-white bg-opacity-20 hover:bg-opacity-30 p-3 rounded-xl transition-all duration-200 group" title="Cómo usar Historial">
                                    <Info className="h-6 w-6 text-white group-hover:scale-110 transition-transform" />
                                </button>
                                <button onClick={() => setShowModalPDF(true)} className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white px-4 py-2.5 rounded-lg transition-all flex items-center gap-2 font-medium">
                                    <Download size={18} />
                                    Exportar PDF
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="sm:hidden px-4 py-3 bg-gray-50 border-b border-primary-200">
                        <button onClick={() => setShowModalPDF(true)} className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold text-white shadow-lg hover:shadow-xl transition-all active:scale-95 duration-200 bg-gradient-to-r from-blue-500 to-purple-600">
                            <Download size={18} />
                            Exportar PDF Profesional
                        </button>
                    </div>

                    {/* FILTROS */}
                    <div className="p-4 sm:p-6 bg-gradient-to-b from-gray-50 to-white border-b border-primary-200">
                        {/* MOBILE */}
                        <div className="lg:hidden space-y-4">
                            <div className="flex gap-2">
                                {[
                                    { key: 'todas', label: 'Todas', icon: <TrendingUp size={14} /> },
                                    { key: 'productos', label: 'Productos', icon: <Package size={14} /> },
                                    { key: 'cotizaciones', label: 'Cotiz.', icon: <FileText size={14} /> }
                                ].map(tab => (
                                    <button key={tab.key} onClick={() => setTabActiva(tab.key)}
                                        className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-2.5 rounded-lg font-medium transition-all text-xs ${tabActiva === tab.key ? 'text-white shadow-lg' : 'bg-white text-gray-600 hover:bg-gray-100 border border-primary-200'}`}
                                        style={tabActiva === tab.key ? { backgroundColor: themeColor } : {}}>
                                        {tab.icon}<span>{tab.label}</span>
                                    </button>
                                ))}
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div className="px-3 py-2 bg-white rounded-lg border border-primary-200 shadow-sm">
                                    <span className="text-xs text-gray-500 block">Ventas</span>
                                    <span className="font-bold text-lg" style={{ color: themeColor }}>{ventasFiltradas.length}</span>
                                </div>
                                <div className="px-3 py-2 bg-white rounded-lg border border-primary-200 shadow-sm">
                                    <span className="text-xs text-gray-500 block">Período</span>
                                    <span className="font-medium text-sm text-gray-700">
                                        {origenRango === 'esta-semana' && 'Semana'}{origenRango === 'este-mes' && 'Mes'}{origenRango === 'este-anio' && 'Año'}{origenRango === 'personalizado' && 'Custom'}{!origenRango && '-'}
                                    </span>
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                                {[
                                    { key: 'esta-semana', label: 'Semana', fn: setRangoEstaSemana },
                                    { key: 'este-mes', label: 'Mes', fn: setRangoEsteMes },
                                    { key: 'este-anio', label: 'Año', fn: setRangoEsteAnio },
                                ].map(btn => (
                                    <button key={btn.key} onClick={btn.fn}
                                        className={`px-2 py-2 text-xs rounded-lg border transition-colors font-medium ${origenRango === btn.key ? 'border-2 bg-gray-100' : 'bg-white border-primary-200 hover:border-primary-400 text-gray-700'}`}
                                        style={origenRango === btn.key ? { borderColor: themeColor, color: themeColor } : {}}>
                                        {btn.label}
                                    </button>
                                ))}
                            </div>
                            <button onClick={() => setShowCalendario(!showCalendario)}
                                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-medium text-white shadow-md hover:shadow-lg transition-all text-sm"
                                style={{ backgroundColor: themeColor }}>
                                <Calendar size={16} />
                                <span>{showCalendario ? 'Ocultar calendario' : 'Ver calendario'}</span>
                            </button>
                        </div>

                        {/* DESKTOP */}
                        <div className="hidden lg:block">
                            <div className="flex items-center justify-between gap-4 mb-4">
                                <div className="flex gap-2">
                                    {[
                                        { key: 'todas', label: 'Todas', icon: <TrendingUp size={16} /> },
                                        { key: 'productos', label: 'Productos', icon: <Package size={16} /> },
                                        { key: 'cotizaciones', label: 'Cotizaciones', icon: <FileText size={16} /> }
                                    ].map(tab => (
                                        <button key={tab.key} onClick={() => setTabActiva(tab.key)}
                                            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all text-sm ${tabActiva === tab.key ? 'text-white shadow-lg' : 'bg-white text-gray-600 hover:bg-gray-100 border border-primary-200'}`}
                                            style={tabActiva === tab.key ? { backgroundColor: themeColor } : {}}>
                                            {tab.icon}<span>{tab.label}</span>
                                        </button>
                                    ))}
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="px-4 py-2 bg-white rounded-lg border border-primary-200 shadow-sm">
                                        <span className="text-sm text-gray-600">Ventas: </span>
                                        <span className="font-bold" style={{ color: themeColor }}>{ventasFiltradas.length}</span>
                                    </div>
                                    {(() => {
                                        if (origenRango === 'esta-semana') return <div className="flex items-center gap-1.5 px-3 py-2 bg-white rounded-lg border border-primary-200 shadow-sm text-xs font-medium text-gray-700"><Clock size={14} /><span>Esta semana (Lun-hoy)</span></div>;
                                        if (origenRango === 'este-mes') return <div className="flex items-center gap-1.5 px-3 py-2 bg-white rounded-lg border border-primary-200 shadow-sm text-xs font-medium text-gray-700"><BarChart3 size={14} /><span>Este mes (4 semanas)</span></div>;
                                        if (origenRango === 'este-anio') return <div className="flex items-center gap-1.5 px-3 py-2 bg-white rounded-lg border border-primary-200 shadow-sm text-xs font-medium text-gray-700"><Package size={14} /><span>Este año (12 meses)</span></div>;
                                        const desde = new Date(fechaDesde); const hasta = new Date(fechaHasta);
                                        const diffDias = Math.ceil((hasta - desde) / (1000 * 60 * 60 * 24)) + 1;
                                        let texto = 'Rango personalizado'; let icon = <TrendingUp size={14} />;
                                        if (diffDias <= 7) { texto += ' (por días)'; icon = <Clock size={14} />; }
                                        else if (diffDias <= 30) { texto += ' (por semanas)'; icon = <BarChart3 size={14} />; }
                                        else if (diffDias <= 365) { texto += ' (por meses)'; icon = <Package size={14} />; }
                                        else { texto += ' (por años)'; }
                                        return <div className="flex items-center gap-1.5 px-3 py-2 bg-white rounded-lg border border-primary-200 shadow-sm text-xs font-medium text-gray-700">{icon}<span>{texto}</span></div>;
                                    })()}
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="flex items-center gap-2 flex-1">
                                    <span className="text-sm font-medium text-gray-600">Período:</span>
                                    {[
                                        { key: 'esta-semana', label: 'Esta semana', fn: setRangoEstaSemana },
                                        { key: 'este-mes', label: 'Este mes', fn: setRangoEsteMes },
                                        { key: 'este-anio', label: 'Este año', fn: setRangoEsteAnio },
                                    ].map(btn => (
                                        <button key={btn.key} onClick={btn.fn}
                                            className={`px-3 py-1.5 text-sm rounded-lg border transition-colors font-medium ${origenRango === btn.key ? 'border-2 bg-opacity-10' : 'bg-white border-primary-200 hover:border-primary-400 text-gray-700'}`}
                                            style={origenRango === btn.key ? { borderColor: themeColor, color: themeColor, backgroundColor: `${themeColor}15` } : {}}>
                                            {btn.label}
                                        </button>
                                    ))}
                                </div>
                                <button onClick={() => setShowCalendario(!showCalendario)}
                                    className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-white shadow-md hover:shadow-lg transition-all"
                                    style={{ backgroundColor: themeColor }}>
                                    <Calendar size={18} />
                                    {showCalendario ? 'Ocultar calendario' : 'Ver calendario'}
                                </button>
                            </div>
                        </div>

                        {/* Modal Calendario */}
                        {showCalendario && (
                            <>
                                <style>{`body { overflow: hidden !important; }`}</style>
                                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center z-[60]">
                                    <div className="bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl shadow-2xl max-h-[90vh] overflow-hidden animate-scale-in flex flex-col">
                                        <div className="flex-shrink-0 bg-white border-b border-primary-200 px-4 py-3 sm:px-6 sm:py-4 rounded-t-2xl">
                                            <div className="flex items-center justify-between">
                                                <h3 className="text-base sm:text-xl font-bold text-gray-800">Seleccionar período</h3>
                                                <button onClick={() => setShowCalendario(false)} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"><X size={20} /></button>
                                            </div>
                                        </div>
                                        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                                            <div className="flex items-center justify-between mb-3 sm:mb-4">
                                                <button onClick={mesAnteriorCalendario} className="p-2 hover:bg-gray-100 rounded-lg transition-colors"><ChevronLeft size={18} className="text-gray-600" /></button>
                                                <h3 className="text-sm sm:text-lg font-bold text-gray-800 capitalize">{mesCalendario.toLocaleString('es-AR', { month: 'long', year: 'numeric' }).replace(' de ', ' ')}</h3>
                                                <button onClick={mesSiguienteCalendario} className="p-2 hover:bg-gray-100 rounded-lg transition-colors"><ChevronRight size={18} className="text-gray-600" /></button>
                                            </div>
                                            <div className="grid grid-cols-7 gap-0.5 sm:gap-1 mb-1 sm:mb-2">
                                                {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
                                                    <div key={i} className="text-[10px] sm:text-xs font-semibold text-gray-500 text-center py-1 sm:py-2">
                                                        <span className="sm:hidden">{d}</span>
                                                        <span className="hidden sm:inline">{["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"][i]}</span>
                                                    </div>
                                                ))}
                                            </div>
                                            <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
                                                {generarDiasCalendario(mesCalendario).map(({ fecha, mesActual }, idx) => {
                                                    // ✅ FIX: getLocalDateStr para el calendario
                                                    const fechaStr = getLocalDateStr(fecha);
                                                    const datosVentas = ventasPorDia[fechaStr];
                                                    const enRango = estaEnRangoCalendario(fecha);
                                                    const inicioRango = esInicioRangoCalendario(fecha);
                                                    const finRango = esFinRangoCalendario(fecha);
                                                    const valida = esFechaValidaCalendario(fecha);
                                                    // ✅ FIX
                                                    const hoy = fecha.toDateString() === new Date().toDateString();

                                                    let bgColor = 'transparent';
                                                    if (enRango && valida) {
                                                        bgColor = themeColor;
                                                    } else if (datosVentas && mesActual) {
                                                        const intensidad = Math.min(datosVentas.total / maxVentasDia, 1);
                                                        const opacity = 0.1 + (intensidad * 0.15);
                                                        const hex = themeColor.replace('#', '');
                                                        const r = parseInt(hex.substring(0, 2), 16);
                                                        const g = parseInt(hex.substring(2, 4), 16);
                                                        const b = parseInt(hex.substring(4, 6), 16);
                                                        bgColor = `rgba(${r}, ${g}, ${b}, ${opacity})`;
                                                    }

                                                    return (
                                                        <button key={idx} disabled={!valida || !mesActual}
                                                            onClick={() => handleClickDiaCalendario(fecha)}
                                                            onMouseEnter={() => modoFlexibilidad === 'exactas' && rangoCalendario.inicio && !rangoCalendario.fin && setHoveredDate(fecha)}
                                                            onMouseLeave={() => setHoveredDate(null)}
                                                            className={`relative h-9 sm:h-11 rounded-md sm:rounded-lg transition-all text-xs sm:text-sm ${!mesActual ? 'text-gray-300' : 'text-gray-700'} ${!valida ? 'cursor-not-allowed opacity-40' : 'cursor-pointer active:scale-95'} ${enRango && valida ? 'text-white font-bold shadow-sm' : ''} ${hoy && valida ? 'ring-2 ring-blue-400' : ''} ${(inicioRango || finRango) && valida ? 'ring-2' : ''}`}
                                                            style={{ backgroundColor: bgColor, ringColor: (inicioRango || finRango) ? themeColor : undefined }}>
                                                            {fecha.getDate()}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            {rangoCalendario.inicio && rangoCalendario.fin && (
                                                <div className="mt-3 sm:mt-4 p-2.5 sm:p-3 rounded-lg" style={{ backgroundColor: `${themeColor}10` }}>
                                                    <div className="text-center sm:text-left">
                                                        <div className="text-xs sm:text-sm mb-1 sm:mb-0">
                                                            <span className="text-gray-600">Rango: </span>
                                                            <span className="font-bold" style={{ color: themeColor }}>
                                                                {rangoCalendario.inicio.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}
                                                                {' - '}
                                                                {rangoCalendario.fin.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center justify-center sm:justify-start gap-2 sm:gap-3 text-[10px] sm:text-xs mt-1">
                                                            <span className="text-gray-600"><strong>{totalesRangoCalendario.total}</strong> ventas</span>
                                                            <span className="text-blue-600"><strong>{totalesRangoCalendario.directas}</strong> dir.</span>
                                                            <span className="text-orange-600"><strong>{totalesRangoCalendario.cotizaciones}</strong> cot.</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                            <div className="hidden sm:flex mt-4 flex-wrap items-center justify-center gap-4 text-xs text-gray-600">
                                                <div className="flex items-center gap-1.5"><div className="w-4 h-4 rounded border-2 border-blue-400"></div><span>Hoy</span></div>
                                                <div className="flex items-center gap-1.5"><div className="w-4 h-4 rounded" style={{ backgroundColor: `${themeColor}20` }}></div><span>Con ventas</span></div>
                                                <div className="flex items-center gap-1.5"><div className="w-4 h-4 rounded" style={{ backgroundColor: themeColor }}></div><span>Seleccionado</span></div>
                                            </div>
                                        </div>
                                        <div className="flex-shrink-0 border-t border-primary-200 p-4 sm:p-6 bg-gray-50">
                                            <div className="flex gap-3">
                                                <button onClick={() => { limpiarSeleccionCalendario(); setShowCalendario(false); }} className="flex-1 px-4 py-2.5 sm:py-3 rounded-lg border border-primary-200 text-gray-700 font-medium hover:bg-gray-100 transition-colors text-sm">Limpiar</button>
                                                <button onClick={() => setShowCalendario(false)} className="flex-1 px-4 py-2.5 sm:py-3 rounded-lg text-white font-medium shadow-md hover:shadow-lg transition-all text-sm" style={{ backgroundColor: themeColor }}>Aplicar</button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* RESULTADO DEL PERÍODO */}
                {ventasFiltradas.length > 0 && (
                    <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-primary-400 mb-6 overflow-hidden">
                        <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-2">
                            <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                            <h3 className="text-sm sm:text-base font-bold text-white">Resultado del Período</h3>
                            <span className="hidden sm:inline-flex items-center rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-white">
                                Incluye costos fijos
                            </span>
                            <button
                                onClick={() => setShowDesglosePeriodo(true)}
                                className="ml-auto bg-white bg-opacity-20 hover:bg-opacity-30 text-white text-xs font-medium px-2.5 py-1 rounded-lg transition-all flex items-center gap-1">
                                <Info className="h-3 w-3" />
                                Mas info
                            </button>
                        </div>
                        <div className="grid grid-cols-3 divide-x divide-primary-100">
                            <div className="flex flex-col items-center justify-center px-3 py-4 sm:py-5 text-center">
                                <span className="text-[10px] sm:text-xs text-gray-500 font-medium uppercase tracking-wide mb-1">Ingresos</span>
                                <span className="text-lg sm:text-2xl font-bold text-green-600">${ingresosTotalesPeriodo.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</span>
                            </div>
                            <div className="flex flex-col items-center justify-center px-3 py-4 sm:py-5 text-center">
                                <span className="text-[10px] sm:text-xs text-gray-500 font-medium uppercase tracking-wide mb-1">Costos totales (prod. + fijos)</span>
                                <span className="text-lg sm:text-2xl font-bold text-red-500">-${costosTotalesPeriodo.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</span>
                            </div>
                            <div className="flex flex-col items-center justify-center px-3 py-4 sm:py-5 text-center">
                                <span className="text-[10px] sm:text-xs text-gray-500 font-medium uppercase tracking-wide mb-1">Ganancia neta final</span>
                                <span className={`text-lg sm:text-2xl font-bold ${gananciaNetaPeriodo >= 0 ? 'text-green-600' : 'text-red-500'}`}>{gananciaNetaPeriodo < 0 ? '-' : ''}${Math.abs(gananciaNetaPeriodo).toLocaleString('es-AR', { maximumFractionDigits: 0 })}</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* GRÁFICO DE BARRAS */}
                <div className="grid grid-cols-1 gap-6 mb-6">
                    <div className="bg-white rounded-2xl shadow-lg border border-primary-400 p-6">
                        <div className="mb-4 sm:mb-6">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                <div>
                                    <h3 className="text-xl sm:text-2xl font-bold text-gray-800">Evolución de Ventas</h3>
                                    <span className="text-xs sm:text-sm text-gray-500">
                                        {(() => {
                                            const desde = new Date(fechaDesde); const hasta = new Date(fechaHasta);
                                            const diffDias = Math.ceil((hasta - desde) / (1000 * 60 * 60 * 24)) + 1;
                                            if (diffDias <= 7) return `Agrupado por días (${diffDias} días)`;
                                            if (diffDias <= 30) return `Agrupado por semanas (${diffDias} días)`;
                                            if (diffDias <= 365) return `Agrupado por meses (${diffDias} días)`;
                                            return `Agrupado por años (${diffDias} días)`;
                                        })()}
                                    </span>
                                    {origenRango === 'personalizado' && (
                                        <div className="text-xs sm:text-sm font-medium text-gray-700 mt-1">
                                            Rango: {formatearFechaCompleta(fechaDesde)} - {formatearFechaCompleta(fechaHasta)}
                                        </div>
                                    )}
                                    <div className="sm:hidden mt-1">
                                        <span className="text-xs font-medium text-gray-600">
                                            {tabActiva === 'todas' && 'Mostrando: Todas las ventas'}
                                            {tabActiva === 'productos' && 'Mostrando: Solo Productos'}
                                            {tabActiva === 'cotizaciones' && 'Mostrando: Solo Cotizaciones'}
                                        </span>
                                    </div>
                                </div>
                                <div className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg shadow-md font-semibold"
                                    style={{ backgroundColor: themeColor, border: `2px solid ${themeColor}`, color: '#fff', boxShadow: '0 2px 8px 0 rgba(0,0,0,0.08)' }}>
                                    {tabActiva === 'todas' && <span className="font-semibold text-sm">Mostrando: Todas las ventas</span>}
                                    {tabActiva === 'productos' && <span className="font-semibold text-sm">Mostrando: Solo Productos</span>}
                                    {tabActiva === 'cotizaciones' && <span className="font-semibold text-sm">Mostrando: Solo Cotizaciones</span>}
                                </div>
                            </div>
                        </div>

                        {datosGrafico.length === 0 ? (
                            <div className="text-center py-12 text-gray-500">
                                <BarChart3 className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                                <p>Sin datos para mostrar</p>
                            </div>
                        ) : (
                            <>
                                <div className="mb-8">
                                    {(() => {
                                        if (datosGrafico.length === 0) return null;
                                        let titulo = '';
                                        let totalIngresos = 0;
                                        datosGrafico.forEach(dato => {
                                            const dir = dato.ventasDirectas.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0);
                                            const cot = dato.ventasCotizaciones.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0);
                                            totalIngresos += dir + cot;
                                        });
                                        if (datosGrafico[0].tipo === 'dia') titulo = origenRango === 'esta-semana' ? 'Tendencia Semanal' : 'Tendencia Diaria';
                                        else if (datosGrafico[0].tipo === 'semana') titulo = origenRango === 'este-mes' ? 'Tendencia Mensual (4 Semanas)' : 'Tendencia Semanal';
                                        else if (datosGrafico[0].tipo === 'mes') titulo = origenRango === 'este-anio' ? 'Tendencia Anual (12 Meses)' : 'Tendencia Mensual';
                                        else if (datosGrafico[0].tipo === 'anio') titulo = 'Tendencia Histórica (Años)';
                                        return (
                                            <div>
                                                <div className="flex items-center justify-between mb-4 sm:mb-8">
                                                    <h4 className="font-semibold text-gray-700 text-sm sm:text-lg">{titulo}</h4>
                                                    <div className="hidden sm:block text-3xl font-bold text-primary-600">${totalIngresos.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</div>
                                                </div>
                                                {/* MOBILE */}
                                                <div className="sm:hidden space-y-3 max-h-80 overflow-y-auto pr-2">
                                                    {datosGrafico.map((dato, index) => {
                                                        const dir = dato.ventasDirectas.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0);
                                                        const cot = dato.ventasCotizaciones.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0);
                                                        const totalBarra = dir + cot;
                                                        const ingresosArray = datosGrafico.map(d => { const dd = d.ventasDirectas.reduce((s, v) => s + (parseFloat(v.total) || 0), 0); const cc = d.ventasCotizaciones.reduce((s, v) => s + (parseFloat(v.total) || 0), 0); return dd + cc; }).filter(i => i > 0);
                                                        const maxIngresos = ingresosArray.length > 0 ? Math.max(...ingresosArray) : 100;
                                                        const ancho = totalBarra > 0 ? Math.max((totalBarra / maxIngresos) * 100, 8) : 4;
                                                        return (
                                                            <div key={index} className="flex items-center gap-3">
                                                                <div className="w-16 text-xs font-medium text-gray-600 truncate flex-shrink-0">{dato.label}</div>
                                                                <div className="flex-1 h-8 bg-gray-100 rounded-lg overflow-hidden relative">
                                                                    <div className={`h-full rounded-lg transition-all duration-500 ${totalBarra === 0 ? 'bg-gray-300' : 'bg-gradient-to-r from-primary-400 to-primary-500'}`} style={{ width: `${ancho}%` }} />
                                                                </div>
                                                                <div className="w-20 text-right text-xs font-bold text-green-700 flex-shrink-0">${totalBarra >= 1000 ? `${(totalBarra / 1000).toFixed(1)}k` : totalBarra.toLocaleString('es-AR')}</div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                                {/* DESKTOP */}
                                                <div className="hidden sm:flex items-end justify-between h-64 gap-3 px-4">
                                                    {datosGrafico.map((dato, index) => {
                                                        const dir = dato.ventasDirectas.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0);
                                                        const cot = dato.ventasCotizaciones.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0);
                                                        const totalBarra = dir + cot;
                                                        const ingresosArray = datosGrafico.map(d => { const dd = d.ventasDirectas.reduce((s, v) => s + (parseFloat(v.total) || 0), 0); const cc = d.ventasCotizaciones.reduce((s, v) => s + (parseFloat(v.total) || 0), 0); return dd + cc; }).filter(i => i > 0);
                                                        const maxIngresos = ingresosArray.length > 0 ? Math.max(...ingresosArray) : 100;
                                                        const alturaBase = totalBarra > 0 ? 8 : 4;
                                                        const altura = totalBarra > 0 ? Math.max((totalBarra / maxIngresos) * 92, alturaBase) : alturaBase;
                                                        return (
                                                            <div key={index} className="flex flex-col items-center flex-1 min-w-[50px] gap-3">
                                                                <div className="flex flex-col items-center justify-end w-full relative group h-40">
                                                                    <div className={`w-10 md:w-14 rounded-t-xl transition-all duration-500 min-h-[8px] shadow-lg hover:shadow-xl bg-gradient-to-t from-primary-400 to-primary-300 hover:from-primary-500 hover:to-primary-400 ${totalBarra === 0 ? 'bg-gray-300 hover:bg-gray-400' : ''}`} style={{ height: `${altura}%` }} />
                                                                </div>
                                                                <div className="text-xs md:text-base font-semibold text-gray-700 truncate max-w-full text-center">{dato.label}</div>
                                                                <div className="text-xs md:text-sm text-green-700 font-bold mt-1">${totalBarra >= 1000 ? `${(totalBarra / 1000).toFixed(1)}k` : totalBarra.toLocaleString('es-AR')}</div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* TABLA DE VENTAS */}
                <div className="bg-white rounded-2xl shadow-lg border border-primary-400 overflow-hidden">
                    <div className="p-6 border-b border-primary-100">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <ShoppingCart className="h-5 w-5 text-primary-600" />
                                <h2 className="text-xl font-bold text-gray-800">Ventas</h2>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm font-medium rounded-full">
                                    {origenRango === 'esta-semana' && 'Esta semana'}{origenRango === 'este-mes' && 'Este mes'}{origenRango === 'este-anio' && 'Este año'}
                                    {origenRango === 'personalizado' && `${formatearFechaCompleta(fechaDesde)} - ${formatearFechaCompleta(fechaHasta)}`}
                                </span>
                                <span className="px-3 py-1 text-sm font-medium rounded-full" style={{ backgroundColor: `${themeColor}15`, color: themeColor }}>
                                    {tabActiva === 'todas' && 'Todas'}{tabActiva === 'productos' && 'Solo productos'}{tabActiva === 'cotizaciones' && 'Solo cotizaciones'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {ventasFiltradas.length === 0 ? (
                        <div className="text-center py-16">
                            <ShoppingCart className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                            <h3 className="text-xl font-semibold text-gray-600 mb-2">No hay ventas</h3>
                            <p className="text-gray-500">Cambia los filtros para ver más resultados</p>
                        </div>
                    ) : (
                        <>
                            {/* MOBILE */}
                            <div className="sm:hidden divide-y divide-primary-100">
                                {ventasPaginadas.map((venta) => {
                                    const expandida = filaExpandida === venta.id;
                                    return (
                                        <div key={venta.id} className="p-4">
                                            <div className="flex items-start justify-between cursor-pointer" onClick={() => setFilaExpandida(expandida ? null : venta.id)}>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className="text-sm font-medium text-gray-900">{formatearFechaCompleta(venta.fecha)}</span>
                                                        {venta.origenCotizacion ? (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-orange-100 text-orange-800">Cotización</span>
                                                        ) : (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-100 text-blue-800">Directa</span>
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-gray-500">{venta.items?.length || 0} items • {venta.metodoPago || 'Efectivo'}</div>
                                                </div>
                                                <div className="text-right ml-3">
                                                    <div className="text-sm font-bold text-gray-900">${(venta.total || 0).toFixed(0)}</div>
                                                    <div className={`text-xs font-semibold ${(venta.gananciaTotal || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>+${(venta.gananciaTotal || 0).toFixed(0)}</div>
                                                </div>
                                                <div className="ml-2">{expandida ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}</div>
                                            </div>
                                            {expandida && (
                                                <div className="mt-3 pt-3 border-t border-primary-100">
                                                    <div className="space-y-2 mb-3">
                                                        {venta.items?.map((item, idx) => {
                                                            const productoEliminado = esProductoEliminado(item, productos);
                                                            return (
                                                                <div key={idx} className={`flex justify-between items-center p-2 rounded-lg text-sm ${productoEliminado ? 'bg-red-50' : 'bg-gray-50'}`}>
                                                                    <div className="flex-1 min-w-0">
                                                                        <span className="font-medium truncate block">{item.cantidad}x {item.producto}</span>
                                                                        {productoEliminado && <span className="text-[10px] text-red-600">(Eliminado)</span>}
                                                                    </div>
                                                                    <span className="font-semibold ml-2">${(item.subtotal || 0).toFixed(0)}</span>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                    <div className={`grid gap-2 mb-3 ${(venta.descuento > 0 || venta.descuentoMonto > 0) ? 'grid-cols-4' : 'grid-cols-3'}`}>
                                                        <div className="text-center p-2 bg-blue-50 rounded-lg"><div className="text-[10px] text-gray-600">Subtotal</div><div className="text-xs font-bold text-blue-600">${(venta.subtotal || venta.total || 0).toFixed(0)}</div></div>
                                                        {(venta.descuento > 0 || venta.descuentoMonto > 0) && <div className="text-center p-2 bg-orange-50 rounded-lg"><div className="text-[10px] text-gray-600">Desc.</div><div className="text-xs font-bold text-orange-600">-${(venta.descuentoMonto || 0).toFixed(0)}</div></div>}
                                                        <div className="text-center p-2 bg-amber-50 rounded-lg"><div className="text-[10px] text-gray-600">Costo</div><div className="text-xs font-bold text-amber-600">-${(venta.costoTotal || 0).toFixed(0)}</div></div>
                                                        <div className="text-center p-2 bg-green-50 rounded-lg"><div className="text-[10px] text-gray-600">Gan. bruta</div><div className="text-xs font-bold text-green-600">${(venta.gananciaTotal || 0).toFixed(0)}</div></div>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <button onClick={(e) => { e.stopPropagation(); verDetalle(venta); }} className="flex-1 p-2 bg-purple-500 text-white rounded-lg text-xs font-medium flex items-center justify-center gap-1"><Eye size={14} />Ver detalle</button>
                                                        {venta.origenCotizacion && venta.cotizacionId && (
                                                            <button onClick={(e) => { e.stopPropagation(); navigate('/app/cotizaciones', { state: { highlightCotizacionId: venta.cotizacionId } }); }} className="flex-1 p-2 bg-orange-500 text-white rounded-lg text-xs font-medium flex items-center justify-center gap-1"><ExternalLink size={14} />Ver cotización</button>
                                                        )}
                                                        {!venta.origenCotizacion && (
                                                            <button onClick={(e) => { e.stopPropagation(); eliminarVenta(venta.id, venta.cliente || ''); }} className="flex-1 p-2 bg-red-500 text-white rounded-lg text-xs font-medium flex items-center justify-center gap-1" title="Eliminar venta"><Trash2 size={14} />Eliminar</button>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            {/* DESKTOP */}
                            <div className="hidden sm:block overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-gray-50 border-b border-primary-200">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Fecha</th>
                                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Tipo</th>
                                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Items</th>
                                            <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase">Total</th>
                                            <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase">Gan. bruta</th>
                                            <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-primary-100">
                                        {ventasPaginadas.map((venta) => {
                                            const tieneProductosEliminados = venta.items?.some(item => esProductoEliminado(item, productos));
                                            const expandida = filaExpandida === venta.id;
                                            return (
                                                <React.Fragment key={venta.id}>
                                                    <tr className={`hover:bg-gray-50 transition-colors cursor-pointer ${expandida ? 'bg-primary-50' : ''}`} onClick={() => setFilaExpandida(expandida ? null : venta.id)}>
                                                        <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm font-medium text-gray-900">{formatearFechaCompleta(venta.fecha)}</div></td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            {venta.origenCotizacion ? (
                                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800"><Package className="w-3 h-3 mr-1" />Cotización</span>
                                                            ) : (
                                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"><ShoppingCart className="w-3 h-3 mr-1" />Directa</span>
                                                            )}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{venta.items?.length || 0} items ({venta.productosCount || 0} unids.)</td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                                            <div className="text-sm font-bold text-gray-900">${Math.round(venta.total || 0).toLocaleString('es-AR')}</div>
                                                            <div className="text-xs text-gray-500">{venta.metodoPago || 'Efectivo'}</div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                                            <div className={`text-sm font-semibold ${(venta.gananciaTotal || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>${Math.round(venta.gananciaTotal || 0).toLocaleString('es-AR')}</div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-center" onClick={(e) => e.stopPropagation()}>
                                                            <div className="flex items-center justify-center gap-2">
                                                                <button onClick={() => verDetalle(venta)} className="p-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-all" title="Ver detalle"><Eye size={16} /></button>
                                                                {venta.origenCotizacion && venta.cotizacionId && (
                                                                    <button onClick={() => navigate('/app/cotizaciones', { state: { highlightCotizacionId: venta.cotizacionId } })} className="p-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-all" title="Ver cotización"><ExternalLink size={16} /></button>
                                                                )}
                                                                {!venta.origenCotizacion && (
                                                                    <button onClick={() => eliminarVenta(venta.id, venta.cliente || '')} className="p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all" title="Eliminar venta"><Trash2 size={16} /></button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                    {expandida && (
                                                        <tr className="bg-gray-50">
                                                            <td colSpan="6" className="px-6 py-4">
                                                                <div className="space-y-3">
                                                                    <div className="flex items-center gap-2 mb-2">
                                                                        <Package className="w-4 h-4 text-primary-600" />
                                                                        <h4 className="font-semibold text-gray-900">Productos vendidos</h4>
                                                                        {tieneProductosEliminados && (
                                                                            <span className="flex items-center text-xs text-red-600 bg-red-50 px-2 py-1 rounded-full">
                                                                                <AlertTriangle className="w-3 h-3 mr-1" />Productos eliminados
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <div className="grid gap-2">
                                                                        {venta.items?.map((item, idx) => {
                                                                            const productoEliminado = esProductoEliminado(item, productos);
                                                                            return (
                                                                                <div key={idx} className={`flex items-center justify-between p-3 rounded-lg ${productoEliminado ? 'bg-red-50 border border-red-200' : 'bg-white border border-primary-200'}`}>
                                                                                    <div className="flex items-center gap-3 flex-1">
                                                                                        <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
                                                                                            <span className="text-primary-600 font-bold text-sm">{item.cantidad}x</span>
                                                                                        </div>
                                                                                        <div>
                                                                                            <div className="font-medium text-gray-900 flex items-center gap-2">
                                                                                                {item.producto}
                                                                                                {productoEliminado && <span className="text-xs text-red-600 font-normal">(Eliminado)</span>}
                                                                                            </div>
                                                                                            <div className="text-sm text-gray-500">${Math.round(item.precioUnitario || 0).toLocaleString('es-AR')} c/u</div>
                                                                                        </div>
                                                                                    </div>
                                                                                    <div className="text-right">
                                                                                        <div className="font-semibold text-gray-900">${Math.round(item.subtotal || 0).toLocaleString('es-AR')}</div>
                                                                                        {item.ganancia !== undefined && (
                                                                                            <div className={`text-xs font-medium ${item.ganancia >= 0 ? 'text-green-600' : 'text-red-600'}`}>Ganancia: ${Math.round(item.ganancia).toLocaleString('es-AR')}</div>
                                                                                        )}
                                                                                    </div>
                                                                                </div>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                    <div className={`mt-3 pt-3 border-t border-primary-200 grid gap-4 ${(venta.descuento > 0 || venta.descuentoMonto > 0) ? 'grid-cols-4' : 'grid-cols-3'}`}>
                                                                        <div className="text-center p-2 bg-blue-50 rounded-lg"><div className="text-xs text-gray-600 mb-1 font-semibold">Subtotal</div><div className="text-sm font-bold text-blue-600">${Math.round(venta.subtotal || venta.total || 0).toLocaleString('es-AR')}</div></div>
                                                                        {(venta.descuento > 0 || venta.descuentoMonto > 0) && <div className="text-center p-2 bg-orange-50 rounded-lg"><div className="text-xs text-gray-600 mb-1 font-semibold">Desc. {venta.tipoDescuento === 'monto' ? '(fijo)' : `(${venta.descuento}%)`}</div><div className="text-sm font-bold text-orange-600">-${Math.round(venta.descuentoMonto || 0).toLocaleString('es-AR')}</div></div>}
                                                                        <div className="text-center p-2 bg-amber-50 rounded-lg"><div className="text-xs text-gray-600 mb-1 font-semibold">Costo Total</div><div className="text-sm font-bold text-amber-600">-${Math.round(venta.costoTotal || 0).toLocaleString('es-AR')}</div></div>
                                                                        <div className="text-center p-2 bg-green-50 rounded-lg"><div className="text-xs text-gray-600 mb-1 font-semibold">Gan. bruta</div><div className={`text-sm font-bold ${(venta.gananciaTotal || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>${Math.round(venta.gananciaTotal || 0).toLocaleString('es-AR')}</div></div>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    )}
                                                </React.Fragment>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {totalPaginas > 1 && (
                                <div className="px-4 sm:px-6 py-4 border-t border-primary-200">
                                    <div className="sm:hidden">
                                        <div className="flex justify-between items-center mb-3">
                                            <button onClick={() => cambiarPagina(paginaActual - 1)} disabled={paginaActual === 1} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-primary-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">Anterior</button>
                                            <span className="text-sm text-gray-600">{paginaActual} / {totalPaginas}</span>
                                            <button onClick={() => cambiarPagina(paginaActual + 1)} disabled={paginaActual === totalPaginas} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-primary-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">Siguiente</button>
                                        </div>
                                    </div>
                                    <div className="hidden sm:flex items-center justify-between">
                                        <div className="text-sm text-gray-600">Página {paginaActual} de {totalPaginas}</div>
                                        <div className="flex gap-2">
                                            <button onClick={() => cambiarPagina(paginaActual - 1)} disabled={paginaActual === 1} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-primary-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all">Anterior</button>
                                            <div className="flex gap-1">
                                                {Array.from({ length: Math.min(5, totalPaginas) }, (_, i) => {
                                                    let pageNum;
                                                    if (totalPaginas <= 5) { pageNum = i + 1; }
                                                    else if (paginaActual <= 3) { pageNum = i + 1; }
                                                    else if (paginaActual >= totalPaginas - 2) { pageNum = totalPaginas - 4 + i; }
                                                    else { pageNum = paginaActual - 2 + i; }
                                                    return (
                                                        <button key={i} onClick={() => cambiarPagina(pageNum)}
                                                            className={`px-3 py-2 text-sm font-medium rounded-lg transition-all ${paginaActual === pageNum ? 'bg-primary-600 text-white' : 'text-gray-700 bg-white border border-primary-200 hover:bg-gray-50'}`}>
                                                            {pageNum}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            <button onClick={() => cambiarPagina(paginaActual + 1)} disabled={paginaActual === totalPaginas} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-primary-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all">Siguiente</button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* MODAL DESGLOSE PERÍODO */}
                {showDesglosePeriodo && (
                    <>
                        <style>{`body { overflow: hidden !important; }`}</style>
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center z-50 sm:p-4" onClick={() => setShowDesglosePeriodo(false)}>
                            <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-md max-h-[85vh] sm:max-h-[90vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
                                <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-5 py-4 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <TrendingUp className="h-5 w-5 text-white" />
                                        <h3 className="text-base font-bold text-white">Mas info del Período</h3>
                                    </div>
                                    <button onClick={() => setShowDesglosePeriodo(false)} className="p-1.5 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg transition-all">
                                        <X size={18} className="text-white" />
                                    </button>
                                </div>
                                <div className="flex-1 overflow-y-auto p-5 space-y-3">
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="rounded-xl border border-blue-100 bg-blue-50 p-3">
                                            <div className="text-[11px] text-blue-700 font-medium">Ventas directas</div>
                                            <div className="text-lg font-bold text-gray-800 mt-0.5">{composicionPeriodo.cantidadDirectas}</div>
                                            <div className="text-xs text-blue-900">${composicionPeriodo.ingresosDirectas.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</div>
                                        </div>
                                        <div className="rounded-xl border border-orange-100 bg-orange-50 p-3">
                                            <div className="text-[11px] text-orange-700 font-medium">Cotiz. convertidas</div>
                                            <div className="text-lg font-bold text-gray-800 mt-0.5">{composicionPeriodo.cantidadCotizaciones}</div>
                                            <div className="text-xs text-orange-900">${composicionPeriodo.ingresosCotizaciones.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</div>
                                        </div>
                                    </div>
                                    {/* Ingresos */}
                                    <div className="flex items-center justify-between p-3 bg-green-50 rounded-xl border border-green-100">
                                        <div className="flex items-center gap-2">
                                            <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                                                <TrendingUp className="h-4 w-4 text-green-600" />
                                            </div>
                                            <span className="text-sm font-medium text-gray-700">Ingresos</span>
                                        </div>
                                        <span className="text-base font-bold text-green-600">${ingresosTotalesPeriodo.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</span>
                                    </div>
                                    {/* Costos de insumos */}
                                    <div className="flex items-center justify-between p-3 bg-amber-50 rounded-xl border border-amber-100">
                                        <div className="flex items-center gap-2">
                                            <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
                                                <Package className="h-4 w-4 text-amber-600" />
                                            </div>
                                            <div>
                                                <span className="text-sm font-medium text-gray-700">Costos de insumos</span>
                                                <span className="text-[10px] text-amber-600 block">Materias primas de productos</span>
                                            </div>
                                        </div>
                                        <span className="text-base font-bold text-amber-600">-${costosProductosPeriodo.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</span>
                                    </div>
                                    {/* Ganancia bruta */}
                                    <div className="flex items-center justify-between p-3 bg-blue-50 rounded-xl border border-blue-200">
                                        <div>
                                            <span className="text-sm font-bold text-gray-800 block">Ganancia bruta</span>
                                            <span className="text-[10px] text-gray-500">Ingresos − Costos de insumos</span>
                                        </div>
                                        <div className="text-right">
                                            <span className={`text-base font-extrabold block ${gananciaBrutaPeriodo >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                                                ${gananciaBrutaPeriodo.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
                                            </span>
                                            {ingresosTotalesPeriodo > 0 && (
                                                <span className="text-[10px] text-blue-500 font-medium">
                                                    {((gananciaBrutaPeriodo / ingresosTotalesPeriodo) * 100).toFixed(1)}% margen bruto
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    {/* Costos fijos proporcionales */}
                                    <div className="flex items-center justify-between p-3 bg-red-50 rounded-xl border border-red-100">
                                        <div className="flex items-center gap-2">
                                            <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                                                <BarChart3 className="h-4 w-4 text-red-500" />
                                            </div>
                                            <div>
                                                <span className="text-sm font-medium text-gray-700">Costos fijos</span>
                                                <span className="text-[10px] text-red-400 block">Proporcional al período seleccionado</span>
                                            </div>
                                        </div>
                                        <span className="text-base font-bold text-red-500">-${costosFijosPeriodo.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</span>
                                    </div>
                                    <div className="border-t border-primary-200 my-1" />
                                    {/* Ganancia neta */}
                                    <div className={`flex items-center justify-between p-4 rounded-xl border-2 ${gananciaNetaPeriodo >= 0 ? 'bg-green-50 border-green-300' : 'bg-red-50 border-red-300'}`}>
                                        <div>
                                            <span className="text-sm font-bold text-gray-800 block">Ganancia neta</span>
                                            <span className="text-[10px] text-gray-500">Ganancia bruta − Costos fijos</span>
                                        </div>
                                        <div className="text-right">
                                            <span className={`text-xl font-extrabold block ${gananciaNetaPeriodo >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                {gananciaNetaPeriodo < 0 ? '-' : ''}${Math.abs(gananciaNetaPeriodo).toLocaleString('es-AR', { maximumFractionDigits: 0 })}
                                            </span>
                                            {ingresosTotalesPeriodo > 0 && (
                                                <span className={`text-[10px] font-medium ${gananciaNetaPeriodo >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                                    {((gananciaNetaPeriodo / ingresosTotalesPeriodo) * 100).toFixed(1)}% margen neto
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {/* MODAL DE DETALLE */}
                {showDetalleModal && ventaDetalle && (
                    <>
                        <style>{`body { overflow: hidden !important; }`}</style>
                        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center z-50 sm:p-4">
                            <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-2xl max-h-[85vh] sm:max-h-[90vh] overflow-y-auto">
                                <div className="p-4 sm:p-6 border-b border-primary-100">
                                    <div className="flex justify-between items-center">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-xl font-bold text-gray-800">Venta</h3>
                                                {ventaDetalle.origenCotizacion && <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded-full text-xs font-medium">Desde Cotización</span>}
                                            </div>
                                            <p className="text-gray-500">{formatearFecha(ventaDetalle.fecha)} • {formatearHora(ventaDetalle.fecha)}</p>
                                        </div>
                                        <button onClick={() => setShowDetalleModal(false)} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl"><X size={20} /></button>
                                    </div>
                                </div>
                                <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-gray-50 p-4 rounded-xl">
                                            <div className="text-sm text-gray-500 mb-1">Método de pago</div>
                                            <div className="font-semibold capitalize">{ventaDetalle.metodoPago}</div>
                                        </div>
                                    </div>
                                    <div>
                                        <h4 className="font-semibold text-gray-800 mb-3">Productos vendidos</h4>
                                        <div className="space-y-3">
                                            {ventaDetalle.items?.map((item, idx) => {
                                                const productoEliminado = esProductoEliminado(item, productos);
                                                const precio = parseFloat(item.precio || item.precioUnitario || 0) || 0;
                                                const costo = parseFloat(item.productoSnapshot?.costo || item.costo || item.costoUnitario || 0) || 0;
                                                const cantidad = parseFloat(item.cantidad) || 0;
                                                const total = cantidad * precio;
                                                const costoTotal = cantidad * costo;
                                                const ganancia = total - costoTotal;
                                                return (
                                                    <div key={idx} className="bg-gray-50 p-3 sm:p-4 rounded-lg border border-primary-200">
                                                        <div className="flex items-start justify-between mb-3">
                                                            <div className="text-sm sm:text-base font-semibold text-gray-900 flex-1">{item.producto}</div>
                                                            {productoEliminado && <div className="flex items-center gap-1 bg-red-100 text-red-700 px-2 py-1 rounded text-xs ml-2"><AlertTriangle size={12} /><span>Eliminado</span></div>}
                                                        </div>
                                                        <div className="grid grid-cols-4 gap-2 text-xs sm:text-sm">
                                                            <div className="bg-white p-2.5 rounded-lg border border-primary-100"><div className="text-gray-500 text-[10px] sm:text-xs mb-1.5">Cant</div><div className="font-bold text-gray-900 text-sm sm:text-base">{cantidad}x</div></div>
                                                            <div className="bg-white p-2.5 rounded-lg border border-primary-100"><div className="text-gray-500 text-[10px] sm:text-xs mb-1.5">Precio</div><div className="font-bold text-gray-900 text-sm sm:text-base">${precio.toFixed(0)}</div></div>
                                                            <div className="bg-red-50 p-2.5 rounded-lg border border-red-300"><div className="text-red-600 text-[10px] sm:text-xs mb-1.5">Costo</div><div className="font-bold text-red-600 text-sm sm:text-base">-${costoTotal.toFixed(0)}</div></div>
                                                            <div className="bg-green-50 p-2.5 rounded-lg border border-green-300"><div className="text-green-600 text-[10px] sm:text-xs mb-1.5">Ganancia</div><div className="font-bold text-green-600 text-sm sm:text-base">${ganancia.toFixed(0)}</div></div>
                                                        </div>
                                                        <div className="mt-3 pt-3 border-t border-primary-200 flex justify-between items-center">
                                                            <span className="text-gray-600 text-xs sm:text-sm font-medium">Total</span>
                                                            <span className="font-bold text-gray-900 text-sm sm:text-base">${total.toFixed(0)}</span>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                    <div className="border-t pt-4 sm:pt-6 mt-4 sm:mt-6">
                                        <div className="grid grid-cols-3 gap-3">
                                            <div className="bg-red-50 p-3 sm:p-4 rounded-lg border border-red-300"><div className="text-red-600 text-xs sm:text-sm font-medium mb-2">Costo Total</div><div className="text-red-600 font-bold text-base sm:text-xl">-${Math.round(parseFloat(ventaDetalle.costoTotal) || 0).toLocaleString('es-AR')}</div></div>
                                            <div className="bg-green-50 p-3 sm:p-4 rounded-lg border border-green-300"><div className="text-green-600 text-xs sm:text-sm font-medium mb-2">Ganancia</div><div className="text-green-600 font-bold text-base sm:text-xl">${Math.round(parseFloat(ventaDetalle.gananciaTotal) || 0).toLocaleString('es-AR')}</div></div>
                                            <div className="bg-blue-50 p-3 sm:p-4 rounded-lg border border-blue-300"><div className="text-blue-600 text-xs sm:text-sm font-medium mb-2">Total</div><div className="text-blue-600 font-bold text-base sm:text-xl">${Math.round(parseFloat(ventaDetalle.total) || 0).toLocaleString('es-AR')}</div></div>
                                        </div>
                                        {(ventaDetalle.descuento > 0 || ventaDetalle.descuentoMonto > 0) && (
                                            <div className="mt-3 flex justify-between text-orange-600 text-sm sm:text-base bg-orange-50 p-3 rounded-lg border border-orange-200">
                                                <span className="font-medium">Descuento {ventaDetalle.tipoDescuento === 'monto' ? '(monto fijo)' : `(${ventaDetalle.descuento}%)`}</span>
                                                <span className="font-bold">-${Math.round(parseFloat(ventaDetalle.descuentoMonto) || 0).toLocaleString('es-AR')}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </div>

            <style>{`
                @keyframes scale-in { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
                .animate-scale-in { animation: scale-in 0.2s ease-out; }
            `}</style>
        </div>
    );
}