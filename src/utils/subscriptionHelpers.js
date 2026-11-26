// subscriptionHelpers.js - Funciones auxiliares para el sistema de suscripciones

/**
 * Precio mensual de la suscripción en pesos argentinos
 */
export const SUBSCRIPTION_PRICE = 10000;

/**
 * Días del período de prueba gratuito
 */
export const TRIAL_DAYS = 30;

/**
 * Días de período de gracia antes de suspender
 */
export const GRACE_PERIOD_DAYS = 7;

/**
 * Etapa de validación: todavía no se cobra. Mientras esté en false, el panel
 * admin muestra a todos como "Activo" (nadie "Vencido", "En prueba" ni con
 * "Pago pendiente"), salvo los pausados y los especiales. Cuando se empiece a
 * cobrar, pasarlo a true y vuelve el cálculo por fechas.
 */
export const COBROS_ACTIVOS = false;

/**
 * Con COBROS_ACTIVOS en false, convierte cualquier estado de cobro en "Activo".
 * @param {Object} estado - Resultado del cálculo por fechas
 * @returns {Object}
 */
export const sinCobros = (estado) => {
    if (COBROS_ACTIVOS || estado.status === 'paused' || estado.status === 'especial') return estado;
    return {
        ...estado,
        status: 'active',
        daysRemaining: null,
        isOverdue: false,
        overdueDays: 0,
        displayStatus: 'Activo',
        color: 'green',
        canAccess: true,
        showBanner: false
    };
};

/**
 * Convierte cualquier valor de fecha a unP Date limpio (sin horas)
 * Maneja Timestamps de Firestore, Date nativos, y strings
 * @param {*} value
 * @returns {Date|null}
 */
const toCleanDate = (value) => {
    if (!value) return null;
    const date = value?.toDate ? value.toDate() : new Date(value);
    if (isNaN(date.getTime())) return null;
    const clean = new Date(date);
    clean.setHours(0, 0, 0, 0);
    return clean;
};

/**
 * Formatea un monto en pesos argentinos
 * @param {number} amount - Monto a formatear
 * @returns {string} - Monto formateado (ej: "$10.000")
 */
export const formatCurrency = (amount) => {
    return new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: 'ARS',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
};

/**
 * Calcula los días entre dos fechas.
 * Positivo = queda tiempo, negativo = ya venció.
 * Usa fechas limpias (sin horas) para evitar bugs de "vencido hoy".
 * @param {Date} date1
 * @param {Date} date2
 * @returns {number}
 */
export const daysBetween = (date1, date2) => {
    const d1 = new Date(date1); d1.setHours(0, 0, 0, 0);
    const d2 = new Date(date2); d2.setHours(0, 0, 0, 0);
    return Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
};

/**
 * Calcula el estado completo de una suscripción.
 *
 * FIXES aplicados:
 * 1. nextPaymentDue ahora se reconstruye desde el historial de pagos si no existe,
 *    evitando que clientes con pagos manuales queden con nextPaymentDue null.
 * 2. daysBetween ahora usa Math.round con fechas limpias (sin horas),
 *    evitando que un cliente que pagó hoy aparezca como vencido.
 * 3. payment_pending y overdue unificados en 'overdue' para que los filtros
 *    de AdminClientes y AdminCobros sean consistentes.
 * 4. Pausado se chequea antes del resto para que tenga precedencia correcta.
 * 5. Clientes sin trialStartDate pero con pagos registrados ya no caen al
 *    default "activo sin fecha" — se reconstruye su nextPaymentDue.
 *
 * @param {Object} business - Objeto del negocio con datos de suscripción
 * @returns {Object} - Estado detallado de la suscripción
 */
export const calculateSubscriptionStatus = (business) => sinCobros(calcularEstadoPorFechas(business));

// El cálculo por fechas (prueba, vencimientos, pagos), para cuando se cobre
const calcularEstadoPorFechas = (business) => {
    const now = new Date();
    const subscription = business.subscription || {};

    // ── Cliente especial — siempre tiene acceso, nunca vence ──────────────────
    if (business.especial) {
        return {
            status: 'especial',
            daysRemaining: null,
            isOverdue: false,
            overdueDays: 0,
            nextPaymentDue: null,
            displayStatus: 'Especial',
            color: 'blue',
            canAccess: true,
            showBanner: false
        };
    }

    // ── Pausado manualmente — tiene precedencia sobre cualquier fecha ─────────
    if (subscription.status === 'paused' || business.status === 'paused') {
        return {
            status: 'paused',
            daysRemaining: null,
            isOverdue: false,
            overdueDays: 0,
            nextPaymentDue: null,
            displayStatus: 'Pausado',
            color: 'gray',
            canAccess: false,
            showBanner: true
        };
    }

    // ── Calcular nextPaymentDue de forma robusta ───────────────────────────────
    // Prioridad:
    //   1) nextPaymentDue explícito en Firestore
    //   2) Último pago del historial + 30 días
    //   3) trialEndDate
    //   4) createdAt + 30 días
    let nextPaymentDue = toCleanDate(subscription.nextPaymentDue);

    if (!nextPaymentDue) {
        const history = subscription.paymentHistory || [];
        if (history.length > 0) {
            const lastPayment = [...history].sort((a, b) => {
                const dA = toCleanDate(a.date)?.getTime() || 0;
                const dB = toCleanDate(b.date)?.getTime() || 0;
                return dB - dA;
            })[0];
            const lastDate = toCleanDate(lastPayment.date);
            if (lastDate) {
                nextPaymentDue = new Date(lastDate);
                nextPaymentDue.setDate(nextPaymentDue.getDate() + 30);
            }
        }
    }

    if (!nextPaymentDue) {
        nextPaymentDue = toCleanDate(subscription.trialEndDate);
    }

    if (!nextPaymentDue && business.createdAt) {
        const created = toCleanDate(business.createdAt);
        if (created) {
            nextPaymentDue = new Date(created);
            nextPaymentDue.setDate(nextPaymentDue.getDate() + 30);
        }
    }

    // Sin ninguna fecha disponible — cliente legacy sin datos suficientes
    if (!nextPaymentDue) {
        return {
            status: 'active',
            daysRemaining: null,
            isOverdue: false,
            overdueDays: 0,
            nextPaymentDue: null,
            displayStatus: 'Activo',
            color: 'green',
            canAccess: true,
            showBanner: false
        };
    }

    const daysUntil = daysBetween(now, nextPaymentDue);
    const hasPaidBefore = (subscription.paymentHistory || []).length > 0;
    const isInTrial = subscription.status === 'trial' || (!hasPaidBefore && subscription.status !== 'active');

    // ── En trial con tiempo restante ──────────────────────────────────────────
    if (isInTrial && daysUntil > 0) {
        return {
            status: 'trial',
            daysRemaining: daysUntil,
            isOverdue: false,
            overdueDays: 0,
            nextPaymentDue,
            displayStatus: `Prueba (${daysUntil}d)`,
            color: daysUntil <= 3 ? 'yellow' : 'blue',
            canAccess: true,
            showBanner: daysUntil <= 7
        };
    }

    // ── Activo con tiempo restante ────────────────────────────────────────────
    if (daysUntil > 0) {
        return {
            status: 'active',
            daysRemaining: daysUntil,
            isOverdue: false,
            overdueDays: 0,
            nextPaymentDue,
            displayStatus: 'Activo',
            color: daysUntil <= 7 ? 'yellow' : 'green',
            canAccess: true,
            showBanner: daysUntil <= 7
        };
    }

    // ── Vencido — unifica payment_pending y overdue en un solo estado ─────────
    // Esto es intencional: AdminClientes y AdminCobros solo filtran por 'overdue',
    // así que tener dos estados distintos hacía que algunos clientes "desaparecieran".
    const overdueDays = Math.abs(daysUntil);
    return {
        status: 'overdue',
        daysRemaining: 0,
        isOverdue: true,
        overdueDays,
        nextPaymentDue,
        displayStatus: isInTrial
            ? `Pago pendiente (${overdueDays}d)`
            : `Vencido (${overdueDays}d)`,
        color: 'red',
        canAccess: overdueDays <= GRACE_PERIOD_DAYS,
        showBanner: true
    };
};

/**
 * Verifica si un cliente puede acceder al sistema
 * @param {Object} business - Objeto del negocio
 * @returns {boolean} - true si puede acceder
 */
export const canAccessSystem = (business) => {
    const status = calculateSubscriptionStatus(business);
    return status.canAccess;
};

/**
 * Genera los datos iniciales de suscripción para un nuevo cliente
 * @returns {Object} - Objeto de suscripción inicial
 */
export const createInitialSubscription = () => {
    const now = new Date();
    const trialEnd = new Date(now);
    trialEnd.setDate(trialEnd.getDate() + TRIAL_DAYS);

    return {
        status: 'trial',
        price: SUBSCRIPTION_PRICE,
        currency: 'ARS',
        trialStartDate: now,
        trialEndDate: trialEnd,
        nextPaymentDue: trialEnd,
        lastPaymentDate: null,
        paymentHistory: [],
        alertsSent: {
            trial7days: false,
            trial3days: false,
            trial1day: false,
            paymentDue: false,
            overdue3days: false,
            overdue7days: false
        },
        billingCycle: 'monthly',
        autoRenew: true,
        gracePeriodDays: GRACE_PERIOD_DAYS
    };
};

/**
 * Calcula la próxima fecha de pago después de un pago confirmado
 * @param {Date} currentDate - Fecha actual o del último pago
 * @returns {Date} - Fecha del próximo pago (30 días después)
 */
export const calculateNextPaymentDate = (currentDate = new Date()) => {
    const nextDate = new Date(currentDate);
    nextDate.setDate(nextDate.getDate() + 30);
    return nextDate;
};

/**
 * Crea un objeto de pago para el historial
 * @param {Object} paymentData - Datos del pago
 * @returns {Object} - Objeto de pago formateado
 */
export const createPaymentRecord = (paymentData) => {
    const now = new Date();
    const nextMonth = calculateNextPaymentDate(now);

    return {
        id: `payment_${Date.now()}`,
        date: now,
        amount: paymentData.amount || SUBSCRIPTION_PRICE,
        period: now.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }),
        periodStart: now,
        periodEnd: nextMonth,
        method: paymentData.method || 'Transferencia',
        receipt: paymentData.receipt || null,
        status: 'confirmed',
        markedBy: paymentData.markedBy || 'admin',
        markedAt: now,
        notes: paymentData.notes || ''
    };
};

/**
 * Obtiene un mensaje descriptivo del estado de suscripción
 * @param {Object} subscriptionStatus - Estado calculado de la suscripción
 * @returns {string} - Mensaje descriptivo
 */
export const getSubscriptionMessage = (subscriptionStatus) => {
    const { status, daysRemaining, overdueDays } = subscriptionStatus;

    switch (status) {
        case 'trial':
            if (daysRemaining > 7) {
                return `Tienes ${daysRemaining} días de prueba gratis restantes`;
            } else if (daysRemaining > 0) {
                return `¡Atención! Tu prueba gratis termina en ${daysRemaining} día${daysRemaining === 1 ? '' : 's'}`;
            }
            return 'Tu período de prueba ha finalizado';

        case 'active':
            if (daysRemaining > 7) {
                return 'Tu suscripción está activa';
            }
            return `Tu próximo pago vence en ${daysRemaining} día${daysRemaining === 1 ? '' : 's'}`;

        // payment_pending ya no existe como estado, pero lo mantenemos
        // en el switch por compatibilidad con datos viejos en Firestore
        case 'payment_pending':
            return 'Tienes un pago pendiente. Contacta con soporte para regularizar';

        case 'overdue':
            return `Tu pago está vencido hace ${overdueDays} día${overdueDays === 1 ? '' : 's'}. Renueva urgente para evitar la suspensión`;

        case 'paused':
            return 'Tu cuenta está suspendida. Contacta con soporte para reactivarla';

        default:
            return 'Estado de suscripción desconocido';
    }
};

/**
 * Determina qué alertas deben enviarse según el estado
 * @param {Object} subscriptionStatus - Estado de la suscripción
 * @param {Object} alertsSent - Alertas ya enviadas
 * @returns {Array} - Lista de alertas que deben enviarse
 */
export const getAlertsToSend = (subscriptionStatus, alertsSent = {}) => {
    const alerts = [];
    const { status, daysRemaining, overdueDays } = subscriptionStatus;

    if (status === 'trial') {
        if (daysRemaining === 7 && !alertsSent.trial7days) {
            alerts.push({ type: 'trial7days', message: 'Quedan 7 días de prueba' });
        }
        if (daysRemaining === 3 && !alertsSent.trial3days) {
            alerts.push({ type: 'trial3days', message: 'Quedan 3 días de prueba' });
        }
        if (daysRemaining === 1 && !alertsSent.trial1day) {
            alerts.push({ type: 'trial1day', message: 'Último día de prueba' });
        }
    }

    if (status === 'active') {
        if (daysRemaining === 7 && !alertsSent.paymentDue) {
            alerts.push({ type: 'paymentDue', message: 'Próximo pago en 7 días' });
        }
    }

    if (status === 'overdue') {
        if (overdueDays === 3 && !alertsSent.overdue3days) {
            alerts.push({ type: 'overdue3days', message: 'Pago vencido hace 3 días' });
        }
        if (overdueDays === 7 && !alertsSent.overdue7days) {
            alerts.push({ type: 'overdue7days', message: 'Pago vencido hace 7 días - Suspensión inminente' });
        }
    }

    return alerts;
};

/**
 * Calcula estadísticas generales de suscripciones.
 * Nota: payment_pending se cuenta dentro de overdue (estados unificados).
 * @param {Array} businesses - Array de negocios
 * @returns {Object} - Estadísticas calculadas
 */
export const calculateSubscriptionStats = (businesses) => {
    const stats = {
        total: businesses.length,
        trial: 0,
        active: 0,
        overdue: 0,
        paused: 0,
        dueSoon: 0,
        mrr: 0,
        churnRate: 0
    };

    businesses.forEach(business => {
        const status = calculateSubscriptionStatus(business);

        if (status.status === 'trial') stats.trial++;
        else if (status.status === 'active') stats.active++;
        else if (status.status === 'overdue' || status.status === 'payment_pending') stats.overdue++;
        else if (status.status === 'paused') stats.paused++;

        if (status.status === 'active' && status.daysRemaining <= 7) {
            stats.dueSoon++;
        }

        if (status.status === 'active') {
            stats.mrr += SUBSCRIPTION_PRICE;
        }
    });

    if (stats.total > 0) {
        stats.churnRate = ((stats.paused / stats.total) * 100).toFixed(1);
    }

    return stats;
};

/**
 * Valida si una fecha de pago es válida
 * @param {Date} paymentDate - Fecha del pago
 * @returns {boolean} - true si es válida
 */
export const isValidPaymentDate = (paymentDate) => {
    if (!paymentDate) return false;
    const now = new Date();
    const diff = daysBetween(paymentDate, now);
    // Permitir pagos de hasta 90 días en el pasado y 30 días en el futuro
    return diff >= -90 && diff <= 30;
};

/**
 * Genera un mensaje de WhatsApp pre-formateado para renovación
 * @param {Object} business - Objeto del negocio
 * @param {Object} subscriptionStatus - Estado de la suscripción
 * @returns {string} - URL de WhatsApp con mensaje
 */
export const generateWhatsAppRenewalLink = (business, subscriptionStatus) => {
    const phoneNumber = '5491161237788';
    let message = `Hola! Soy ${business.name}. `;

    if (subscriptionStatus.status === 'trial') {
        message += `Mi período de prueba termina pronto y quiero activar mi suscripción.`;
    } else if (subscriptionStatus.status === 'overdue') {
        message += `Quiero renovar mi suscripción que está vencida.`;
    } else {
        message += `Necesito información sobre mi suscripción.`;
    }

    const encodedMessage = encodeURIComponent(message);
    return `https://wa.me/${phoneNumber}?text=${encodedMessage}`;
};

/**
 * Formatea una fecha en formato argentino
 * @param {Date} date - Fecha a formatear
 * @returns {string} - Fecha formateada
 */
export const formatDate = (date) => {
    if (!date) return 'N/A';
    return date.toLocaleDateString('es-AR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
};

/**
 * Formatea una fecha con hora en formato argentino
 * @param {Date} date - Fecha a formatear
 * @returns {string} - Fecha y hora formateada
 */
export const formatDateTime = (date) => {
    if (!date) return 'N/A';
    return date.toLocaleString('es-AR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};