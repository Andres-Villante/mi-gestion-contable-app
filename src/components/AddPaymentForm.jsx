// AddPaymentForm.jsx — Formulario de registro de pagos
// La fecha de próximo vencimiento se calcula sola con calculateNextPaymentDate,
// anclada al vencimiento QUE YA TENÍA (currentDueDate) y no a la fecha del
// pago — así un pago atrasado no le regala al cliente los días de atraso
// más un mes nuevo. Si no hay vencimiento previo (cliente sin historial),
// se usa la fecha del pago como base.

import React, { useState, useMemo } from 'react';
import PagosCalendar from './PagosCalendar';
import { Calendar, DollarSign, ArrowRight, CheckCircle, X } from 'lucide-react';
import { doc, updateDoc, arrayUnion, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { SUBSCRIPTION_PRICE, formatCurrency, calculateNextPaymentDate } from '../utils/subscriptionHelpers';

export default function AddPaymentForm({ businessId, onUpdate, minDate, paymentHistory, currentDueDate }) {
    const today = new Date().toISOString().slice(0, 10);

    const [date, setDate] = useState(null);
    const [amount, setAmount] = useState(SUBSCRIPTION_PRICE);
    const [showCalendar, setShowCalendar] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const anchorDate = currentDueDate ? new Date(currentDueDate) : null;

    const nextDuePreview = useMemo(() => (
        date ? calculateNextPaymentDate(anchorDate || new Date(date + 'T12:00:00')) : null
    ), [date, anchorDate]);

    const handleAddPayment = async (e) => {
        e.preventDefault();
        if (!date) { setError('Seleccioná una fecha de pago'); return; }
        if (!amount || amount <= 0) { setError('El monto debe ser mayor a 0'); return; }

        setLoading(true);
        setError('');

        try {
            const paymentDate = new Date(date);
            paymentDate.setHours(12, 0, 0, 0);

            const nextDueDate = calculateNextPaymentDate(anchorDate || paymentDate);

            const payment = {
                id: `payment_${Date.now()}`,
                amount: Number(amount),
                date: Timestamp.fromDate(paymentDate),
                status: 'confirmed',
                registeredAt: Timestamp.fromDate(new Date()),
            };

            const updates = {
                'subscription.paymentHistory': arrayUnion(payment),
                'subscription.lastPaymentDate': Timestamp.fromDate(paymentDate),
                'subscription.nextPaymentDue': Timestamp.fromDate(nextDueDate),
                'subscription.status': 'active',
            };

            await updateDoc(doc(db, 'businesses', businessId), updates);

            // Llamar onUpdate inmediatamente, el feedback visual es independiente
            if (onUpdate) onUpdate();
            setSuccess(true);
            setDate(null);
            setAmount(SUBSCRIPTION_PRICE);
            setTimeout(() => setSuccess(false), 1500);

        } catch (err) {
            console.error('Error registrando pago:', err);
            setError('Error al registrar el pago. Intentá de nuevo.');
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="w-full flex flex-col items-center gap-2 py-4">
                <CheckCircle className="h-10 w-10 text-green-500" />
                <p className="text-green-700 font-semibold text-sm">Pago registrado correctamente</p>
            </div>
        );
    }

    return (
        <form onSubmit={handleAddPayment} noValidate className="w-full flex flex-col gap-4">
            {/* Fila: fecha + monto */}
            <div className="flex flex-col sm:flex-row gap-3">

                {/* Selector de fecha */}
                <div className="flex-1">
                    <label className="block text-xs font-medium text-gray-600 mb-1.5">
                        Fecha del pago
                    </label>
                    <button
                        type="button"
                        onClick={() => setShowCalendar(true)}
                        className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg border font-medium text-sm transition-colors ${date
                            ? 'bg-blue-50 border-blue-300 text-blue-700'
                            : 'bg-gray-50 border-gray-300 text-gray-500 hover:bg-gray-100'
                            }`}
                    >
                        <Calendar className="h-4 w-4 flex-shrink-0" />
                        <span>
                            {date
                                ? new Date(date + 'T12:00:00').toLocaleDateString('es-AR', {
                                    day: '2-digit', month: 'long', year: 'numeric'
                                })
                                : 'Seleccionar fecha'
                            }
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setDate(today)}
                        className="mt-2 w-full bg-green-100 hover:bg-green-200 text-green-700 font-medium py-2 rounded-lg text-xs transition-colors"
                    >
                        Pago hoy
                    </button>
                </div>

                {/* Monto editable */}
                <div className="flex-1">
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
                            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                            className="w-full pl-8 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>
                </div>
            </div>

            {/* Vista previa del próximo vencimiento */}
            {date && nextDuePreview && (
                <div className={`flex flex-col gap-1 px-3 py-2.5 rounded-lg border text-sm font-medium ${nextDuePreview < new Date()
                    ? 'bg-amber-50 border-amber-200 text-amber-700'
                    : 'bg-green-50 border-green-200 text-green-700'
                    }`}>
                    <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 flex-shrink-0" />
                        <span>
                            Próximo vencimiento: {nextDuePreview.toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' })}
                        </span>
                    </div>
                    <p className="text-xs font-normal opacity-80 pl-6">
                        {anchorDate
                            ? 'Se calcula desde el vencimiento anterior (no desde la fecha de pago), para no regalar los días de atraso.'
                            : 'Este cliente no tenía un vencimiento previo, así que se calcula desde la fecha del pago.'}
                        {nextDuePreview < new Date() && ' Todavía queda con días vencidos: puede que debas registrar otro pago para ponerlo al día.'}
                    </p>
                </div>
            )}

            {error && (
                <p className="text-red-500 text-xs flex items-center gap-1">
                    <X className="h-3 w-3" /> {error}
                </p>
            )}

            {/* Botón confirmar */}
            <button
                type="submit"
                disabled={loading || !date || !amount || amount <= 0}
                className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all flex items-center justify-center gap-2 ${!date || loading
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
                    }`}
            >
                {loading && <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />}
                {loading ? 'Guardando...' : `Confirmar pago ${amount ? formatCurrency(amount) : ''}`}
            </button>

            {/* Modal del calendario — fecha del pago */}
            {showCalendar && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[100] p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full relative pt-8">
                        <button
                            type="button"
                            onClick={() => setShowCalendar(false)}
                            className="absolute top-3 right-3 text-gray-400 hover:text-gray-700 p-1.5 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors"
                        >
                            <X className="h-4 w-4" />
                        </button>
                        <div className="px-4 pb-4">
                            <p className="text-sm font-semibold text-gray-700 mb-2 text-center">
                                ¿Cuándo se realizó el pago?
                            </p>
                            <PagosCalendar
                                paymentHistory={paymentHistory}
                                minDate={minDate}
                                maxDate={today}
                                onSelectDate={(selectedDate) => {
                                    setDate(selectedDate);
                                    setShowCalendar(false);
                                }}
                            />
                        </div>
                    </div>
                </div>
            )}

        </form>
    );
}