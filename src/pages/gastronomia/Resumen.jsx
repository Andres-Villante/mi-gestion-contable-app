// Resumen.jsx - Dashboard Ejecutivo Optimizado y 100% Responsive

import React, { useState, useEffect, useMemo } from "react";
import { TrendingUp, DollarSign, ShoppingBag, Package, TrendingDown, Clock, History, X, Eye, ArrowRight, Info, Lightbulb, ExternalLink, Edit3, AlertTriangle, BarChart3, ShoppingCart, Activity, Trash2, CheckCircle, ChevronDown, ChevronUp } from "lucide-react";
import { useBusiness } from "../../contexts/BusinessContext";
import { useNavigate } from 'react-router-dom';
import { useCostosFijos } from './Costosfijos';
import { collection, onSnapshot, query, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase';
import InfoModalResumen from '../../components/infoModals/InfoModalResumen';

// ✅ FIX: Helper para extraer fecha local YYYY-MM-DD de un ISO string
// sin convertir a UTC (evita el desfase de zona horaria)
const getFechaStrLocal = (isoString) => {
    if (!isoString) return "";
    // Si viene como "2024-03-19T15:00:00.000Z", extraemos los primeros 10 chars
    // Pero como guardamos con T12:00:00 local, el substring(0,10) del ISO guardado
    // puede ser incorrecto en UTC. Usamos Date con getFullYear/Month/Date para leer local.
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return "";
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

// ✅ FIX: Helper para obtener fecha local de un objeto Date
const getLocalDateStr = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const formatearFecha = (timestamp) => {
    if (!timestamp) return "";
    const fecha = new Date(timestamp);
    const hoy = new Date();
    const ayer = new Date(hoy);
    ayer.setDate(ayer.getDate() - 1);

    if (fecha.toDateString() === hoy.toDateString()) return "Hoy";
    if (fecha.toDateString() === ayer.toDateString()) return "Ayer";

    return fecha.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
};

const formatearHora = (timestamp) => {
    if (!timestamp) return "";
    return new Date(timestamp).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
};

const formatCurrency = (value) =>
    (parseFloat(value) || 0).toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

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

// Hook para ventas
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

        const collectionRef = collection(db, getCollectionPath('ventas'));

        const unsubscribe = onSnapshot(collectionRef, (snapshot) => {
            const ventas = snapshot.docs
                .map(doc => ({ id: doc.id, ...doc.data() }))
                .sort((a, b) => {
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

// Modal de Confirmación
function ConfirmModal({ isOpen, onClose, onConfirm, title, message, type = "warning" }) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-scale-in">
                <div className="p-6 border-b border-primary-200">
                    <div className="flex items-center gap-3">
                        <AlertTriangle className={`h-8 w-8 ${type === "danger" ? "text-red-600" : "text-yellow-600"}`} />
                        <h3 className="text-xl font-bold text-gray-800">{title}</h3>
                    </div>
                </div>
                <div className="p-6">
                    <p className="text-gray-600 whitespace-pre-line">{message}</p>
                </div>
                <div className="p-6 pt-0 flex gap-3">
                    <button onClick={onClose} className="flex-1 bg-gray-200 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-300 transition-colors font-medium">
                        Cancelar
                    </button>
                    <button
                        onClick={() => { onConfirm(); onClose(); }}
                        className={`flex-1 text-white px-4 py-3 rounded-lg transition-colors font-medium ${type === "danger" ? "bg-red-500 hover:bg-red-600" : "bg-yellow-500 hover:bg-yellow-600"}`}
                    >
                        Eliminar
                    </button>
                </div>
            </div>
        </div>
    );
}

// ✅ FIX: Función para calcular costos fijos proporcionales a un período,
// respetando fechaInicio y fechaFin de cada costo individual.
// Usa la misma lógica que calcularCostosFijosParaPeriodo en HistorialVentas.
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

export default function Resumen() {
    const { currentBusiness } = useBusiness();
    const { data: productos, loading: loadingProductos } = useProductos();
    const { data: ventas, loading: loadingVentas, error, deleteVenta } = useVentas();
    const { data: costosFijos } = useCostosFijos();
    const navigate = useNavigate();
    const [filaExpandida, setFilaExpandida] = useState(null);
    const [ventaDetalle, setVentaDetalle] = useState(null);
    const [showDetalleModal, setShowDetalleModal] = useState(false);
    const [showInfoModal, setShowInfoModal] = useState(false);
    const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: "", message: "", onConfirm: null, type: "warning" });
    const [showDesgloseSemanal, setShowDesgloseSemanal] = useState(false);
    const [alertModal, setAlertModal] = useState({ isOpen: false, title: "", message: "", type: "success" });

    const showConfirm = (title, message, onConfirm, type = "warning") => {
        setConfirmModal({ isOpen: true, title, message, onConfirm, type });
    };

    const showAlert = (title, message, type = "success") => {
        setAlertModal({ isOpen: true, title, message, type });
    };

    const mostrarInfoResultado = () => setShowDesgloseSemanal(true);

    const eliminarVenta = (id, cliente) => {
        showConfirm(
            "¿Eliminar venta?",
            `¿Estás seguro que deseas eliminar la venta de '${cliente}'?\n\nEsta acción no se puede deshacer.`,
            async () => {
                try {
                    await deleteVenta(id);
                    showAlert("¡Venta eliminada!", `La venta de ${cliente} fue eliminada exitosamente.`, "success");
                } catch (error) {
                    showAlert("Error", "No se pudo eliminar la venta. Por favor, intentá nuevamente.", "error");
                }
            },
            "danger"
        );
    };

    // ✅ FIX: Estadísticas de la semana actual usando comparación de strings locales
    const estadisticas = useMemo(() => {
        const hoy = new Date();
        const diaSemana = hoy.getDay();
        const diffLunes = diaSemana === 0 ? 6 : diaSemana - 1;

        const inicioSemana = new Date(hoy);
        inicioSemana.setDate(hoy.getDate() - diffLunes);
        inicioSemana.setHours(0, 0, 0, 0);

        // ✅ Comparar usando strings locales en lugar de objetos Date
        const inicioSemanaStr = getLocalDateStr(inicioSemana);

        const ventasSemanaActual = ventas.filter(v => {
            const fechaVentaStr = getFechaStrLocal(v.fecha);
            return fechaVentaStr >= inicioSemanaStr;
        });

        const totalVentas = ventasSemanaActual.length;
        const ingresosTotales = ventasSemanaActual.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0);
        const gananciaTotales = ventasSemanaActual.reduce((sum, v) => sum + (parseFloat(v.gananciaTotal) || 0), 0);
        const ticketPromedio = totalVentas > 0 ? (ingresosTotales / totalVentas) : 0;

        const ventasDirectasData = ventasSemanaActual.filter(v => !v.origenCotizacion);
        const ventasCotizacionesData = ventasSemanaActual.filter(v => v.origenCotizacion);
        const ventasDirectas = ventasDirectasData.length;
        const ventasCotizaciones = ventasCotizacionesData.length;
        const ingresosDirectas = ventasDirectasData.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0);
        const ingresosCotizaciones = ventasCotizacionesData.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0);

        return {
            totalVentas,
            ingresosTotales,
            gananciaTotales,
            ticketPromedio,
            ventasDirectas,
            ventasCotizaciones,
            ingresosDirectas,
            ingresosCotizaciones
        };
    }, [ventas]);

    // ✅ FIX: Costos fijos proporcionales a la semana actual.
    // Fórmula: (Total costos fijos mensuales ÷ Días del mes) × Días de la semana actual
    // ✅ FIX: costosFijosSemanales ahora usa calcularCostosFijosParaPeriodoLocal
    // que respeta fechaInicio/fechaFin de cada costo y proratea por días reales del mes.
    const costosFijosSemanales = useMemo(() => {
        if (!costosFijos.length) return 0;

        const hoy = new Date();
        const diaSemana = hoy.getDay();
        const diffLunes = diaSemana === 0 ? 6 : diaSemana - 1;

        const inicioSemana = new Date(hoy);
        inicioSemana.setDate(hoy.getDate() - diffLunes);
        inicioSemana.setHours(0, 0, 0, 0);

        const fechaDesdeStr = getLocalDateStr(inicioSemana);
        const fechaHastaStr = getLocalDateStr(hoy);

        return calcularCostosFijosParaPeriodoLocal(costosFijos, fechaDesdeStr, fechaHastaStr);
    }, [costosFijos]);

    const costosProductosSemanales = useMemo(
        () => Math.max(estadisticas.ingresosTotales - estadisticas.gananciaTotales, 0),
        [estadisticas.ingresosTotales, estadisticas.gananciaTotales]
    );

    const costosTotalesSemanales = useMemo(
        () => costosProductosSemanales + costosFijosSemanales,
        [costosProductosSemanales, costosFijosSemanales]
    );

    const gananciaNetaSemanal = useMemo(
        () => estadisticas.gananciaTotales - costosFijosSemanales,
        [estadisticas.gananciaTotales, costosFijosSemanales]
    );

    // ✅ FIX: Gráfico semanal usando comparación de strings locales
    const datosGraficoSemanal = useMemo(() => {
        const hoy = new Date();
        const datos = [];

        const diaSemana = hoy.getDay();
        const diffLunes = diaSemana === 0 ? 6 : diaSemana - 1;

        for (let i = 0; i < 7; i++) {
            const fecha = new Date(hoy);
            fecha.setDate(hoy.getDate() - diffLunes + i);

            // ✅ Usar fecha local en lugar de toISOString (que convierte a UTC)
            const fechaStr = getLocalDateStr(fecha);

            const ventasDelDia = ventas.filter(v => {
                if (!v.fecha) return false;
                try {
                    // ✅ Leer la fecha de la venta también en local
                    const fechaVenta = getFechaStrLocal(v.fecha);
                    return fechaVenta === fechaStr;
                } catch (error) {
                    console.error('Error procesando fecha:', v.fecha, error);
                    return false;
                }
            });

            const ingresos = ventasDelDia.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0);

            const nombresDias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
            const nombreDia = nombresDias[i];
            const esHoy = fecha.toDateString() === hoy.toDateString();

            datos.push({
                dia: nombreDia,
                ingresos,
                cantidad: ventasDelDia.length,
                fechaStr,
                esHoy
            });
        }

        return datos;
    }, [ventas]);

    const maxIngresosSemanal = Math.max(...datosGraficoSemanal.map(d => d.ingresos), 1);

    // Últimas 3 ventas
    const ultimasVentas = useMemo(() => {
        return ventas.slice(0, 3);
    }, [ventas]);

    const verDetalle = (venta) => {
        setVentaDetalle(venta);
        setShowDetalleModal(true);
    };

    const iniciarEdicion = (venta) => {
        if (venta.origenCotizacion && venta.cotizacionId) {
            navigate('/app/cotizaciones', { state: { editarCotizacionId: venta.cotizacionId } });
        }
    };

    if (loadingVentas || loadingProductos) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-secondary-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary-500 border-t-transparent mx-auto mb-6"></div>
                    <p className="text-primary-600 font-semibold text-lg">Cargando dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 p-4 sm:p-6">
            <ConfirmModal
                isOpen={confirmModal.isOpen}
                onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
                onConfirm={confirmModal.onConfirm}
                title={confirmModal.title}
                message={confirmModal.message}
                type={confirmModal.type}
            />

            {alertModal.isOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4" onClick={() => setAlertModal(a => ({ ...a, isOpen: false }))}>
                    <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full" onClick={e => e.stopPropagation()}>
                        <div className="p-5 text-center">
                            <p className="text-gray-700 font-semibold">{alertModal.title}</p>
                            <p className="text-gray-500 text-sm mt-1">{alertModal.message}</p>
                        </div>
                        <div className="p-4 pt-0">
                            <button onClick={() => setAlertModal(a => ({ ...a, isOpen: false }))} className="w-full bg-primary-500 text-white px-4 py-2.5 rounded-lg font-medium hover:bg-primary-600 transition-colors">Entendido</button>
                        </div>
                    </div>
                </div>
            )}

            {showDesgloseSemanal && (
                <>
                    <style>{`body { overflow: hidden !important; }`}</style>
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center z-[60] sm:p-4" onClick={() => setShowDesgloseSemanal(false)}>
                        <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-md max-h-[85vh] sm:max-h-[90vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
                            <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-5 py-4 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <TrendingUp className="h-5 w-5 text-white" />
                                    <h3 className="text-base font-bold text-white">Mas info de la Semana</h3>
                                </div>
                                <button onClick={() => setShowDesgloseSemanal(false)} className="p-1.5 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg transition-all">
                                    <X size={18} className="text-white" />
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto p-5 space-y-3">
                                <div className="grid grid-cols-2 gap-2">
                                    <div className="rounded-xl border border-blue-100 bg-blue-50 p-3">
                                        <div className="text-[11px] text-blue-700 font-medium">Ventas directas</div>
                                        <div className="text-lg font-bold text-gray-800 mt-0.5">{estadisticas.ventasDirectas}</div>
                                        <div className="text-xs text-blue-900">${estadisticas.ingresosDirectas.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</div>
                                    </div>
                                    <div className="rounded-xl border border-orange-100 bg-orange-50 p-3">
                                        <div className="text-[11px] text-orange-700 font-medium">Cotiz. convertidas</div>
                                        <div className="text-lg font-bold text-gray-800 mt-0.5">{estadisticas.ventasCotizaciones}</div>
                                        <div className="text-xs text-orange-900">${estadisticas.ingresosCotizaciones.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</div>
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
                                    <span className="text-base font-bold text-green-600">${estadisticas.ingresosTotales.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</span>
                                </div>
                                {/* Costos de productos (insumos) */}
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
                                    <span className="text-base font-bold text-amber-600">-${costosProductosSemanales.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</span>
                                </div>
                                {/* Ganancia bruta */}
                                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-xl border border-blue-200">
                                    <div>
                                        <span className="text-sm font-bold text-gray-800 block">Ganancia bruta</span>
                                        <span className="text-[10px] text-gray-500">Ingresos − Costos de insumos</span>
                                    </div>
                                    <div className="text-right">
                                        <span className={`text-base font-extrabold block ${estadisticas.gananciaTotales >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                                            {estadisticas.gananciaTotales < 0 ? '-' : ''}${Math.abs(estadisticas.gananciaTotales).toLocaleString('es-AR', { maximumFractionDigits: 0 })}
                                        </span>
                                        {estadisticas.ingresosTotales > 0 && (
                                            <span className="text-[10px] text-blue-500 font-medium">
                                                {((estadisticas.gananciaTotales / estadisticas.ingresosTotales) * 100).toFixed(1)}% margen bruto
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
                                            <span className="text-[10px] text-red-400 block">Proporcional a los días de la semana</span>
                                        </div>
                                    </div>
                                    <span className="text-base font-bold text-red-500">-${costosFijosSemanales.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</span>
                                </div>
                                <div className="border-t border-primary-100 my-1" />
                                {/* Ganancia neta */}
                                <div className={`flex items-center justify-between p-4 rounded-xl border-2 ${gananciaNetaSemanal >= 0 ? 'bg-green-50 border-green-300' : 'bg-red-50 border-red-300'}`}>
                                    <div>
                                        <span className="text-sm font-bold text-gray-800 block">Ganancia neta semanal</span>
                                        <span className="text-[10px] text-gray-500">Ganancia bruta − Costos fijos</span>
                                    </div>
                                    <div className="text-right">
                                        <span className={`text-xl font-extrabold block ${gananciaNetaSemanal >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                            {gananciaNetaSemanal < 0 ? '-' : ''}${Math.abs(gananciaNetaSemanal).toLocaleString('es-AR', { maximumFractionDigits: 0 })}
                                        </span>
                                        {estadisticas.ingresosTotales > 0 && (
                                            <span className={`text-[10px] font-medium ${gananciaNetaSemanal >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                                {((gananciaNetaSemanal / estadisticas.ingresosTotales) * 100).toFixed(1)}% margen neto
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}

            <div className="max-w-7xl mx-auto">
                {/* HEADER - RESPONSIVE */}
                <div className="bg-white rounded-2xl shadow-lg border border-primary-400 mb-6 overflow-hidden">
                    <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-4 sm:px-6 py-4 sm:py-5">
                        {/* MOBILE */}
                        <div className="sm:hidden">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h1 className="text-lg font-bold text-white">Resumen de Ventas</h1>
                                    <p className="text-primary-50 text-xs">Esta semana</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setShowInfoModal(true)}
                                        className="bg-white bg-opacity-20 hover:bg-opacity-30 p-2 rounded-lg transition-all"
                                        title="Cómo usar Resumen"
                                    >
                                        <Info className="h-5 w-5 text-white" />
                                    </button>
                                </div>
                            </div>
                            <button
                                onClick={() => navigate('/app/historial-ventas')}
                                className="mt-3 w-full bg-white bg-opacity-20 hover:bg-opacity-30 text-white px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-2 font-medium text-sm"
                            >
                                <History size={16} />
                                Historial Completo
                            </button>
                        </div>

                        {/* DESKTOP */}
                        <div className="hidden sm:flex items-center justify-between">
                            <div>
                                <h1 className="text-2xl font-bold text-white">Resumen de Ventas</h1>
                                <p className="text-primary-50 text-sm">Semana actual (lunes hasta hoy)</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setShowInfoModal(true)}
                                    className="bg-white bg-opacity-20 hover:bg-opacity-30 p-3 rounded-xl transition-all duration-200 group"
                                    title="Cómo usar Resumen"
                                >
                                    <Info className="h-6 w-6 text-white group-hover:scale-110 transition-transform" />
                                </button>
                                <button
                                    onClick={() => navigate('/app/historial-ventas')}
                                    className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white px-4 py-2.5 rounded-lg transition-all flex items-center gap-2 font-medium"
                                >
                                    <History size={18} />
                                    Historial Completo
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* MÉTRICAS PRINCIPALES - RESPONSIVE */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-6 sm:mb-8">
                    <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-primary-400 p-4 sm:p-6 hover:shadow-xl transition-shadow">
                        <div className="flex items-center justify-between mb-2 sm:mb-4">
                            <div className="p-2 sm:p-3 bg-blue-100 rounded-lg sm:rounded-xl">
                                <ShoppingCart className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                            </div>
                        </div>
                        <div className="text-lg sm:text-2xl font-bold text-gray-800 mb-0.5 sm:mb-1">
                            {estadisticas.totalVentas}
                        </div>
                        <div className="text-gray-600 text-xs sm:text-sm">Total de ventas</div>
                    </div>

                    <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-primary-400 p-4 sm:p-6 hover:shadow-xl transition-shadow">
                        <div className="flex items-center justify-between mb-2 sm:mb-4">
                            <div className="p-2 sm:p-3 bg-green-100 rounded-lg sm:rounded-xl">
                                <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
                            </div>
                        </div>
                        <div className="text-lg sm:text-2xl font-bold text-gray-800 mb-0.5 sm:mb-1">
                            ${estadisticas.ingresosTotales.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
                        </div>
                        <div className="text-gray-600 text-xs sm:text-sm">Ingresos</div>
                    </div>

                    <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-primary-400 p-4 sm:p-6 hover:shadow-xl transition-shadow">
                        <div className="flex items-center justify-between mb-2 sm:mb-4">
                            <div className="p-2 sm:p-3 bg-violet-100 rounded-lg sm:rounded-xl">
                                <Package className="h-4 w-4 sm:h-5 sm:w-5 text-violet-600" />
                            </div>
                        </div>
                        <div className="text-lg sm:text-2xl font-bold text-gray-800 mb-0.5 sm:mb-1">
                            -${costosProductosSemanales.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
                        </div>
                        <div className="text-gray-600 text-xs sm:text-sm">Costos de productos (semana)</div>
                    </div>

                    <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-primary-400 p-4 sm:p-6 hover:shadow-xl transition-shadow">
                        <div className="flex items-center justify-between mb-2 sm:mb-4">
                            <div className="p-2 sm:p-3 bg-red-100 rounded-lg sm:rounded-xl">
                                <TrendingDown className="h-4 w-4 sm:h-5 sm:w-5 text-red-600" />
                            </div>
                        </div>
                        <div className="text-lg sm:text-2xl font-bold text-gray-800 mb-0.5 sm:mb-1">
                            -${costosFijosSemanales.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
                        </div>
                        <div className="text-gray-600 text-xs sm:text-sm">Costos fijos (semana)</div>
                    </div>
                </div>

                {/* RESULTADO DE LA SEMANA */}
                <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-primary-400 mb-6 sm:mb-8 overflow-hidden">
                    <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-2">
                        <TrendingDown className="h-4 w-4 sm:h-5 sm:w-5 text-white opacity-90" />
                        <h3 className="text-sm sm:text-base font-bold text-white">Resultado de la Semana</h3>
                        <button
                            onClick={mostrarInfoResultado}
                            className="ml-auto px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-semibold transition-colors"
                        >
                            Mas info
                        </button>
                    </div>
                    <div className="grid grid-cols-3 divide-x divide-primary-100">
                        <div className="text-center p-4 sm:p-6">
                            <div className="p-2 sm:p-3 bg-green-100 rounded-lg sm:rounded-xl w-fit mx-auto mb-2 sm:mb-3">
                                <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
                            </div>
                            <div className="text-lg sm:text-2xl font-bold text-gray-800 mb-0.5">
                                ${estadisticas.ingresosTotales.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
                            </div>
                            <div className="text-gray-500 text-xs sm:text-sm">Ingresos</div>
                        </div>
                        <div className="text-center p-4 sm:p-6">
                            <div className="p-2 sm:p-3 bg-red-100 rounded-lg sm:rounded-xl w-fit mx-auto mb-2 sm:mb-3">
                                <TrendingDown className="h-4 w-4 sm:h-5 sm:w-5 text-red-500" />
                            </div>
                            <div className="text-lg sm:text-2xl font-bold text-red-500 mb-0.5">
                                -${costosTotalesSemanales.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
                            </div>
                            <div className="text-gray-500 text-xs sm:text-sm">Costos totales</div>
                        </div>
                        <div className="text-center p-4 sm:p-6">
                            <div className={`p-2 sm:p-3 rounded-lg sm:rounded-xl w-fit mx-auto mb-2 sm:mb-3 ${gananciaNetaSemanal >= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
                                <DollarSign className={`h-4 w-4 sm:h-5 sm:w-5 ${gananciaNetaSemanal >= 0 ? 'text-green-600' : 'text-red-600'}`} />
                            </div>
                            <div className={`text-lg sm:text-2xl font-bold mb-0.5 ${gananciaNetaSemanal >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {gananciaNetaSemanal < 0 ? '-' : ''}${Math.abs(gananciaNetaSemanal).toLocaleString('es-AR', { maximumFractionDigits: 0 })}
                            </div>
                            <div className="text-gray-500 text-xs sm:text-sm">Ganancia neta semanal</div>
                        </div>
                    </div>
                </div>

                {/* GRÁFICO SEMANAL + RESUMEN RÁPIDO */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
                    {/* GRÁFICO DE TENDENCIA SEMANAL */}
                    <div className="lg:col-span-2 bg-white rounded-xl sm:rounded-2xl shadow-lg border border-primary-400 p-4 sm:p-6">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-8 gap-2">
                            <div>
                                <h3 className="text-lg sm:text-xl font-bold text-gray-800">Tendencia Semanal</h3>
                                <p className="text-xs sm:text-sm text-gray-600">Lunes - Domingo</p>
                            </div>
                            <div className="text-left sm:text-right">
                                <div className="text-2xl sm:text-3xl font-bold text-primary-600">
                                    ${datosGraficoSemanal.reduce((sum, d) => sum + d.ingresos, 0).toLocaleString('es-AR', { maximumFractionDigits: 0 })}
                                </div>
                                <div className="text-xs sm:text-sm text-gray-500">Total de la semana</div>
                            </div>
                        </div>

                        {/* MOBILE: Barras horizontales */}
                        <div className="sm:hidden space-y-3">
                            {datosGraficoSemanal.map((dato, index) => {
                                const ingresosArray = datosGraficoSemanal.map(d => d.ingresos).filter(ingreso => ingreso > 0);
                                const maxIngresos = ingresosArray.length > 0 ? Math.max(...ingresosArray) : 100;
                                const ancho = dato.ingresos > 0 ? Math.max((dato.ingresos / maxIngresos) * 100, 8) : 4;

                                return (
                                    <div key={index} className="flex items-center gap-3">
                                        <div className={`w-10 text-xs font-semibold flex-shrink-0 ${dato.esHoy ? 'text-primary-600' : 'text-gray-600'}`}>
                                            {dato.dia}
                                        </div>
                                        <div className="flex-1 h-8 bg-gray-100 rounded-lg overflow-hidden relative">
                                            <div
                                                className={`h-full rounded-lg transition-all duration-500 ${dato.ingresos === 0
                                                    ? 'bg-gray-300'
                                                    : dato.esHoy
                                                        ? 'bg-gradient-to-r from-primary-500 to-secondary-600'
                                                        : 'bg-gradient-to-r from-primary-400 to-primary-300'
                                                    }`}
                                                style={{ width: `${ancho}%` }}
                                            />
                                        </div>
                                        <div className="w-16 text-right text-xs font-bold text-gray-800 flex-shrink-0">
                                            ${dato.ingresos >= 1000 ? `${(dato.ingresos / 1000).toFixed(1)}k` : dato.ingresos.toLocaleString('es-AR')}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* DESKTOP: Barras verticales */}
                        <div className="hidden sm:flex items-end justify-between h-64 gap-3 px-4">
                            {datosGraficoSemanal.map((dato, index) => {
                                const ingresosArray = datosGraficoSemanal.map(d => d.ingresos).filter(ingreso => ingreso > 0);
                                const maxIngresos = ingresosArray.length > 0 ? Math.max(...ingresosArray) : 100;
                                const alturaBase = dato.ingresos > 0 ? 8 : 4;
                                const altura = dato.ingresos > 0 ? Math.max((dato.ingresos / maxIngresos) * 92, alturaBase) : alturaBase;
                                const esHoy = dato.esHoy;
                                return (
                                    <div key={index} className="flex flex-col items-center flex-1 gap-3">
                                        <div className="text-lg font-bold text-gray-800 text-center h-10 flex items-center justify-center">
                                            {dato.ingresos > 0 ? `$${dato.ingresos > 999 ? (dato.ingresos / 1000).toFixed(0) + 'k' : dato.ingresos.toLocaleString('es-AR')}` : '-'}
                                        </div>

                                        <div className="flex flex-col items-center justify-end w-full relative" style={{ height: '160px' }}>
                                            <div
                                                className={`w-14 rounded-t-xl transition-all duration-500 min-h-[8px] shadow-lg hover:shadow-xl ${esHoy
                                                    ? 'bg-gradient-to-t from-primary-500 to-secondary-600 hover:from-primary-600 hover:to-secondary-700'
                                                    : 'bg-gradient-to-t from-primary-400 to-primary-300 hover:from-primary-500 hover:to-primary-400'
                                                    } ${dato.ingresos === 0 ? 'bg-gray-300 hover:bg-gray-400' : ''}`}
                                                style={{ height: `${altura}%` }}
                                            />
                                        </div>

                                        <div className={`text-base font-semibold ${esHoy ? 'text-primary-600' : 'text-gray-700'}`}>
                                            {dato.dia}
                                        </div>

                                        <div className="text-sm text-gray-600 text-center font-medium">
                                            {dato.cantidad} venta{dato.cantidad !== 1 ? 's' : ''}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* RESUMEN RÁPIDO */}
                    <div className="bg-gradient-to-br from-primary-500 to-secondary-600 rounded-xl sm:rounded-2xl shadow-lg border border-primary-400 p-4 sm:p-6 text-white">
                        <h3 className="text-base sm:text-lg font-bold mb-4 sm:mb-6">Resumen Rápido</h3>

                        <div className="space-y-3 sm:space-y-4">
                            <div className="bg-white bg-opacity-20 rounded-lg sm:rounded-xl p-3 sm:p-4 backdrop-blur-sm">
                                <div className="flex items-center justify-between mb-1 sm:mb-2">
                                    <span className="text-xs sm:text-sm opacity-90">Ventas Directas</span>
                                    <ShoppingCart size={16} className="sm:w-[18px] sm:h-[18px]" />
                                </div>
                                <div className="text-2xl sm:text-3xl font-bold">{estadisticas.ventasDirectas}</div>
                                <div className="text-[10px] sm:text-xs opacity-75 mt-1">
                                    {estadisticas.totalVentas > 0 ? ((estadisticas.ventasDirectas / estadisticas.totalVentas) * 100).toFixed(0) : 0}% del total
                                </div>
                            </div>

                            <div className="bg-white bg-opacity-20 rounded-lg sm:rounded-xl p-3 sm:p-4 backdrop-blur-sm">
                                <div className="flex items-center justify-between mb-1 sm:mb-2">
                                    <span className="text-xs sm:text-sm opacity-90">Cotizaciones</span>
                                    <Package size={16} className="sm:w-[18px] sm:h-[18px]" />
                                </div>
                                <div className="text-2xl sm:text-3xl font-bold">{estadisticas.ventasCotizaciones}</div>
                                <div className="text-[10px] sm:text-xs opacity-75 mt-1">
                                    {estadisticas.totalVentas > 0 ? ((estadisticas.ventasCotizaciones / estadisticas.totalVentas) * 100).toFixed(0) : 0}% del total
                                </div>
                            </div>

                            <button
                                onClick={() => navigate('/app/historial-ventas')}
                                className="w-full bg-white text-primary-600 py-2.5 sm:py-3 rounded-lg sm:rounded-xl hover:bg-opacity-90 transition-all font-semibold flex items-center justify-center gap-2 mt-3 sm:mt-4 text-sm"
                            >
                                Ver más detalles
                                <ArrowRight size={16} className="sm:w-[18px] sm:h-[18px]" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* ÚLTIMAS 3 VENTAS */}
                <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-primary-400 overflow-hidden">
                    <div className="p-4 sm:p-6 border-b border-primary-100">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 sm:gap-3">
                                <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-primary-600" />
                                <div>
                                    <h2 className="text-lg sm:text-xl font-bold text-gray-800">Últimas Ventas</h2>
                                    <p className="text-gray-600 text-xs sm:text-sm">Tus 3 ventas más recientes</p>
                                </div>
                            </div>
                            <button
                                onClick={() => navigate('/app/historial-ventas')}
                                className="bg-primary-50 text-primary-600 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg hover:bg-primary-100 transition-all flex items-center gap-1.5 sm:gap-2 font-medium text-xs sm:text-sm"
                            >
                                Ver todas
                                <History size={14} className="sm:w-4 sm:h-4" />
                            </button>
                        </div>
                    </div>

                    {ultimasVentas.length === 0 ? (
                        <div className="text-center py-12 sm:py-16">
                            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <ShoppingCart className="h-8 w-8 sm:h-10 sm:w-10 text-gray-400" />
                            </div>
                            <h3 className="text-base sm:text-lg font-semibold text-gray-600 mb-2">No hay ventas registradas</h3>
                            <p className="text-gray-500 text-xs sm:text-sm mb-4">Comienza registrando tu primera venta</p>
                            <button
                                onClick={() => navigate('/app/ventas')}
                                className="bg-gradient-to-r from-primary-500 to-secondary-600 text-white px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl hover:shadow-lg transition-all font-semibold text-sm"
                            >
                                Registrar Venta
                            </button>
                        </div>
                    ) : (
                        <>
                            {/* MOBILE: Vista de cards */}
                            <div className="sm:hidden divide-y divide-primary-100">
                                {ultimasVentas.map((venta) => {
                                    const tieneProductosEliminados = venta.items?.some(item =>
                                        item.productoEliminado === true ||
                                        (item.productoId && !productos.some(p => p.id === item.productoId))
                                    );
                                    const expandida = filaExpandida === venta.id;

                                    return (
                                        <div key={venta.id} className="p-4">
                                            <div
                                                className="flex items-start justify-between cursor-pointer"
                                                onClick={() => setFilaExpandida(expandida ? null : venta.id)}
                                            >
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className="text-sm font-medium text-gray-900">
                                                            {formatearFecha(venta.fecha)}
                                                        </span>
                                                        {venta.origenCotizacion ? (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-orange-100 text-orange-800">
                                                                Cotización
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-100 text-blue-800">
                                                                Directa
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-gray-500">
                                                        {venta.items?.length || 0} items • {venta.metodoPago || 'Efectivo'}
                                                    </div>
                                                </div>
                                                <div className="text-right ml-3">
                                                    <div className="text-sm font-bold text-gray-900">
                                                        ${formatCurrency(venta.total)}
                                                    </div>
                                                    <div className={`text-xs font-semibold ${(venta.gananciaTotal || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                        {(venta.gananciaTotal || 0) >= 0 ? '+' : '-'}${formatCurrency(Math.abs(venta.gananciaTotal || 0))}
                                                    </div>
                                                </div>
                                                <div className="ml-2">
                                                    {expandida ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                                                    {!venta.origenCotizacion && (
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                eliminarVenta(venta.id, venta.cliente || '');
                                                            }}
                                                            className="ml-2 p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all"
                                                            title="Eliminar venta"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            {expandida && (
                                                <div className="mt-3 pt-3 border-t border-primary-100">
                                                    <div className="space-y-2 mb-3">
                                                        {venta.items?.map((item, idx) => {
                                                            const productoEliminado = item.productoEliminado ||
                                                                (item.productoId && !productos.some(p => p.id === item.productoId));
                                                            return (
                                                                <div key={idx} className={`flex justify-between items-center p-2 rounded-lg text-sm ${productoEliminado ? 'bg-red-50' : 'bg-gray-50'}`}>
                                                                    <div className="flex-1 min-w-0">
                                                                        <span className="font-medium truncate block">{item.cantidad}x {item.producto}</span>
                                                                        {productoEliminado && <span className="text-[10px] text-red-600">(Eliminado)</span>}
                                                                    </div>
                                                                    <span className="font-semibold ml-2">${formatCurrency((item.cantidad || 0) * (item.precio || item.precioUnitario || 0))}</span>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>

                                                    <div className={`grid gap-2 mb-3 ${(venta.descuento > 0 || venta.descuentoMonto > 0) ? 'grid-cols-4' : 'grid-cols-3'}`}>
                                                        <div className="text-center p-2 bg-blue-50 rounded-lg">
                                                            <div className="text-[10px] text-gray-600">Subtotal</div>
                                                            <div className="text-xs font-bold text-blue-600">${formatCurrency(venta.subtotal || venta.total)}</div>
                                                        </div>
                                                        {(venta.descuento > 0 || venta.descuentoMonto > 0) && (
                                                            <div className="text-center p-2 bg-orange-50 rounded-lg">
                                                                <div className="text-[10px] text-gray-600">Desc.</div>
                                                                <div className="text-xs font-bold text-orange-600">-${formatCurrency(venta.descuentoMonto)}</div>
                                                            </div>
                                                        )}
                                                        <div className="text-center p-2 bg-amber-50 rounded-lg">
                                                            <div className="text-[10px] text-gray-600">Costo</div>
                                                            <div className="text-xs font-bold text-amber-600">${formatCurrency(venta.costoTotal)}</div>
                                                        </div>
                                                        <div className="text-center p-2 bg-green-50 rounded-lg">
                                                            <div className="text-[10px] text-gray-600">Ganancia</div>
                                                            <div className={`text-xs font-bold ${(venta.gananciaTotal || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                                {(venta.gananciaTotal || 0) < 0 ? '-' : ''}${formatCurrency(Math.abs(venta.gananciaTotal || 0))}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex gap-2">
                                                        {venta.origenCotizacion && venta.cotizacionId && (
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    navigate('/app/cotizaciones', { state: { highlightCotizacionId: venta.cotizacionId } });
                                                                }}
                                                                className="flex-1 p-2 bg-orange-500 text-white rounded-lg text-xs font-medium flex items-center justify-center gap-1"
                                                            >
                                                                <ExternalLink size={14} />
                                                                Ver cotización
                                                            </button>
                                                        )}
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                verDetalle(venta);
                                                            }}
                                                            className="flex-1 p-2 bg-purple-500 text-white rounded-lg text-xs font-medium flex items-center justify-center gap-1"
                                                        >
                                                            <Eye size={14} />
                                                            Ver detalle
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            {/* DESKTOP: Tabla tradicional */}
                            <div className="hidden sm:block overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-gray-50 border-b border-primary-200">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Fecha</th>
                                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Tipo</th>
                                            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Items</th>
                                            <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Total</th>
                                            <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Gan. bruta</th>
                                            <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-primary-100">
                                        {ultimasVentas.map((venta) => {
                                            const tieneProductosEliminados = venta.items?.some(item =>
                                                item.productoEliminado === true ||
                                                (item.productoId && !productos.some(p => p.id === item.productoId))
                                            );
                                            const expandida = filaExpandida === venta.id;

                                            return (
                                                <React.Fragment key={venta.id}>
                                                    <tr
                                                        className={`hover:bg-gray-50 transition-colors cursor-pointer ${expandida ? 'bg-primary-50' : ''}`}
                                                        onClick={() => setFilaExpandida(expandida ? null : venta.id)}
                                                    >
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div className="text-sm font-medium text-gray-900">
                                                                {formatearFecha(venta.fecha)}
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            {venta.origenCotizacion ? (
                                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                                                                    <Package className="w-3 h-3 mr-1" />
                                                                    Cotización
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                                                    <ShoppingCart className="w-3 h-3 mr-1" />
                                                                    Directa
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                            {venta.items?.length || 0} items ({venta.productosCount || 0} unids.)
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                                            <div className="text-sm font-bold text-gray-900">
                                                                ${formatCurrency(venta.total)}
                                                            </div>
                                                            <div className="text-xs text-gray-500">
                                                                {venta.metodoPago || 'Efectivo'}
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                                            <div className={`text-sm font-semibold ${(venta.gananciaTotal || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                                {(venta.gananciaTotal || 0) < 0 ? '-' : ''}${formatCurrency(Math.abs(venta.gananciaTotal || 0))}
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-center" onClick={(e) => e.stopPropagation()}>
                                                            <div className="flex items-center justify-center gap-2">
                                                                <button
                                                                    onClick={() => verDetalle(venta)}
                                                                    className="p-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-all"
                                                                    title="Ver detalle"
                                                                >
                                                                    <Eye size={16} />
                                                                </button>
                                                                {venta.origenCotizacion && venta.cotizacionId && (
                                                                    <button
                                                                        onClick={() => navigate('/app/cotizaciones', { state: { highlightCotizacionId: venta.cotizacionId } })}
                                                                        className="p-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-all"
                                                                        title="Ver cotización original"
                                                                    >
                                                                        <ExternalLink size={16} />
                                                                    </button>
                                                                )}
                                                                {!venta.origenCotizacion && (
                                                                    <button
                                                                        onClick={() => eliminarVenta(venta.id, venta.cliente || '')}
                                                                        className="p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all"
                                                                        title="Eliminar venta"
                                                                    >
                                                                        <Trash2 size={16} />
                                                                    </button>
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
                                                                                <AlertTriangle className="w-3 h-3 mr-1" />
                                                                                Contiene productos eliminados
                                                                            </span>
                                                                        )}
                                                                    </div>

                                                                    <div className="grid gap-2">
                                                                        {venta.items?.map((item, idx) => {
                                                                            const productoEliminado = item.productoEliminado ||
                                                                                (item.productoId && !productos.some(p => p.id === item.productoId));

                                                                            return (
                                                                                <div
                                                                                    key={idx}
                                                                                    className={`flex items-center justify-between p-3 rounded-lg ${productoEliminado ? 'bg-red-50 border border-red-200' : 'bg-white border border-primary-200'}`}
                                                                                >
                                                                                    <div className="flex items-center gap-3 flex-1">
                                                                                        <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
                                                                                            <span className="text-primary-600 font-bold text-sm">
                                                                                                {item.cantidad}x
                                                                                            </span>
                                                                                        </div>
                                                                                        <div>
                                                                                            <div className="font-medium text-gray-900 flex items-center gap-2">
                                                                                                {item.producto}
                                                                                                {productoEliminado && (
                                                                                                    <span className="text-xs text-red-600 font-normal">
                                                                                                        (Producto eliminado)
                                                                                                    </span>
                                                                                                )}
                                                                                            </div>
                                                                                            <div className="text-sm text-gray-500">
                                                                                                ${formatCurrency(item.precio || item.precioUnitario || 0)} c/u
                                                                                            </div>
                                                                                        </div>
                                                                                    </div>
                                                                                    <div className="text-right">
                                                                                        <div className="font-semibold text-gray-900">
                                                                                            ${formatCurrency((item.cantidad || 0) * (item.precio || item.precioUnitario || 0))}
                                                                                        </div>
                                                                                        {item.ganancia !== undefined && (
                                                                                            <div className={`text-xs font-medium ${item.ganancia >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                                                                Ganancia: {item.ganancia < 0 ? '-' : ''}${formatCurrency(Math.abs(item.ganancia))}
                                                                                            </div>
                                                                                        )}
                                                                                    </div>
                                                                                </div>
                                                                            );
                                                                        })}
                                                                    </div>

                                                                    <div className={`mt-3 pt-3 border-t border-primary-200 grid gap-4 ${(venta.descuento > 0 || venta.descuentoMonto > 0) ? 'grid-cols-4' : 'grid-cols-3'}`}>
                                                                        <div className="text-center p-2 bg-blue-50 rounded-lg">
                                                                            <div className="text-xs text-gray-600 mb-1">Subtotal</div>
                                                                            <div className="text-sm font-bold text-blue-600">
                                                                                ${formatCurrency(venta.subtotal || venta.total)}
                                                                            </div>
                                                                        </div>
                                                                        {(venta.descuento > 0 || venta.descuentoMonto > 0) && (
                                                                            <div className="text-center p-2 bg-orange-50 rounded-lg">
                                                                                <div className="text-xs text-gray-600 mb-1">
                                                                                    Desc. {venta.tipoDescuento === 'monto' ? '(fijo)' : `(${venta.descuento}%)`}
                                                                                </div>
                                                                                <div className="text-sm font-bold text-orange-600">
                                                                                    -${formatCurrency(venta.descuentoMonto)}
                                                                                </div>
                                                                            </div>
                                                                        )}
                                                                        <div className="text-center p-2 bg-amber-50 rounded-lg">
                                                                            <div className="text-xs text-gray-600 mb-1">Costo Total</div>
                                                                            <div className="text-sm font-bold text-amber-600">
                                                                                ${formatCurrency(venta.costoTotal)}
                                                                            </div>
                                                                        </div>
                                                                        <div className="text-center p-2 bg-green-50 rounded-lg">
                                                                            <div className="text-xs text-gray-600 mb-1">Ganancia</div>
                                                                            <div className={`text-sm font-bold ${(venta.gananciaTotal || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                                                {(venta.gananciaTotal || 0) < 0 ? '-' : ''}${formatCurrency(Math.abs(venta.gananciaTotal || 0))}
                                                                            </div>
                                                                        </div>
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
                        </>
                    )}
                </div>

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
                                                <h3 className="text-lg sm:text-xl font-bold text-gray-800">Venta</h3>
                                                {ventaDetalle.origenCotizacion && (
                                                    <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded-full text-xs font-medium">
                                                        Desde Cotización
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-gray-500 text-sm">
                                                {formatearFecha(ventaDetalle.fecha)} • {formatearHora(ventaDetalle.fecha)}
                                            </p>
                                        </div>
                                        <button
                                            onClick={() => setShowDetalleModal(false)}
                                            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl"
                                        >
                                            <X size={20} />
                                        </button>
                                    </div>
                                </div>

                                <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="bg-gray-50 p-4 rounded-xl">
                                            <div className="text-sm text-gray-500 mb-1">Método de pago</div>
                                            <div className="font-semibold capitalize">{ventaDetalle.metodoPago}</div>
                                        </div>
                                    </div>

                                    <div>
                                        <h4 className="font-semibold text-gray-800 mb-3">Productos vendidos</h4>
                                        <div className="space-y-3">
                                            {ventaDetalle.items?.map((item, idx) => {
                                                const productoEliminado = item.productoEliminado === true ||
                                                    (item.productoId && !productos.some(p => p.id === item.productoId));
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
                                                            {productoEliminado && (
                                                                <div className="flex items-center gap-1 bg-red-100 text-red-700 px-2 py-1 rounded text-xs ml-2">
                                                                    <AlertTriangle size={12} />
                                                                    <span>Eliminado</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="grid grid-cols-4 gap-2 text-xs sm:text-sm">
                                                            <div className="bg-white p-2.5 rounded-lg border border-primary-100">
                                                                <div className="text-gray-500 text-[10px] sm:text-xs mb-1.5">Cant</div>
                                                                <div className="font-bold text-gray-900 text-sm sm:text-base">{cantidad}x</div>
                                                            </div>
                                                            <div className="bg-white p-2.5 rounded-lg border border-primary-100">
                                                                <div className="text-gray-500 text-[10px] sm:text-xs mb-1.5">Precio</div>
                                                                <div className="font-bold text-gray-900 text-sm sm:text-base">${formatCurrency(precio)}</div>
                                                            </div>
                                                            <div className="bg-red-50 p-2.5 rounded-lg border border-red-300">
                                                                <div className="text-red-600 text-[10px] sm:text-xs mb-1.5">Costo</div>
                                                                <div className="font-bold text-red-600 text-sm sm:text-base">${formatCurrency(costoTotal)}</div>
                                                            </div>
                                                            <div className={`p-2.5 rounded-lg border ${ganancia >= 0 ? 'bg-green-50 border-green-300' : 'bg-red-50 border-red-300'}`}>
                                                                <div className={`text-[10px] sm:text-xs mb-1.5 ${ganancia >= 0 ? 'text-green-600' : 'text-red-600'}`}>Ganancia</div>
                                                                <div className={`font-bold text-sm sm:text-base ${ganancia >= 0 ? 'text-green-600' : 'text-red-600'}`}>{ganancia < 0 ? '-' : ''}${formatCurrency(Math.abs(ganancia))}</div>
                                                            </div>
                                                        </div>
                                                        <div className="mt-3 pt-3 border-t border-primary-100 flex justify-between items-center">
                                                            <span className="text-gray-600 text-xs sm:text-sm font-medium">Total</span>
                                                            <span className="font-bold text-gray-900 text-sm sm:text-base">${formatCurrency(total)}</span>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="border-t pt-4 sm:pt-6 mt-4 sm:mt-6">
                                        <div className="grid grid-cols-3 gap-3">
                                            <div className="bg-red-50 p-3 sm:p-4 rounded-lg border border-red-300">
                                                <div className="text-red-600 text-xs sm:text-sm font-medium mb-2">Costo Total</div>
                                                <div className="text-red-600 font-bold text-base sm:text-xl">${formatCurrency(ventaDetalle.costoTotal)}</div>
                                            </div>
                                            <div className={`p-3 sm:p-4 rounded-lg border ${(parseFloat(ventaDetalle.gananciaTotal) || 0) >= 0 ? 'bg-green-50 border-green-300' : 'bg-red-50 border-red-300'}`}>
                                                <div className={`text-xs sm:text-sm font-medium mb-2 ${(parseFloat(ventaDetalle.gananciaTotal) || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>Ganancia</div>
                                                <div className={`font-bold text-base sm:text-xl ${(parseFloat(ventaDetalle.gananciaTotal) || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                    {(parseFloat(ventaDetalle.gananciaTotal) || 0) < 0 ? '-' : ''}${formatCurrency(Math.abs(parseFloat(ventaDetalle.gananciaTotal) || 0))}
                                                </div>
                                            </div>
                                            <div className="bg-blue-50 p-3 sm:p-4 rounded-lg border border-blue-300">
                                                <div className="text-blue-600 text-xs sm:text-sm font-medium mb-2">Total</div>
                                                <div className="text-blue-600 font-bold text-base sm:text-xl">${formatCurrency(ventaDetalle.total)}</div>
                                            </div>
                                        </div>
                                        {(ventaDetalle.descuento > 0 || ventaDetalle.descuentoMonto > 0) && (
                                            <div className="mt-3 flex justify-between text-orange-600 text-sm sm:text-base bg-orange-50 p-3 rounded-lg border border-orange-200">
                                                <span className="font-medium">
                                                    Descuento {ventaDetalle.tipoDescuento === 'monto' ? '(monto fijo)' : `(${ventaDetalle.descuento}%)`}
                                                </span>
                                                <span className="font-bold">-${formatCurrency(ventaDetalle.descuentoMonto)}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 sm:px-6 py-3 sm:py-4 rounded-xl sm:rounded-2xl text-sm">
                        Error: {error}
                    </div>
                )}

                {/* Modal de información/ayuda */}
                <InfoModalResumen isOpen={showInfoModal} onClose={() => setShowInfoModal(false)} />

                <style>{`
                    @keyframes scale-in {
                        from { opacity: 0; transform: scale(0.9); }
                        to { opacity: 1; transform: scale(1); }
                    }
                    .animate-scale-in { animation: scale-in 0.2s ease-out; }
                `}</style>
            </div>
        </div>
    );
}