// AdminCobros.jsx - CALENDARIO DE COBROS - 100% RESPONSIVE
// Cambios respecto a la versión anterior:
//   1. RegisterPaymentModal ahora guarda nextPaymentDue correctamente
//   2. Monto editable (no fijo en $10.000)
//   3. Preview de próximo vencimiento antes de confirmar
//   4. Misma lógica de guardado que AddPaymentForm — un solo camino

import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, updateDoc, arrayUnion, Timestamp, query, orderBy } from 'firebase/firestore';
import { db, auth } from '../../firebase';
import { Link } from 'react-router-dom';
import {
    Calendar, AlertTriangle, Clock, MessageCircle, CreditCard,
    X, Check, ChevronDown, ChevronUp, ArrowLeft, RefreshCw,
    DollarSign, ArrowRight
} from 'lucide-react';
import { formatCurrency, calculateSubscriptionStatus, calculateNextPaymentDate, SUBSCRIPTION_PRICE } from '../../utils/subscriptionHelpers';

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
            {type === 'success' && <Check className="h-5 w-5 flex-shrink-0" />}
            {type === 'error' && <AlertTriangle className="h-5 w-5 flex-shrink-0" />}
            <span className="text-sm sm:text-base flex-1">{message}</span>
            <button onClick={onClose} className="ml-2 hover:bg-white/20 rounded p-1 flex-shrink-0">
                <X className="h-4 w-4" />
            </button>
        </div>
    );
};

// ============================================================================
// MODAL: REGISTRAR PAGO
// Ahora guarda nextPaymentDue y permite editar el monto
// ============================================================================

function RegisterPaymentModal({ business, onClose, onPaymentRegistered }) {
    const today = new Date().toISOString().slice(0, 10);
    const [amount, setAmount] = useState(SUBSCRIPTION_PRICE);
    const [paymentDate, setPaymentDate] = useState(today);
    const [method, setMethod] = useState('Transferencia');
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Anclamos el próximo vencimiento al que YA TENÍA (no a la fecha del pago),
    // para que un pago atrasado no le regale al cliente los días de atraso
    // más un mes nuevo. Si no tenía vencimiento previo, se usa la fecha del pago.
    const currentDueDate = calculateSubscriptionStatus(business).nextPaymentDue;
    const anchorDate = currentDueDate ? new Date(currentDueDate) : null;

    // Preview del próximo vencimiento
    const nextDueDate = paymentDate
        ? calculateNextPaymentDate(anchorDate || new Date(paymentDate + 'T12:00:00'))
        : null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!amount || amount <= 0) { setError('El monto debe ser mayor a 0'); return; }
        if (!paymentDate) { setError('Seleccioná una fecha'); return; }

        setLoading(true);
        setError('');

        try {
            const paidAt = new Date(paymentDate + 'T12:00:00');
            const nextDue = calculateNextPaymentDate(anchorDate || paidAt);

            const payment = {
                id: `payment_${Date.now()}`,
                date: Timestamp.fromDate(paidAt),
                amount: Number(amount),
                period: paidAt.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }),
                method,
                status: 'confirmed',
                markedBy: auth.currentUser?.uid || 'admin',
                markedAt: Timestamp.fromDate(new Date()),
                notes
            };

            await updateDoc(doc(db, 'businesses', business.id), {
                'subscription.paymentHistory': arrayUnion(payment),
                'subscription.lastPaymentDate': Timestamp.fromDate(paidAt),
                // FIX: siempre escribir nextPaymentDue
                'subscription.nextPaymentDue': Timestamp.fromDate(nextDue),
                'subscription.status': 'active',
                'status': 'active',
                'updatedAt': Timestamp.fromDate(new Date())
            });

            onPaymentRegistered();
            onClose();
        } catch (err) {
            console.error('Error registrando pago:', err);
            setError('Error al registrar el pago. Intentá de nuevo.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-2 sm:p-4 z-50">
            <div className="bg-white rounded-xl sm:rounded-2xl w-full max-w-lg shadow-2xl max-h-[95vh] overflow-y-auto">

                {/* Header */}
                <div className="bg-gradient-to-r from-green-500 to-emerald-600 px-4 sm:px-6 py-3 sm:py-4 rounded-t-xl sm:rounded-t-2xl flex items-center justify-between sticky top-0 z-10">
                    <div className="flex items-center space-x-2 sm:space-x-3">
                        <div className="bg-white/20 p-1.5 sm:p-2 rounded-lg">
                            <CreditCard className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                        </div>
                        <div>
                            <h3 className="text-lg sm:text-xl font-bold text-white">Registrar Pago</h3>
                            <p className="text-green-100 text-xs sm:text-sm truncate max-w-[180px] sm:max-w-none">
                                {business.name}
                            </p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-white hover:bg-white/20 p-1.5 sm:p-2 rounded-lg">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">

                    {/* Fecha + Monto */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1.5">
                                Fecha del pago
                            </label>
                            <input
                                type="date"
                                value={paymentDate}
                                onChange={(e) => setPaymentDate(e.target.value)}
                                max={today}
                                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1.5">
                                Monto
                            </label>
                            <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <input
                                    type="number"
                                    value={amount}
                                    onChange={(e) => setAmount(Number(e.target.value))}
                                    min="1"
                                    step="500"
                                    className="w-full pl-8 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Preview próximo vencimiento */}
                    {paymentDate && nextDueDate && (
                        <div className={`flex flex-col gap-1 px-3 py-2 rounded-lg border ${nextDueDate < new Date() ? 'bg-amber-50 border-amber-200' : 'bg-green-50 border-green-200'}`}>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-500">Pago:</span>
                                <span className="text-xs font-medium text-gray-700">
                                    {new Date(paymentDate + 'T12:00:00').toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })}
                                </span>
                                <ArrowRight className="h-3 w-3 text-gray-400 flex-shrink-0" />
                                <span className="text-xs text-gray-500">Próximo vencimiento:</span>
                                <span className={`text-xs font-semibold ${nextDueDate < new Date() ? 'text-amber-700' : 'text-green-700'}`}>
                                    {nextDueDate.toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' })}
                                </span>
                            </div>
                            <p className="text-[11px] text-gray-500">
                                {anchorDate
                                    ? 'Calculado desde el vencimiento anterior, no desde la fecha de pago.'
                                    : 'Sin vencimiento previo: calculado desde la fecha del pago.'}
                                {nextDueDate < new Date() && ' Todavía queda con días vencidos.'}
                            </p>
                        </div>
                    )}

                    {/* Método de pago */}
                    <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1.5">
                            Método de pago
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                            {['Transferencia', 'Efectivo', 'MercadoPago'].map((m) => (
                                <button
                                    key={m}
                                    type="button"
                                    onClick={() => setMethod(m)}
                                    className={`px-2 py-2 rounded-lg border-2 transition-all text-xs sm:text-sm font-medium ${
                                        method === m
                                            ? 'border-green-500 bg-green-50 text-green-700'
                                            : 'border-gray-200 hover:border-gray-300 text-gray-600'
                                    }`}
                                >
                                    {m}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Notas */}
                    <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1.5">
                            Notas (opcional)
                        </label>
                        <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 text-sm resize-none"
                            rows="2"
                            placeholder="Ej: Transferencia desde Banco Galicia..."
                        />
                    </div>

                    {error && (
                        <p className="text-red-500 text-xs flex items-center gap-1">
                            <X className="h-3 w-3" /> {error}
                        </p>
                    )}

                    {/* Acciones */}
                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            className="w-full sm:w-auto px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full sm:w-auto px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 text-sm font-semibold"
                        >
                            {loading && <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />}
                            {loading ? 'Guardando...' : `✓ Confirmar ${formatCurrency(amount)}`}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ============================================================================
// COMPONENTE: GRUPO DE VENCIMIENTOS
// ============================================================================

function PaymentGroup({ title, clients, color, icon: Icon, onRegisterPayment, defaultOpen = true }) {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    if (clients.length === 0) return null;

    const totalAmount = clients.reduce((sum, b) => sum + SUBSCRIPTION_PRICE, 0);

    const headerBg = {
        red: 'bg-red-50',
        orange: 'bg-orange-50',
        yellow: 'bg-yellow-50',
        blue: 'bg-blue-50',
        green: 'bg-green-50',
        gray: 'bg-gray-50',
    }[color] || 'bg-gray-50';

    const iconColor = {
        red: 'text-red-600',
        orange: 'text-orange-600',
        yellow: 'text-yellow-600',
        blue: 'text-blue-600',
        green: 'text-green-600',
        gray: 'text-gray-600',
    }[color] || 'text-gray-600';

    return (
        <div className="bg-white rounded-xl border-2 border-gray-200 overflow-hidden shadow-sm">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`w-full px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between hover:opacity-90 transition-opacity ${headerBg}`}
            >
                <div className="flex items-center space-x-2 sm:space-x-3">
                    <Icon className={`h-5 w-5 sm:h-6 sm:w-6 flex-shrink-0 ${iconColor}`} />
                    <div className="text-left">
                        <h3 className="text-sm sm:text-lg font-bold text-gray-900">{title}</h3>
                        <p className="text-xs sm:text-sm text-gray-600">
                            {clients.length} cliente{clients.length !== 1 ? 's' : ''} · {formatCurrency(totalAmount)}
                        </p>
                    </div>
                </div>
                {isOpen
                    ? <ChevronUp className="h-4 w-4 sm:h-5 sm:w-5 text-gray-400 flex-shrink-0" />
                    : <ChevronDown className="h-4 w-4 sm:h-5 sm:w-5 text-gray-400 flex-shrink-0" />
                }
            </button>

            {isOpen && (
                <div className="divide-y divide-gray-100">
                    {clients.map((business) => {
                        const subInfo = business.subscriptionInfo;
                        const diasVencido = subInfo?.isOverdue && business._dueDate
                            ? Math.floor((new Date().setHours(0,0,0,0) - business._dueDate) / (1000*60*60*24))
                            : null;

                        return (
                            <div key={business.id} className="px-4 sm:px-6 py-3 sm:py-4 hover:bg-gray-50 transition-colors">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center flex-wrap gap-2 mb-1">
                                            <h4 className="font-semibold text-gray-900 text-sm sm:text-base">
                                                {business.name}
                                            </h4>
                                            {diasVencido !== null && diasVencido > 0 && (
                                                <span className="px-1.5 py-0.5 bg-red-100 text-red-700 text-[10px] font-bold rounded-full">
                                                    Venció hace {diasVencido}d
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-xs text-gray-500">
                                            <span className="truncate">{business.owner?.email}</span>
                                            {business.phone && <span>📞 {business.phone}</span>}
                                            {business.instagram && (
                                                <a
                                                    href={business.instagram.startsWith('http') ? business.instagram : `https://instagram.com/${business.instagram.replace(/^@/, '')}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-pink-600 hover:underline truncate"
                                                >
                                                    {business.instagram.startsWith('@') ? business.instagram : `@${business.instagram}`}
                                                </a>
                                            )}
                                            {subInfo?.nextPaymentDue && (
                                                <span className="flex items-center gap-1">
                                                    <Calendar className="h-3 w-3" />
                                                    {new Date(subInfo.nextPaymentDue).toLocaleDateString('es-AR')}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 flex-shrink-0">
                                        <a
                                            href={`https://wa.me/?text=Hola%20${encodeURIComponent(business.name)}!%20Te%20recordamos%20que%20tu%20pago%20de%20${encodeURIComponent(formatCurrency(SUBSCRIPTION_PRICE))}%20está%20próximo%20a%20vencer.`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex-1 sm:flex-none px-3 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center justify-center gap-1 text-xs font-medium"
                                        >
                                            <MessageCircle className="h-4 w-4" />
                                            <span>WhatsApp</span>
                                        </a>
                                        <button
                                            onClick={() => onRegisterPayment(business)}
                                            className="flex-1 sm:flex-none px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-1 text-xs font-medium"
                                        >
                                            <CreditCard className="h-4 w-4" />
                                            <span>Cobrar</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================

export default function AdminCobros() {
    const [businessesData, setBusinessesData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [businessForPayment, setBusinessForPayment] = useState(null);
    const [toast, setToast] = useState(null);

    useEffect(() => { loadData(); }, []);

    const loadData = async () => {
        try {
            setLoading(true);

            const userBusinessSnapshot = await getDocs(collection(db, 'user_businesses'));
            const userBusinessRelations = userBusinessSnapshot.docs.map(d => ({ id: d.id, ...d.data() }));

            const usersSnapshot = await getDocs(collection(db, 'users'));
            const allUsers = {};
            usersSnapshot.docs.forEach(d => { allUsers[d.id] = { id: d.id, ...d.data() }; });

            const businessesSnapshot = await getDocs(
                query(collection(db, 'businesses'), orderBy('createdAt', 'desc'))
            );

            const businessesWithStats = businessesSnapshot.docs.map(businessDoc => {
                const businessData = { id: businessDoc.id, ...businessDoc.data() };
                const relation = userBusinessRelations.find(rel => rel.businessId === businessDoc.id && rel.role === 'owner');
                if (relation && allUsers[relation.userId]) {
                    const owner = allUsers[relation.userId];
                    businessData.owner = {
                        email: owner.email,
                        name: owner.displayName || owner.name || owner.email?.split('@')[0]
                    };
                }
                businessData.subscriptionInfo = calculateSubscriptionStatus(businessData);
                return businessData;
            });

            setBusinessesData(businessesWithStats);
        } catch (error) {
            console.error('Error cargando datos:', error);
            setToast({ message: 'Error al cargar datos', type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const handleRegisterPayment = (business) => {
        setBusinessForPayment(business);
        setShowPaymentModal(true);
    };

    const handlePaymentRegistered = () => {
        setShowPaymentModal(false);
        setBusinessForPayment(null);
        loadData();
        setToast({ message: 'Pago registrado correctamente', type: 'success' });
    };

    // Agrupar clientes por proximidad de vencimiento
    const now = new Date(); now.setHours(0,0,0,0);
    const in3 = new Date(now); in3.setDate(in3.getDate() + 3);
    const in7 = new Date(now); in7.setDate(in7.getDate() + 7);
    const in30 = new Date(now); in30.setDate(in30.getDate() + 30);

    const groupedClients = { overdue: [], today: [], next3: [], next7: [], next30: [] };

    businessesData.forEach(business => {
        const subInfo = business.subscriptionInfo;
        // Excluir especiales, pausados y sin fecha
        if (!subInfo || subInfo.status === 'especial' || subInfo.status === 'paused') return;
        if (!subInfo.nextPaymentDue) return;

        const dueDate = new Date(subInfo.nextPaymentDue);
        dueDate.setHours(0,0,0,0);

        if (subInfo.isOverdue) {
            groupedClients.overdue.push({ ...business, _dueDate: dueDate });
        } else if (dueDate.getTime() === now.getTime()) {
            groupedClients.today.push({ ...business, _dueDate: dueDate });
        } else if (dueDate > now && dueDate <= in3) {
            groupedClients.next3.push({ ...business, _dueDate: dueDate });
        } else if (dueDate > in3 && dueDate <= in7) {
            groupedClients.next7.push({ ...business, _dueDate: dueDate });
        } else if (dueDate > in7 && dueDate <= in30) {
            groupedClients.next30.push({ ...business, _dueDate: dueDate });
        }
    });

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 sm:h-16 sm:w-16 border-4 border-green-500 border-t-transparent mx-auto mb-4" />
                    <p className="text-gray-600 font-semibold text-base sm:text-lg">Cargando Calendario de Cobros...</p>
                </div>
            </div>
        );
    }

    const totalOverdue = groupedClients.overdue.length;
    const totalToday = groupedClients.today.length;
    const totalNext30 = groupedClients.next3.length + groupedClients.next7.length + groupedClients.next30.length;

    return (
        <div className="min-h-screen bg-gray-50">
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

            {/* Header */}
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 shadow-lg">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
                        <div className="flex items-center space-x-2 sm:space-x-4">
                            <Link to="/admin" className="bg-white/20 hover:bg-white/30 p-1.5 sm:p-2 rounded-lg transition-colors">
                                <ArrowLeft className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                            </Link>
                            <div className="bg-white/20 p-2 sm:p-3 rounded-xl">
                                <Calendar className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-3xl font-bold text-white">Calendario de Cobros</h1>
                                <p className="text-green-100 text-xs sm:text-base">Gestiona vencimientos y recordatorios</p>
                            </div>
                        </div>
                        <button
                            onClick={loadData}
                            className="flex items-center justify-center gap-2 bg-white/20 hover:bg-white/30 text-white px-3 sm:px-4 py-2 rounded-lg transition-colors text-sm sm:text-base"
                        >
                            <RefreshCw className="h-4 w-4 sm:h-5 sm:w-5" />
                            <span>Actualizar</span>
                        </button>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3 sm:gap-6 mb-4 sm:mb-8">
                    <div className="bg-white rounded-xl shadow-sm border-2 border-red-200 p-3 sm:p-6">
                        <div className="flex items-center justify-between mb-1 sm:mb-2">
                            <AlertTriangle className="h-4 w-4 sm:h-6 sm:w-6 text-red-600" />
                            <span className="text-xl sm:text-3xl font-bold text-red-600">{totalOverdue}</span>
                        </div>
                        <h3 className="text-gray-600 font-medium text-xs sm:text-base">Vencidos</h3>
                        <p className="text-[10px] sm:text-sm text-gray-400 mt-0.5">{formatCurrency(totalOverdue * SUBSCRIPTION_PRICE)}</p>
                    </div>
                    <div className="bg-white rounded-xl shadow-sm border-2 border-orange-200 p-3 sm:p-6">
                        <div className="flex items-center justify-between mb-1 sm:mb-2">
                            <AlertTriangle className="h-4 w-4 sm:h-6 sm:w-6 text-orange-600" />
                            <span className="text-xl sm:text-3xl font-bold text-orange-600">{totalToday}</span>
                        </div>
                        <h3 className="text-gray-600 font-medium text-xs sm:text-base">Vencen HOY</h3>
                        <p className="text-[10px] sm:text-sm text-gray-400 mt-0.5">{formatCurrency(totalToday * SUBSCRIPTION_PRICE)}</p>
                    </div>
                    <div className="bg-white rounded-xl shadow-sm border-2 border-blue-200 p-3 sm:p-6">
                        <div className="flex items-center justify-between mb-1 sm:mb-2">
                            <Calendar className="h-4 w-4 sm:h-6 sm:w-6 text-blue-600" />
                            <span className="text-xl sm:text-3xl font-bold text-blue-600">{totalNext30}</span>
                        </div>
                        <h3 className="text-gray-600 font-medium text-xs sm:text-base">Próximos 30d</h3>
                        <p className="text-[10px] sm:text-sm text-gray-400 mt-0.5">{formatCurrency(totalNext30 * SUBSCRIPTION_PRICE)}</p>
                    </div>
                </div>

                {/* Grupos */}
                <div className="space-y-3 sm:space-y-4">
                    <PaymentGroup title="🔴 VENCIDOS" clients={groupedClients.overdue} color="red" icon={AlertTriangle} onRegisterPayment={handleRegisterPayment} defaultOpen={true} />
                    <PaymentGroup title="🟠 VENCEN HOY" clients={groupedClients.today} color="orange" icon={AlertTriangle} onRegisterPayment={handleRegisterPayment} defaultOpen={true} />
                    <PaymentGroup title="🟡 PRÓXIMOS 3 DÍAS" clients={groupedClients.next3} color="yellow" icon={Clock} onRegisterPayment={handleRegisterPayment} defaultOpen={false} />
                    <PaymentGroup title="🔵 PRÓXIMOS 7 DÍAS" clients={groupedClients.next7} color="blue" icon={Calendar} onRegisterPayment={handleRegisterPayment} defaultOpen={false} />
                    <PaymentGroup title="🟢 PRÓXIMOS 30 DÍAS" clients={groupedClients.next30} color="green" icon={Calendar} onRegisterPayment={handleRegisterPayment} defaultOpen={false} />
                </div>

                {Object.values(groupedClients).every(g => g.length === 0) && (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 sm:p-12 text-center">
                        <Calendar className="h-12 w-12 sm:h-16 sm:w-16 text-gray-300 mx-auto mb-3 sm:mb-4" />
                        <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-1 sm:mb-2">
                            No hay cobros pendientes
                        </h3>
                        <p className="text-gray-500 text-sm sm:text-base">
                            ¡Todos los pagos están al día!
                        </p>
                    </div>
                )}
            </div>

            {showPaymentModal && businessForPayment && (
                <RegisterPaymentModal
                    business={businessForPayment}
                    onClose={() => { setShowPaymentModal(false); setBusinessForPayment(null); }}
                    onPaymentRegistered={handlePaymentRegistered}
                />
            )}
        </div>
    );
}