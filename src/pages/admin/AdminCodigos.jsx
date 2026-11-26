// AdminCodigos.jsx - GESTIÓN DE CÓDIGOS DE INVITACIÓN
//
// Un código puede generarse suelto (sin emisor, para repartir vos mismo por tu
// cuenta, ej. en un volante) o atado a un "emisor" (codeIssuer) — una entidad
// opcional de agrupación con su propio prefijo, útil por ejemplo para una
// academia con la que armes un acuerdo formal.

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
    collection, getDocs, addDoc, updateDoc, deleteDoc, doc,
    query, orderBy, Timestamp
} from 'firebase/firestore';
import { db } from '../../firebase';
import { generateUniqueCodes, releaseInviteCodeAndDeleteAccount } from '../../utils/inviteCodes';
import ConfirmModal from '../../components/common/ConfirmModal';
import {
    ArrowLeft, KeyRound, Tag, Plus, Copy, Check,
    X, RefreshCw, Users, Hash, ChevronDown, ChevronUp,
    AlertTriangle, CheckCircle, Clock, Trash2, Pencil, Search, Download
} from 'lucide-react';

// Descarga los códigos como CSV (una columna "codigo"), listo para subir a
// Canva Bulk Create u otra herramienta de impresión masiva de volantes.
function exportCodesToCsv(codes) {
    const csvContent = ['codigo', ...codes.map(c => c.code)].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `codigos-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
}

// ============================================================================
// TOAST
// ============================================================================

const Toast = ({ message, type, onClose }) => {
    useEffect(() => {
        const timer = setTimeout(onClose, 3000);
        return () => clearTimeout(timer);
    }, [onClose]);

    const bgColor = type === 'success' ? 'bg-green-500' : type === 'error' ? 'bg-red-500' : 'bg-blue-500';
    return (
        <div className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm ${bgColor} text-white px-4 py-3 rounded-lg shadow-lg z-50 flex items-center gap-2`}>
            {type === 'success' && <CheckCircle className="h-5 w-5 flex-shrink-0" />}
            {type === 'error' && <AlertTriangle className="h-5 w-5 flex-shrink-0" />}
            <span className="text-sm flex-1">{message}</span>
            <button onClick={onClose} className="ml-2 hover:bg-white/20 rounded p-1"><X className="h-4 w-4" /></button>
        </div>
    );
};

// ============================================================================
// MODAL: CONFIRMAR BORRADO DE REGISTRO (doble confirmación)
// ============================================================================

function DeleteRegisteredModal({ registered, onClose, onConfirm, loading }) {
    const [step, setStep] = useState(1);

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">

                <div className="bg-gradient-to-r from-red-500 to-rose-600 px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="bg-white/20 p-2 rounded-lg">
                            <Trash2 className="h-5 w-5 text-white" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">Eliminar registro</h3>
                            <p className="text-red-100 text-xs">Esta acción es irreversible</p>
                        </div>
                    </div>
                    <button onClick={onClose} disabled={loading} className="text-white hover:bg-white/20 p-1.5 rounded-lg disabled:opacity-50">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="p-6">
                    <div className="bg-gray-50 rounded-xl border border-gray-200 p-4 mb-5">
                        <div className="flex items-center gap-3">
                            <div className="bg-red-100 rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0">
                                <span className="text-red-600 font-bold text-sm">
                                    {registered.name?.charAt(0)?.toUpperCase() || '?'}
                                </span>
                            </div>
                            <div className="min-w-0">
                                <p className="font-semibold text-gray-900 truncate">{registered.name}</p>
                                <p className="text-xs text-gray-500 truncate">{registered.email}</p>
                                <p className="font-mono text-xs text-purple-600 font-semibold mt-0.5">{registered.inviteCode}</p>
                            </div>
                        </div>
                    </div>

                    {step === 1 && (
                        <>
                            <p className="text-sm text-gray-700 font-medium mb-3">Se va a eliminar permanentemente:</p>
                            <ul className="space-y-2 mb-6">
                                {[
                                    'La cuenta del usuario',
                                    'El negocio y todos sus datos',
                                    ...(registered.issuerId ? ['La relación con el emisor'] : []),
                                    `El código ${registered.inviteCode} quedará disponible nuevamente`,
                                ].map((item, i) => (
                                    <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                                        <AlertTriangle className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                            <div className="flex gap-2">
                                <button onClick={onClose} className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors">
                                    Cancelar
                                </button>
                                <button onClick={() => setStep(2)} className="flex-1 py-2.5 bg-red-500 text-white rounded-lg text-sm font-semibold hover:bg-red-600 transition-colors">
                                    Sí, continuar
                                </button>
                            </div>
                        </>
                    )}

                    {step === 2 && (
                        <>
                            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 text-center">
                                <p className="text-red-700 font-bold text-sm">¿Estás completamente seguro?</p>
                                <p className="text-red-500 text-xs mt-1">
                                    No hay forma de deshacer esto. El registro y todos sus datos serán borrados para siempre.
                                </p>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => setStep(1)} disabled={loading} className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors disabled:opacity-50">
                                    Volver
                                </button>
                                <button
                                    onClick={onConfirm}
                                    disabled={loading}
                                    className="flex-1 py-2.5 bg-red-600 text-white rounded-lg text-sm font-bold hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {loading
                                        ? <><div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" /> Eliminando...</>
                                        : <><Trash2 className="h-4 w-4" /> Eliminar definitivamente</>
                                    }
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

// ============================================================================
// MODAL: CONFIRMAR BORRADO DE EMISOR (doble confirmación)
// ============================================================================

function DeleteIssuerModal({ issuer, codesCount, registeredCount, onClose, onConfirm, loading }) {
    const [step, setStep] = useState(1);

    const hasRegistered = registeredCount > 0;

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">

                <div className="bg-gradient-to-r from-red-500 to-rose-600 px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="bg-white/20 p-2 rounded-lg">
                            <Trash2 className="h-5 w-5 text-white" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">Eliminar emisor</h3>
                            <p className="text-red-100 text-xs">Esta acción es irreversible</p>
                        </div>
                    </div>
                    <button onClick={onClose} disabled={loading} className="text-white hover:bg-white/20 p-1.5 rounded-lg disabled:opacity-50">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="p-6">
                    <div className="bg-gray-50 rounded-xl border border-gray-200 p-4 mb-5">
                        <div className="flex items-center gap-3">
                            <div className="bg-red-100 rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0">
                                <Tag className="h-5 w-5 text-red-600" />
                            </div>
                            <div className="min-w-0">
                                <p className="font-semibold text-gray-900 truncate">{issuer.name}</p>
                                <p className="font-mono text-xs text-purple-600 font-semibold">Prefijo: {issuer.prefix}</p>
                                <p className="text-xs text-gray-500 mt-0.5">{codesCount} códigos · {registeredCount} registrados</p>
                            </div>
                        </div>
                    </div>

                    {hasRegistered && (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4 flex items-start gap-2">
                            <AlertTriangle className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" />
                            <p className="text-xs text-amber-700 font-medium">
                                Este emisor tiene {registeredCount} registrado{registeredCount !== 1 ? 's' : ''} activo{registeredCount !== 1 ? 's' : ''}. Sus datos <span className="font-bold">no</span> serán eliminados, pero quedarán sin emisor asignado.
                            </p>
                        </div>
                    )}

                    {step === 1 && (
                        <>
                            <p className="text-sm text-gray-700 font-medium mb-3">Se va a eliminar permanentemente:</p>
                            <ul className="space-y-2 mb-6">
                                {[
                                    `El emisor "${issuer.name}"`,
                                    `Todos los códigos generados (${codesCount})`,
                                    'Los códigos disponibles ya no podrán usarse',
                                ].map((item, i) => (
                                    <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                                        <AlertTriangle className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                            <div className="flex gap-2">
                                <button onClick={onClose} className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors">
                                    Cancelar
                                </button>
                                <button onClick={() => setStep(2)} className="flex-1 py-2.5 bg-red-500 text-white rounded-lg text-sm font-semibold hover:bg-red-600 transition-colors">
                                    Sí, continuar
                                </button>
                            </div>
                        </>
                    )}

                    {step === 2 && (
                        <>
                            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 text-center">
                                <p className="text-red-700 font-bold text-sm">¿Estás completamente seguro?</p>
                                <p className="text-red-500 text-xs mt-1">
                                    Se borrarán el emisor y todos sus códigos. No hay vuelta atrás.
                                </p>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => setStep(1)} disabled={loading} className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors disabled:opacity-50">
                                    Volver
                                </button>
                                <button
                                    onClick={onConfirm}
                                    disabled={loading}
                                    className="flex-1 py-2.5 bg-red-600 text-white rounded-lg text-sm font-bold hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {loading
                                        ? <><div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" /> Eliminando...</>
                                        : <><Trash2 className="h-4 w-4" /> Eliminar definitivamente</>
                                    }
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

// ============================================================================
// MODAL: CREAR EMISOR
// ============================================================================

function CreateIssuerModal({ onClose, onCreate }) {
    const [name, setName] = useState('');
    const [prefix, setPrefix] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleNameChange = (e) => {
        const val = e.target.value;
        setName(val);
        const auto = val
            .toUpperCase()
            .replace(/[^A-Z0-9\s]/g, '')
            .split(' ')
            .filter(Boolean)
            .map(w => w.slice(0, 4))
            .join('')
            .slice(0, 8);
        setPrefix(auto);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name.trim()) { setError('El nombre es requerido'); return; }
        if (!prefix.trim()) { setError('El prefijo es requerido'); return; }
        if (prefix.length < 2) { setError('El prefijo debe tener al menos 2 caracteres'); return; }

        setLoading(true);
        setError('');
        try {
            await onCreate({ name: name.trim(), prefix: prefix.trim().toUpperCase() });
            onClose();
        } catch (err) {
            setError(err.message || 'Error al crear el emisor');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
                <div className="bg-gradient-to-r from-purple-500 to-indigo-600 px-6 py-4 rounded-t-2xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="bg-white/20 p-2 rounded-lg">
                            <Tag className="h-5 w-5 text-white" />
                        </div>
                        <h3 className="text-lg font-bold text-white">Nuevo emisor</h3>
                    </div>
                    <button onClick={onClose} className="text-white hover:bg-white/20 p-1.5 rounded-lg">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1.5">
                            Nombre del emisor
                            <span className="text-gray-400 font-normal ml-1">(academia, feria, contacto, etc.)</span>
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={handleNameChange}
                            placeholder="Ej: Academia Di Luna"
                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            autoFocus
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1.5">
                            Prefijo de los códigos
                            <span className="text-gray-400 font-normal ml-1">(se usa para generar los códigos)</span>
                        </label>
                        <input
                            type="text"
                            value={prefix}
                            onChange={(e) => setPrefix(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
                            placeholder="Ej: DILUNA"
                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                        {prefix && (
                            <p className="text-xs text-gray-500 mt-1">
                                Los códigos serán como: <span className="font-mono font-semibold text-purple-600">{prefix}-A3X9K</span>
                            </p>
                        )}
                    </div>

                    {error && (
                        <p className="text-red-500 text-xs flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" /> {error}
                        </p>
                    )}

                    <div className="flex gap-2 pt-2">
                        <button type="button" onClick={onClose} className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors">
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 py-2.5 bg-purple-600 text-white rounded-lg text-sm font-semibold hover:bg-purple-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {loading && <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />}
                            {loading ? 'Creando...' : 'Crear emisor'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ============================================================================
// MODAL: RENOMBRAR EMISOR
// ============================================================================

function RenameIssuerModal({ issuer, onClose, onRename }) {
    const [name, setName] = useState(issuer.name);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name.trim()) { setError('El nombre es requerido'); return; }
        if (name.trim() === issuer.name) { onClose(); return; }

        setLoading(true);
        setError('');
        try {
            await onRename(issuer.id, name.trim());
            onClose();
        } catch (err) {
            setError(err.message || 'Error al renombrar el emisor');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
                <div className="bg-gradient-to-r from-purple-500 to-indigo-600 px-6 py-4 rounded-t-2xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="bg-white/20 p-2 rounded-lg">
                            <Pencil className="h-5 w-5 text-white" />
                        </div>
                        <h3 className="text-lg font-bold text-white">Renombrar emisor</h3>
                    </div>
                    <button onClick={onClose} className="text-white hover:bg-white/20 p-1.5 rounded-lg">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1.5">
                            Nuevo nombre
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Nombre del emisor"
                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            autoFocus
                        />
                        <p className="text-xs text-gray-400 mt-1">
                            El prefijo <span className="font-mono font-semibold text-purple-600">{issuer.prefix}</span> no cambia — los códigos existentes siguen siendo válidos.
                        </p>
                    </div>

                    {error && (
                        <p className="text-red-500 text-xs flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" /> {error}
                        </p>
                    )}

                    <div className="flex gap-2 pt-2">
                        <button type="button" onClick={onClose} className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors">
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 py-2.5 bg-purple-600 text-white rounded-lg text-sm font-semibold hover:bg-purple-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {loading && <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />}
                            {loading ? 'Guardando...' : 'Guardar nombre'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ============================================================================
// MODAL: GENERAR CÓDIGOS PARA UN EMISOR
// ============================================================================

function GenerateCodesModal({ issuer, existingCodes, onClose, onGenerate }) {
    const [quantity, setQuantity] = useState(10);
    const [preview, setPreview] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const codes = generateUniqueCodes(
            issuer.prefix,
            Math.min(quantity, 5),
            existingCodes
        );
        setPreview(codes);
    }, [quantity, issuer.prefix]);

    const handleGenerate = async () => {
        if (quantity < 1 || quantity > 200) return;
        setLoading(true);
        try {
            const codes = generateUniqueCodes(issuer.prefix, quantity, existingCodes);
            await onGenerate(codes);
            onClose();
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
                <div className="bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-4 rounded-t-2xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="bg-white/20 p-2 rounded-lg">
                            <Hash className="h-5 w-5 text-white" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">Generar Códigos</h3>
                            <p className="text-blue-100 text-xs">{issuer.name}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-white hover:bg-white/20 p-1.5 rounded-lg">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="p-6 space-y-4">
                    <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1.5">
                            Cantidad de códigos a generar
                        </label>
                        <div className="flex items-center gap-3">
                            <input
                                type="number"
                                value={quantity}
                                onChange={(e) => setQuantity(Math.max(1, Math.min(200, Number(e.target.value))))}
                                min="1"
                                max="200"
                                className="w-28 px-3 py-2.5 border border-gray-300 rounded-lg text-sm text-center font-semibold focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                            <div className="flex gap-2">
                                {[5, 10, 20, 50].map(n => (
                                    <button
                                        key={n}
                                        type="button"
                                        onClick={() => setQuantity(n)}
                                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${quantity === n ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                                    >
                                        {n}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                        <p className="text-xs text-gray-500 mb-2 font-medium">Preview (primeros {Math.min(5, quantity)}):</p>
                        <div className="space-y-1">
                            {preview.map((code, i) => (
                                <div key={i} className="font-mono text-sm text-purple-700 font-semibold">{code}</div>
                            ))}
                            {quantity > 5 && (
                                <div className="text-xs text-gray-400">... y {quantity - 5} más</div>
                            )}
                        </div>
                    </div>

                    <div className="flex gap-2 pt-2">
                        <button type="button" onClick={onClose} className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors">
                            Cancelar
                        </button>
                        <button
                            onClick={handleGenerate}
                            disabled={loading}
                            className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {loading && <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />}
                            {loading ? 'Generando...' : `Generar ${quantity} códigos`}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ============================================================================
// MODAL: GENERAR CÓDIGOS SUELTOS (sin emisor)
// ============================================================================

function GenerateLooseCodesModal({ existingCodes, onClose, onGenerate }) {
    const [prefix, setPrefix] = useState('MGC');
    const [quantity, setQuantity] = useState(10);
    const [preview, setPreview] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (prefix.length < 2) { setPreview([]); return; }
        setPreview(generateUniqueCodes(prefix, Math.min(quantity, 5), existingCodes));
    }, [quantity, prefix]);

    const handleGenerate = async () => {
        if (prefix.trim().length < 2) { setError('El prefijo debe tener al menos 2 caracteres'); return; }
        if (quantity < 1 || quantity > 200) return;
        setLoading(true);
        setError('');
        try {
            const codes = generateUniqueCodes(prefix, quantity, existingCodes);
            await onGenerate(codes);
            onClose();
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
                <div className="bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-4 rounded-t-2xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="bg-white/20 p-2 rounded-lg">
                            <KeyRound className="h-5 w-5 text-white" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">Generar códigos sueltos</h3>
                            <p className="text-emerald-100 text-xs">Sin emisor asignado</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-white hover:bg-white/20 p-1.5 rounded-lg">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="p-6 space-y-4">
                    <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1.5">
                            Prefijo de los códigos
                        </label>
                        <input
                            type="text"
                            value={prefix}
                            onChange={(e) => setPrefix(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
                            placeholder="Ej: MGC"
                            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1.5">
                            Cantidad de códigos a generar
                        </label>
                        <div className="flex items-center gap-3">
                            <input
                                type="number"
                                value={quantity}
                                onChange={(e) => setQuantity(Math.max(1, Math.min(200, Number(e.target.value))))}
                                min="1"
                                max="200"
                                className="w-28 px-3 py-2.5 border border-gray-300 rounded-lg text-sm text-center font-semibold focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                            />
                            <div className="flex gap-2">
                                {[5, 10, 20, 50].map(n => (
                                    <button
                                        key={n}
                                        type="button"
                                        onClick={() => setQuantity(n)}
                                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${quantity === n ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                                    >
                                        {n}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                        <p className="text-xs text-gray-500 mb-2 font-medium">Preview (primeros {Math.min(5, quantity)}):</p>
                        <div className="space-y-1">
                            {preview.map((code, i) => (
                                <div key={i} className="font-mono text-sm text-emerald-700 font-semibold">{code}</div>
                            ))}
                            {quantity > 5 && (
                                <div className="text-xs text-gray-400">... y {quantity - 5} más</div>
                            )}
                        </div>
                    </div>

                    {error && (
                        <p className="text-red-500 text-xs flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" /> {error}
                        </p>
                    )}

                    <div className="flex gap-2 pt-2">
                        <button type="button" onClick={onClose} className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors">
                            Cancelar
                        </button>
                        <button
                            onClick={handleGenerate}
                            disabled={loading}
                            className="flex-1 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {loading && <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />}
                            {loading ? 'Generando...' : `Generar ${quantity} códigos`}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ============================================================================
// COMPONENTE: FILA DE CÓDIGO
// ============================================================================

function CodeRow({ code, onDelete }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(code.code);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {}
    };

    const isUsed = code.status === 'used';

    return (
        <div className={`flex items-center justify-between px-3 py-2 rounded-lg border ${isUsed ? 'bg-gray-50 border-gray-200 opacity-75' : 'bg-white border-gray-200 hover:border-purple-300 hover:bg-purple-50/30'} transition-colors`}>
            <div className="flex items-center gap-3 min-w-0">
                <span className={`font-mono text-sm font-semibold ${isUsed ? 'text-gray-400 line-through' : 'text-purple-700'}`}>
                    {code.code}
                </span>
                {isUsed ? (
                    <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-[10px] font-semibold rounded-full flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" /> Usado
                    </span>
                ) : (
                    <span className="px-2 py-0.5 bg-green-100 text-green-700 text-[10px] font-semibold rounded-full flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Disponible
                    </span>
                )}
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
                {isUsed && code.usedAt && (
                    <span className="text-xs text-gray-400 hidden sm:block">
                        {(code.usedAt?.toDate ? code.usedAt.toDate() : new Date(code.usedAt)).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })}
                    </span>
                )}
                {!isUsed && (
                    <>
                        <button
                            onClick={handleCopy}
                            className="p-1.5 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                            title="Copiar código"
                        >
                            {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                        </button>
                        <button
                            onClick={() => onDelete(code)}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Eliminar código"
                        >
                            <Trash2 className="h-4 w-4" />
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}

// ============================================================================
// COMPONENTE: LISTA DE REGISTRADOS + CÓDIGOS (compartido entre emisor y sueltos)
// ============================================================================

function RegisteredAndCodesList({ codes, registered, onDeleteRegistered, onDeleteCode }) {
    const [codeFilter, setCodeFilter] = useState('all');
    const [search, setSearch] = useState('');

    const availableCodes = codes.filter(c => c.status === 'available');
    const usedCodes = codes.filter(c => c.status === 'used');

    const filteredCodes = codeFilter === 'available'
        ? availableCodes
        : codeFilter === 'used'
            ? usedCodes
            : codes;

    const filteredRegistered = search.trim()
        ? registered.filter(s =>
            s.name?.toLowerCase().includes(search.toLowerCase()) ||
            s.email?.toLowerCase().includes(search.toLowerCase())
        )
        : registered;

    return (
        <div className="p-4 sm:p-6">
            {registered.length > 0 && (
                <div className="mb-6">
                    <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
                        <h4 className="font-semibold text-gray-700 text-sm flex items-center gap-2">
                            <Users className="h-4 w-4 text-blue-500" />
                            Registrados ({registered.length})
                        </h4>
                        {registered.length > 3 && (
                            <div className="relative">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Buscar..."
                                    className="pl-8 pr-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-400 focus:border-transparent w-44"
                                />
                            </div>
                        )}
                    </div>
                    <div className="space-y-2">
                        {filteredRegistered.length === 0 ? (
                            <p className="text-center text-xs text-gray-400 py-3">No se encontraron registros con ese criterio</p>
                        ) : (
                            filteredRegistered.map((item, i) => (
                                <div key={i} className="flex items-center justify-between px-3 py-2 bg-blue-50 rounded-lg border border-blue-100">
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-gray-800 truncate">{item.name}</p>
                                        <p className="text-xs text-gray-500 truncate">{item.email}</p>
                                    </div>
                                    <div className="text-right flex-shrink-0 ml-3 flex items-center gap-2">
                                        <div>
                                            <p className="font-mono text-xs text-purple-600 font-semibold">{item.inviteCode}</p>
                                            <p className="text-[10px] text-gray-400">
                                                {item.createdAt?.toDate
                                                    ? item.createdAt.toDate().toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })
                                                    : 'N/A'}
                                            </p>
                                        </div>
                                        <button
                                            title="Eliminar registro y liberar código"
                                            className="ml-2 p-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-600 transition-colors"
                                            onClick={() => onDeleteRegistered(item)}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            <div>
                <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-gray-700 text-sm flex items-center gap-2">
                        <Hash className="h-4 w-4 text-purple-500" />
                        Códigos ({codes.length})
                    </h4>
                    <div className="flex items-center gap-2">
                        <div className="flex gap-1">
                            {[
                                { key: 'all', label: 'Todos' },
                                { key: 'available', label: 'Disponibles' },
                                { key: 'used', label: 'Usados' },
                            ].map(({ key, label }) => (
                                <button
                                    key={key}
                                    onClick={() => setCodeFilter(key)}
                                    className={`px-2 py-1 rounded text-[10px] font-semibold transition-colors ${codeFilter === key ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        <button
                            onClick={() => exportCodesToCsv(filteredCodes)}
                            disabled={filteredCodes.length === 0}
                            title="Exportar códigos a CSV (para Canva Bulk Create u otra imprenta)"
                            className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            <Download className="h-3 w-3" />
                            CSV
                        </button>
                    </div>
                </div>

                {codes.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                        <Hash className="h-8 w-8 mx-auto mb-2 opacity-30" />
                        <p className="text-sm">No hay códigos generados.</p>
                        <p className="text-xs mt-1">Usá el botón "Generar códigos" para crear.</p>
                    </div>
                ) : (
                    <div className="space-y-1.5 max-h-64 overflow-y-auto">
                        {filteredCodes.map((code) => (
                            <CodeRow key={code.id} code={code} onDelete={onDeleteCode} />
                        ))}
                        {filteredCodes.length === 0 && (
                            <p className="text-center text-xs text-gray-400 py-4">No hay códigos en esta categoría</p>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

// ============================================================================
// COMPONENTE: CARD DE CÓDIGOS SUELTOS (sin emisor)
// ============================================================================

function LooseCodesCard({ codes, registered, onGenerate, onDeleteRegistered, onDeleteCode }) {
    const [expanded, setExpanded] = useState(false);
    const availableCodes = codes.filter(c => c.status === 'available');

    return (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 px-4 sm:px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="bg-emerald-100 p-2 rounded-lg flex-shrink-0">
                            <KeyRound className="h-5 w-5 text-emerald-600" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="font-bold text-gray-900 text-base truncate">Códigos sueltos</h3>
                            <p className="text-xs text-gray-500">Sin emisor asignado — repartidos por vos mismo</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                        <div className="text-center hidden sm:block">
                            <p className="text-lg font-bold text-green-600">{availableCodes.length}</p>
                            <p className="text-[10px] text-gray-500">Disponibles</p>
                        </div>
                        <div className="text-center hidden sm:block">
                            <p className="text-lg font-bold text-blue-600">{registered.length}</p>
                            <p className="text-[10px] text-gray-500">Registrados</p>
                        </div>
                        <button
                            onClick={onGenerate}
                            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Generar códigos</span>
                            <span className="sm:hidden">Códigos</span>
                        </button>
                        <button
                            onClick={() => setExpanded(!expanded)}
                            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            {expanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                        </button>
                    </div>
                </div>

                <div className="flex gap-4 mt-3 sm:hidden">
                    <div>
                        <span className="text-sm font-bold text-green-600">{availableCodes.length}</span>
                        <span className="text-xs text-gray-500 ml-1">disponibles</span>
                    </div>
                    <div>
                        <span className="text-sm font-bold text-blue-600">{registered.length}</span>
                        <span className="text-xs text-gray-500 ml-1">registrados</span>
                    </div>
                    <div>
                        <span className="text-sm font-bold text-gray-600">{codes.length}</span>
                        <span className="text-xs text-gray-500 ml-1">total</span>
                    </div>
                </div>
            </div>

            {expanded && (
                <RegisteredAndCodesList codes={codes} registered={registered} onDeleteRegistered={onDeleteRegistered} onDeleteCode={onDeleteCode} />
            )}
        </div>
    );
}

// ============================================================================
// COMPONENTE: CARD DE EMISOR
// ============================================================================

function IssuerCard({ issuer, codes, registered, onGenerateCodes, onDeleteRegistered, onRenameIssuer, onDeleteIssuer, onDeleteCode }) {
    const [expanded, setExpanded] = useState(false);
    const availableCodes = codes.filter(c => c.status === 'available');

    return (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            {/* Header del emisor */}
            <div className="bg-gradient-to-r from-purple-50 to-indigo-50 px-4 sm:px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="bg-purple-100 p-2 rounded-lg flex-shrink-0">
                            <Tag className="h-5 w-5 text-purple-600" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="font-bold text-gray-900 text-base truncate">{issuer.name}</h3>
                            <p className="text-xs text-gray-500 font-mono">Prefijo: {issuer.prefix}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                        <div className="text-center hidden sm:block">
                            <p className="text-lg font-bold text-green-600">{availableCodes.length}</p>
                            <p className="text-[10px] text-gray-500">Disponibles</p>
                        </div>
                        <div className="text-center hidden sm:block">
                            <p className="text-lg font-bold text-blue-600">{registered.length}</p>
                            <p className="text-[10px] text-gray-500">Registrados</p>
                        </div>
                        <button
                            onClick={() => onGenerateCodes(issuer)}
                            className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Generar códigos</span>
                            <span className="sm:hidden">Códigos</span>
                        </button>
                        <button
                            onClick={() => onRenameIssuer(issuer)}
                            title="Renombrar emisor"
                            className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                        >
                            <Pencil className="h-4 w-4" />
                        </button>
                        <button
                            onClick={() => onDeleteIssuer(issuer)}
                            title="Eliminar emisor"
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                            <Trash2 className="h-4 w-4" />
                        </button>
                        <button
                            onClick={() => setExpanded(!expanded)}
                            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            {expanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                        </button>
                    </div>
                </div>

                <div className="flex gap-4 mt-3 sm:hidden">
                    <div>
                        <span className="text-sm font-bold text-green-600">{availableCodes.length}</span>
                        <span className="text-xs text-gray-500 ml-1">disponibles</span>
                    </div>
                    <div>
                        <span className="text-sm font-bold text-blue-600">{registered.length}</span>
                        <span className="text-xs text-gray-500 ml-1">registrados</span>
                    </div>
                    <div>
                        <span className="text-sm font-bold text-gray-600">{codes.length}</span>
                        <span className="text-xs text-gray-500 ml-1">total</span>
                    </div>
                </div>
            </div>

            {expanded && (
                <RegisteredAndCodesList codes={codes} registered={registered} onDeleteRegistered={onDeleteRegistered} onDeleteCode={onDeleteCode} />
            )}
        </div>
    );
}

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================

export default function AdminCodigos() {
    const [issuers, setIssuers] = useState([]);
    const [codes, setCodes] = useState([]);
    const [registered, setRegistered] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showLooseModal, setShowLooseModal] = useState(false);
    const [generateTarget, setGenerateTarget] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [renameTarget, setRenameTarget] = useState(null);
    const [deleteIssuerTarget, setDeleteIssuerTarget] = useState(null);
    const [deleteIssuerLoading, setDeleteIssuerLoading] = useState(false);
    const [deleteCodeTarget, setDeleteCodeTarget] = useState(null);
    const [deleteCodeLoading, setDeleteCodeLoading] = useState(false);

    useEffect(() => { loadData(); }, []);

    const loadData = async () => {
        try {
            setLoading(true);

            const issuersSnap = await getDocs(
                query(collection(db, 'codeIssuers'), orderBy('createdAt', 'desc'))
            );
            const issuersData = issuersSnap.docs.map(d => ({ id: d.id, ...d.data() }));

            const codesSnap = await getDocs(
                query(collection(db, 'inviteCodes'), orderBy('createdAt', 'desc'))
            );
            const codesData = codesSnap.docs.map(d => ({ id: d.id, ...d.data() }));

            const businessesSnap = await getDocs(collection(db, 'businesses'));
            const registeredData = businessesSnap.docs
                .map(d => ({ id: d.id, ...d.data() }))
                .filter(b => b.inviteCode);

            const usersSnap = await getDocs(collection(db, 'users'));
            const allUsers = {};
            usersSnap.docs.forEach(d => { allUsers[d.id] = d.data(); });

            const userBusinessSnap = await getDocs(collection(db, 'user_businesses'));
            const relations = userBusinessSnap.docs.map(d => d.data());

            const registeredWithInfo = registeredData.map(business => {
                const relation = relations.find(r => r.businessId === business.id && r.role === 'owner');
                const user = relation ? allUsers[relation.userId] : null;
                return {
                    ...business,
                    email: user?.email || business.email || '',
                    name: user?.name || business.name,
                    owner: relation?.userId || business.owner,
                };
            });

            setIssuers(issuersData);
            setCodes(codesData);
            setRegistered(registeredWithInfo);
        } catch (err) {
            console.error('Error cargando emisores:', err);
            setToast({ message: 'Error al cargar datos', type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const handleCreateIssuer = async ({ name, prefix }) => {
        const existing = issuers.find(a => a.prefix === prefix);
        if (existing) throw new Error('Ya existe un emisor con ese prefijo');

        await addDoc(collection(db, 'codeIssuers'), {
            name,
            prefix,
            createdAt: Timestamp.now(),
            createdBy: 'admin',
        });

        setToast({ message: `Emisor "${name}" creado`, type: 'success' });
        loadData();
    };

    const handleRenameIssuer = async (issuerId, newName) => {
        await updateDoc(doc(db, 'codeIssuers', issuerId), { name: newName });
        setToast({ message: `Emisor renombrado a "${newName}"`, type: 'success' });
        loadData();
    };

    const handleDeleteIssuer = async () => {
        const issuer = deleteIssuerTarget;
        try {
            setDeleteIssuerLoading(true);

            // 1. Borrar todos los códigos del emisor
            const issuerCodes = codes.filter(c => c.issuerId === issuer.id);
            for (const code of issuerCodes) {
                await deleteDoc(doc(db, 'inviteCodes', code.id));
            }

            // 2. Borrar el documento del emisor
            await deleteDoc(doc(db, 'codeIssuers', issuer.id));

            setDeleteIssuerTarget(null);
            setToast({ message: `Emisor "${issuer.name}" eliminado correctamente.`, type: 'success' });
            loadData();
        } catch (err) {
            console.error('Error al borrar emisor:', err);
            setToast({ message: `Error al borrar emisor: ${err.message}`, type: 'error' });
        } finally {
            setDeleteIssuerLoading(false);
        }
    };

    const confirmDeleteCode = async () => {
        const code = deleteCodeTarget;
        try {
            setDeleteCodeLoading(true);
            await deleteDoc(doc(db, 'inviteCodes', code.id));
            setDeleteCodeTarget(null);
            setToast({ message: `Código "${code.code}" eliminado.`, type: 'success' });
            loadData();
        } catch (err) {
            console.error('Error al borrar código:', err);
            setToast({ message: `Error al borrar código: ${err.message}`, type: 'error' });
        } finally {
            setDeleteCodeLoading(false);
        }
    };

    const handleGenerateCodes = async (newCodes) => {
        if (!generateTarget) return;

        const batch = newCodes.map(code =>
            addDoc(collection(db, 'inviteCodes'), {
                code,
                issuerId: generateTarget.id,
                issuerName: generateTarget.name,
                status: 'available',
                createdAt: Timestamp.now(),
                usedAt: null,
                usedBy: null,
                businessId: null,
            })
        );

        await Promise.all(batch);
        setToast({ message: `${newCodes.length} códigos generados para ${generateTarget.name}`, type: 'success' });
        setGenerateTarget(null);
        loadData();
    };

    const handleGenerateLooseCodes = async (newCodes) => {
        const batch = newCodes.map(code =>
            addDoc(collection(db, 'inviteCodes'), {
                code,
                issuerId: null,
                issuerName: null,
                status: 'available',
                createdAt: Timestamp.now(),
                usedAt: null,
                usedBy: null,
                businessId: null,
            })
        );

        await Promise.all(batch);
        setToast({ message: `${newCodes.length} códigos sueltos generados`, type: 'success' });
        setShowLooseModal(false);
        loadData();
    };

    const handleDeleteRegistered = (item) => {
        setDeleteTarget(item);
    };

    const confirmDeleteRegistered = async () => {
        const item = deleteTarget;
        try {
            setDeleteLoading(true);
            const { userDeleteFailed } = await releaseInviteCodeAndDeleteAccount(db, item);
            setDeleteTarget(null);

            if (userDeleteFailed) {
                setToast({
                    message: `Negocio de "${item.name}" eliminado, pero su cuenta de usuario no pudo borrarse (permisos insuficientes).`,
                    type: 'error',
                });
            } else {
                setToast({ message: `Registro "${item.name}" eliminado correctamente.`, type: 'success' });
            }

            loadData();
        } catch (err) {
            console.error('Error al borrar registro:', err);
            setToast({ message: `Error al borrar registro: ${err.message}`, type: 'error' });
        } finally {
            setDeleteLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-500 border-t-transparent mx-auto mb-4" />
                    <p className="text-gray-600 font-semibold">Cargando códigos...</p>
                </div>
            </div>
        );
    }

    const totalAvailable = codes.filter(c => c.status === 'available').length;
    const totalRegistered = registered.length;

    const looseCodes = codes.filter(c => !c.issuerId);
    const looseRegistered = registered.filter(r => !r.issuerId);

    return (
        <div className="min-h-screen bg-gray-50">
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

            {/* Header */}
            <div className="bg-gradient-to-r from-purple-500 to-indigo-600 shadow-lg">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-center gap-3 sm:gap-4">
                            <Link to="/admin" className="bg-white/20 hover:bg-white/30 p-1.5 sm:p-2 rounded-lg transition-colors">
                                <ArrowLeft className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                            </Link>
                            <div className="bg-white/20 p-2 sm:p-3 rounded-xl">
                                <KeyRound className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-3xl font-bold text-white">Códigos de invitación</h1>
                                <p className="text-purple-100 text-xs sm:text-base">Generá y administrá códigos de registro</p>
                            </div>
                        </div>
                        <div className="flex gap-2 flex-wrap">
                            <button onClick={loadData} className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-3 sm:px-4 py-2 rounded-lg transition-colors text-sm">
                                <RefreshCw className="h-4 w-4" />
                                <span className="hidden sm:inline">Actualizar</span>
                            </button>
                            <button
                                onClick={() => setShowLooseModal(true)}
                                className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-3 sm:px-4 py-2 rounded-lg transition-colors text-sm font-semibold"
                            >
                                <KeyRound className="h-4 w-4" />
                                <span>Código suelto</span>
                            </button>
                            <button
                                onClick={() => setShowCreateModal(true)}
                                className="flex items-center gap-2 bg-white text-purple-700 hover:bg-purple-50 px-3 sm:px-4 py-2 rounded-lg transition-colors text-sm font-semibold"
                            >
                                <Plus className="h-4 w-4" />
                                <span>Nuevo emisor</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">

                {/* Stats globales */}
                <div className="grid grid-cols-3 gap-3 sm:gap-6 mb-6">
                    <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-6 shadow-sm">
                        <div className="flex items-center justify-between mb-1">
                            <Tag className="h-4 w-4 sm:h-6 sm:w-6 text-purple-500" />
                            <span className="text-xl sm:text-3xl font-bold text-purple-600">{issuers.length}</span>
                        </div>
                        <p className="text-xs sm:text-sm text-gray-600 font-medium">Emisores</p>
                    </div>
                    <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-6 shadow-sm">
                        <div className="flex items-center justify-between mb-1">
                            <Hash className="h-4 w-4 sm:h-6 sm:w-6 text-green-500" />
                            <span className="text-xl sm:text-3xl font-bold text-green-600">{totalAvailable}</span>
                        </div>
                        <p className="text-xs sm:text-sm text-gray-600 font-medium">Códigos disponibles</p>
                    </div>
                    <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-6 shadow-sm">
                        <div className="flex items-center justify-between mb-1">
                            <Users className="h-4 w-4 sm:h-6 sm:w-6 text-blue-500" />
                            <span className="text-xl sm:text-3xl font-bold text-blue-600">{totalRegistered}</span>
                        </div>
                        <p className="text-xs sm:text-sm text-gray-600 font-medium">Registrados con código</p>
                    </div>
                </div>

                <div className="space-y-4">
                    {/* Códigos sueltos siempre visibles arriba */}
                    <LooseCodesCard
                        codes={looseCodes}
                        registered={looseRegistered}
                        onGenerate={() => setShowLooseModal(true)}
                        onDeleteRegistered={handleDeleteRegistered}
                        onDeleteCode={(code) => setDeleteCodeTarget(code)}
                    />

                    {/* Lista de emisores */}
                    {issuers.length === 0 ? (
                        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
                            <Tag className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">No hay emisores todavía</h3>
                            <p className="text-gray-500 text-sm mb-6">Creá un emisor (academia, feria, contacto) para agrupar códigos con un prefijo propio.</p>
                            <button
                                onClick={() => setShowCreateModal(true)}
                                className="inline-flex items-center gap-2 px-5 py-2.5 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-colors"
                            >
                                <Plus className="h-4 w-4" />
                                Nuevo emisor
                            </button>
                        </div>
                    ) : (
                        issuers.map(issuer => (
                            <IssuerCard
                                key={issuer.id}
                                issuer={issuer}
                                codes={codes.filter(c => c.issuerId === issuer.id)}
                                registered={registered.filter(s => s.issuerId === issuer.id)}
                                onGenerateCodes={(a) => setGenerateTarget(a)}
                                onDeleteRegistered={handleDeleteRegistered}
                                onRenameIssuer={(a) => setRenameTarget(a)}
                                onDeleteIssuer={(a) => setDeleteIssuerTarget(a)}
                                onDeleteCode={(code) => setDeleteCodeTarget(code)}
                            />
                        ))
                    )}
                </div>
            </div>

            {/* Modales */}
            {showCreateModal && (
                <CreateIssuerModal
                    onClose={() => setShowCreateModal(false)}
                    onCreate={handleCreateIssuer}
                />
            )}

            {showLooseModal && (
                <GenerateLooseCodesModal
                    existingCodes={codes.map(c => c.code)}
                    onClose={() => setShowLooseModal(false)}
                    onGenerate={handleGenerateLooseCodes}
                />
            )}

            {generateTarget && (
                <GenerateCodesModal
                    issuer={generateTarget}
                    existingCodes={codes.filter(c => c.issuerId === generateTarget.id).map(c => c.code)}
                    onClose={() => setGenerateTarget(null)}
                    onGenerate={handleGenerateCodes}
                />
            )}

            {deleteTarget && (
                <DeleteRegisteredModal
                    registered={deleteTarget}
                    loading={deleteLoading}
                    onClose={() => setDeleteTarget(null)}
                    onConfirm={confirmDeleteRegistered}
                />
            )}

            {renameTarget && (
                <RenameIssuerModal
                    issuer={renameTarget}
                    onClose={() => setRenameTarget(null)}
                    onRename={handleRenameIssuer}
                />
            )}

            {deleteIssuerTarget && (
                <DeleteIssuerModal
                    issuer={deleteIssuerTarget}
                    codesCount={codes.filter(c => c.issuerId === deleteIssuerTarget.id).length}
                    registeredCount={registered.filter(s => s.issuerId === deleteIssuerTarget.id).length}
                    loading={deleteIssuerLoading}
                    onClose={() => setDeleteIssuerTarget(null)}
                    onConfirm={handleDeleteIssuer}
                />
            )}

            <ConfirmModal
                isOpen={!!deleteCodeTarget}
                title="¿Eliminar este código?"
                description={deleteCodeTarget ? `El código "${deleteCodeTarget.code}" se va a borrar y ya no se va a poder usar para registrarse. Esta acción no se puede deshacer.` : ''}
                confirmText="Eliminar"
                type="error"
                loading={deleteCodeLoading}
                onCancel={() => setDeleteCodeTarget(null)}
                onConfirm={confirmDeleteCode}
            />
        </div>
    );
}
