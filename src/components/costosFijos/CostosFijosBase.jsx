// CostosFijosBase.jsx
// Motor de "costos fijos guiados" — usado por Costosfijos.jsx.
// Contiene: definiciones de tipos base, el modal de configuración por tipo,
// el editor de equipos para amortización, el dropdown reutilizable y el
// prorrateo de costos fijos por período.

import React, { useState, useEffect, useMemo, useRef } from "react";
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import { useBusiness } from '../../contexts/BusinessContext';
import { registrarHito } from '../../utils/medicion';
import {
    Plus, Trash2, Edit3, Save, X, Info,
    ChevronDown, ChevronUp, Check, Zap, Users, Megaphone, Package,
    Building2, Droplets, Wifi, Flame, Calculator, Home,
    ToggleLeft, ToggleRight, BarChart3, TrendingDown, Calendar, AlertTriangle
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// UTILS
// ─────────────────────────────────────────────────────────────────────────────

export const genId = () => Math.random().toString(36).slice(2, 9);

export const getLocalDateStr = (date = new Date()) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export const getFirstDayOfMonthStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};

export const formatFechaCorta = (fechaStr) => {
    if (!fechaStr) return '';
    const [y, m, d] = fechaStr.split('-');
    return `${d}/${m}/${y}`;
};

// ─────────────────────────────────────────────────────────────────────────────
// COSTOS BASE (tipos guiados, comunes a cualquier tipo de negocio)
// ─────────────────────────────────────────────────────────────────────────────

export const COSTOS_BASE = [
    {
        id: "amortizacion",
        nombre: "Amortización",
        icono: Calculator,
        categoria: "Equipamiento",
        descripcion: "El desgaste mensual de tus equipos (horno, batidora, heladera…). Aunque no lo pagás cada mes, un día necesitarás reponerlos.",
        comoCalcular: "Valor del equipo ÷ años de vida útil ÷ 12 meses.",
        ejemplo: "Horno $800.000 que dura 10 años → $800.000 ÷ 10 ÷ 12 = $6.667/mes.",
        impacto: "Si no lo incluís, cuando el equipo se rompa no vas a tener cómo reponerlo.",
        calcular: (campos) => {
            const equipos = campos.equipos || [];
            return equipos.reduce((sum, eq) => {
                const valor = parseFloat(eq.valor_equipo) || 0;
                const vida = parseFloat(eq.vida_util) || 1;
                return sum + valor / vida / 12;
            }, 0);
        },
        formulaTexto: (campos) => {
            const equipos = campos.equipos || [];
            if (!equipos.length) return "Sin equipos cargados";
            return equipos
                .map(eq => {
                    const v = parseFloat(eq.valor_equipo) || 0;
                    const vida = parseFloat(eq.vida_util) || 1;
                    const r = v / vida / 12;
                    return `${eq.nombre_equipo || 'Equipo'}: $${r.toLocaleString('es-AR', { maximumFractionDigits: 0 })}/mes`;
                })
                .join(' + ');
        },
    },
    {
        id: "publicidad",
        nombre: "Publicidad y Marketing",
        icono: Megaphone,
        categoria: "Marketing",
        descripcion: "Todo lo que invertís para que la gente conozca tu negocio: redes, promociones, diseño, etc.",
        comoCalcular: "Sumá todo lo que invertís mensualmente para conseguir clientes.",
        ejemplo: "Instagram Ads $15.000 + diseñador $10.000 + otros $3.000 = $28.000/mes.",
        impacto: "Sin publicidad tu negocio depende solo del boca a boca.",
        campos: [
            {
                id: "total_publicidad",
                label: "¿Cuánto invertís en publicidad por mes?",
                tipo: "numero",
                placeholder: "0",
                ayuda: "Incluí todo lo que gastes para conseguir clientes.",
            },
        ],
        calcular: (campos) => parseFloat(campos.total_publicidad) || 0,
        formulaTexto: (campos) => {
            const total = parseFloat(campos.total_publicidad) || 0;
            return `Total publicidad: $${total.toLocaleString('es-AR', { maximumFractionDigits: 0 })}/mes`;
        },
    },
    {
        id: "alquiler",
        nombre: "Alquiler / Local",
        icono: Building2,
        categoria: "Infraestructura",
        descripcion: "El costo del espacio donde trabajás. Si es desde casa, podés incluir el porcentaje que usás para el negocio.",
        comoCalcular: "Local: monto del alquiler. Desde casa: alquiler total × % que usás para el negocio.",
        ejemplo: "Alquiler $200.000, usás el 20%: $200.000 × 20% = $40.000/mes.",
        impacto: "No incluirlo significa subsidiar el negocio con tu bolsillo sin saberlo.",
        calcular: (campos) => {
            if (campos.tipo_espacio === "casa") {
                const alquiler = parseFloat(campos.alquiler_total) || 0;
                const expensas = parseFloat(campos.expensas) || 0;
                const porcentaje = parseFloat(campos.porcentaje_uso) || 0;
                return (alquiler + expensas) * (porcentaje / 100);
            }
            return (parseFloat(campos.monto_alquiler) || 0) + (parseFloat(campos.expensas) || 0);
        },
        formulaTexto: (campos) => {
            if (campos.tipo_espacio === "casa") {
                const alquiler = parseFloat(campos.alquiler_total) || 0;
                const expensas = parseFloat(campos.expensas) || 0;
                const porcentaje = parseFloat(campos.porcentaje_uso) || 0;
                const base = alquiler + expensas;
                const result = base * (porcentaje / 100);
                const baseStr = expensas > 0
                    ? `($${alquiler.toLocaleString('es-AR', { maximumFractionDigits: 0 })} + $${expensas.toLocaleString('es-AR', { maximumFractionDigits: 0 })})`
                    : `$${alquiler.toLocaleString('es-AR', { maximumFractionDigits: 0 })}`;
                return `${baseStr} × ${porcentaje}% = $${result.toLocaleString('es-AR', { maximumFractionDigits: 0 })}/mes`;
            }
            const total = (parseFloat(campos.monto_alquiler) || 0) + (parseFloat(campos.expensas) || 0);
            return `Alquiler + Expensas = $${total.toLocaleString('es-AR', { maximumFractionDigits: 0 })}/mes`;
        },
    },
    {
        id: "servicios",
        nombre: "Servicios (Luz, Gas, Agua)",
        icono: Zap,
        categoria: "Servicios",
        descripcion: "Electricidad, gas y agua. Si tenés local: factura completa (100%). Desde casa: estimá el % que usás para el negocio.",
        comoCalcular: "Local: 100% de los servicios. Desde casa: monto de cada servicio × % que usás para el negocio.",
        ejemplo: "Desde casa - Luz $18.000 × 30% = $5.400. Gas $8.000 × 20% = $1.600. Agua $2.000 × 25% = $500. Total: $7.500/mes.",
        impacto: "Los servicios son un costo real, aunque trabajes desde casa. Si no los incluís, tu ganancia parecerá mayor.",
        calcular: (campos) => {
            let total = 0;
            const tipo = campos.tipo_espacio || "local";
            ["luz", "gas", "agua"].forEach(s => {
                const monto = parseFloat(campos[`${s}_monto`]) || 0;
                if (!monto) return;
                const pct = tipo === "local" ? 100 : (parseFloat(campos[`${s}_porcentaje`]) || 0);
                total += monto * (pct / 100);
            });
            return total;
        },
        formulaTexto: (campos) => {
            const tipo = campos.tipo_espacio || "local";
            const partes = [];
            ["luz", "gas", "agua"].forEach(s => {
                const monto = parseFloat(campos[`${s}_monto`]) || 0;
                if (!monto) return;
                if (tipo === "local") {
                    partes.push(`${s}: $${monto.toLocaleString('es-AR', { maximumFractionDigits: 0 })} (100%)`);
                } else {
                    const pct = parseFloat(campos[`${s}_porcentaje`]) || 0;
                    partes.push(`${s}: $${(monto * pct / 100).toLocaleString('es-AR', { maximumFractionDigits: 0 })} (${pct}%)`);
                }
            });
            return partes.length ? partes.join(" + ") : "Sin datos ingresados";
        },
    },
    {
        id: "sueldos",
        nombre: "Sueldos y Personal",
        icono: Users,
        categoria: "Personal",
        descripcion: "Tu propio sueldo y el de quienes trabajan con vos. Tu tiempo vale: si no te pagás, estás subsidiando el negocio.",
        comoCalcular: "Sueldo propio + total que pagás a colaboradores (incluyendo cargas si aplica).",
        ejemplo: "Tu sueldo $200.000 + empleado $190.500 (con cargas) = $390.500/mes.",
        impacto: "Si no te pagás un sueldo, el negocio parece más rentable de lo que realmente es.",
        calcular: (campos) => {
            const propio = parseFloat(campos.sueldo_propio) || 0;
            const empleados = campos.tiene_empleados ? (parseFloat(campos.total_empleados) || 0) : 0;
            return propio + empleados;
        },
        formulaTexto: (campos) => {
            const propio = parseFloat(campos.sueldo_propio) || 0;
            const empleados = campos.tiene_empleados ? (parseFloat(campos.total_empleados) || 0) : 0;
            const total = propio + empleados;
            if (empleados > 0) {
                return `Tu sueldo $${propio.toLocaleString('es-AR', { maximumFractionDigits: 0 })} + Empleados $${empleados.toLocaleString('es-AR', { maximumFractionDigits: 0 })} = $${total.toLocaleString('es-AR', { maximumFractionDigits: 0 })}/mes`;
            }
            return `Tu sueldo: $${propio.toLocaleString('es-AR', { maximumFractionDigits: 0 })}/mes`;
        },
    },
];

export const CATEGORIAS_CUSTOM = ["Servicios", "Personal", "Marketing", "Infraestructura", "Equipamiento", "Logística", "Tecnología", "Otros"];

// ─────────────────────────────────────────────────────────────────────────────
// HOOK (recibe el nombre de la colección para que cada tipo de negocio
// pueda apuntar a la suya sin migrar datos existentes)
// ─────────────────────────────────────────────────────────────────────────────

export const useCostosFijosCollection = (collectionName) => {
    const { currentBusiness, getCollectionPath } = useBusiness();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!currentBusiness?.id) { setData([]); setLoading(false); return; }
        setLoading(true);
        const ref = collection(db, getCollectionPath(collectionName));
        const unsub = onSnapshot(ref, (snap) => {
            setData(snap.docs.map(d => ({ id: d.id, ...d.data() })));
            setLoading(false);
        });
        return () => unsub();
    }, [currentBusiness?.id, collectionName]);

    const upsertItem = async (id, itemData) => {
        if (!currentBusiness?.id) throw new Error('No hay negocio seleccionado');
        if (id) {
            return updateDoc(doc(db, getCollectionPath(collectionName), id), {
                ...itemData, businessId: currentBusiness.id, updatedAt: new Date().toISOString()
            });
        }
        const docRef = await addDoc(collection(db, getCollectionPath(collectionName)), {
            ...itemData, businessId: currentBusiness.id,
            createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
        });
        registrarHito(currentBusiness.id, 'primerCostoFijo');
        return docRef;
    };

    const deleteItem = async (id) => deleteDoc(doc(db, getCollectionPath(collectionName), id));

    return { data, loading, upsertItem, deleteItem };
};

// Monto mensual "actual" de un costo fijo, con fallback al esquema viejo
// (docs planos {nombre, monto, categoria} que existían antes de este motor).
export const getMontoMensual = (costo) => Number(costo?.montoCalculado ?? costo?.monto ?? 0);

// Un costo fijo está vigente en una fecha si esa fecha cae dentro de
// [fechaInicio, fechaFin]. Costos viejos sin fechaInicio se consideran
// siempre vigentes (no queremos que desaparezcan solos).
export const esCostoVigente = (costo, fechaStr) => {
    if (costo.fechaInicio && fechaStr < costo.fechaInicio) return false;
    if (costo.fechaFin && fechaStr > costo.fechaFin) return false;
    return true;
};

// Texto + tono para mostrar en la lista cuándo un costo no está vigente "para siempre":
// venció, todavía no arrancó, o tiene una fecha de fin conocida. Devuelve null para el
// caso más común (vigente, sin fecha de fin) donde no hace falta aclarar nada.
export const describirVigencia = (costo, fechaStr = getLocalDateStr()) => {
    if (costo.fechaFin && fechaStr > costo.fechaFin) {
        return { label: `Venció el ${formatFechaCorta(costo.fechaFin)}`, tono: 'vencido' };
    }
    if (costo.fechaInicio && fechaStr < costo.fechaInicio) {
        return { label: `Empieza el ${formatFechaCorta(costo.fechaInicio)}`, tono: 'futuro' };
    }
    if (costo.fechaFin) {
        return { label: `Vigente hasta ${formatFechaCorta(costo.fechaFin)}`, tono: 'vigente-con-fin' };
    }
    return null;
};

const ESTILOS_VIGENCIA = {
    vencido: 'bg-red-50 text-red-600 border-red-200',
    futuro: 'bg-blue-50 text-blue-600 border-blue-200',
    'vigente-con-fin': 'bg-gray-50 text-gray-500 border-gray-200',
};

function BadgeVigencia({ costo }) {
    const info = describirVigencia(costo);
    if (!info) return null;
    const Icono = info.tono === 'vencido' ? AlertTriangle : Calendar;
    return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${ESTILOS_VIGENCIA[info.tono]}`}>
            <Icono size={11} />
            {info.label}
        </span>
    );
}

// Calcula el costo fijo proporcional a un período dado.
// Tiene en cuenta fechaInicio y fechaFin de cada costo.
export function calcularCostosFijosParaPeriodo(costos, fechaDesde, fechaHasta) {
    if (!costos.length || !fechaDesde || !fechaHasta) return 0;

    const MILLISECONDS_PER_DAY = 1000 * 60 * 60 * 24;
    const inicioDelDia = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const diasCalendarioInclusivos = (inicio, fin) => {
        const inicioNormalizado = inicioDelDia(inicio);
        const finNormalizado = inicioDelDia(fin);
        return Math.round((finNormalizado - inicioNormalizado) / MILLISECONDS_PER_DAY) + 1;
    };

    const desde = new Date(fechaDesde + 'T00:00:00');
    const hasta = new Date(fechaHasta + 'T23:59:59');
    const diasDelPeriodo = diasCalendarioInclusivos(desde, hasta);

    return costos.reduce((total, costo) => {
        const montoMensual = getMontoMensual(costo);
        const costoDesde = costo.fechaInicio
            ? new Date(costo.fechaInicio + 'T00:00:00')
            : null;
        const costoHasta = costo.fechaFin
            ? new Date(costo.fechaFin + 'T23:59:59')
            : null;

        // Intersección entre el período y el rango de vigencia del costo
        const inicioEfectivo = costoDesde && costoDesde > desde ? costoDesde : desde;
        const finEfectivo = costoHasta && costoHasta < hasta ? costoHasta : hasta;

        if (inicioEfectivo > finEfectivo) return total; // Sin intersección

        let subtotalCosto = 0;
        let cursor = new Date(inicioEfectivo);

        // Prorratea correctamente por días reales del mes:
        // costo diario = monto mensual / días del mes, costo del período = costo diario × días activos
        while (cursor <= finEfectivo) {
            const finMes = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0, 23, 59, 59, 999);
            const finTramo = finMes < finEfectivo ? finMes : finEfectivo;
            const diasActivosTramo = diasCalendarioInclusivos(cursor, finTramo);
            const diasDelMes = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();

            subtotalCosto += (montoMensual / diasDelMes) * diasActivosTramo;

            cursor = new Date(finTramo);
            cursor.setDate(cursor.getDate() + 1);
            cursor.setHours(0, 0, 0, 0);
        }

        return total + subtotalCosto;
    }, 0);
}

// ─────────────────────────────────────────────────────────────────────────────
// FANCY DROPDOWN
// ─────────────────────────────────────────────────────────────────────────────

export function FancyDropdown({ label, value, onChange, options, required = false, placeholder = "Seleccionar...", showLabel = true, compact = false, containerClassName = "", menuMaxHeightClass = "max-h-56" }) {
    const [isOpen, setIsOpen] = useState(false);
    const [openUpwards, setOpenUpwards] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const handler = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) setIsOpen(false);
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        const update = () => {
            if (!containerRef.current) return;
            const rect = containerRef.current.getBoundingClientRect();
            const estimated = Math.min(options.length * 42 + 8, 224) + 16;
            setOpenUpwards(window.innerHeight - rect.bottom < estimated && rect.top > window.innerHeight - rect.bottom);
        };
        update();
        window.addEventListener("resize", update);
        window.addEventListener("scroll", update, true);
        return () => { window.removeEventListener("resize", update); window.removeEventListener("scroll", update, true); };
    }, [isOpen, options.length]);

    const selected = options.find(o => o.value === value);

    return (
        <div ref={containerRef} className={`relative ${containerClassName}`}>
            {showLabel && (
                <label className="block text-gray-700 text-xs sm:text-sm font-bold mb-2">
                    {label} {required && <span className="text-red-500">*</span>}
                </label>
            )}
            <button
                type="button"
                onClick={() => setIsOpen(p => !p)}
                className={`w-full flex items-center justify-between border-2 outline-none transition-all text-left ${compact ? "px-2.5 py-1.5 rounded-lg text-xs" : "px-3 py-2 sm:px-4 sm:py-3 rounded-xl text-xs sm:text-sm"} ${isOpen ? "border-primary-500 ring-2 ring-primary-100 bg-white" : "border-gray-300 bg-gradient-to-b from-white to-gray-50 hover:border-primary-300"}`}
            >
                <span className={`truncate ${selected ? "text-gray-800" : "text-gray-500"}`}>
                    {selected?.label || placeholder}
                </span>
                <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180 text-primary-500" : "text-gray-500"}`} />
            </button>
            {isOpen && (
                <div className={`absolute z-40 w-full bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden ${openUpwards ? "bottom-full mb-2" : "top-full mt-2"}`}>
                    <div className={`${menuMaxHeightClass} overflow-y-auto py-1`}>
                        {options.map(opt => {
                            const isSel = opt.value === value;
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => { onChange(opt.value); setIsOpen(false); }}
                                    className={`w-full ${compact ? "px-2.5 py-2 text-xs" : "px-3 sm:px-4 py-2.5 text-xs sm:text-sm"} text-left flex items-center justify-between transition-colors ${isSel ? "bg-primary-50 text-primary-700 font-semibold" : "text-gray-700 hover:bg-gray-50"}`}
                                >
                                    <span className="truncate">{opt.label}</span>
                                    {isSel && <Check className="h-4 w-4 flex-shrink-0" />}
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
// EQUIPOS AMORTIZACIÓN
// ─────────────────────────────────────────────────────────────────────────────

export function EquiposAmortizacion({ equipos = [], onChange }) {
    const [form, setForm] = useState({ nombre: "", valor: "", vida: "" });
    const [editandoId, setEditandoId] = useState(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);

    const amortMensual = (v, vida) => (parseFloat(v) || 0) / (parseFloat(vida) || 1) / 12;

    const totalMensual = equipos.reduce((s, eq) => s + amortMensual(eq.valor_equipo, eq.vida_util), 0);

    const handleGuardar = () => {
        if (!form.nombre.trim() || !form.valor) return;
        if (editandoId) {
            onChange(equipos.map(eq => eq._id === editandoId
                ? { ...eq, nombre_equipo: form.nombre.trim(), valor_equipo: form.valor, vida_util: form.vida || "5" }
                : eq
            ));
            setEditandoId(null);
        } else {
            onChange([...equipos, {
                _id: genId(),
                nombre_equipo: form.nombre.trim(),
                valor_equipo: form.valor,
                vida_util: form.vida || "5",
            }]);
        }
        setForm({ nombre: "", valor: "", vida: "" });
    };

    const handleEditar = (eq) => {
        setEditandoId(eq._id);
        setConfirmDeleteId(null);
        setForm({ nombre: eq.nombre_equipo, valor: eq.valor_equipo, vida: eq.vida_util });
    };

    const handleCancelarEdit = () => {
        setEditandoId(null);
        setForm({ nombre: "", valor: "", vida: "" });
    };

    const handleConfirmDelete = () => {
        onChange(equipos.filter(eq => eq._id !== confirmDeleteId));
        setConfirmDeleteId(null);
        if (editandoId === confirmDeleteId) { setEditandoId(null); setForm({ nombre: "", valor: "", vida: "" }); }
    };

    const previewAmort = form.valor && form.nombre ? amortMensual(form.valor, form.vida || 5) : null;

    return (
        <div className="space-y-4">
            <div className={`rounded-xl p-4 border-2 transition-all ${editandoId ? 'bg-primary-50 border-primary-300' : 'bg-gray-50 border-dashed border-gray-300'}`}>
                <p className="text-xs font-bold text-gray-600 mb-3 flex items-center gap-1.5 uppercase tracking-wide">
                    {editandoId ? <><Edit3 size={12} className="text-primary-600" /> Editando equipo</> : <><Plus size={12} /> Agregar equipo</>}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
                    <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Nombre del equipo</label>
                        <input type="text" placeholder="Ej: Horno, batidora…"
                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none bg-white"
                            value={form.nombre} onChange={e => setForm(p => ({ ...p, nombre: e.target.value }))}
                            onKeyDown={e => e.key === 'Enter' && handleGuardar()} />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Valor del equipo ($)</label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                            <input type="number" min="0" placeholder="800000"
                                className="w-full pl-6 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none bg-white"
                                value={form.valor} onChange={e => setForm(p => ({ ...p, valor: e.target.value }))} />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Vida útil (años)</label>
                        <input type="number" min="1" placeholder="10"
                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none bg-white"
                            value={form.vida} onChange={e => setForm(p => ({ ...p, vida: e.target.value }))} />
                    </div>
                </div>
                {previewAmort !== null && (
                    <div className="flex items-center gap-2 mb-3 text-xs text-primary-700 font-semibold bg-primary-100 rounded-lg px-3 py-2">
                        <Calculator size={13} />
                        Amortización mensual: ${previewAmort.toLocaleString('es-AR', { maximumFractionDigits: 0 })}/mes
                    </div>
                )}
                <div className="flex gap-2">
                    <button onClick={handleGuardar} disabled={!form.nombre.trim() || !form.valor}
                        className="flex-1 sm:flex-none bg-primary-500 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-primary-600 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed">
                        {editandoId ? <><Save size={14} /> Actualizar</> : <><Plus size={14} /> Agregar</>}
                    </button>
                    {editandoId && (
                        <button onClick={handleCancelarEdit}
                            className="px-4 py-2 rounded-lg text-sm font-semibold bg-white border border-gray-300 text-gray-600 hover:bg-gray-100 transition-colors">
                            Cancelar
                        </button>
                    )}
                </div>
            </div>

            {equipos.length > 0 ? (
                <div className="space-y-2">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-1">Equipos cargados ({equipos.length})</p>
                    {confirmDeleteId && (
                        <div className="flex items-center justify-between gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                            <p className="text-sm text-red-700 font-medium">¿Confirmar eliminación?</p>
                            <div className="flex gap-2 flex-shrink-0">
                                <button onClick={() => setConfirmDeleteId(null)} className="text-xs px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors">Cancelar</button>
                                <button onClick={handleConfirmDelete} className="text-xs px-3 py-1.5 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors font-semibold">Eliminar</button>
                            </div>
                        </div>
                    )}
                    {equipos.map(eq => {
                        const amort = amortMensual(eq.valor_equipo, eq.vida_util);
                        const isEditing = editandoId === eq._id;
                        const isConfirmingDelete = confirmDeleteId === eq._id;
                        return (
                            <div key={eq._id} className={`flex items-center gap-3 rounded-xl px-4 py-3 border transition-all ${isEditing ? 'bg-primary-50 border-primary-300' : isConfirmingDelete ? 'bg-red-50 border-red-200' : 'bg-white border-gray-200'}`}>
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-gray-800 text-sm truncate">{eq.nombre_equipo}</p>
                                    <p className="text-xs text-gray-500 mt-0.5">Valor: ${(parseFloat(eq.valor_equipo) || 0).toLocaleString('es-AR', { maximumFractionDigits: 0 })} · Vida útil: {eq.vida_util || 5} años</p>
                                </div>
                                <span className="text-xs font-bold text-primary-700 bg-primary-100 px-2.5 py-1 rounded-full flex-shrink-0">
                                    ${amort.toLocaleString('es-AR', { maximumFractionDigits: 0 })}/mes
                                </span>
                                <button onClick={() => isEditing ? handleCancelarEdit() : handleEditar(eq)}
                                    className={`p-1.5 rounded-lg transition-colors flex-shrink-0 ${isEditing ? 'text-primary-600 bg-primary-100 hover:bg-primary-200' : 'text-blue-500 hover:text-blue-700 hover:bg-blue-50'}`}>
                                    {isEditing ? <X size={14} /> : <Edit3 size={14} />}
                                </button>
                                <button onClick={() => setConfirmDeleteId(isConfirmingDelete ? null : eq._id)}
                                    className={`p-1.5 rounded-lg transition-colors flex-shrink-0 ${isConfirmingDelete ? 'text-red-700 bg-red-100 hover:bg-red-200' : 'text-red-400 hover:text-red-600 hover:bg-red-50'}`}>
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        );
                    })}
                    <div className="flex items-center justify-between px-4 py-2.5 bg-primary-50 rounded-xl border border-primary-200">
                        <span className="text-xs font-semibold text-primary-700">Total {equipos.length} equipo{equipos.length !== 1 ? 's' : ''}</span>
                        <span className="text-sm font-bold text-primary-600">${totalMensual.toLocaleString('es-AR', { maximumFractionDigits: 0 })}/mes</span>
                    </div>
                </div>
            ) : (
                <div className="text-center py-4 text-gray-400">
                    <Calculator size={28} className="mx-auto mb-1 opacity-40" />
                    <p className="text-xs">Todavía no hay equipos. Completá el formulario arriba para agregar.</p>
                </div>
            )}
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// MODAL CALCULO (configuración guiada de un costo base)
// ─────────────────────────────────────────────────────────────────────────────

export function ModalCalculo({ open, onClose, costoDef, camposIniciales, onSave, isEdit = false }) {
    const DEFAULT_CAMPOS = {
        tipo_espacio: "local",
        luz_modo: "porcentaje", gas_modo: "porcentaje",
        agua_modo: "porcentaje", internet_modo: "porcentaje",
        equipos: [],
        tiene_empleados: false,
        fechaInicio: getFirstDayOfMonthStr(),
    };

    const [campos, setCampos] = useState(camposIniciales || DEFAULT_CAMPOS);
    const [guardando, setGuardando] = useState(false);
    const [showInfo, setShowInfo] = useState(false);

    useEffect(() => {
        if (open) setCampos(camposIniciales || DEFAULT_CAMPOS);
    }, [open]);

    useEffect(() => {
        if (open) {
            document.body.style.overflow = 'hidden';
            return () => { document.body.style.overflow = ''; };
        }
    }, [open]);

    const updateCampo = (key, val) => setCampos(prev => ({ ...prev, [key]: val }));

    const montoCalculado = useMemo(() => {
        try { return costoDef?.calcular(campos) || 0; } catch { return 0; }
    }, [campos, costoDef]);

    const formulaTexto = useMemo(() => {
        try { return costoDef?.formulaTexto(campos) || ""; } catch { return ""; }
    }, [campos, costoDef]);

    // Para amortización: fechaFin = fechaInicio + vida útil del equipo más longevo
    const fechaFinAmortizacion = useMemo(() => {
        if (costoDef?.id !== 'amortizacion') return null;
        const inicio = campos.fechaInicio;
        if (!inicio) return null;
        const equipos = campos.equipos || [];
        if (!equipos.length) return null;
        const maxVida = Math.max(...equipos.map(eq => parseFloat(eq.vida_util) || 1));
        const fecha = new Date(inicio + 'T00:00:00');
        fecha.setFullYear(fecha.getFullYear() + maxVida);
        return fecha.toISOString().split('T')[0];
    }, [campos.fechaInicio, campos.equipos, costoDef?.id]);

    if (!open || !costoDef) return null;

    const Icono = costoDef.icono;

    const renderCampos = () => {
        if (costoDef.id === "amortizacion") {
            return <EquiposAmortizacion equipos={campos.equipos || []} onChange={(nuevos) => updateCampo("equipos", nuevos)} />;
        }

        if (costoDef.id === "publicidad") {
            const campo = costoDef.campos[0];
            return (
                <div className="space-y-2">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">{campo.label}</label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-semibold">$</span>
                            <input type="number" min="0" placeholder={campo.placeholder}
                                className="w-full pl-7 pr-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                value={campos[campo.id] || ""}
                                onChange={e => updateCampo(campo.id, e.target.value)} />
                        </div>
                    </div>
                    {campo.ayuda && (
                        <p className="text-xs text-gray-500 flex items-start gap-1.5">
                            <Info size={12} className="flex-shrink-0 mt-0.5 text-gray-400" />{campo.ayuda}
                        </p>
                    )}
                </div>
            );
        }

        if (costoDef.id === "alquiler") {
            const tipo = campos.tipo_espacio || "local";
            return (
                <div className="space-y-3">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">¿Dónde trabajás?</label>
                        <div className="grid grid-cols-2 gap-2">
                            {[{ val: "local", label: "Local / oficina", Ico: Building2 }, { val: "casa", label: "Desde mi casa", Ico: Home }].map(({ val, label, Ico }) => (
                                <button key={val} onClick={() => updateCampo("tipo_espacio", val)}
                                    className={`py-2.5 px-3 rounded-xl text-sm font-medium border-2 transition-all flex items-center justify-center gap-2 w-full ${tipo === val ? 'bg-primary-50 border-primary-400 text-primary-700' : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-gray-300'}`}
                                    style={{ minHeight: 48 }}>
                                    <Ico size={16} /><span>{label}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                    {tipo === "local" ? (
                        <>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">Alquiler mensual ($)</label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                                    <input type="number" min="0" placeholder="150000"
                                        className="w-full pl-7 pr-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                        value={campos.monto_alquiler || ""} onChange={e => updateCampo("monto_alquiler", e.target.value)} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">Expensas ($) <span className="text-gray-400 font-normal text-xs">— opcional</span></label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                                    <input type="number" min="0" placeholder="0"
                                        className="w-full pl-7 pr-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                        value={campos.expensas || ""} onChange={e => updateCampo("expensas", e.target.value)} />
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">Alquiler o cuota mensual total ($)</label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                                    <input type="number" min="0" placeholder="200000"
                                        className="w-full pl-7 pr-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                        value={campos.alquiler_total || ""} onChange={e => updateCampo("alquiler_total", e.target.value)} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">Expensas ($) <span className="text-gray-400 font-normal text-xs">— opcional</span></label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                                    <input type="number" min="0" placeholder="0"
                                        className="w-full pl-7 pr-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                        value={campos.expensas || ""} onChange={e => updateCampo("expensas", e.target.value)} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">% del hogar que usás para el negocio</label>
                                <div className="relative">
                                    <input type="number" min="0" max="100" placeholder="20"
                                        className="w-full pl-3 pr-10 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                        value={campos.porcentaje_uso || ""} onChange={e => updateCampo("porcentaje_uso", e.target.value)} />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-semibold">%</span>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            );
        }

        if (costoDef.id === "servicios") {
            const tipo = campos.tipo_espacio || "local";
            const servicios = [
                { id: "luz", label: "Electricidad", icono: Zap },
                { id: "gas", label: "Gas", icono: Flame },
                { id: "agua", label: "Agua", icono: Droplets },
            ];
            return (
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">¿Dónde trabajás?</label>
                        <div className="grid grid-cols-2 gap-2">
                            {[{ val: "local", label: "Local / oficina", Ico: Building2 }, { val: "casa", label: "Desde mi casa", Ico: Home }].map(({ val, label, Ico }) => (
                                <button key={val} onClick={() => updateCampo("tipo_espacio", val)}
                                    className={`py-2.5 px-3 rounded-xl text-sm font-medium border-2 transition-all flex items-center justify-center gap-2 ${tipo === val ? 'bg-primary-50 border-primary-400 text-primary-700' : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-gray-300'}`}>
                                    <Ico size={14} />{label}
                                </button>
                            ))}
                        </div>
                    </div>
                    {tipo === "local" ? (
                        <div className="bg-primary-50 border border-primary-200 rounded-xl p-4">
                            <p className="text-sm text-primary-700 font-medium mb-3">✓ Como trabajás en un local, los servicios se cuentan al 100%</p>
                            <div className="space-y-2">
                                {servicios.map(svc => {
                                    const Icono = svc.icono;
                                    return (
                                        <div key={svc.id} className="flex flex-col sm:flex-row sm:items-center justify-between bg-white p-3 rounded-lg border border-primary-100">
                                            <div className="flex items-center gap-2 mb-2 sm:mb-0">
                                                <Icono size={16} className="text-primary-600" />
                                                <label className="block text-sm font-medium text-gray-700">{svc.label}</label>
                                            </div>
                                            <div className="flex items-center gap-2 w-full sm:w-auto">
                                                <div className="relative flex items-center w-full sm:w-auto">
                                                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                                                    <input type="number" min="0" placeholder="0"
                                                        className="w-full sm:w-32 pl-6 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                                        value={campos[`${svc.id}_monto`] || ""}
                                                        onChange={e => updateCampo(`${svc.id}_monto`, e.target.value)} />
                                                </div>
                                                <span className="text-xs font-bold text-primary-700 bg-primary-100 px-2 py-1 rounded">100%</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        <div className="bg-primary-50 border border-primary-200 rounded-xl p-4">
                            <p className="text-sm text-primary-700 font-medium mb-3">Estimá el % que usás para el negocio de cada servicio</p>
                            <div className="space-y-3">
                                {servicios.map(svc => {
                                    const monto = parseFloat(campos[`${svc.id}_monto`]) || 0;
                                    const pct = parseFloat(campos[`${svc.id}_porcentaje`]) || 0;
                                    const resultado = monto * (pct / 100);
                                    const Icono = svc.icono;
                                    return (
                                        <div key={svc.id} className="bg-white p-3 rounded-lg border border-primary-100">
                                            <div className="flex items-center gap-2 mb-2">
                                                <Icono size={16} className="text-primary-600" />
                                                <label className="text-sm font-medium text-gray-700">{svc.label}</label>
                                                {resultado > 0 && (
                                                    <span className="ml-auto text-xs font-bold text-primary-700 bg-primary-100 px-2 py-1 rounded">
                                                        ${resultado.toLocaleString('es-AR', { maximumFractionDigits: 0 })}/mes
                                                    </span>
                                                )}
                                            </div>
                                            <div className="grid grid-cols-3 gap-2">
                                                <div>
                                                    <label className="block text-xs text-gray-500 mb-1">Factura ($)</label>
                                                    <div className="relative flex items-center">
                                                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                                                        <input type="number" min="0" placeholder="0"
                                                            className="w-full pl-6 pr-2 py-2 border border-primary-300 rounded text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                                            value={campos[`${svc.id}_monto`] || ""}
                                                            onChange={e => updateCampo(`${svc.id}_monto`, e.target.value)} />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className="block text-xs text-gray-500 mb-1">% uso</label>
                                                    <div className="relative flex items-center">
                                                        <input type="number" min="0" max="100" placeholder="0"
                                                            className="w-full pl-2 pr-6 py-2 border border-primary-300 rounded text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                                            value={campos[`${svc.id}_porcentaje`] || ""}
                                                            onChange={e => updateCampo(`${svc.id}_porcentaje`, e.target.value)} />
                                                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className="block text-xs text-gray-500 mb-1">Costo</label>
                                                    <div className="bg-primary-50 px-2 py-2 rounded text-sm font-bold text-primary-700">
                                                        ${resultado.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            );
        }

        if (costoDef.id === "sueldos") {
            const tieneEmp = !!campos.tiene_empleados;
            return (
                <div className="space-y-3">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">¿Cuánto necesitás ganar por mes?</label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-semibold">$</span>
                            <input type="number" min="0" placeholder="200000"
                                className="w-full pl-7 pr-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                value={campos.sueldo_propio || ""} onChange={e => updateCampo("sueldo_propio", e.target.value)} />
                        </div>
                        <p className="text-xs text-gray-400 mt-1 flex items-start gap-1">
                            <Info size={11} className="flex-shrink-0 mt-0.5" />
                            Tu sueldo también es un costo. Si no lo incluís, el negocio parece más rentable de lo que es.
                        </p>
                    </div>
                    <div className="flex items-center gap-2 cursor-pointer select-none" onClick={() => updateCampo("tiene_empleados", !tieneEmp)}>
                        <button type="button" className={`transition-colors ${tieneEmp ? 'text-primary-500' : 'text-gray-400'}`}>
                            {tieneEmp ? <ToggleRight size={26} /> : <ToggleLeft size={26} />}
                        </button>
                        <span className="text-sm text-gray-700 font-medium">Tengo empleados o colaboradores</span>
                    </div>
                    {tieneEmp && (
                        <div className="bg-gray-50 rounded-xl p-3 border border-gray-200">
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">Total que pagás a empleados por mes ($)</label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-semibold">$</span>
                                <input type="number" min="0" placeholder="0"
                                    className="w-full pl-7 pr-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                    value={campos.total_empleados || ""} onChange={e => updateCampo("total_empleados", e.target.value)} />
                            </div>
                        </div>
                    )}
                </div>
            );
        }
        return null;
    };

    // Modal de información
    if (showInfo) {
        const infoContent = (
            <div className="space-y-4 text-sm">
                <div><h3 className="font-bold text-gray-800 mb-2">¿Qué es?</h3><p className="text-gray-700">{costoDef.descripcion}</p></div>
                <div><h3 className="font-bold text-gray-800 mb-2">¿Cómo se calcula?</h3><p className="text-gray-700">{costoDef.comoCalcular}</p></div>
                <div><h3 className="font-bold text-gray-800 mb-2">Ejemplo</h3><p className="text-gray-700 bg-gray-50 p-3 rounded-lg">{costoDef.ejemplo}</p></div>
                <div><h3 className="font-bold text-gray-800 mb-2">¿Por qué importa?</h3><p className="text-gray-700">{costoDef.impacto}</p></div>
            </div>
        );
        return (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[80] p-4">
                <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-scale-in">
                    <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-5 py-5 flex items-center justify-between flex-shrink-0 rounded-t-2xl">
                        <h2 className="text-lg font-bold text-white">{costoDef.nombre}</h2>
                        <button onClick={() => setShowInfo(false)} className="text-white hover:text-primary-200 p-1.5 rounded-lg transition-colors"><X size={20} /></button>
                    </div>
                    <div className="p-5 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 200px)' }}>{infoContent}</div>
                    <div className="p-5 border-t border-gray-100">
                        <button onClick={() => setShowInfo(false)} className="w-full bg-primary-500 text-white py-3 rounded-xl font-semibold text-sm hover:bg-primary-600 transition-colors">Entendido</button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[70] p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl flex flex-col animate-scale-in relative" style={{ maxHeight: 'calc(100vh - 4rem)' }}>
                <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-5 py-5 flex items-center justify-between flex-shrink-0 rounded-t-2xl">
                    <div className="flex items-center gap-3">
                        <div className="bg-white bg-opacity-20 p-2 rounded-xl"><Icono className="h-5 w-5 text-white" /></div>
                        <div>
                            <h2 className="text-lg font-bold text-white">{isEdit ? `Editar ${costoDef.nombre}` : `Configurar ${costoDef.nombre}`}</h2>
                            <p className="text-primary-100 text-xs">{isEdit ? `Modificando costo existente · ${costoDef.categoria}` : `Nuevo costo · ${costoDef.categoria}`}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-white hover:text-primary-200 p-1.5 rounded-lg transition-colors"><X size={20} /></button>
                </div>
                <div className="p-5 overflow-y-auto flex-1">
                    {renderCampos()}
                    {/* Fechas de vigencia */}
                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                Fecha de inicio <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="date"
                                className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                value={campos.fechaInicio || ''}
                                onChange={e => updateCampo('fechaInicio', e.target.value)}
                            />
                        </div>
                        {costoDef?.id !== 'amortizacion' && (
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Fecha de fin <span className="text-gray-400 font-normal text-xs">— opcional</span>
                                </label>
                                <input
                                    type="date"
                                    className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                                    value={campos.fechaFin || ''}
                                    min={campos.fechaInicio || ''}
                                    onChange={e => updateCampo('fechaFin', e.target.value)}
                                />
                            </div>
                        )}
                        {costoDef?.id === 'amortizacion' && fechaFinAmortizacion && (
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Fin estimado (automático)
                                </label>
                                <div className="w-full px-3 py-2.5 border-2 border-gray-100 rounded-xl text-sm bg-gray-50 text-gray-500">
                                    {new Date(fechaFinAmortizacion + 'T00:00:00').toLocaleDateString('es-AR')}
                                </div>
                            </div>
                        )}
                    </div>

                    {montoCalculado > 0 && (
                        <div className="mt-5 bg-gradient-to-r from-primary-50 to-secondary-50 rounded-xl p-4 border-2 border-primary-100">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-gray-500 font-medium">Costo mensual calculado</p>
                                    <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[180px] sm:max-w-xs">{formulaTexto}</p>
                                </div>
                                <p className="text-2xl font-bold text-primary-600">${montoCalculado.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</p>
                            </div>
                        </div>
                    )}
                </div>
                <div className="p-5 border-t border-gray-100 flex flex-col sm:flex-row gap-3 flex-shrink-0 items-center justify-between">
                    <button onClick={() => setShowInfo(true)}
                        className="w-full sm:w-auto bg-blue-50 text-blue-700 font-semibold py-3 px-5 rounded-xl text-sm flex items-center gap-2 border border-blue-200 hover:bg-blue-100 transition-all">
                        <Info size={18} />Información
                    </button>
                    <div className="flex gap-2 flex-1 w-full sm:w-auto">
                        <button onClick={onClose} className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-semibold text-sm hover:bg-gray-200 transition-colors border border-blue-300">Cancelar</button>
                        <button
                            onClick={async () => { setGuardando(true); try { await onSave(campos, montoCalculado); } finally { setGuardando(false); } }}
                            disabled={guardando}
                            className="flex-1 bg-gradient-to-r from-primary-500 to-secondary-600 text-white py-3 rounded-xl font-semibold text-sm hover:from-primary-600 hover:to-secondary-700 transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-60">
                            {guardando ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save size={15} />}
                            {isEdit ? 'Actualizar' : 'Guardar'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// VISTA TARJETAS
// ─────────────────────────────────────────────────────────────────────────────

export function VistaTarjetas({ costos, getCostoDef, onEditar, onEliminar }) {
    const [openCats, setOpenCats] = useState([]);

    if (costos.length === 0) {
        return (
            <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-700 mb-2">No se encontraron costos</h3>
                <p className="text-gray-500">Intentá con otros filtros o agregá un costo arriba</p>
            </div>
        );
    }

    const grouped = useMemo(() => {
        const map = {};
        costos.forEach(c => {
            const cat = c.categoria || "Otros";
            if (!map[cat]) map[cat] = [];
            map[cat].push(c);
        });
        return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
    }, [costos]);

    const toggleCat = (cat) => setOpenCats(prev => prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]);

    return (
        <div className="space-y-5">
            {grouped.map(([cat, items]) => (
                <div key={cat} className="bg-white rounded-2xl shadow-lg border border-primary-400 overflow-hidden">
                    <button className="w-full flex items-center justify-between px-5 py-4 bg-gradient-to-r from-primary-50 to-secondary-50 border-b border-gray-200 focus:outline-none"
                        onClick={() => toggleCat(cat)} aria-expanded={openCats.includes(cat)}>
                        <div className="flex items-center gap-3">
                            <span className="w-2 h-8 bg-gradient-to-b from-primary-500 to-secondary-500 rounded-full"></span>
                            <span className="text-lg font-bold text-primary-700">{cat}</span>
                            <span className="ml-2 text-xs font-semibold text-primary-500 bg-primary-100 rounded-full px-2 py-0.5">{items.length}</span>
                        </div>
                        <ChevronDown className={`h-5 w-5 transition-transform ${openCats.includes(cat) ? "rotate-180 text-primary-500" : "text-gray-400"}`} />
                    </button>
                    {openCats.includes(cat) && (
                        <div className="divide-y divide-gray-100">
                            {items.map(costo => {
                                const def = getCostoDef(costo);
                                const Icono = def?.icono || Package;
                                const formula = def ? (() => { try { return def.formulaTexto(costo.campos || {}); } catch { return ""; } })() : "";
                                const vencido = describirVigencia(costo)?.tono === 'vencido';
                                return (
                                    <div key={costo.id} className={`flex items-start gap-4 px-5 py-4 ${vencido ? 'opacity-60' : ''}`}>
                                        <div className="p-2 bg-primary-100 rounded-xl flex-shrink-0 mt-1"><Icono size={17} className="text-primary-600" /></div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <h3 className="font-bold text-gray-900 text-sm truncate">{costo.nombre}</h3>
                                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800 mt-0.5">{costo.categoria}</span>
                                                <BadgeVigencia costo={costo} />
                                            </div>
                                            <div className="flex items-center gap-3 mt-1">
                                                <span className="text-base font-bold text-green-600">${getMontoMensual(costo).toLocaleString('es-AR', { maximumFractionDigits: 0 })}<span className="text-sm text-gray-400 font-normal ml-1">/mes</span></span>
                                                {formula && <span className="text-xs text-gray-400 truncate" title={formula}>{formula}</span>}
                                            </div>
                                            {costo.detalle && <p className="text-xs text-gray-500 mt-2 truncate">{costo.detalle}</p>}
                                        </div>
                                        <div className="flex flex-col gap-1 flex-shrink-0">
                                            <button onClick={() => onEditar(costo)} className="text-blue-500 hover:text-blue-700 p-1.5 rounded-lg hover:bg-blue-50 transition-colors" title="Editar"><Edit3 size={15} /></button>
                                            <button onClick={() => onEliminar(costo)} className="text-red-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors" title="Eliminar"><Trash2 size={15} /></button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// VISTA TABLA
// ─────────────────────────────────────────────────────────────────────────────

export function VistaTabla({ costos, getCostoDef, onEditar, onEliminar }) {
    const [sortConfig, setSortConfig] = useState({ key: 'nombre', dir: 'asc' });
    const handleSort = (key) => setSortConfig(p => ({ key, dir: p.key === key && p.dir === 'asc' ? 'desc' : 'asc' }));

    const SortIcon = ({ col }) => {
        if (sortConfig.key !== col) return <ChevronUp className="h-3 w-3 text-gray-300" />;
        return sortConfig.dir === 'asc' ? <ChevronUp className="h-3 w-3 text-primary-500" /> : <ChevronDown className="h-3 w-3 text-primary-500" />;
    };

    const sorted = [...costos].sort((a, b) => {
        let vA = a[sortConfig.key] ?? '', vB = b[sortConfig.key] ?? '';
        if (sortConfig.key === 'montoCalculado') { vA = getMontoMensual(a); vB = getMontoMensual(b); }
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

    if (costos.length === 0) {
        return (
            <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
                <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-700 mb-2">No se encontraron costos</h3>
                <p className="text-gray-500">Intentá con otros filtros o agregá un costo arriba</p>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl shadow-lg border border-primary-400 overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] table-fixed border-separate border-spacing-0">
                    <colgroup>
                        <col style={{ width: '35%' }} /><col style={{ width: '20%' }} />
                        <col style={{ width: '25%' }} /><col style={{ width: '20%' }} />
                    </colgroup>
                    <thead>
                        <tr className="bg-gradient-to-r from-primary-100 via-primary-50 to-secondary-100 border-b-2 border-primary-200">
                            <th className="px-4 py-3 text-left border-b border-gray-300"><ThBtn col="nombre" label="Nombre" align="left" /></th>
                            <th className="px-4 py-3 text-center border-b border-gray-300"><span className="block w-full text-center font-semibold text-gray-600 text-xs uppercase tracking-wide">Categoría</span></th>
                            <th className="px-4 py-3 text-center border-b border-gray-300"><ThBtn col="montoCalculado" label="Monto/mes" /></th>
                            <th className="px-4 py-3 text-right border-b border-gray-300"><span className="block w-full text-right font-semibold text-gray-600 text-xs uppercase tracking-wide">Acciones</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        {sorted.map((costo, idx) => {
                            const def = getCostoDef(costo);
                            const Icono = def?.icono || Package;
                            const vencido = describirVigencia(costo)?.tono === 'vencido';
                            return (
                                <tr key={costo.id} className={`transition-colors ${idx % 2 === 0 ? 'bg-white hover:bg-gray-50' : 'bg-gray-50/40 hover:bg-gray-50'} ${vencido ? 'opacity-60' : ''}`}>
                                    <td className="px-4 py-3 border-b border-gray-200">
                                        <div className="flex items-center gap-2">
                                            <div className="p-1.5 bg-primary-100 rounded-lg flex-shrink-0"><Icono size={13} className="text-primary-600" /></div>
                                            <div className="min-w-0">
                                                <span className="font-semibold text-gray-800 text-sm truncate block">{costo.nombre}</span>
                                                <BadgeVigencia costo={costo} />
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-center border-b border-gray-200">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800">{costo.categoria}</span>
                                    </td>
                                    <td className="px-4 py-3 text-center border-b border-gray-200">
                                        <span className="text-base font-bold text-green-600">${getMontoMensual(costo).toLocaleString('es-AR', { maximumFractionDigits: 0 })}</span>
                                    </td>
                                    <td className="px-4 py-3 border-b border-gray-200">
                                        <div className="flex items-center justify-end gap-1">
                                            <button onClick={() => onEditar(costo)} className="text-blue-500 hover:text-blue-700 hover:bg-blue-50 p-1.5 rounded-lg transition-colors" title="Editar"><Edit3 size={15} /></button>
                                            <button onClick={() => onEliminar(costo)} className="text-red-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-colors" title="Eliminar"><Trash2 size={15} /></button>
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

// ─────────────────────────────────────────────────────────────────────────────
// RESUMEN DE COSTOS FIJOS
// Sin navegación de meses — muestra siempre el estado actual de los costos.
// `usageNote` es el texto opcional de "dónde se usa este total".
// ─────────────────────────────────────────────────────────────────────────────

export function ResumenCostosFijos({ todosLosCostos, usageNote = null }) {
    // Solo los costos vigentes hoy entran en el total y el desglose por categoría,
    // para que este resumen coincida con lo que Resumen/Historial de Ventas realmente descuentan.
    const costosVigentes = useMemo(() => {
        const hoy = getLocalDateStr();
        return todosLosCostos.filter(c => esCostoVigente(c, hoy));
    }, [todosLosCostos]);

    const porCategoria = useMemo(() => {
        const map = {};
        costosVigentes.forEach(c => {
            const cat = c.categoria || "Otros";
            if (!map[cat]) map[cat] = { items: [], total: 0 };
            map[cat].items.push(c);
            map[cat].total += getMontoMensual(c);
        });
        return Object.entries(map).sort((a, b) => b[1].total - a[1].total);
    }, [costosVigentes]);

    const totalGeneral = costosVigentes.reduce((s, c) => s + getMontoMensual(c), 0);
    const max = Math.max(...porCategoria.map(([, d]) => d.total), 1);

    return (
        <div className="bg-white rounded-2xl shadow-lg border border-primary-400 overflow-hidden">
            {/* Header — sin navegación de meses */}
            <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-4 sm:px-6 py-4 sm:py-5">
                <div className="flex items-center gap-3">
                    <div className="bg-white bg-opacity-20 p-2 rounded-lg flex-shrink-0">
                        <BarChart3 className="h-5 w-5 text-white" />
                    </div>
                    <div>
                        <h3 className="text-base sm:text-lg font-bold text-white">Resumen de costos fijos</h3>
                        <p className="text-primary-100 text-xs sm:text-sm">Estado actual · se actualiza cuando editás un costo</p>
                    </div>
                </div>
            </div>

            {todosLosCostos.length === 0 ? (
                <div className="py-16 text-center px-4">
                    <TrendingDown className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 font-medium">No hay costos cargados</p>
                    <p className="text-gray-400 text-sm mt-1">Agregá costos arriba para ver el resumen</p>
                </div>
            ) : (
                <>
                    {/* Barras por categoría */}
                    <div className="p-4 sm:p-6 space-y-3">
                        {porCategoria.map(([cat, d]) => {
                            const pct = Math.max((d.total / max) * 100, 8);
                            return (
                                <div key={cat} className="flex items-center gap-3">
                                    <div className="w-28 text-xs font-semibold flex-shrink-0 text-primary-700 truncate">{cat}</div>
                                    <div className="flex-1 h-8 bg-gray-100 rounded-lg overflow-hidden">
                                        <div className="h-full rounded-lg transition-all duration-500 bg-gradient-to-r from-primary-500 to-secondary-600"
                                            style={{ width: `${pct}%` }} />
                                    </div>
                                    <div className="w-24 text-right text-xs font-bold text-gray-800 flex-shrink-0">
                                        ${d.total.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
                                        <span className="text-gray-400 font-normal">/mes</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Total */}
                    <div className="px-4 sm:px-6 py-4 border-t-2 border-gray-200 bg-primary-50 flex items-center justify-between">
                        <div>
                            <span className="font-bold text-gray-800 text-sm sm:text-base">Total costos fijos</span>
                            <p className="text-xs text-gray-500 mt-0.5">
                                {costosVigentes.length} costo{costosVigentes.length !== 1 ? 's' : ''} vigente{costosVigentes.length !== 1 ? 's' : ''}
                                {todosLosCostos.length !== costosVigentes.length && ` (de ${todosLosCostos.length} registrados)`}
                            </p>
                        </div>
                        <span className="text-xl sm:text-2xl font-black text-primary-600">
                            ${totalGeneral.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
                        </span>
                    </div>

                    {/* Nota de uso — específica por tipo de negocio */}
                    {usageNote && (
                        <div className="px-4 sm:px-6 py-3 bg-blue-50 border-t border-blue-100">
                            <p className="text-xs text-blue-700 flex items-center gap-1.5">
                                <Info size={12} />
                                {usageNote}
                            </p>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
