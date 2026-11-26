// AdminMetricas.jsx - Métricas de validación
// Un negocio por fila con los hitos de uso (src/utils/medicion.js), los días
// activos y el último acceso del dueño. Arriba, totales del embudo.
// Los negocios cuyo nombre empieza con "TEST" se muestran pero no suman.

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { BUSINESS_TYPES } from '../../utils/businessTypes';
import { HITOS } from '../../utils/medicion';
import { ArrowLeft, RefreshCw, BarChart3 } from 'lucide-react';

const toDate = (value) => {
    if (!value) return null;
    if (value.toDate) return value.toDate();
    const d = new Date(value);
    return isNaN(d) ? null : d;
};

const formatFecha = (date) =>
    date ? date.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit' }) : '';

// 'YYYY-MM-DD' -> 'DD/MM/AA'
const formatDia = (dia) => {
    if (!dia) return '';
    const [y, m, d] = dia.split('-');
    return `${d}/${m}/${y.slice(2)}`;
};

const esTest = (business) => (business.name || '').trim().toUpperCase().startsWith('TEST');

// Primero la respuesta a "¿Cómo nos conociste?" del registro (business.origen,
// ver Register.jsx); si no hay (negocios viejos), quién emitió el código de
// invitación (por issuerId, porque el issuerName copiado en el
// negocio no se actualiza si se renombra el emisor), o si lo creó el admin.
const getOrigen = (business, emisores) => {
    if (business.origen) return business.origen;
    if (business.issuerId && emisores[business.issuerId]) return emisores[business.issuerId];
    if (business.issuerName) return business.issuerName;
    if (business.createdBy === 'admin') return 'Creado por admin';
    if (business.inviteCode) return `Código ${business.inviteCode}`;
    return '';
};

export default function AdminMetricas() {
    const [filas, setFilas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const loadData = async () => {
        setLoading(true);
        setError('');
        try {
            const [businessesSnap, usersSnap, issuersSnap] = await Promise.all([
                getDocs(collection(db, 'businesses')),
                getDocs(collection(db, 'users')),
                getDocs(collection(db, 'codeIssuers')),
            ]);
            const users = {};
            usersSnap.forEach(d => { users[d.id] = d.data(); });
            const emisores = {};
            issuersSnap.forEach(d => { if (d.data().name) emisores[d.id] = d.data().name; });

            const data = businessesSnap.docs.map(d => {
                const b = { id: d.id, ...d.data() };
                const diasActivos = Array.isArray(b.diasActivos) ? b.diasActivos : [];
                return {
                    id: b.id,
                    nombre: b.name || '(sin nombre)',
                    rubro: BUSINESS_TYPES[b.type]?.name || b.type || '',
                    origen: getOrigen(b, emisores),
                    alta: toDate(b.createdAt),
                    hitos: b.hitos || {},
                    diasActivos: diasActivos.length,
                    ultimoAcceso: toDate(users[b.owner]?.lastActive),
                    test: esTest(b),
                };
            });
            data.sort((a, b) => (b.alta?.getTime() || 0) - (a.alta?.getTime() || 0));
            setFilas(data);
        } catch (err) {
            console.error('Error cargando métricas:', err);
            setError('No se pudieron cargar las métricas. Probá de nuevo.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadData(); }, []);

    const reales = filas.filter(f => !f.test);
    const totales = [
        { label: 'Crearon cuenta', value: reales.length },
        { label: 'Cargaron un insumo', value: reales.filter(f => f.hitos.primerInsumo).length },
        { label: 'Armaron una receta', value: reales.filter(f => f.hitos.primerProducto).length },
        { label: 'Registraron una venta', value: reales.filter(f => f.hitos.primeraVenta).length },
        { label: 'Entraron 2+ días', value: reales.filter(f => f.diasActivos >= 2).length },
    ];

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-purple-700 shadow-lg">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
                        <div className="flex items-center space-x-2 sm:space-x-4">
                            <Link to="/admin" className="bg-white/20 hover:bg-white/30 p-1.5 sm:p-2 rounded-lg transition-colors">
                                <ArrowLeft className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                            </Link>
                            <div className="bg-white/20 p-2 sm:p-3 rounded-xl">
                                <BarChart3 className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-3xl font-bold text-white">Métricas de validación</h1>
                                <p className="text-blue-100 text-xs sm:text-base">Qué hace cada negocio nuevo</p>
                            </div>
                        </div>
                        <button onClick={loadData} className="flex items-center justify-center gap-2 bg-white/20 hover:bg-white/30 text-white px-3 sm:px-4 py-2 rounded-lg transition-colors text-sm sm:text-base">
                            <RefreshCw className="h-4 w-4 sm:h-5 sm:w-5" />
                            <span>Actualizar</span>
                        </button>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
                {loading ? (
                    <div className="text-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mx-auto mb-4"></div>
                        <p className="text-gray-600">Cargando métricas...</p>
                    </div>
                ) : error ? (
                    <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4">{error}</div>
                ) : (
                    <>
                        {/* Totales */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mb-2">
                            {totales.map(t => (
                                <div key={t.label} className="bg-white rounded-xl shadow border border-gray-200 p-3 sm:p-4">
                                    <p className="text-2xl sm:text-3xl font-bold text-blue-600">{t.value}</p>
                                    <p className="text-xs sm:text-sm text-gray-600 mt-1">{t.label}</p>
                                </div>
                            ))}
                        </div>
                        <p className="text-xs text-gray-500 mb-4 sm:mb-6">
                            Los totales no cuentan los negocios cuyo nombre empieza con "TEST".
                            Los hitos y días activos se registran desde que se agregó la medición; la actividad anterior no aparece.
                        </p>

                        {/* Tabla */}
                        <div className="bg-white rounded-xl shadow border border-gray-200 overflow-x-auto">
                            <table className="min-w-full text-sm">
                                <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
                                    <tr>
                                        <th className="px-3 py-2 text-left">Negocio</th>
                                        <th className="px-3 py-2 text-left">Rubro</th>
                                        <th className="px-3 py-2 text-left">Origen</th>
                                        <th className="px-3 py-2 text-left">Alta</th>
                                        {HITOS.map(h => (
                                            <th key={h.key} className="px-3 py-2 text-left whitespace-nowrap">{h.label}</th>
                                        ))}
                                        <th className="px-3 py-2 text-right whitespace-nowrap">Días activos</th>
                                        <th className="px-3 py-2 text-left whitespace-nowrap">Último acceso</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {filas.length === 0 && (
                                        <tr>
                                            <td colSpan={7 + HITOS.length} className="px-3 py-8 text-center text-gray-500">
                                                Todavía no hay negocios.
                                            </td>
                                        </tr>
                                    )}
                                    {filas.map(f => (
                                        <tr key={f.id} className={f.test ? 'text-gray-400 bg-gray-50' : 'text-gray-800'}>
                                            <td className="px-3 py-2 font-medium whitespace-nowrap">
                                                {f.nombre}
                                                {f.test && <span className="ml-2 text-[10px] font-semibold uppercase bg-gray-200 text-gray-500 px-1.5 py-0.5 rounded">no suma</span>}
                                            </td>
                                            <td className="px-3 py-2 whitespace-nowrap">{f.rubro}</td>
                                            <td className="px-3 py-2 whitespace-nowrap">{f.origen}</td>
                                            <td className="px-3 py-2 whitespace-nowrap">{formatFecha(f.alta)}</td>
                                            {HITOS.map(h => (
                                                <td key={h.key} className="px-3 py-2 whitespace-nowrap">{formatDia(f.hitos[h.key])}</td>
                                            ))}
                                            <td className="px-3 py-2 text-right">{f.diasActivos}</td>
                                            <td className="px-3 py-2 whitespace-nowrap">{formatFecha(f.ultimoAcceso)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
