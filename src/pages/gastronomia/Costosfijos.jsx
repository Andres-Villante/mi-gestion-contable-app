// CostosFijos.jsx - v7
// Cambios vs v6:
//   • TablaMensual ya no tiene navegación de meses (era conceptualmente incorrecto)
//   • El resumen muestra siempre los costos ACTUALES (snapshot del presente)
//   • Se eliminaron getMesActualStr, formatMes y el estado mesActual del componente principal

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
    Plus, Trash2, Edit3, Save, X,
    AlertCircle, CheckCircle, AlertTriangle,
    Info, TrendingDown, BarChart3,
    ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Check,
    Home, Zap, Users, Megaphone, Package,
    Calculator, Building2, Droplets, Wifi, Flame,
    BookOpen, LayoutGrid, List, Search,
    ToggleLeft, ToggleRight, Calendar
} from "lucide-react";
import { useBusiness } from "../../contexts/BusinessContext";
import {
    collection, addDoc, updateDoc, deleteDoc,
    doc, onSnapshot
} from 'firebase/firestore';
import { db } from '../../firebase';
import {
    getLocalDateStr, getFirstDayOfMonthStr,
    COSTOS_BASE, CATEGORIAS_CUSTOM,
    FancyDropdown, EquiposAmortizacion, ModalCalculo,
    VistaTarjetas, VistaTabla, ResumenCostosFijos,
    useCostosFijosCollection, calcularCostosFijosParaPeriodo as calcularCostosFijosParaPeriodoBase,
    esCostoVigente,
} from '../../components/costosFijos/CostosFijosBase';
import InfoModalCostosFijos from '../../components/infoModals/InfoModalCostosFijos';

// ─────────────────────────────────────────────────────────────────────────────
// UTILS
// ─────────────────────────────────────────────────────────────────────────────

const COSTOS_VIEW_KEY = "costos_fijos_vista";

const TIPO_OPTIONS = [
    ...COSTOS_BASE.map(def => ({ value: def.id, label: def.nombre })),
    { value: "custom", label: "Personalizado" },
];

// ─────────────────────────────────────────────────────────────────────────────
// MODALES GENÉRICOS
// ─────────────────────────────────────────────────────────────────────────────

function ConfirmModal({ isOpen, onClose, onConfirm, title, message, type = "warning" }) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-scale-in">
                <div className="p-6 border-b"><h3 className="text-xl font-bold text-gray-800 text-center">{title}</h3></div>
                <div className="p-6"><p className="text-gray-600 text-center whitespace-pre-line">{message}</p></div>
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
                <div className="p-6"><p className="text-gray-600 text-center whitespace-pre-line">{message}</p></div>
                <div className="p-6 pt-0">
                    <button onClick={onClose} className="w-full bg-primary-500 text-white px-4 py-3 rounded-lg hover:bg-primary-600 transition-colors font-medium">Entendido</button>
                </div>
            </div>
        </div>
    );
}

// Reemplaza al simple "¿Eliminar?" para costos fijos: la mayoría de las veces que alguien
// quiere sacar un costo es porque dejó de tenerlo (terminó de pagar un equipo, cambió de
// local), no porque lo cargó por error. Eliminar de una borra el historial de meses
// pasados; "Finalizar" pone fecha de fin = hoy y lo deja vencido a partir de ahora, sin
// tocar las ganancias ya calculadas.
function ModalEliminarCosto({ isOpen, onClose, costo, onFinalizar, onEliminarDefinitivo }) {
    if (!isOpen || !costo) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-scale-in">
                <div className="p-6 border-b">
                    <h3 className="text-lg font-bold text-gray-800">¿Qué querés hacer con "{costo.nombre}"?</h3>
                </div>
                <div className="p-5 space-y-3">
                    <button
                        onClick={() => { onFinalizar(costo); onClose(); }}
                        className="w-full text-left p-4 rounded-xl border-2 border-primary-300 bg-primary-50 hover:border-primary-500 transition-colors"
                    >
                        <div className="font-bold text-primary-700 flex items-center gap-2 mb-1"><Calendar size={17} /> Ya no lo tengo más</div>
                        <p className="text-xs text-gray-600">Lo marca como vencido desde hoy. Deja de descontarse de tu ganancia a partir de ahora, pero los meses pasados en los que sí lo pagaste quedan tal cual — no se tocan.</p>
                    </button>
                    <button
                        onClick={() => { onEliminarDefinitivo(costo); onClose(); }}
                        className="w-full text-left p-4 rounded-xl border-2 border-red-200 bg-red-50 hover:border-red-400 transition-colors"
                    >
                        <div className="font-bold text-red-600 flex items-center gap-2 mb-1"><Trash2 size={17} /> Lo cargué por error</div>
                        <p className="text-xs text-gray-600">Lo borra por completo, incluso de los meses pasados. Usalo solo si nunca debió existir — si lo usás para un costo real que tuviste, tus ganancias de esos meses van a aparecer más altas de lo que fueron.</p>
                    </button>
                </div>
                <div className="p-5 pt-0">
                    <button onClick={onClose} className="w-full bg-gray-200 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-300 transition-colors font-medium">Cancelar</button>
                </div>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// HOOK
// ─────────────────────────────────────────────────────────────────────────────

const useCostosFijos = () => useCostosFijosCollection('costosFijos');

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────

export default function CostosFijos() {
    const { currentBusiness } = useBusiness();
    const { data: costos, upsertItem, deleteItem, loading } = useCostosFijos();

    const [vistaActual, setVistaActual] = useState(() => localStorage.getItem(COSTOS_VIEW_KEY) === 'table' ? 'table' : 'cards');
    useEffect(() => { localStorage.setItem(COSTOS_VIEW_KEY, vistaActual); }, [vistaActual]);

    const [tipoForm, setTipoForm] = useState(null);
    const [customNombre, setCustomNombre] = useState("");
    const [customMonto, setCustomMonto] = useState("");
    const [customCategoria, setCustomCategoria] = useState("Otros");
    const [customDetalle, setCustomDetalle] = useState("");
    const [customFechaInicio, setCustomFechaInicio] = useState(
        getFirstDayOfMonthStr()
    );
    const [customFechaFin, setCustomFechaFin] = useState("");

    const [modalCalculo, setModalCalculo] = useState({ open: false, costoDef: null, campos: null, existingId: null, isEdit: false });

    const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: "", message: "", onConfirm: () => { }, type: "warning" });
    const [alertModal, setAlertModal] = useState({ isOpen: false, title: "", message: "", type: "success" });
    const [showInfoModal, setShowInfoModal] = useState(false);
    const [costoAEliminar, setCostoAEliminar] = useState(null);

    const showConfirm = (title, message, onConfirm, type = "warning") => setConfirmModal({ isOpen: true, title, message, onConfirm, type });
    const showAlert = (title, message, type = "success") => setAlertModal({ isOpen: true, title, message, type });

    useEffect(() => {
        const anyOpen = confirmModal.isOpen || alertModal.isOpen || showInfoModal || modalCalculo.open || !!costoAEliminar;
        document.body.style.overflow = anyOpen ? 'hidden' : '';
        return () => { document.body.style.overflow = ''; };
    }, [confirmModal.isOpen, alertModal.isOpen, showInfoModal, modalCalculo.open, costoAEliminar]);

    const getCostoDef = (costo) => costo.esCostoBase ? COSTOS_BASE.find(d => d.id === costo.tipo) || null : null;
    const getExistingBase = (tipoId) => costos.find(c => c.esCostoBase && c.tipo === tipoId);

    const abrirModalBase = (tipoId, existingItem = null) => {
        const def = COSTOS_BASE.find(d => d.id === tipoId);
        if (!def) return;
        const defaultCampos = { tipo_espacio: "local", luz_modo: "porcentaje", gas_modo: "porcentaje", agua_modo: "porcentaje", internet_modo: "porcentaje", equipos: [], tiene_empleados: false, fechaInicio: getFirstDayOfMonthStr() };
        setModalCalculo({ open: true, costoDef: def, campos: existingItem?.campos || defaultCampos, existingId: existingItem?.id || null, isEdit: !!existingItem });
    };

    const handleSaveCostoBase = async (campos, montoCalculado) => {
        const { costoDef, existingId } = modalCalculo;
        const existing = existingId ? { id: existingId } : getExistingBase(costoDef.id);

        // ✅ FIX: para amortización, forzar fechaInicio al 1° del mes
        if (costoDef.id === 'amortizacion' && campos.fechaInicio) {
            const d = new Date(campos.fechaInicio + 'T00:00:00');
            campos.fechaInicio = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
        }

        // Calcular fechaFin para amortización automáticamente
        let fechaFin = campos.fechaFin || null;
        if (costoDef.id === 'amortizacion' && campos.fechaInicio && campos.equipos?.length) {
            const maxVida = Math.max(...campos.equipos.map(eq => parseFloat(eq.vida_util) || 1));
            const f = new Date(campos.fechaInicio + 'T00:00:00');
            f.setFullYear(f.getFullYear() + maxVida);
            fechaFin = f.toISOString().split('T')[0];
        }

        try {
            await upsertItem(existing?.id || null, {
                tipo: costoDef.id,
                nombre: costoDef.nombre,
                categoria: costoDef.categoria,
                campos,
                montoCalculado,
                esCostoBase: true,
                fechaInicio: campos.fechaInicio || null,
                fechaFin,
            });
            setModalCalculo({ open: false, costoDef: null, campos: null, existingId: null, isEdit: false });
            showAlert("¡Guardado!", `${costoDef.nombre} actualizado correctamente.`, "success");
        } catch {
            showAlert("Error", "No se pudo guardar. Intentá de nuevo.", "error");
        }
    };

    const handleAgregarCustom = async () => {
        if (!customNombre.trim() || !customMonto) { showAlert("Campos incompletos", "Completá nombre y monto.", "warning"); return; }
        const montoNum = parseFloat(customMonto);
        if (isNaN(montoNum) || montoNum < 0) { showAlert("Monto inválido", "Ingresá un número mayor que cero.", "warning"); return; }
        try {
            await upsertItem(null, {
                nombre: customNombre.trim(),
                montoCalculado: montoNum,
                categoria: customCategoria,
                detalle: customDetalle.trim(),
                esCostoBase: false,
                tipo: "custom",
                fechaInicio: customFechaInicio || null,
                fechaFin: customFechaFin || null,
            });
            setCustomNombre(""); setCustomMonto(""); setCustomCategoria("Otros");
            setCustomDetalle(""); setCustomFechaInicio(getFirstDayOfMonthStr());
            setCustomFechaFin("");
            showAlert("¡Agregado!", `"${customNombre.trim()}" fue guardado.`, "success");
        } catch { showAlert("Error", "No se pudo guardar.", "error"); }
    };

    const handleEditar = (costo) => {
        if (costo.esCostoBase) { abrirModalBase(costo.tipo, costo); }
        else { setEditandoCustom(costo); }
    };

    const [editandoCustom, setEditandoCustom] = useState(null);
    const [editCustomData, setEditCustomData] = useState({});

    useEffect(() => {
        if (editandoCustom) {
            setEditCustomData({ nombre: editandoCustom.nombre || "", monto: String(editandoCustom.montoCalculado || ""), categoria: editandoCustom.categoria || "Otros", detalle: editandoCustom.detalle || "", fechaInicio: editandoCustom.fechaInicio || getLocalDateStr(), fechaFin: editandoCustom.fechaFin || "" });
        }
    }, [editandoCustom]);

    const handleSaveEditCustom = async () => {
        if (!editCustomData.nombre?.trim() || !editCustomData.monto) return;
        const montoNum = parseFloat(editCustomData.monto);
        if (isNaN(montoNum) || montoNum < 0) { showAlert("Monto inválido", "Ingresá un número mayor o igual a cero.", "warning"); return; }
        try {
            await upsertItem(editandoCustom.id, { nombre: editCustomData.nombre.trim(), montoCalculado: montoNum, categoria: editCustomData.categoria, detalle: editCustomData.detalle?.trim() || "", esCostoBase: false, tipo: "custom", fechaInicio: editCustomData.fechaInicio || null, fechaFin: editCustomData.fechaFin || null }); setEditandoCustom(null);
            showAlert("¡Actualizado!", `"${editCustomData.nombre}" fue actualizado.`, "success");
        } catch { showAlert("Error", "No se pudo guardar.", "error"); }
    };

    const handleEliminar = (costo) => setCostoAEliminar(costo);

    const handleFinalizarCosto = async (costo) => {
        // Fecha de fin = AYER, no hoy: "esCostoVigente" trata la fecha de fin como
        // incluida (vigente hasta y durante ese día), así que si pusiéramos hoy,
        // el costo seguiría contando como vigente hasta mañana — un día de más.
        const ayer = new Date();
        ayer.setDate(ayer.getDate() - 1);
        try {
            await upsertItem(costo.id, { fechaFin: getLocalDateStr(ayer) });
            showAlert("Costo finalizado", `"${costo.nombre}" se marcó como vencido desde hoy. Los meses en los que ya lo pagaste no cambian.`, "success");
        } catch { showAlert("Error", "No se pudo finalizar el costo.", "error"); }
    };

    const handleEliminarDefinitivo = (costo) => {
        showConfirm("¿Eliminar definitivamente?", `Vas a borrar "${costo.nombre}" para siempre, incluso de los meses pasados.\n\nUsalo solo si lo cargaste por error. Esta acción no se puede deshacer.`,
            async () => {
                try { await deleteItem(costo.id); showAlert("Eliminado", `"${costo.nombre}" fue eliminado.`, "success"); }
                catch { showAlert("Error", "No se pudo eliminar.", "error"); }
            }, "danger");
    };

    const costosFiltrados = costos; // sin filtro de búsqueda por ahora (se puede agregar)
    // Solo los costos vigentes hoy cuentan para el total mostrado, para que coincida
    // con lo que Resumen e Historial de Ventas realmente descuentan de la ganancia.
    const totalGeneral = costos
        .filter(c => esCostoVigente(c, getLocalDateStr()))
        .reduce((s, c) => s + (c.montoCalculado || 0), 0);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-secondary-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary-500 border-t-transparent mx-auto mb-6" />
                    <p className="text-primary-600 font-semibold text-lg">Cargando costos fijos...</p>
                </div>
            </div>
        );
    }

    const tipoFormEsBase = tipoForm !== null && tipoForm !== "custom";
    const defSeleccionado = COSTOS_BASE.find(d => d.id === tipoForm);
    const baseYaConfigurado = tipoFormEsBase && !!getExistingBase(tipoForm);

    return (
        <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-50 p-4 sm:p-6">
            <style>{`
                @keyframes scale-in { from { opacity:0; transform:scale(0.9); } to { opacity:1; transform:scale(1); } }
                @keyframes spin { to { transform:rotate(360deg); } }
                .animate-scale-in { animation: scale-in 0.2s ease-out; }
                .animate-spin { animation: spin 0.8s linear infinite; }
            `}</style>

            <ConfirmModal isOpen={confirmModal.isOpen} onClose={() => setConfirmModal(p => ({ ...p, isOpen: false }))} onConfirm={confirmModal.onConfirm} title={confirmModal.title} message={confirmModal.message} type={confirmModal.type} />
            <AlertModal isOpen={alertModal.isOpen} onClose={() => setAlertModal(p => ({ ...p, isOpen: false }))} title={alertModal.title} message={alertModal.message} type={alertModal.type} />
            <ModalCalculo open={modalCalculo.open} onClose={() => setModalCalculo({ open: false, costoDef: null, campos: null, existingId: null, isEdit: false })} costoDef={modalCalculo.costoDef} camposIniciales={modalCalculo.campos} onSave={handleSaveCostoBase} isEdit={modalCalculo.isEdit} />
            <ModalEliminarCosto isOpen={!!costoAEliminar} onClose={() => setCostoAEliminar(null)} costo={costoAEliminar} onFinalizar={handleFinalizarCosto} onEliminarDefinitivo={handleEliminarDefinitivo} />

            {/* Modal editar custom */}
            {editandoCustom && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-scale-in border border-primary-400">
                        <div className="p-5 border-b flex items-center justify-between">
                            <h3 className="text-lg font-bold text-gray-800">Editar costo</h3>
                            <button onClick={() => setEditandoCustom(null)} className="text-gray-400 hover:text-gray-600 transition-colors"><X size={20} /></button>
                        </div>
                        <div className="p-5 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">Nombre <span className="text-red-500">*</span></label>
                                <input type="text" className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                                    value={editCustomData.nombre || ""} onChange={e => setEditCustomData(p => ({ ...p, nombre: e.target.value }))} />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">Monto mensual ($) <span className="text-red-500">*</span></label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                                    <input type="number" min="0" step="0.01" placeholder="0.00"
                                        className="w-full pl-7 pr-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                                        value={editCustomData.monto || ""} onChange={e => setEditCustomData(p => ({ ...p, monto: e.target.value }))} />
                                </div>
                            </div>
                            <FancyDropdown label="Categoría" value={editCustomData.categoria || "Otros"} onChange={v => setEditCustomData(p => ({ ...p, categoria: v }))} options={CATEGORIAS_CUSTOM.map(c => ({ value: c, label: c }))} />
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">Detalle (opcional)</label>
                                <input type="text" className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                                    value={editCustomData.detalle || ""} onChange={e => setEditCustomData(p => ({ ...p, detalle: e.target.value }))} />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Fecha de inicio <span className="text-red-500">*</span></label>
                                    <input type="date" className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                                        value={editCustomData.fechaInicio || ""} onChange={e => setEditCustomData(p => ({ ...p, fechaInicio: e.target.value }))} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Fecha de fin <span className="text-gray-400 font-normal text-xs">— opcional</span></label>
                                    <input type="date" className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                                        value={editCustomData.fechaFin || ""} min={editCustomData.fechaInicio || ""}
                                        onChange={e => setEditCustomData(p => ({ ...p, fechaFin: e.target.value }))} />
                                </div>
                            </div>
                            <div className="flex gap-3 pt-1">
                                <button onClick={() => setEditandoCustom(null)} className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-semibold text-sm hover:bg-gray-200 transition-colors">Cancelar</button>
                                <button onClick={handleSaveEditCustom} disabled={!editCustomData.nombre?.trim() || !editCustomData.monto}
                                    className="flex-1 bg-gradient-to-r from-primary-500 to-secondary-600 text-white py-3 rounded-xl font-semibold text-sm hover:from-primary-600 hover:to-secondary-700 transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-60 disabled:transform-none">
                                    <Save size={15} /> Guardar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className="max-w-7xl mx-auto">
                {/* HEADER */}
                <div className="bg-white rounded-2xl shadow-lg border border-primary-400 mb-6 overflow-hidden">
                    <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-4 sm:px-6 py-5 relative">
                        <div className="absolute inset-y-0 right-4 sm:right-6 flex items-center z-10">
                            <button onClick={() => setShowInfoModal(true)} className="bg-white bg-opacity-20 hover:bg-opacity-30 p-2 sm:p-3 rounded-xl transition-all group" title="Cómo usar Costos Fijos">
                                <Info className="h-5 w-5 sm:h-6 sm:w-6 text-white group-hover:scale-110 transition-transform" />
                            </button>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight">Costos Fijos</h1>
                        <p className="text-gray-100 mt-1 text-xs sm:text-base pr-16">Registrá los gastos mensuales para conocer tu ganancia real</p>
                    </div>
                    {costos.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-gray-200">
                            <div className="bg-white px-4 sm:px-6 py-4 sm:py-5 text-center">
                                <div className="text-2xl sm:text-3xl font-bold text-primary-600 mb-1">${totalGeneral.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</div>
                                <div className="text-gray-600 font-medium text-xs sm:text-sm">Total mensual</div>
                            </div>
                            <div className="bg-white px-4 sm:px-6 py-4 sm:py-5 text-center">
                                <div className="text-2xl sm:text-3xl font-bold text-green-600 mb-1">{costos.length}</div>
                                <div className="text-gray-600 font-medium text-xs sm:text-sm">Costos registrados</div>
                            </div>
                            <div className="bg-white px-4 sm:px-6 py-4 sm:py-5 text-center col-span-2 sm:col-span-1">
                                <div className="text-2xl sm:text-3xl font-bold text-blue-600 mb-1">{costos.filter(c => !c.esCostoBase).length}</div>
                                <div className="text-gray-600 font-medium text-xs sm:text-sm">Personalizados</div>
                            </div>
                        </div>
                    )}
                </div>

                {/* FORMULARIO */}
                <div className="bg-white rounded-2xl shadow-xl border border-primary-400 overflow-visible mb-8">
                    <div className="bg-gradient-to-r from-primary-500 to-secondary-600 rounded-t-2xl px-4 py-4 sm:px-6 sm:py-5">
                        <h2 className="text-lg sm:text-xl font-bold text-white">Agregar Costo Fijo</h2>
                        <p className="text-gray-100 text-xs sm:text-sm">
                            {!tipoForm ? "Seleccioná un tipo de costo para comenzar" : tipoFormEsBase ? "Configurá los datos del costo seleccionado" : "Registrá packaging, contador, seguro, suscripciones, etc."}
                        </p>
                    </div>
                    <div className="px-4 py-5 sm:px-6 sm:py-6">
                        <div className="mb-5">
                            <label className="block text-gray-700 text-xs sm:text-sm font-bold mb-3">Tipo de costo <span className="text-red-500">*</span></label>
                            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                                {COSTOS_BASE.map(def => {
                                    const Ico = def.icono;
                                    const selected = tipoForm === def.id;
                                    return (
                                        <button key={def.id} type="button" onClick={() => setTipoForm(tipoForm === def.id ? null : def.id)}
                                            className={`flex flex-col items-center justify-center gap-1.5 px-2 py-3 rounded-xl border-2 transition-all text-center ${selected ? 'bg-primary-50 border-primary-500 text-primary-700 shadow-md' : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50/40'}`}>
                                            <Ico size={18} className={selected ? 'text-primary-600' : 'text-gray-400'} />
                                            <span className="text-xs font-semibold leading-tight">{def.nombre.split(' ')[0]}</span>
                                        </button>
                                    );
                                })}
                                <button type="button" onClick={() => setTipoForm(tipoForm === "custom" ? null : "custom")}
                                    className={`flex flex-col items-center justify-center gap-1.5 px-2 py-3 rounded-xl border-2 transition-all text-center ${tipoForm === "custom" ? 'bg-primary-50 border-primary-500 text-primary-700 shadow-md' : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50/40'}`}>
                                    <Plus size={18} className={tipoForm === "custom" ? 'text-primary-600' : 'text-gray-400'} />
                                    <span className="text-xs font-semibold leading-tight">Personalizado</span>
                                </button>
                            </div>
                        </div>

                        {tipoForm && tipoFormEsBase && defSeleccionado && (
                            <div className="space-y-4">
                                {baseYaConfigurado && (
                                    <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl px-3 py-2">
                                        <CheckCircle size={16} className="flex-shrink-0" />
                                        Ya tenés este costo configurado. Podés editarlo o sobreescribirlo.
                                    </div>
                                )}
                                <button onClick={() => {
                                    const existing = baseYaConfigurado ? getExistingBase(tipoForm) : null;
                                    abrirModalBase(tipoForm, existing);
                                }}
                                    className="w-full bg-gradient-to-r from-primary-500 to-secondary-600 text-white py-3 px-6 rounded-xl font-semibold text-sm hover:from-primary-600 hover:to-secondary-700 transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5">
                                    {baseYaConfigurado ? <><Edit3 className="h-4 w-4" />{`Editar ${defSeleccionado.nombre}`}</> : <><Save className="h-4 w-4" />{`Configurar ${defSeleccionado.nombre}`}</>}
                                </button>
                            </div>
                        )}

                        {tipoForm && !tipoFormEsBase && (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
                                <div className="sm:col-span-2">
                                    <label className="block text-gray-700 text-xs sm:text-sm font-bold mb-2">Nombre del costo <span className="text-red-500">*</span></label>
                                    <input type="text" placeholder="Nombre del costo"
                                        className="w-full px-3 py-2.5 sm:px-4 sm:py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-sm"
                                        value={customNombre} onChange={e => setCustomNombre(e.target.value)} />
                                </div>
                                <div>
                                    <label className="block text-gray-700 text-xs sm:text-sm font-bold mb-2">Monto mensual ($) <span className="text-red-500">*</span></label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-2.5 sm:top-3 text-gray-500">$</span>
                                        <input type="number" min="0" step="0.01" placeholder="0.00"
                                            className="w-full pl-8 pr-3 py-2.5 sm:py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-sm"
                                            value={customMonto} onChange={e => setCustomMonto(e.target.value)} />
                                    </div>
                                </div>
                                <FancyDropdown label="Categoría" value={customCategoria} onChange={setCustomCategoria} options={CATEGORIAS_CUSTOM.map(c => ({ value: c, label: c }))} />
                                <div className="sm:col-span-2">
                                    <label className="block text-gray-700 text-xs sm:text-sm font-bold mb-2">Detalle (opcional)</label>
                                    <input type="text" placeholder="Detalle (opcional)"
                                        className="w-full px-3 py-2.5 sm:px-4 sm:py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none transition-all text-sm"
                                        value={customDetalle} onChange={e => setCustomDetalle(e.target.value)} />
                                </div>
                                <div>
                                    <label className="block text-gray-700 text-xs sm:text-sm font-bold mb-2">Fecha de inicio <span className="text-red-500">*</span></label>
                                    <input type="date"
                                        className="w-full px-3 py-2.5 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none transition-all text-sm"
                                        value={customFechaInicio} onChange={e => setCustomFechaInicio(e.target.value)} />
                                </div>
                                <div>
                                    <label className="block text-gray-700 text-xs sm:text-sm font-bold mb-2">Fecha de fin <span className="text-gray-400 font-normal text-xs">— opcional</span></label>
                                    <input type="date"
                                        className="w-full px-3 py-2.5 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none transition-all text-sm"
                                        value={customFechaFin} min={customFechaInicio}
                                        onChange={e => setCustomFechaFin(e.target.value)} />
                                </div>
                                <div className="sm:col-span-2">
                                    <button onClick={handleAgregarCustom} disabled={!customNombre.trim() || !customMonto}
                                        className="w-full bg-gradient-to-r from-primary-500 to-secondary-600 text-white py-3 px-6 rounded-xl font-semibold text-base hover:from-primary-600 hover:to-secondary-700 transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:opacity-60 disabled:transform-none">
                                        <Save className="h-4 w-4" /> Agregar costo
                                    </button>
                                    <button onClick={() => { setCustomNombre(""); setCustomMonto(""); setCustomCategoria("Otros"); setCustomDetalle(""); setTipoForm(null); }}
                                        className="w-full mt-2 bg-gray-200 text-gray-700 py-3 px-6 rounded-xl font-semibold text-base hover:bg-gray-300 transition-all flex items-center justify-center gap-2">
                                        <X className="h-4 w-4" /> Cancelar
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* HEADER LISTA */}
                {costos.length > 0 && (
                    <div className="bg-white rounded-2xl shadow-lg border border-primary-400 mb-8 overflow-hidden">
                        <div className="flex items-center justify-between px-4 sm:px-6 py-4 bg-gradient-to-r from-primary-500 to-secondary-600">
                            <h3 className="text-lg sm:text-xl font-bold text-white">Mis Costos Fijos</h3>
                            <div className="flex items-center gap-1 bg-white bg-opacity-15 rounded-xl p-1">
                                <button onClick={() => setVistaActual('cards')}
                                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all ${vistaActual === 'cards' ? 'bg-white text-primary-600 shadow-md' : 'text-white hover:bg-white hover:bg-opacity-20'}`} title="Vista tarjetas">
                                    <LayoutGrid size={16} /><span className="hidden sm:inline">Tarjetas</span>
                                </button>
                                <button onClick={() => setVistaActual('table')}
                                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all ${vistaActual === 'table' ? 'bg-white text-primary-600 shadow-md' : 'text-white hover:bg-white hover:bg-opacity-20'}`} title="Vista tabla">
                                    <List size={16} /><span className="hidden sm:inline">Tabla</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* AVISO ELIMINACIÓN */}
                {costos.length > 0 && (
                    <div className="mb-4 flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                        <AlertTriangle className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-amber-800 leading-relaxed">
                            <span className="font-semibold">Al tocar "Eliminar" ahora te preguntamos qué querés hacer:</span> si ya no tenés ese costo (terminaste de pagar un equipo, te mudaste de local), elegí <span className="font-semibold">"Ya no lo tengo más"</span> — lo marca como vencido desde hoy sin tocar tus ganancias pasadas.
                            {' '}Reservá <span className="font-semibold">"Lo cargué por error"</span> solo para costos que nunca debieron existir, porque ese sí borra el historial y tus ganancias de esos meses van a verse más altas de lo real.
                        </p>
                    </div>
                )}

                {/* LISTA */}
                {costos.length > 0 && (
                    <div className="mb-8">
                        {vistaActual === 'cards'
                            ? <VistaTarjetas costos={costosFiltrados} getCostoDef={getCostoDef} onEditar={handleEditar} onEliminar={handleEliminar} />
                            : <VistaTabla costos={costosFiltrados} getCostoDef={getCostoDef} onEditar={handleEditar} onEliminar={handleEliminar} />
                        }
                    </div>
                )}

                {/* RESUMEN — sin navegación de meses */}
                <ResumenCostosFijos
                    todosLosCostos={costos}
                    usageNote={<>Este total se usa en <strong>Resumen</strong> e <strong>Historial de Ventas</strong> para calcular tu ganancia real.</>}
                />

                <InfoModalCostosFijos isOpen={showInfoModal} onClose={() => setShowInfoModal(false)} />
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// EXPORTS
// ─────────────────────────────────────────────────────────────────────────────

export { useCostosFijos };

// Calcula el costo fijo proporcional a un período dado (delega en el motor compartido)
export const calcularCostosFijosParaPeriodo = calcularCostosFijosParaPeriodoBase;

export function useTotalCostosFijos() {
    const { data, loading } = useCostosFijos();

    const totalCostosFijos = useMemo(
        () => data.reduce((s, c) => s + (c.montoCalculado || 0), 0),
        [data]
    );

    const costosPorCategoria = useMemo(() => {
        const map = {};
        data.forEach(c => {
            const cat = c.categoria || "Otros";
            map[cat] = (map[cat] || 0) + (c.montoCalculado || 0);
        });
        return Object.entries(map)
            .map(([categoria, total]) => ({ categoria, total }))
            .sort((a, b) => b.total - a.total);
    }, [data]);

    return { totalCostosFijos, costosPorCategoria, loading };
}
