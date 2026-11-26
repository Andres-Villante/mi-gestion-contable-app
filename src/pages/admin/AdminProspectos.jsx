// AdminProspectos.jsx - Prospectos (sección TEMPORAL del admin)
// Emprendimientos encontrados en la búsqueda por zona: se importan de un JSON,
// se contactan desde acá y se lleva la cuenta de cuántos contestaron y se
// registraron. Colección prospectos/{id}, solo para admins (firestore.rules).
// Para sacar la sección: borrar este archivo y src/utils/prospectos.js, la ruta
// /admin/prospectos de App.jsx, la tarjeta de AdminPanel.jsx y la regla.

import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';
import {
    ESTADOS, normalizarEstado, fechasAlCambiar, claveProspecto, usuarioInstagram,
    linkWhatsapp, calcularEstadisticas, contactadosPorSemana,
} from '../../utils/prospectos';
import {
    ArrowLeft, Target, Upload, Search, ChevronDown, Copy, Check, ExternalLink,
    MessageCircle, Trash2, AlertTriangle, Store,
} from 'lucide-react';

// 'YYYY-MM-DD' -> 'DD/MM'
const formatDia = (dia) => {
    if (!dia) return '';
    const [, m, d] = dia.split('-');
    return `${d}/${m}`;
};

// ─── Un prospecto ────────────────────────────────────────────────────────────

function FilaProspecto({ p }) {
    const [notas, setNotas] = useState(p.notas || '');
    const [copiado, setCopiado] = useState(false);
    const [error, setError] = useState('');

    // Si las notas cambian desde otro lado (otra pestaña), se actualizan acá
    useEffect(() => { setNotas(p.notas || ''); }, [p.notas]);

    const guardar = async (cambios) => {
        setError('');
        try {
            await updateDoc(doc(db, 'prospectos', p.id), { ...cambios, actualizadoEn: serverTimestamp() });
        } catch (err) {
            console.error('Error guardando prospecto:', err);
            setError('No se pudo guardar. Probá de nuevo.');
        }
    };

    const cambiarEstado = (estado) => {
        if (estado === p.estado) return;
        guardar({ estado, ...fechasAlCambiar(p, estado) });
    };

    const guardarNotas = () => {
        if (notas !== (p.notas || '')) guardar({ notas });
    };

    const arroba = usuarioInstagram(p.instagram);
    const perfil = p.instagram || p.facebook || '';
    const paraCopiar = arroba || p.facebook || p.instagram || '';
    const whatsapp = linkWhatsapp(p.whatsappPedidos);

    const copiar = async () => {
        try {
            await navigator.clipboard.writeText(paraCopiar);
            setCopiado(true);
            setTimeout(() => setCopiado(false), 1500);
        } catch {
            setError('No se pudo copiar.');
        }
    };

    const borrar = () => {
        if (!window.confirm(`¿Borrar "${p.nombreEmprendimiento}"?\n\nSe borra del todo, con su estado y sus notas.`)) return;
        deleteDoc(doc(db, 'prospectos', p.id)).catch(err => {
            console.error('Error borrando prospecto:', err);
            setError('No se pudo borrar. Probá de nuevo.');
        });
    };

    const boton = 'flex h-11 items-center justify-center gap-1.5 rounded-lg border-2 px-3 text-sm font-semibold transition-colors';

    return (
        <div className="space-y-3 p-3 sm:p-4">
            {/* Nombre · @ · WhatsApp, y etiquetas */}
            <div>
                <p className="font-semibold text-gray-900">
                    {p.nombreEmprendimiento || '(sin nombre)'}
                    {arroba && <span className="font-normal text-gray-500"> · {arroba}</span>}
                    {p.whatsappPedidos && <span className="font-normal text-gray-500"> · {p.whatsappPedidos}</span>}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                    {p.rubro && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">{p.rubro}</span>}
                    {p.localidad && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">{p.localidad}</span>}
                    {p.seguidoresAprox ? <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">{Number(p.seguidoresAprox).toLocaleString('es-AR')} seg.</span> : null}
                    <button
                        type="button"
                        onClick={() => guardar({ verificado: !p.verificado })}
                        className={`flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${p.verificado ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-800'}`}
                        title="Tocá para cambiarlo"
                    >
                        {p.verificado ? <Check className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                        {p.verificado ? 'Verificado' : 'Sin verificar'}
                    </button>
                    {p.dudaLocal && (
                        <span className="flex items-center gap-1 rounded-full bg-purple-100 px-2 py-0.5 font-semibold text-purple-700">
                            <Store className="h-3 w-3" /> ¿Tiene local?
                        </span>
                    )}
                    {p.fechaContactado && <span className="text-gray-500">Contactado {formatDia(p.fechaContactado)}</span>}
                    {p.fechaRespuesta && <span className="text-gray-500">· Respuesta {formatDia(p.fechaRespuesta)}</span>}
                </div>
            </div>

            {/* Botones */}
            <div className="flex flex-wrap gap-2">
                {paraCopiar && (
                    <button type="button" onClick={copiar} className={`${boton} border-gray-200 text-gray-700 hover:bg-gray-50`}>
                        {copiado ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                        {copiado ? 'Copiado' : arroba ? 'Copiar @' : 'Copiar link'}
                    </button>
                )}
                {perfil && (
                    <a href={perfil} target="_blank" rel="noopener noreferrer" className={`${boton} border-gray-200 text-gray-700 hover:bg-gray-50`}>
                        <ExternalLink className="h-4 w-4" /> {p.instagram ? 'Instagram' : 'Facebook'}
                    </a>
                )}
                {whatsapp && (
                    <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={`${boton} border-green-200 bg-green-50 text-green-700 hover:bg-green-100`}>
                        <MessageCircle className="h-4 w-4" /> WhatsApp
                    </a>
                )}
                <button type="button" onClick={borrar} className={`${boton} ml-auto border-red-100 text-red-600 hover:bg-red-50`} aria-label="Borrar prospecto">
                    <Trash2 className="h-4 w-4" />
                </button>
            </div>

            {/* Estado (se guarda al tocarlo) */}
            <div className="flex flex-wrap gap-1.5">
                {ESTADOS.map(e => (
                    <button
                        key={e.key}
                        type="button"
                        onClick={() => cambiarEstado(e.key)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${p.estado === e.key ? `${e.color} ring-2 ring-offset-1 ring-current` : 'bg-white text-gray-500 ring-1 ring-gray-200 hover:bg-gray-50'}`}
                    >
                        {e.label}
                    </button>
                ))}
            </div>

            {/* Notas (se guardan al salir del campo) */}
            <textarea
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                onBlur={guardarNotas}
                rows={2}
                placeholder="Notas..."
                className="w-full rounded-lg border-2 border-gray-200 px-3 py-2 text-base text-gray-800 outline-none focus:border-blue-400 sm:text-sm"
            />
            {error && <p className="text-sm font-medium text-red-600">{error}</p>}
        </div>
    );
}

// ─── Página ──────────────────────────────────────────────────────────────────

export default function AdminProspectos() {
    const [prospectos, setProspectos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filtroEstado, setFiltroEstado] = useState('');
    const [busqueda, setBusqueda] = useState('');
    const [zonasAbiertas, setZonasAbiertas] = useState({});
    const [importando, setImportando] = useState(false);
    const [resultadoImport, setResultadoImport] = useState('');
    const inputArchivo = useRef(null);

    useEffect(() => {
        const desuscribir = onSnapshot(
            collection(db, 'prospectos'),
            (snap) => {
                setProspectos(snap.docs.map(d => ({ id: d.id, ...d.data(), estado: normalizarEstado(d.data().estado) })));
                setLoading(false);
            },
            (err) => {
                console.error('Error cargando prospectos:', err);
                setError('No se pudieron cargar los prospectos. ¿Entraste con la cuenta de admin?');
                setLoading(false);
            }
        );
        return () => desuscribir();
    }, []);

    // Importar: los que ya existen (mismo link de perfil, o mismo nombre + zona) no se tocan
    const importar = async (e) => {
        const archivo = e.target.files?.[0];
        e.target.value = '';
        if (!archivo) return;
        setResultadoImport('');
        setImportando(true);
        try {
            const lista = JSON.parse(await archivo.text());
            if (!Array.isArray(lista)) throw new Error('El archivo no es una lista de prospectos.');

            const existentes = new Set(prospectos.map(claveProspecto));
            const nuevos = [];
            let repetidos = 0;
            lista.forEach(item => {
                if (!item || typeof item !== 'object') return;
                const clave = claveProspecto(item);
                if (existentes.has(clave)) { repetidos++; return; }
                existentes.add(clave); // también evita repetidos dentro del mismo archivo
                nuevos.push(item);
            });

            for (let i = 0; i < nuevos.length; i += 400) {
                const batch = writeBatch(db);
                nuevos.slice(i, i + 400).forEach(item => {
                    const estado = normalizarEstado(item.estado);
                    batch.set(doc(collection(db, 'prospectos')), {
                        nombreEmprendimiento: item.nombreEmprendimiento || '',
                        rubro: item.rubro || '',
                        zona: item.zona || '',
                        localidad: item.localidad || '',
                        instagram: item.instagram || '',
                        tiktok: item.tiktok || '',
                        facebook: item.facebook || '',
                        whatsappPedidos: item.whatsappPedidos || '',
                        seguidoresAprox: typeof item.seguidoresAprox === 'number' ? item.seguidoresAprox : null,
                        verificado: !!item.verificado,
                        dudaLocal: !!item.dudaLocal,
                        fuente: item.fuente || '',
                        fechaEncontrado: item.fechaEncontrado || '',
                        estado,
                        notas: item.notas || '',
                        ...fechasAlCambiar(item, estado),
                        creadoEn: serverTimestamp(),
                        actualizadoEn: serverTimestamp(),
                    });
                });
                await batch.commit();
            }
            setResultadoImport(`Se agregaron ${nuevos.length}. ${repetidos === 1 ? 'Se salteó 1' : `Se saltearon ${repetidos}`} por repetidos.`);
        } catch (err) {
            console.error('Error importando prospectos:', err);
            setResultadoImport(`No se pudo importar: ${err.message || 'revisá que sea el JSON de prospectos.'}`);
        } finally {
            setImportando(false);
        }
    };

    // Estadísticas (de todos, sin filtros)
    const stats = calcularEstadisticas(prospectos);
    const tarjetas = [
        { label: 'Contactados', value: stats.contactados },
        { label: 'Contestaron', value: stats.contestaron },
        { label: 'Sin respuesta', value: stats.sinRespuesta },
        { label: 'Se registraron', value: stats.registrados },
        { label: 'No interesados', value: stats.noInteresados },
        { label: 'Tasa de respuesta', value: `${stats.tasaRespuesta}%` },
        { label: 'Tasa de registro', value: `${stats.tasaRegistro}%` },
        { label: 'Pendientes de contactar', value: stats.pendientes },
    ];
    const zonas = [...new Set(prospectos.map(p => p.zona || 'Sin zona'))].sort((a, b) => a.localeCompare(b, 'es'));
    const semanas = contactadosPorSemana(prospectos);

    // Lista filtrada, agrupada por zona
    const texto = busqueda.trim().toLowerCase();
    const filtrados = prospectos
        .filter(p => !filtroEstado || p.estado === filtroEstado)
        .filter(p => !texto || [p.nombreEmprendimiento, usuarioInstagram(p.instagram), p.instagram, p.facebook, p.localidad]
            .some(v => String(v || '').toLowerCase().includes(texto)))
        .sort((a, b) => (a.nombreEmprendimiento || '').localeCompare(b.nombreEmprendimiento || '', 'es'));
    const porZona = zonas
        .map(zona => ({ zona, lista: filtrados.filter(p => (p.zona || 'Sin zona') === zona), todos: prospectos.filter(p => (p.zona || 'Sin zona') === zona) }))
        .filter(z => z.lista.length > 0);
    const hayFiltro = !!(filtroEstado || texto);

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-purple-700 shadow-lg">
                <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
                        <div className="flex items-center space-x-2 sm:space-x-4">
                            <Link to="/admin" className="bg-white/20 hover:bg-white/30 p-1.5 sm:p-2 rounded-lg transition-colors">
                                <ArrowLeft className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                            </Link>
                            <div className="bg-white/20 p-2 sm:p-3 rounded-xl">
                                <Target className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-3xl font-bold text-white">Prospectos</h1>
                                <p className="text-blue-100 text-xs sm:text-base">Emprendimientos para contactar, por zona</p>
                            </div>
                        </div>
                        <button
                            onClick={() => inputArchivo.current?.click()}
                            disabled={importando || loading || !!error}
                            className="flex items-center justify-center gap-2 bg-white/20 hover:bg-white/30 text-white px-3 sm:px-4 py-2.5 rounded-lg transition-colors text-sm sm:text-base disabled:opacity-60"
                        >
                            <Upload className="h-4 w-4 sm:h-5 sm:w-5" />
                            <span>{importando ? 'Importando...' : 'Importar JSON'}</span>
                        </button>
                        <input ref={inputArchivo} type="file" accept=".json,application/json" onChange={importar} className="hidden" />
                    </div>
                </div>
            </div>

            <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6">
                {resultadoImport && (
                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm font-medium text-blue-800">{resultadoImport}</div>
                )}

                {loading ? (
                    <div className="text-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mx-auto mb-4"></div>
                        <p className="text-gray-600">Cargando prospectos...</p>
                    </div>
                ) : error ? (
                    <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4">{error}</div>
                ) : (
                    <>
                        {/* Estadísticas */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                            {tarjetas.map(t => (
                                <div key={t.label} className="bg-white rounded-xl shadow border border-gray-200 p-3 sm:p-4">
                                    <p className="text-2xl sm:text-3xl font-bold text-blue-600">{t.value}</p>
                                    <p className="text-xs sm:text-sm text-gray-600 mt-1">{t.label}</p>
                                </div>
                            ))}
                        </div>

                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_220px]">
                            {/* Por zona */}
                            <div className="bg-white rounded-xl shadow border border-gray-200 overflow-x-auto">
                                <table className="min-w-full text-sm">
                                    <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
                                        <tr>
                                            <th className="px-3 py-2 text-left">Zona</th>
                                            <th className="px-3 py-2 text-right">Total</th>
                                            <th className="px-3 py-2 text-right">Contact.</th>
                                            <th className="px-3 py-2 text-right">Contest.</th>
                                            <th className="px-3 py-2 text-right">Sin resp.</th>
                                            <th className="px-3 py-2 text-right">Regist.</th>
                                            <th className="px-3 py-2 text-right">No int.</th>
                                            <th className="px-3 py-2 text-right">Pend.</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {zonas.length === 0 && (
                                            <tr><td colSpan={8} className="px-3 py-6 text-center text-gray-500">Todavía no hay prospectos. Importá un JSON.</td></tr>
                                        )}
                                        {zonas.map(zona => {
                                            const s = calcularEstadisticas(prospectos.filter(p => (p.zona || 'Sin zona') === zona));
                                            return (
                                                <tr key={zona} className="text-gray-800">
                                                    <td className="px-3 py-2 font-medium whitespace-nowrap">{zona}</td>
                                                    <td className="px-3 py-2 text-right">{s.total}</td>
                                                    <td className="px-3 py-2 text-right">{s.contactados}</td>
                                                    <td className="px-3 py-2 text-right">{s.contestaron}</td>
                                                    <td className="px-3 py-2 text-right">{s.sinRespuesta}</td>
                                                    <td className="px-3 py-2 text-right">{s.registrados}</td>
                                                    <td className="px-3 py-2 text-right">{s.noInteresados}</td>
                                                    <td className="px-3 py-2 text-right">{s.pendientes}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {/* Por semana */}
                            <div className="bg-white rounded-xl shadow border border-gray-200 p-3">
                                <p className="text-xs font-semibold uppercase text-gray-600 mb-2">Contactados por semana</p>
                                {semanas.length === 0 ? (
                                    <p className="text-sm text-gray-500">Todavía nadie.</p>
                                ) : (
                                    <ul className="space-y-1 text-sm">
                                        {semanas.map(s => (
                                            <li key={s.lunes} className="flex justify-between text-gray-800">
                                                <span>Semana del {formatDia(s.lunes)}</span>
                                                <span className="font-semibold">{s.cantidad}</span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>

                        {/* Filtros */}
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <div className="relative flex-1">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                                <input
                                    type="search"
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)}
                                    placeholder="Buscar por nombre, @ o localidad"
                                    className="w-full rounded-lg border-2 border-gray-200 bg-white py-2.5 pl-10 pr-3 text-base outline-none focus:border-blue-400 sm:text-sm"
                                />
                            </div>
                            <select
                                value={filtroEstado}
                                onChange={(e) => setFiltroEstado(e.target.value)}
                                className="rounded-lg border-2 border-gray-200 bg-white px-3 py-2.5 text-base outline-none focus:border-blue-400 sm:text-sm"
                            >
                                <option value="">Todos los estados</option>
                                {ESTADOS.map(e => <option key={e.key} value={e.key}>{e.label}</option>)}
                            </select>
                        </div>

                        {/* Zonas plegables */}
                        {porZona.length === 0 && prospectos.length > 0 && (
                            <p className="text-center text-sm text-gray-500 py-6">Ningún prospecto coincide con la búsqueda.</p>
                        )}
                        <div className="space-y-3">
                            {porZona.map(({ zona, lista, todos }) => {
                                // Con búsqueda o filtro, las zonas se abren solas
                                const abierta = hayFiltro || !!zonasAbiertas[zona];
                                const conteo = ESTADOS.map(e => ({ ...e, n: todos.filter(p => p.estado === e.key).length })).filter(e => e.n > 0);
                                return (
                                    <div key={zona} className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
                                        <button
                                            type="button"
                                            onClick={() => setZonasAbiertas(z => ({ ...z, [zona]: !z[zona] }))}
                                            className="flex w-full items-start justify-between gap-3 p-3 text-left sm:p-4"
                                            aria-expanded={abierta}
                                        >
                                            <div>
                                                <p className="font-bold text-gray-900">{zona} <span className="font-normal text-gray-500">({todos.length})</span></p>
                                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                                    {conteo.map(e => (
                                                        <span key={e.key} className={`rounded-full px-2 py-0.5 text-xs font-semibold ${e.color}`}>{e.label}: {e.n}</span>
                                                    ))}
                                                </div>
                                            </div>
                                            <ChevronDown className={`mt-1 h-5 w-5 flex-shrink-0 text-gray-400 transition-transform ${abierta ? 'rotate-180' : ''}`} />
                                        </button>
                                        {abierta && (
                                            <div className="divide-y divide-gray-100 border-t border-gray-100">
                                                {lista.map(p => <FilaProspecto key={p.id} p={p} />)}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
