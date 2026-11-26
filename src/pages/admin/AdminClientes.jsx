// AdminClientes.jsx - GESTIÓN COMPLETA DE CLIENTES - 100% RESPONSIVE

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { collection, getDocs, doc, updateDoc, query, orderBy, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import { Link, useLocation } from 'react-router-dom';
import { BUSINESS_TYPES, getBusinessTypeOptions } from '../../utils/businessTypes';
import {
    Users, Search, Pause, Play, Eye, X, Calendar,
    ArrowLeft, RefreshCw, Building2,
    AlertTriangle, CheckCircle, Gift, ChevronDown,
    ChevronUp, CreditCard, Activity,
    SlidersHorizontal, Star, MessageCircle, Trash2
} from 'lucide-react';
import AddPaymentForm from '../../components/AddPaymentForm';
import { formatCurrency, calculateSubscriptionStatus } from '../../utils/subscriptionHelpers';
import ConfirmModal from '../../components/common/ConfirmModal';
import { releaseInviteCodeAndDeleteAccount } from '../../utils/inviteCodes';

// ============================================================================
// HELPER: FORMATEAR ÚLTIMA SESIÓN
// ============================================================================

const formatLastSession = (lastActive, isOnline) => {
    if (!lastActive) return { text: 'Nunca', color: 'text-gray-400', bgColor: 'bg-gray-50' };
    const lastDate = lastActive.toDate ? lastActive.toDate() : new Date(lastActive);
    const now = new Date();
    const diffMs = now - lastDate;
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const timeString = lastDate.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

    if (isOnline) return { text: 'Activo ahora', color: 'text-green-700', bgColor: 'bg-green-50', pulse: true };
    if (diffMinutes < 60) return { text: `Hace ${diffMinutes} min`, color: 'text-green-600', bgColor: 'bg-green-50' };
    if (diffHours < 24 && lastDate.getDate() === now.getDate()) {
        return diffHours < 1
            ? { text: `Hace ${diffMinutes} min`, color: 'text-green-600', bgColor: 'bg-green-50' }
            : { text: `Hace ${diffHours}h`, color: 'text-blue-600', bgColor: 'bg-blue-50' };
    }
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (lastDate.getDate() === yesterday.getDate() &&
        lastDate.getMonth() === yesterday.getMonth() &&
        lastDate.getFullYear() === yesterday.getFullYear()) {
        return { text: `Ayer ${timeString}`, color: 'text-yellow-600', bgColor: 'bg-yellow-50' };
    }
    if (diffDays < 7) return { text: `Hace ${diffDays}d`, color: 'text-orange-600', bgColor: 'bg-orange-50' };
    return {
        text: lastDate.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' }),
        color: 'text-red-600',
        bgColor: 'bg-red-50'
    };
};

// ============================================================================
// HELPER: COLOR DE URGENCIA PARA PRÓXIMO PAGO
// ============================================================================

const getPaymentUrgencyClasses = (subInfo) => {
    if (!subInfo?.nextPaymentDue) return 'text-gray-400';
    if (subInfo.isOverdue) return 'text-red-600 font-bold';
    if (subInfo.daysRemaining <= 7) return 'text-red-500 font-semibold';
    if (subInfo.daysRemaining <= 15) return 'text-yellow-600 font-semibold';
    return 'text-green-600';
};

const getPaymentUrgencyBadge = (subInfo) => {
    if (!subInfo?.nextPaymentDue) return null;
    if (subInfo.isOverdue) return { label: `Vencido ${subInfo.overdueDays}d`, class: 'bg-red-100 text-red-700' };
    if (subInfo.daysRemaining <= 7) return { label: `${subInfo.daysRemaining}d`, class: 'bg-red-100 text-red-600' };
    if (subInfo.daysRemaining <= 15) return { label: `${subInfo.daysRemaining}d`, class: 'bg-yellow-100 text-yellow-700' };
    return { label: `${subInfo.daysRemaining}d`, class: 'bg-green-100 text-green-700' };
};

// ============================================================================
// HELPER: GENERAR LINK DE WHATSAPP
// ============================================================================

const getWhatsAppLink = (business, subInfo) => {
    const phone = business.phone?.replace(/\D/g, '');
    if (!phone) return null;
    let msg = `Hola ${business.name}! `;
    if (subInfo?.isOverdue) {
        msg += `Te contactamos porque tu suscripción venció hace ${subInfo.overdueDays} día${subInfo.overdueDays !== 1 ? 's' : ''}. ¿Podés regularizar el pago?`;
    } else if (subInfo?.daysRemaining <= 7) {
        msg += `Te recordamos que tu suscripción vence en ${subInfo.daysRemaining} día${subInfo.daysRemaining !== 1 ? 's' : ''}. ¡No te quedes sin acceso!`;
    } else {
        msg += `Te escribimos sobre tu suscripción.`;
    }
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
};

// ============================================================================
// HELPER: BADGE DE USO
// ============================================================================

const UsoBadge = ({ label, count }) => (
    <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium ${count > 0 ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-400'}`}>
        <span>{label}</span>
        <span className={`font-bold text-sm ${count > 0 ? 'text-blue-800' : 'text-gray-400'}`}>{count}</span>
    </div>
);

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
        <div className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm ${bgColor} text-white px-4 sm:px-6 py-3 rounded-lg shadow-lg z-50 flex items-center gap-2`}>
            {type === 'success' && <CheckCircle className="h-5 w-5 flex-shrink-0" />}
            {type === 'error' && <AlertTriangle className="h-5 w-5 flex-shrink-0" />}
            <span className="text-sm sm:text-base flex-1">{message}</span>
            <button onClick={onClose} className="ml-2 hover:bg-white/20 rounded p-1 flex-shrink-0">
                <X className="h-4 w-4" />
            </button>
        </div>
    );
};

// ============================================================================
// MODAL: CONFIRMAR BORRADO DE CLIENTE (doble confirmación)
// ============================================================================

function DeleteClientModal({ business, onClose, onConfirm, loading }) {
    const [step, setStep] = useState(1);

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-[60]">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">

                <div className="bg-gradient-to-r from-red-500 to-rose-600 px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="bg-white/20 p-2 rounded-lg">
                            <Trash2 className="h-5 w-5 text-white" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">Eliminar cliente</h3>
                            <p className="text-red-100 text-xs">Esta acción es irreversible</p>
                        </div>
                    </div>
                    <button onClick={onClose} disabled={loading} className="text-white hover:bg-white/20 p-1.5 rounded-lg disabled:opacity-50">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="p-6">
                    {/* Info del cliente */}
                    <div className="bg-gray-50 rounded-xl border border-gray-200 p-4 mb-5">
                        <div className="flex items-center gap-3">
                            <div className="bg-red-100 rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0">
                                <span className="text-xl">{BUSINESS_TYPES[business.type || 'pasteleria']?.icon}</span>
                            </div>
                            <div className="min-w-0">
                                <p className="font-semibold text-gray-900 truncate">{business.name}</p>
                                <p className="text-xs text-gray-500 truncate">{business.owner?.email}</p>
                                {business.inviteCode && (
                                    <p className="font-mono text-xs text-purple-600 font-semibold mt-0.5">{business.inviteCode}</p>
                                )}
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
                                    ...(business.inviteCode ? [`El código ${business.inviteCode} quedará disponible nuevamente`] : []),
                                    'Esta acción no se puede deshacer',
                                ].map((item, i) => (
                                    <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                                        <AlertTriangle className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                            <div className="flex gap-2">
                                <button
                                    onClick={onClose}
                                    className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={() => setStep(2)}
                                    className="flex-1 py-2.5 bg-red-500 text-white rounded-lg text-sm font-semibold hover:bg-red-600 transition-colors"
                                >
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
                                    No hay forma de deshacer esto. El cliente y todos sus datos serán borrados para siempre.
                                </p>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setStep(1)}
                                    disabled={loading}
                                    className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors disabled:opacity-50"
                                >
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
// MODAL: DETALLES DEL CLIENTE
// ============================================================================

function ClientDetailsModal({ business: initialBusiness, onClose, onUpdate, onDeleteClient }) {
    const [business, setBusiness] = useState(initialBusiness);
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('info');
    const [toast, setToast] = useState(null);
    const [showPauseModal, setShowPauseModal] = useState(false);
    const [pauseLoading, setPauseLoading] = useState(false);
    const [showEspecialModal, setShowEspecialModal] = useState(false);
    const [especialLoading, setEspecialLoading] = useState(false);
    const [showUnsetEspecialModal, setShowUnsetEspecialModal] = useState(false);
    const [unsetEspecialLoading, setUnsetEspecialLoading] = useState(false);

    const subInfo = calculateSubscriptionStatus(business);
    const lastSession = formatLastSession(business.owner?.lastActive, business.owner?.isOnline);
    const whatsappLink = getWhatsAppLink(business, subInfo);
    const urgencyBadge = getPaymentUrgencyBadge(subInfo);

    const refreshBusiness = useCallback(async () => {
        try {
            const snap = await getDoc(doc(db, 'businesses', business.id));
            if (snap.exists()) {
                const updated = { ...business, ...snap.data(), id: snap.id };
                updated.subscriptionInfo = calculateSubscriptionStatus(updated);
                setBusiness(updated);
            }
        } catch (err) {
            console.error('Error refrescando datos del cliente:', err);
        }
    }, [business.id]);

    const handlePaymentUpdate = useCallback(async () => {
        // Pequeño delay para que Firestore propague el arrayUnion antes del getDoc
        await new Promise(r => setTimeout(r, 600));
        await refreshBusiness();
        setToast({ message: 'Pago registrado correctamente', type: 'success' });
        onUpdate({ silent: true });
    }, [refreshBusiness, onUpdate]);

    const paymentHistory = business.subscription?.paymentHistory || [];
    const sortedPayments = [...paymentHistory].sort((a, b) => {
        const dateA = a.date?.toDate ? a.date.toDate() : new Date(a.date);
        const dateB = b.date?.toDate ? b.date.toDate() : new Date(b.date);
        return dateB - dateA;
    });

    const confirmPauseToggle = async () => {
        setPauseLoading(true);
        try {
            const newStatus = business.status === 'paused' ? 'active' : 'paused';
            await updateDoc(doc(db, 'businesses', business.id), { status: newStatus, updatedAt: new Date() });
            await refreshBusiness();
            onUpdate({ silent: true });
            setToast({ message: `Cliente ${newStatus === 'paused' ? 'pausado' : 'reactivado'}`, type: 'success' });
        } catch {
            setToast({ message: 'Error al cambiar el estado', type: 'error' });
        } finally {
            setPauseLoading(false);
            setShowPauseModal(false);
        }
    };

    const confirmSetEspecial = async () => {
        setEspecialLoading(true);
        try {
            await updateDoc(doc(db, 'businesses', business.id), { especial: true, updatedAt: new Date() });
            await refreshBusiness();
            onUpdate({ silent: true });
            setToast({ message: 'Cliente marcado como especial', type: 'success' });
        } catch {
            setToast({ message: 'Error al marcar como especial', type: 'error' });
        } finally {
            setEspecialLoading(false);
            setShowEspecialModal(false);
        }
    };

    const confirmUnsetEspecial = async () => {
        setUnsetEspecialLoading(true);
        try {
            await updateDoc(doc(db, 'businesses', business.id), { especial: false, updatedAt: new Date() });
            await refreshBusiness();
            onUpdate({ silent: true });
            setToast({ message: 'Estado especial removido', type: 'success' });
        } catch {
            setToast({ message: 'Error al quitar el estado especial', type: 'error' });
        } finally {
            setUnsetEspecialLoading(false);
            setShowUnsetEspecialModal(false);
        }
    };

    const [showFirebaseIds, setShowFirebaseIds] = useState(false);

    const [usoCounts, setUsoCounts] = useState({
        productosEnteros: 0, productosPartidos: 0,
        insumos: 0, cotizaciones: 0, ventas: 0,
        costosFijos: 0,
    });

    useEffect(() => {
        if (!business?.id) return;
        const id = business.id;
        const subs = [];

        const listen = (col, key) => onSnapshot(collection(db, `businesses/${id}/${col}`), s => {
            setUsoCounts(prev => ({ ...prev, [key]: s.size }));
        });

        subs.push(onSnapshot(collection(db, `businesses/${id}/productos`), s => {
            const enteros = s.docs.filter(d => (d.data().tipoVenta || 'completo') === 'completo').length;
            const partidos = s.docs.filter(d => d.data().tipoVenta === 'porcion').length;
            setUsoCounts(prev => ({ ...prev, productosEnteros: enteros, productosPartidos: partidos }));
        }));
        subs.push(listen('insumos', 'insumos'));
        subs.push(listen('cotizaciones', 'cotizaciones'));
        subs.push(listen('ventas', 'ventas'));
        subs.push(listen('costosFijos', 'costosFijos'));
        return () => subs.forEach(u => u());
    }, [business?.id]);

    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = ''; };
    }, []);

    return (
        <>
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-2 sm:p-4 z-50 overflow-y-auto">
                <div className="bg-white rounded-xl sm:rounded-2xl w-full max-w-4xl shadow-2xl my-4 sm:my-8 max-h-[95vh] sm:max-h-none overflow-hidden flex flex-col">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-blue-500 to-indigo-600 px-4 sm:px-6 py-3 sm:py-4 rounded-t-xl sm:rounded-t-2xl flex-shrink-0">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
                                <div className="bg-white/20 p-1.5 sm:p-2 rounded-lg flex-shrink-0">
                                    <Building2 className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="text-lg sm:text-xl font-bold text-white truncate">{business.name}</h3>
                                    <p className="text-blue-100 text-xs sm:text-sm truncate">{business.owner?.email}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                {whatsappLink && (
                                    <a
                                        href={whatsappLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="bg-green-500 hover:bg-green-400 p-1.5 sm:p-2 rounded-lg transition-colors"
                                        title="Enviar WhatsApp"
                                    >
                                        <MessageCircle className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                                    </a>
                                )}
                                {/* Botón eliminar cliente desde el modal */}
                                <button
                                    onClick={() => onDeleteClient(business)}
                                    className="bg-red-500 hover:bg-red-400 p-1.5 sm:p-2 rounded-lg transition-colors"
                                    title="Eliminar cliente"
                                >
                                    <Trash2 className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                                </button>
                                <button onClick={onClose} className="text-white hover:bg-white/20 p-1.5 sm:p-2 rounded-lg">
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="border-b border-gray-200 px-4 sm:px-6 flex-shrink-0 overflow-x-auto">
                        <div className="flex space-x-1 sm:space-x-4 min-w-max">
                            {[
                                { id: 'info', label: 'Resumen', fullLabel: 'Resumen', icon: Building2 },
                                { id: 'pagosstats', label: 'Pagos', fullLabel: 'Pagos', icon: CreditCard },
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`px-3 sm:px-4 py-2 sm:py-3 font-medium border-b-2 transition-colors flex items-center space-x-1 sm:space-x-2 text-sm sm:text-base whitespace-nowrap ${activeTab === tab.id
                                        ? 'border-blue-500 text-blue-600'
                                        : 'border-transparent text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    <tab.icon className="h-4 w-4" />
                                    <span className="sm:hidden">{tab.label}</span>
                                    <span className="hidden sm:inline">{tab.fullLabel}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Content */}
                    <div className="p-4 sm:p-6 overflow-y-auto flex-1">

                        {/* TAB: INFORMACIÓN */}
                        {activeTab === 'info' && (
                            <div className="space-y-4 sm:space-y-6 max-h-[60vh] overflow-y-auto">
                                <div className="bg-gray-50 rounded-lg p-3 sm:p-4">
                                    <h4 className="font-semibold text-gray-900 mb-3 text-sm sm:text-base">Estado de Suscripción</h4>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                                        <div>
                                            <p className="text-xs sm:text-sm text-gray-600 mb-1">Estado:</p>
                                            <div className="flex items-center gap-2 flex-wrap">
                                                {subInfo?.status === 'especial' && (
                                                    <span className="px-2 sm:px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs sm:text-sm font-semibold flex items-center">
                                                        <Star className="h-3 w-3 mr-1" /> ESPECIAL
                                                    </span>
                                                )}
                                                {subInfo?.status === 'trial' && (
                                                    <span className="px-2 sm:px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-xs sm:text-sm font-semibold flex items-center">
                                                        <Gift className="h-3 w-3 mr-1" /> Prueba
                                                    </span>
                                                )}
                                                {subInfo?.status === 'active' && (
                                                    <span className="px-2 sm:px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs sm:text-sm font-semibold flex items-center">
                                                        <CheckCircle className="h-3 w-3 mr-1" /> Activo
                                                    </span>
                                                )}
                                                {subInfo?.status === 'overdue' && (
                                                    <span className="px-2 sm:px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs sm:text-sm font-semibold flex items-center">
                                                        <AlertTriangle className="h-3 w-3 mr-1" /> Vencido
                                                    </span>
                                                )}
                                                {business.status === 'paused' && (
                                                    <span className="px-2 sm:px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs sm:text-sm font-semibold flex items-center">
                                                        <Pause className="h-3 w-3 mr-1" /> Pausado
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div>
                                            <p className="text-xs sm:text-sm text-gray-600 mb-1">Próximo Pago:</p>
                                            {subInfo?.nextPaymentDue ? (
                                                <div className="flex items-center gap-2">
                                                    <p className={`font-semibold text-sm sm:text-base ${getPaymentUrgencyClasses(subInfo)}`}>
                                                        {new Date(subInfo.nextPaymentDue).toLocaleDateString('es-AR')}
                                                    </p>
                                                    {urgencyBadge && (
                                                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${urgencyBadge.class}`}>
                                                            {urgencyBadge.label}
                                                        </span>
                                                    )}
                                                </div>
                                            ) : (
                                                <p className="text-gray-400 text-sm">N/A</p>
                                            )}
                                        </div>
                                        {subInfo?.isOverdue && (
                                            <div className="col-span-1 sm:col-span-2 bg-red-50 border border-red-200 rounded-lg p-3">
                                                <p className="text-xs text-red-600 font-medium">Días vencido:</p>
                                                <p className="font-bold text-red-600 text-2xl">{subInfo.overdueDays} días</p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="bg-gray-50 rounded-lg p-3 sm:p-4">
                                    <h4 className="font-semibold text-gray-900 mb-3 text-sm sm:text-base">Información del Negocio</h4>
                                    <div className="space-y-2">
                                        {[
                                            { label: 'Nombre', value: business.name },
                                            { label: 'Email', value: business.owner?.email, breakAll: true },
                                            { label: 'Teléfono', value: business.phone },
                                            { label: 'Dirección/Ciudad', value: business.address },
                                            { label: 'Cómo nos conoció', value: business.origen },
                                        ].map(({ label, value, breakAll }) => (
                                            <div key={label} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                                                <span className="text-xs sm:text-sm text-gray-600">{label}:</span>
                                                <span className={`font-medium text-sm sm:text-base ${breakAll ? 'break-all' : ''}`}>
                                                    {value || <span className="text-gray-400">No informado</span>}
                                                </span>
                                            </div>
                                        ))}
                                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                                            <span className="text-xs sm:text-sm text-gray-600">Instagram:</span>
                                            {business.instagram ? (
                                                <a
                                                    href={business.instagram.startsWith('http') ? business.instagram : `https://instagram.com/${business.instagram.replace(/^@/, '')}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="font-medium text-sm text-pink-600 hover:underline break-all"
                                                >
                                                    {business.instagram}
                                                </a>
                                            ) : (
                                                <span className="text-gray-400">No informado</span>
                                            )}
                                        </div>
                                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                                            <span className="text-xs sm:text-sm text-purple-600">Cliente Desde:</span>
                                            <span className="font-bold text-purple-700 text-sm sm:text-base">
                                                {business.createdAt?.toDate
                                                    ? business.createdAt.toDate().toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })
                                                    : 'N/A'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Acciones */}
                                <div className="flex justify-end gap-2 flex-wrap">
                                    <button
                                        onClick={() => setShowPauseModal(true)}
                                        disabled={loading}
                                        className={`w-full sm:w-auto px-4 py-2.5 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 text-sm ${business.status === 'paused'
                                            ? 'bg-green-600 hover:bg-green-700 text-white'
                                            : 'bg-orange-600 hover:bg-orange-700 text-white'
                                            }`}
                                    >
                                        {business.status === 'paused'
                                            ? <><Play className="h-4 w-4" /><span>Reactivar</span></>
                                            : <><Pause className="h-4 w-4" /><span>Pausar</span></>
                                        }
                                    </button>
                                    {business.especial ? (
                                        <button
                                            onClick={() => setShowUnsetEspecialModal(true)}
                                            disabled={loading}
                                            className="w-full sm:w-auto px-4 py-2.5 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 text-sm bg-gray-200 hover:bg-gray-300 text-gray-800"
                                        >
                                            Quitar cliente especial
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => setShowEspecialModal(true)}
                                            disabled={loading}
                                            className="w-full sm:w-auto px-4 py-2.5 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 text-sm bg-blue-600 hover:bg-blue-700 text-white"
                                        >
                                            <Star className="h-4 w-4" /> Cliente especial
                                        </button>
                                    )}
                                </div>

                                {/* Uso de la app */}
                                <div className="bg-gray-50 rounded-lg p-3 sm:p-4">
                                    <h4 className="font-semibold text-gray-900 mb-3 text-sm">Uso de la app</h4>
                                    <div className="flex flex-wrap gap-2">
                                        <UsoBadge label="Prod. enteros" count={usoCounts.productosEnteros} />
                                        <UsoBadge label="Prod. partidos" count={usoCounts.productosPartidos} />
                                        <UsoBadge label="Insumos" count={usoCounts.insumos} />
                                        <UsoBadge label="Cotizaciones" count={usoCounts.cotizaciones} />
                                        <UsoBadge label="Ventas" count={usoCounts.ventas} />
                                        <UsoBadge label="Costos fijos" count={usoCounts.costosFijos} />
                                    </div>
                                </div>

                                {/* IDs técnicos colapsables */}
                                <div className="border border-gray-200 rounded-lg overflow-hidden">
                                    <button
                                        onClick={() => setShowFirebaseIds(v => !v)}
                                        className="w-full flex items-center justify-between px-4 py-2.5 bg-gray-50 hover:bg-gray-100 transition-colors text-sm text-gray-400 font-medium"
                                    >
                                        <span>IDs técnicos</span>
                                        {showFirebaseIds ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                                    </button>
                                    {showFirebaseIds && (
                                        <div className="p-4 space-y-2 text-xs break-words bg-white">
                                            {[
                                                { label: 'businesses', value: business.id },
                                                { label: 'user_businesses', value: business.userBusinessId },
                                                { label: 'users', value: business.owner?.id },
                                                ...(business.inviteCode ? [
                                                    { label: 'codeIssuers', value: business.issuerId },
                                                    { label: 'inviteCodes', value: business.inviteCodeId },
                                                ] : []),
                                            ].map(({ label, value }) => (
                                                <div key={label} className="flex flex-col gap-0.5">
                                                    <span className="text-gray-400 uppercase tracking-wider text-[10px]">{label}</span>
                                                    <span className="font-mono text-gray-700 break-all">{value || 'No disponible'}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* TAB: PAGOS */}
                        {activeTab === 'pagosstats' && (
                            <div className="flex flex-col gap-4 sm:gap-6 max-h-[60vh] overflow-y-auto">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4">
                                    <div className="bg-blue-50 rounded-lg p-3 sm:p-4 border border-blue-200">
                                        <p className="text-xs text-blue-600 font-medium mb-1">Total Pagado</p>
                                        <p className="text-lg sm:text-2xl font-bold text-blue-700">
                                            {formatCurrency(paymentHistory.reduce((sum, p) => sum + (p.amount || 0), 0))}
                                        </p>
                                    </div>
                                    <div className="bg-orange-50 rounded-lg p-3 sm:p-4 border border-orange-200">
                                        <p className="text-xs text-orange-600 font-medium mb-1">Último Pago</p>
                                        <p className="text-xs sm:text-sm font-bold text-orange-700">
                                            {business.subscription?.lastPaymentDate?.toDate
                                                ? business.subscription.lastPaymentDate.toDate().toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })
                                                : 'Nunca'}
                                        </p>
                                    </div>
                                    <div className="bg-green-50 rounded-lg p-3 sm:p-4 border border-green-200">
                                        <p className="text-xs text-green-600 font-medium mb-1">Pagos Realizados</p>
                                        <p className="text-lg sm:text-2xl font-bold text-green-700">{paymentHistory.length}</p>
                                    </div>
                                </div>

                                {subInfo?.nextPaymentDue && (
                                    <div className={`rounded-lg p-3 border flex items-center gap-3 ${subInfo.isOverdue
                                        ? 'bg-red-50 border-red-200'
                                        : subInfo.daysRemaining <= 7
                                            ? 'bg-yellow-50 border-yellow-200'
                                            : 'bg-green-50 border-green-200'
                                        }`}>
                                        <Calendar className={`h-5 w-5 flex-shrink-0 ${subInfo.isOverdue ? 'text-red-500' :
                                            subInfo.daysRemaining <= 7 ? 'text-yellow-500' : 'text-green-500'
                                            }`} />
                                        <div>
                                            <p className="text-xs text-gray-500">Próximo vencimiento</p>
                                            <p className={`font-bold text-sm ${getPaymentUrgencyClasses(subInfo)}`}>
                                                {new Date(subInfo.nextPaymentDue).toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' })}
                                                {subInfo.isOverdue
                                                    ? ` — Vencido hace ${subInfo.overdueDays} días`
                                                    : ` — En ${subInfo.daysRemaining} días`
                                                }
                                            </p>
                                        </div>
                                    </div>
                                )}

                                <div className="bg-gray-50 rounded-lg p-4">
                                    <h4 className="font-semibold text-gray-900 text-sm mb-3">Agregar Pago</h4>
                                    <AddPaymentForm
                                        businessId={business.id}
                                        onUpdate={handlePaymentUpdate}
                                        minDate={null}
                                        paymentHistory={paymentHistory}
                                        currentDueDate={subInfo?.nextPaymentDue}
                                    />
                                </div>

                                <div className="bg-white rounded-lg border border-gray-100">
                                    <div className="flex items-center justify-between px-3 pt-3 pb-2">
                                        <h4 className="font-semibold text-gray-900 text-sm sm:text-base">Historial de Pagos</h4>
                                        <span className="text-xs text-gray-500">
                                            {paymentHistory.length} pago{paymentHistory.length !== 1 ? 's' : ''}
                                        </span>
                                    </div>
                                    <div className="max-h-52 overflow-y-auto divide-y divide-gray-100">
                                        {sortedPayments.length > 0 ? (
                                            sortedPayments.map((payment, idx) => {
                                                const paymentDate = payment.date?.toDate ? payment.date.toDate() : new Date(payment.date);
                                                return (
                                                    <div key={payment.id || idx} className="px-3 py-3 hover:bg-gray-50 transition-colors">
                                                        <div className="flex items-center justify-between mb-1">
                                                            <span className="font-semibold text-gray-900 text-sm">
                                                                {formatCurrency(payment.amount)}
                                                            </span>
                                                            {payment.method && (
                                                                <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                                                                    {payment.method}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-gray-500">
                                                            📅 {paymentDate.toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' })}
                                                        </p>
                                                        {payment.notes && (
                                                            <p className="text-xs text-gray-400 mt-1 italic">"{payment.notes}"</p>
                                                        )}
                                                    </div>
                                                );
                                            })
                                        ) : (
                                            <div className="text-center py-8 text-gray-400">
                                                <CreditCard className="h-10 w-10 mx-auto mb-2 opacity-20" />
                                                <p className="text-sm">No hay pagos registrados</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                    </div>
                </div>
            </div>

            {/* Modales de confirmación */}
            <ConfirmModal
                isOpen={showPauseModal}
                title={business.status === 'paused' ? '¿Reactivar cliente?' : '¿Pausar cliente?'}
                description={`¿Deseas ${business.status === 'paused' ? 'reactivar' : 'pausar'} este cliente?`}
                confirmText={business.status === 'paused' ? 'Reactivar' : 'Pausar'}
                cancelText="Cancelar"
                onConfirm={confirmPauseToggle}
                onCancel={() => setShowPauseModal(false)}
                loading={pauseLoading}
                type="warning"
            />
            <ConfirmModal
                isOpen={showEspecialModal}
                title="¿Marcar como cliente especial?"
                description="Este cliente será marcado como especial y no vencerá nunca."
                confirmText="Marcar como especial"
                cancelText="Cancelar"
                onConfirm={confirmSetEspecial}
                onCancel={() => setShowEspecialModal(false)}
                loading={especialLoading}
                type="warning"
            />
            <ConfirmModal
                isOpen={showUnsetEspecialModal}
                title="¿Quitar cliente especial?"
                description="¿Quitar el estado de cliente especial?"
                confirmText="Quitar especial"
                cancelText="Cancelar"
                onConfirm={confirmUnsetEspecial}
                onCancel={() => setShowUnsetEspecialModal(false)}
                loading={unsetEspecialLoading}
                type="warning"
            />
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        </>
    );
}

// ============================================================================
// COMPONENTE: CARD DE CLIENTE (MÓVIL)
// ============================================================================

function ClientCard({ business, onViewDetails, onDeleteClient, cardRef, isHighlighted }) {
    const subInfo = business.subscriptionInfo;
    const lastSession = formatLastSession(business.owner?.lastActive, business.owner?.isOnline);
    const whatsappLink = getWhatsAppLink(business, subInfo);
    const urgencyBadge = getPaymentUrgencyBadge(subInfo);

    return (
        <div
            ref={cardRef}
            id={`client-${business.id}`}
            className={`bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow ${isHighlighted ? 'ring-2 ring-offset-2 bg-yellow-50 ring-yellow-400 animate-pulse' : ''}`}
        >
            <div className="flex items-start justify-between mb-3">
                <div className="flex items-center space-x-3 min-w-0">
                    <div className="flex-shrink-0 h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-xl">{BUSINESS_TYPES[business.type || 'pasteleria']?.icon}</span>
                    </div>
                    <div className="min-w-0">
                        <h3 className="font-semibold text-gray-900 text-sm truncate">{business.name}</h3>
                        <p className="text-xs text-gray-500 truncate">{business.owner?.email}</p>
                    </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                    {whatsappLink && (
                        <a href={whatsappLink} target="_blank" rel="noopener noreferrer"
                            className="text-green-600 hover:text-green-700 p-1">
                            <MessageCircle className="h-4 w-4" />
                        </a>
                    )}
                    <button onClick={() => onViewDetails(business)} className="text-blue-600 hover:text-blue-800 p-1">
                        <Eye className="h-5 w-5" />
                    </button>
                    <button
                        onClick={() => onDeleteClient(business)}
                        className="text-red-400 hover:text-red-600 p-1"
                        title="Eliminar cliente"
                    >
                        <Trash2 className="h-4 w-4" />
                    </button>
                </div>
            </div>

            <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">
                    <span className="mr-1">{BUSINESS_TYPES[business.type || 'pasteleria']?.icon}</span>
                    {BUSINESS_TYPES[business.type || 'pasteleria']?.name}
                </span>
                <div className="flex items-center gap-1">
                    {subInfo?.status === 'trial' && <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-purple-100 text-purple-800 flex items-center"><Gift className="h-3 w-3 mr-1" /> Prueba</span>}
                    {subInfo?.status === 'active' && <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-green-100 text-green-800 flex items-center"><CheckCircle className="h-3 w-3 mr-1" /> Activo</span>}
                    {subInfo?.status === 'overdue' && <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-red-100 text-red-800 flex items-center"><AlertTriangle className="h-3 w-3 mr-1" /> Vencido</span>}
                    {business.status === 'paused' && <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-gray-100 text-gray-800 flex items-center"><Pause className="h-3 w-3 mr-1" /> Pausado</span>}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center space-x-1">
                    <Activity className={`h-3 w-3 ${lastSession.color}`} />
                    <span className={`${lastSession.color} font-medium`}>{lastSession.text}</span>
                </div>
                <div className="text-right flex items-center justify-end gap-1">
                    {subInfo?.nextPaymentDue ? (
                        <>
                            <span className={getPaymentUrgencyClasses(subInfo)}>
                                {new Date(subInfo.nextPaymentDue).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })}
                            </span>
                            {urgencyBadge && (
                                <span className={`px-1 py-0.5 rounded text-[10px] font-bold ${urgencyBadge.class}`}>
                                    {urgencyBadge.label}
                                </span>
                            )}
                        </>
                    ) : (
                        <span className="text-gray-400">N/A</span>
                    )}
                </div>
            </div>
        </div>
    );
}

// ============================================================================
// HELPER: NORMALIZAR TEXTO
// ============================================================================

const normalizeText = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================

export default function AdminClientes() {
    const location = useLocation();
    const [businessesData, setBusinessesData] = useState([]);
    const [filteredBusinesses, setFilteredBusinesses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');
    const [selectedBusiness, setSelectedBusiness] = useState(null);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [toast, setToast] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });
    const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
    const [highlightedBusinessId, setHighlightedBusinessId] = useState(null);

    useEffect(() => {
        if (location.state?.initialTypeFilter) {
            setTypeFilter(location.state.initialTypeFilter);
        }
    }, [location.state]);
    const businessRowRefs = useRef({});
    const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
    const [advancedFilters, setAdvancedFilters] = useState({
        activityFilter: 'all',
        registrationFilter: 'all',
        paymentFilter: 'all'
    });

    // Estados para eliminar cliente
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    useEffect(() => { loadData(); }, []);
    useEffect(() => { filterAndSortBusinesses(); }, [businessesData, searchTerm, statusFilter, typeFilter, sortConfig, advancedFilters]);

    const loadData = async () => {
        try {
            setLoading(true);
            const userBusinessSnapshot = await getDocs(collection(db, 'user_businesses'));
            const userBusinessRelations = userBusinessSnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            const usersSnapshot = await getDocs(collection(db, 'users'));
            const allUsers = {};
            usersSnapshot.docs.forEach(d => { allUsers[d.id] = { id: d.id, ...d.data() }; });
            const businessesSnapshot = await getDocs(query(collection(db, 'businesses'), orderBy('createdAt', 'desc')));
            const businessesWithInfo = businessesSnapshot.docs.map(businessDoc => {
                const businessData = { id: businessDoc.id, ...businessDoc.data() };
                const relation = userBusinessRelations.find(rel => rel.businessId === businessDoc.id && rel.role === 'owner');
                if (relation) {
                    businessData.userBusinessId = relation.id;
                    if (allUsers[relation.userId]) {
                        const owner = allUsers[relation.userId];
                        businessData.owner = {
                            id: owner.id,
                            email: owner.email,
                            name: owner.displayName || owner.name || owner.email?.split('@')[0],
                            lastActive: owner.lastActive || owner.createdAt,
                            isOnline: owner.isOnline || false
                        };
                    }
                }
                if (businessData.inviteCode) {
                    businessData.issuerId = businessData.issuerId || undefined;
                    businessData.inviteCodeId = businessData.inviteCodeId || businessData.inviteCode || undefined;
                }
                businessData.subscriptionInfo = calculateSubscriptionStatus(businessData);
                return businessData;
            });
            setBusinessesData(businessesWithInfo);
        } catch (error) {
            console.error('Error cargando datos:', error);
            setToast({ message: 'Error al cargar clientes', type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const handleSort = (key) => {
        setSortConfig(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
        }));
    };

    // ============================================================================
    // LÓGICA: ELIMINAR CLIENTE
    // Usa releaseInviteCodeAndDeleteAccount (compartida con AdminCodigos)
    // ============================================================================

    const handleDeleteClient = (business) => {
        setDeleteTarget(business);
        // Si el modal de detalles está abierto, lo cerramos para evitar z-index conflictivo
        setShowDetailsModal(false);
        setSelectedBusiness(null);
    };

    const confirmDeleteClient = async () => {
        const business = deleteTarget;
        try {
            setDeleteLoading(true);

            const { userDeleteFailed } = await releaseInviteCodeAndDeleteAccount(db, business);

            setDeleteTarget(null);

            if (userDeleteFailed) {
                setToast({
                    message: `Negocio de "${business.name}" eliminado, pero su cuenta de usuario no pudo borrarse (permisos insuficientes).`,
                    type: 'error',
                });
            } else {
                setToast({ message: `Cliente "${business.name}" eliminado correctamente.`, type: 'success' });
            }

            loadData();
        } catch (err) {
            console.error('Error al borrar cliente:', err);
            setToast({ message: `Error al borrar cliente: ${err.message}`, type: 'error' });
        } finally {
            setDeleteLoading(false);
        }
    };

    const filterAndSortBusinesses = () => {
        let filtered = [...businessesData];
        if (searchTerm) {
            const term = normalizeText(searchTerm);
            filtered = filtered.filter(b =>
                normalizeText(b.name || '').includes(term) ||
                normalizeText(b.owner?.email || '').includes(term) ||
                normalizeText(b.owner?.name || '').includes(term)
            );
        }
        if (statusFilter !== 'all') {
            filtered = filtered.filter(b => {
                if (statusFilter === 'active') return b.subscriptionInfo?.status === 'active';
                if (statusFilter === 'trial') return b.subscriptionInfo?.status === 'trial';
                if (statusFilter === 'overdue') return b.subscriptionInfo?.status === 'overdue';
                if (statusFilter === 'especial') return b.subscriptionInfo?.status === 'especial';
                if (statusFilter === 'paused') return b.status === 'paused';
                return true;
            });
        }
        if (typeFilter !== 'all') {
            filtered = filtered.filter(b => (b.type || 'pasteleria') === typeFilter);
        }
        const now = new Date();
        if (advancedFilters.activityFilter !== 'all') {
            filtered = filtered.filter(b => {
                const lastActive = b.owner?.lastActive?.toDate ? b.owner.lastActive.toDate() : null;
                if (!lastActive) return advancedFilters.activityFilter === 'inactive';
                const diffDays = (now - lastActive) / (1000 * 60 * 60 * 24);
                if (advancedFilters.activityFilter === 'active_today') return diffDays < 1;
                if (advancedFilters.activityFilter === 'active_week') return diffDays <= 7;
                if (advancedFilters.activityFilter === 'inactive') return diffDays > 7;
                return true;
            });
        }
        if (advancedFilters.registrationFilter !== 'all') {
            filtered = filtered.filter(b => {
                const createdAt = b.createdAt?.toDate ? b.createdAt.toDate() : null;
                if (!createdAt) return false;
                const diffDays = (now - createdAt) / (1000 * 60 * 60 * 24);
                if (advancedFilters.registrationFilter === 'this_week') return diffDays <= 7;
                if (advancedFilters.registrationFilter === 'this_month') return diffDays <= 30;
                if (advancedFilters.registrationFilter === 'older') return diffDays > 30;
                return true;
            });
        }
        if (advancedFilters.paymentFilter !== 'all') {
            filtered = filtered.filter(b => {
                const hasPayments = (b.subscription?.paymentHistory?.length || 0) > 0;
                if (advancedFilters.paymentFilter === 'paid_recently') {
                    if (!hasPayments) return false;
                    const lastPayment = b.subscription?.lastPaymentDate?.toDate ? b.subscription.lastPaymentDate.toDate() : null;
                    if (!lastPayment) return false;
                    return (now - lastPayment) / (1000 * 60 * 60 * 24) <= 30;
                }
                if (advancedFilters.paymentFilter === 'no_payments') return !hasPayments;
                return true;
            });
        }
        filtered.sort((a, b) => {
            let aVal, bVal;
            switch (sortConfig.key) {
                case 'name': aVal = a.name?.toLowerCase() || ''; bVal = b.name?.toLowerCase() || ''; break;
                case 'email': aVal = a.owner?.email?.toLowerCase() || ''; bVal = b.owner?.email?.toLowerCase() || ''; break;
                case 'status': aVal = a.subscriptionInfo?.status || ''; bVal = b.subscriptionInfo?.status || ''; break;
                case 'lastActive': aVal = a.owner?.lastActive?.toDate?.()?.getTime() || 0; bVal = b.owner?.lastActive?.toDate?.()?.getTime() || 0; break;
                case 'nextPayment': aVal = a.subscriptionInfo?.nextPaymentDue instanceof Date ? a.subscriptionInfo.nextPaymentDue.getTime() : 0; bVal = b.subscriptionInfo?.nextPaymentDue instanceof Date ? b.subscriptionInfo.nextPaymentDue.getTime() : 0; break;
                case 'createdAt': aVal = a.createdAt?.toDate?.()?.getTime() || 0; bVal = b.createdAt?.toDate?.()?.getTime() || 0; break;
                default: return 0;
            }
            if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
            if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });
        setFilteredBusinesses(filtered);
    };

    const handleSuggestionClick = (business) => {
        setSearchTerm(business.name);
        setShowSearchSuggestions(false);
        setHighlightedBusinessId(business.id);
        setTimeout(() => {
            businessRowRefs.current[business.id]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 300);
        setTimeout(() => setHighlightedBusinessId(null), 3000);
    };

    const handleViewDetails = (business) => {
        setSelectedBusiness(business);
        setShowDetailsModal(true);
    };

    const handleModalUpdate = ({ silent } = {}) => {
        loadData();
        if (!silent) {
            setShowDetailsModal(false);
            setSelectedBusiness(null);
            setToast({ message: 'Cliente actualizado correctamente', type: 'success' });
        }
    };

    const clearAdvancedFilters = () => setAdvancedFilters({ activityFilter: 'all', registrationFilter: 'all', paymentFilter: 'all' });
    const hasActiveAdvancedFilters = Object.values(advancedFilters).some(v => v !== 'all');

    const stats = {
        total: businessesData.length,
        active: businessesData.filter(b => b.subscriptionInfo?.status === 'active').length,
        trial: businessesData.filter(b => b.subscriptionInfo?.status === 'trial').length,
        overdue: businessesData.filter(b => b.subscriptionInfo?.status === 'overdue').length,
        especial: businessesData.filter(b => b.subscriptionInfo?.status === 'especial').length,
        paused: businessesData.filter(b => b.status === 'paused').length
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 sm:h-16 sm:w-16 border-4 border-blue-500 border-t-transparent mx-auto mb-4" />
                    <p className="text-gray-600 font-semibold text-base sm:text-lg">Cargando Clientes...</p>
                </div>
            </div>
        );
    }

    const SortIcon = ({ colKey }) => sortConfig.key === colKey
        ? (sortConfig.direction === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />)
        : null;

    return (
        <div className="min-h-screen bg-gray-50">
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

            {/* Header */}
            <div className="bg-gradient-to-r from-blue-500 to-indigo-600 shadow-lg">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
                        <div className="flex items-center space-x-2 sm:space-x-4">
                            <Link to="/admin" className="bg-white/20 hover:bg-white/30 p-1.5 sm:p-2 rounded-lg transition-colors">
                                <ArrowLeft className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                            </Link>
                            <div className="bg-white/20 p-2 sm:p-3 rounded-xl">
                                <Users className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-3xl font-bold text-white">Gestión de Clientes</h1>
                                <p className="text-blue-100 text-xs sm:text-base">Administra todos tus clientes</p>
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
                {/* Stats / filtros de estado */}
                <div className="flex flex-wrap gap-2 mb-4 sm:mb-6">
                    {[
                        { key: 'all', label: 'Todos', value: stats.total, active: 'bg-gray-800 text-white', inactive: 'bg-white text-gray-700 border border-gray-200' },
                        { key: 'active', label: 'Activos', value: stats.active, active: 'bg-green-600 text-white', inactive: 'bg-white text-green-700 border border-green-200' },
                        { key: 'trial', label: 'En prueba', value: stats.trial, active: 'bg-purple-600 text-white', inactive: 'bg-white text-purple-700 border border-purple-200' },
                        { key: 'overdue', label: 'Vencidos', value: stats.overdue, active: 'bg-red-600 text-white', inactive: 'bg-white text-red-700 border border-red-200' },
                        { key: 'especial', label: 'Especiales', value: stats.especial, active: 'bg-blue-600 text-white', inactive: 'bg-white text-blue-700 border border-blue-200' },
                        { key: 'paused', label: 'Pausados', value: stats.paused, active: 'bg-gray-500 text-white', inactive: 'bg-white text-gray-500 border border-gray-200' },
                    ].map(({ key, label, value, active, inactive }) => (
                        <button
                            key={key}
                            onClick={() => setStatusFilter(key)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold transition-all ${statusFilter === key ? active : inactive} hover:shadow-sm`}
                        >
                            {label}
                            <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${statusFilter === key ? 'bg-white/25' : 'bg-gray-100'}`}>{value}</span>
                        </button>
                    ))}
                </div>

                {/* Barra de Búsqueda */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-3 sm:p-4 mb-4 sm:mb-6">
                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => { setSearchTerm(e.target.value); setShowSearchSuggestions(true); }}
                                onFocus={() => setShowSearchSuggestions(true)}
                                onBlur={() => setTimeout(() => setShowSearchSuggestions(false), 200)}
                                placeholder="Buscar por nombre, email..."
                                className="w-full pl-9 sm:pl-10 pr-4 py-2.5 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm sm:text-base"
                            />
                            {showSearchSuggestions && searchTerm && (
                                <div className="absolute z-10 w-full mt-2 bg-white border border-gray-300 rounded-lg shadow-lg max-h-72 overflow-y-auto">
                                    {businessesData
                                        .filter(b =>
                                            normalizeText(b.name || '').includes(normalizeText(searchTerm)) ||
                                            normalizeText(b.owner?.email || '').includes(normalizeText(searchTerm)) ||
                                            normalizeText(b.owner?.name || '').includes(normalizeText(searchTerm))
                                        )
                                        .slice(0, 10)
                                        .map((business) => (
                                            <div
                                                key={business.id}
                                                className="p-3 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors"
                                                onClick={() => handleSuggestionClick(business)}
                                            >
                                                <div className="flex justify-between items-start">
                                                    <div className="flex-1 min-w-0">
                                                        <span className="font-medium text-gray-800">{business.name}</span>
                                                        <div className="text-sm text-gray-500 truncate">{business.owner?.email}</div>
                                                    </div>
                                                    <div className="ml-2 flex-shrink-0">
                                                        {business.subscriptionInfo?.status === 'especial' && (
                                                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                                                                <Star className="h-3 w-3 mr-1" /> Especial
                                                            </span>
                                                        )}
                                                        {business.subscriptionInfo?.status === 'active' && (
                                                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">Activo</span>
                                                        )}
                                                        {business.subscriptionInfo?.status === 'overdue' && (
                                                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">Vencido</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    {businessesData.filter(b =>
                                        normalizeText(b.name || '').includes(normalizeText(searchTerm)) ||
                                        normalizeText(b.owner?.email || '').includes(normalizeText(searchTerm))
                                    ).length === 0 && (
                                            <div className="p-3 text-center text-gray-500 text-sm">No hay clientes que coincidan</div>
                                        )}
                                </div>
                            )}
                        </div>
                        <div className="flex gap-2">
                            <select
                                value={typeFilter}
                                onChange={(e) => setTypeFilter(e.target.value)}
                                className="flex-1 sm:flex-none px-3 py-2.5 sm:py-3 border border-gray-300 rounded-lg text-xs sm:text-sm focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="all">Todos los tipos</option>
                                {getBusinessTypeOptions().map(type => (
                                    <option key={type.value} value={type.value}>{type.icon} {type.label}</option>
                                ))}
                            </select>
                            <button
                                onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                                className={`px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg border-2 transition-all flex items-center gap-1 sm:gap-2 ${showAdvancedFilters || hasActiveAdvancedFilters
                                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                                    : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                                    }`}
                            >
                                <SlidersHorizontal className="h-4 w-4 sm:h-5 sm:w-5" />
                                <span className="hidden sm:inline">Filtros</span>
                                {hasActiveAdvancedFilters && (
                                    <span className="bg-blue-500 text-white text-[10px] rounded-full h-4 w-4 flex items-center justify-center">!</span>
                                )}
                            </button>
                        </div>
                    </div>

                    {showAdvancedFilters && (
                        <div className="mt-3 sm:mt-4 pt-3 sm:pt-4 border-t border-gray-200">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                                {[
                                    { key: 'activityFilter', label: 'Actividad', options: [['all', 'Todas'], ['active_today', 'Activos hoy'], ['active_week', 'Activos esta semana'], ['inactive', 'Inactivos (+7 días)']] },
                                    { key: 'registrationFilter', label: 'Registro', options: [['all', 'Todos'], ['this_week', 'Esta semana'], ['this_month', 'Este mes'], ['older', 'Más de 1 mes']] },
                                    { key: 'paymentFilter', label: 'Pagos', options: [['all', 'Todos'], ['paid_recently', 'Pagaron recientemente'], ['no_payments', 'Sin pagos']] },
                                ].map(({ key, label, options }) => (
                                    <div key={key}>
                                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5">{label}</label>
                                        <select
                                            value={advancedFilters[key]}
                                            onChange={(e) => setAdvancedFilters(prev => ({ ...prev, [key]: e.target.value }))}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                                        >
                                            {options.map(([val, lbl]) => <option key={val} value={val}>{lbl}</option>)}
                                        </select>
                                    </div>
                                ))}
                            </div>
                            {hasActiveAdvancedFilters && (
                                <div className="mt-3 flex justify-end">
                                    <button onClick={clearAdvancedFilters} className="text-xs sm:text-sm text-blue-600 hover:text-blue-800 font-medium">
                                        Limpiar filtros
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Vista móvil: Cards */}
                <div className="block lg:hidden space-y-3">
                    {filteredBusinesses.map((business) => (
                        <ClientCard
                            key={business.id}
                            business={business}
                            onViewDetails={handleViewDetails}
                            onDeleteClient={handleDeleteClient}
                            cardRef={(el) => { if (el) businessRowRefs.current[business.id] = el; }}
                            isHighlighted={highlightedBusinessId === business.id}
                        />
                    ))}
                    {filteredBusinesses.length === 0 && (
                        <div className="text-center py-8 bg-white rounded-lg border border-gray-200">
                            <Users className="h-10 w-10 mx-auto mb-3 text-gray-300" />
                            <p className="text-gray-500 text-sm">
                                {searchTerm || statusFilter !== 'all' || hasActiveAdvancedFilters
                                    ? 'No se encontraron clientes con estos filtros'
                                    : 'No hay clientes registrados'}
                            </p>
                        </div>
                    )}
                </div>

                {/* Vista desktop: Tabla */}
                <div className="hidden lg:block bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50 border-b border-gray-200">
                                <tr>
                                    {[
                                        { key: 'name', label: 'Cliente' },
                                        { key: 'email', label: 'Email' },
                                        { key: 'status', label: 'Estado' },
                                        { key: 'lastActive', label: 'Última Sesión' },
                                        { key: 'nextPayment', label: 'Próximo Pago' },
                                    ].map(({ key, label }) => (
                                        <th
                                            key={key}
                                            onClick={() => handleSort(key)}
                                            className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                                        >
                                            <div className="flex items-center gap-1">
                                                <span>{label}</span>
                                                <SortIcon colKey={key} />
                                            </div>
                                        </th>
                                    ))}
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Acciones
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {filteredBusinesses.map((business) => {
                                    const subInfo = business.subscriptionInfo;
                                    const lastSession = formatLastSession(business.owner?.lastActive, business.owner?.isOnline);
                                    const whatsappLink = getWhatsAppLink(business, subInfo);
                                    const urgencyBadge = getPaymentUrgencyBadge(subInfo);

                                    return (
                                        <tr
                                            key={business.id}
                                            id={`client-${business.id}`}
                                            ref={(el) => { if (el) businessRowRefs.current[business.id] = el; }}
                                            className={`hover:bg-gray-50 transition-colors ${highlightedBusinessId === business.id ? 'bg-yellow-100 animate-pulse' : ''}`}
                                        >
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <div className="flex-shrink-0 h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                                                        <span className="text-xl">{BUSINESS_TYPES[business.type || 'pasteleria']?.icon}</span>
                                                    </div>
                                                    <div className="ml-4">
                                                        <div className="text-sm font-medium text-gray-900">{business.name}</div>
                                                        <div className="text-xs text-gray-500 mt-0.5">
                                                            {BUSINESS_TYPES[business.type || 'pasteleria']?.name}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm text-gray-900">{business.owner?.email}</div>
                                                <div className="text-xs text-gray-500">{business.owner?.name || 'N/A'}</div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {subInfo?.status === 'especial' && <span className="px-2 py-1 inline-flex text-xs font-semibold rounded-full bg-blue-100 text-blue-800"><Star className="h-3 w-3 mr-1" /> ESPECIAL</span>}
                                                {subInfo?.status === 'trial' && <span className="px-2 py-1 inline-flex text-xs font-semibold rounded-full bg-purple-100 text-purple-800"><Gift className="h-3 w-3 mr-1" /> Prueba</span>}
                                                {subInfo?.status === 'active' && <span className="px-2 py-1 inline-flex text-xs font-semibold rounded-full bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" /> Activo</span>}
                                                {subInfo?.status === 'overdue' && <span className="px-2 py-1 inline-flex text-xs font-semibold rounded-full bg-red-100 text-red-800"><AlertTriangle className="h-3 w-3 mr-1" /> Vencido</span>}
                                                {business.status === 'paused' && <span className="px-2 py-1 inline-flex text-xs font-semibold rounded-full bg-gray-100 text-gray-800"><Pause className="h-3 w-3 mr-1" /> Pausado</span>}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center gap-2">
                                                    <div className="relative">
                                                        <Activity className={`h-4 w-4 ${lastSession.color}`} />
                                                        {lastSession.pulse && (
                                                            <span className="absolute -top-1 -right-1 flex h-2 w-2">
                                                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                                                                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className={`text-sm font-medium ${lastSession.color}`}>{lastSession.text}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {subInfo?.nextPaymentDue ? (
                                                    <div className="flex items-center gap-2">
                                                        <span className={`text-sm ${getPaymentUrgencyClasses(subInfo)}`}>
                                                            {new Date(subInfo.nextPaymentDue).toLocaleDateString('es-AR')}
                                                        </span>
                                                        {urgencyBadge && (
                                                            <span className={`px-1.5 py-0.5 rounded text-xs font-bold ${urgencyBadge.class}`}>
                                                                {urgencyBadge.label}
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-400 text-sm">N/A</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    {whatsappLink && (
                                                        <a
                                                            href={whatsappLink}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="text-green-600 hover:text-green-800"
                                                            title="Enviar WhatsApp"
                                                        >
                                                            <MessageCircle className="h-4 w-4" />
                                                        </a>
                                                    )}
                                                    <button
                                                        onClick={() => handleViewDetails(business)}
                                                        className="text-blue-600 hover:text-blue-900 inline-flex items-center gap-1 text-sm font-medium"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                        <span>Ver</span>
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteClient(business)}
                                                        className="text-red-400 hover:text-red-600 inline-flex items-center gap-1 text-sm font-medium"
                                                        title="Eliminar cliente"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    {filteredBusinesses.length === 0 && (
                        <div className="text-center py-12">
                            <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                            <p className="text-gray-500">
                                {searchTerm || statusFilter !== 'all' || hasActiveAdvancedFilters
                                    ? 'No se encontraron clientes con estos filtros'
                                    : 'No hay clientes registrados'}
                            </p>
                        </div>
                    )}
                </div>

                <div className="mt-3 sm:mt-4 text-xs sm:text-sm text-gray-600 text-center">
                    Mostrando {filteredBusinesses.length} de {businessesData.length} clientes
                    {hasActiveAdvancedFilters && <span className="text-blue-600 font-medium"> (filtros aplicados)</span>}
                </div>
            </div>

            {/* Modal detalles */}
            {showDetailsModal && selectedBusiness && (
                <ClientDetailsModal
                    business={selectedBusiness}
                    onClose={() => { setShowDetailsModal(false); setSelectedBusiness(null); }}
                    onUpdate={handleModalUpdate}
                    onDeleteClient={handleDeleteClient}
                />
            )}

            {/* Modal eliminar cliente */}
            {deleteTarget && (
                <DeleteClientModal
                    business={deleteTarget}
                    loading={deleteLoading}
                    onClose={() => setDeleteTarget(null)}
                    onConfirm={confirmDeleteClient}
                />
            )}
        </div>
    );
}