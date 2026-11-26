// AdminPanel.jsx - DASHBOARD LIMPIO CON CREAR CLIENTES - 100% RESPONSIVE

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collection, getDocs, query, orderBy, doc, setDoc } from 'firebase/firestore';
import { signOut, createUserWithEmailAndPassword } from 'firebase/auth';
import { db, auth } from '../../firebase';
import { BUSINESS_TYPES, getBusinessTypeOptions, calculateBusinessTypeStats } from '../../utils/businessTypes';
import { sinCobros } from '../../utils/subscriptionHelpers';
import {
    Users, Building2, TrendingUp, LogOut, AlertTriangle,
    Calendar, DollarSign, UserCheck, Activity, ChevronRight,
    Plus, X, Check, Info, Eye, EyeOff, KeyRound, BarChart3, Target
} from 'lucide-react';

const formatCurrency = (amount) => {
    return new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: 'ARS',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
};

// En la etapa de validación no se cobra: nadie aparece vencido ni en prueba
// (ver COBROS_ACTIVOS en utils/subscriptionHelpers.js)
const calculateSubscriptionStatus = (business) => sinCobros(calcularEstadoPorFechas(business));

const calcularEstadoPorFechas = (business) => {
    const now = new Date();
    const subscription = business.subscription || {};

    // Si es cliente especial, retornar especial
    if (business.especial) {
        return {
            status: 'especial',
            daysRemaining: null,
            isOverdue: false,
            overdueDays: 0,
            nextPaymentDue: null
        };
    }

    if (!subscription.trialStartDate) {
        return {
            status: 'active',
            daysRemaining: null,
            isOverdue: false,
            overdueDays: 0,
            nextPaymentDue: null
        };
    }

    const trialEnd = subscription.trialEndDate?.toDate ? subscription.trialEndDate.toDate() : null;
    const nextPayment = subscription.nextPaymentDue?.toDate ? subscription.nextPaymentDue.toDate() : null;

    if (subscription.status === 'trial' && trialEnd) {
        const daysRemaining = Math.ceil((trialEnd - now) / (1000 * 60 * 60 * 24));
        return {
            status: 'trial',
            daysRemaining,
            isOverdue: false,
            overdueDays: 0,
            nextPaymentDue: trialEnd
        };
    }

    if (subscription.status === 'active' && nextPayment) {
        const daysUntilPayment = Math.ceil((nextPayment - now) / (1000 * 60 * 60 * 24));

        if (daysUntilPayment > 0) {
            return {
                status: 'active',
                daysRemaining: daysUntilPayment,
                isOverdue: false,
                overdueDays: 0,
                nextPaymentDue: nextPayment
            };
        } else {
            return {
                status: 'overdue',
                daysRemaining: 0,
                isOverdue: true,
                overdueDays: Math.abs(daysUntilPayment),
                nextPaymentDue: nextPayment
            };
        }
    }

    if (subscription.status === 'paused') {
        return {
            status: 'paused',
            daysRemaining: null,
            isOverdue: false,
            overdueDays: 0,
            nextPaymentDue: null
        };
    }

    return {
        status: subscription.status || 'active',
        daysRemaining: null,
        isOverdue: false,
        overdueDays: 0,
        nextPaymentDue: nextPayment
    };
};

// ============================================================================
// TOAST NOTIFICATIONS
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
// MODAL: CREAR NUEVO CLIENTE
// ============================================================================

function CreateClientModal({ onClose, onCreate, creating, initialBusinessType = 'pasteleria' }) {
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        confirmPassword: '',
        name: '',
        businessName: '',
        businessType: initialBusinessType,
        description: '',
        address: '', // Dirección o ciudad
        phone: '',
        instagram: '' // Nuevo campo opcional
    });
    const [showPasswords, setShowPasswords] = useState({
        password: false,
        confirmPassword: false
    });
    const [errors, setErrors] = useState({});
    const [message, setMessage] = useState('');

    // Bloquear scroll del body cuando el modal está abierto
    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = '';
        };
    }, []);

    useEffect(() => {
        setFormData(prev => ({ ...prev, businessType: initialBusinessType }));
    }, [initialBusinessType]);

    const selectedType = BUSINESS_TYPES[formData.businessType] || BUSINESS_TYPES.pasteleria;

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const validateForm = () => {
        const newErrors = {};
        if (!formData.email.trim()) newErrors.email = 'Email requerido';
        else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Email inválido';
        if (!formData.password) newErrors.password = 'Contraseña requerida';
        else if (formData.password.length < 6) newErrors.password = 'Mínimo 6 caracteres';
        if (!formData.confirmPassword) newErrors.confirmPassword = 'Repite la contraseña';
        else if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Las contraseñas no coinciden';
        if (!formData.name.trim()) newErrors.name = 'Nombre requerido';
        if (!formData.businessName.trim()) newErrors.businessName = 'Nombre del negocio requerido';
        if (!formData.businessType) newErrors.businessType = 'Debe seleccionar un tipo de negocio';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const toggleShowPassword = (field) => {
        setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validateForm()) return;
        setMessage('');
        const result = await onCreate(formData);
        if (result.success) {
            setMessage(`✅ ${result.message}`);
            setTimeout(() => onClose(), 2000);
        } else {
            setMessage(`❌ ${result.message}`);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-2 sm:p-4 z-50">
            <div className="bg-white rounded-xl sm:rounded-2xl w-full max-w-2xl max-h-[95vh] sm:max-h-[90vh] overflow-y-auto">
                <div className="bg-gradient-to-r from-green-500 to-emerald-600 px-4 sm:px-6 py-3 sm:py-4 rounded-t-xl sm:rounded-t-2xl sticky top-0 z-10">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2 sm:space-x-3">
                            <div className="bg-white/20 p-1.5 sm:p-2 rounded-lg">
                                <Plus className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                            </div>
                            <div>
                                <h3 className="text-lg sm:text-xl font-bold text-white">Crear Nuevo Cliente</h3>
                                <p className="text-green-100 text-xs sm:text-sm hidden sm:block">Alta rápida para {selectedType.name}</p>
                            </div>
                        </div>
                        <button onClick={onClose} disabled={creating} className="text-white hover:bg-white/20 p-1.5 sm:p-2 rounded-lg">
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-4 sm:p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                        {/* Usuario */}
                        <div className="space-y-3 sm:space-y-4">
                            <h4 className="font-semibold text-gray-900 flex items-center text-sm sm:text-base">
                                <Users className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-blue-600" />
                                Datos del Usuario
                            </h4>
                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                                    Email <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleInputChange}
                                    disabled={creating}
                                    className={`w-full px-3 py-2 text-sm sm:text-base border rounded-lg focus:ring-2 focus:ring-green-500 ${errors.email ? 'border-red-500' : 'border-gray-300'}`}
                                    placeholder="cliente@email.com"
                                />
                                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
                            </div>
                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                                    Contraseña <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <input
                                        type={showPasswords.password ? 'text' : 'password'}
                                        name="password"
                                        value={formData.password}
                                        onChange={handleInputChange}
                                        disabled={creating}
                                        className={`w-full px-3 py-2 pr-12 text-sm sm:text-base border rounded-lg focus:ring-2 focus:ring-green-500 ${errors.password ? 'border-red-500' : 'border-gray-300'}`}
                                        placeholder="Mínimo 6 caracteres"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => toggleShowPassword('password')}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        tabIndex={-1}
                                    >
                                        {showPasswords.password ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                    </button>
                                </div>
                                {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
                            </div>
                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                                    Repetir Contraseña <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <input
                                        type={showPasswords.confirmPassword ? 'text' : 'password'}
                                        name="confirmPassword"
                                        value={formData.confirmPassword}
                                        onChange={handleInputChange}
                                        disabled={creating}
                                        className={`w-full px-3 py-2 pr-12 text-sm sm:text-base border rounded-lg focus:ring-2 focus:ring-green-500 ${errors.confirmPassword ? 'border-red-500' : 'border-gray-300'}`}
                                        placeholder="Repite la contraseña"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => toggleShowPassword('confirmPassword')}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        tabIndex={-1}
                                    >
                                        {showPasswords.confirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                    </button>
                                </div>
                                {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword}</p>}
                            </div>
                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                                    Nombre Completo <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    disabled={creating}
                                    className={`w-full px-3 py-2 text-sm sm:text-base border rounded-lg focus:ring-2 focus:ring-green-500 ${errors.name ? 'border-red-500' : 'border-gray-300'}`}
                                    placeholder="Juan Pérez"
                                />
                                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                            </div>
                        </div>

                        {/* Negocio */}
                        <div className="space-y-3 sm:space-y-4">
                            <h4 className="font-semibold text-gray-900 flex items-center text-sm sm:text-base">
                                <Building2 className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-green-600" />
                                Datos del Negocio
                            </h4>
                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                                    Nombre del Negocio <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="businessName"
                                    value={formData.businessName}
                                    onChange={handleInputChange}
                                    disabled={creating}
                                    className={`w-full px-3 py-2 text-sm sm:text-base border rounded-lg focus:ring-2 focus:ring-green-500 ${errors.businessName ? 'border-red-500' : 'border-gray-300'}`}
                                    placeholder="Pastelería San José"
                                />
                                {errors.businessName && <p className="text-red-500 text-xs mt-1">{errors.businessName}</p>}
                            </div>
                            
                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                                    Teléfono
                                </label>
                                <input
                                    type="tel"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleInputChange}
                                    disabled={creating}
                                    className="w-full px-3 py-2 text-sm sm:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                    placeholder="+54 9 11 1234-5678"
                                />
                            </div>
                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                                    Dirección o Ciudad <span className="text-gray-400">(opcional)</span>
                                </label>
                                <input
                                    type="text"
                                    name="address"
                                    value={formData.address}
                                    onChange={handleInputChange}
                                    disabled={creating}
                                    className="w-full px-3 py-2 text-sm sm:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                    placeholder="Ej: Av. Siempre Viva 123, CABA"
                                />
                            </div>
                            <div>
                                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                                    Instagram <span className="text-gray-400">(opcional, perfil exacto)</span>
                                </label>
                                <input
                                    type="text"
                                    name="instagram"
                                    value={formData.instagram}
                                    onChange={handleInputChange}
                                    disabled={creating}
                                    className="w-full px-3 py-2 text-sm sm:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                                    placeholder="@usuario o enlace completo"
                                />
                            </div>
                        </div>
                    </div>
                    
                    {/* Selector visual de tipo de negocio - Full width */}
                    <div className="mt-4 sm:mt-6">
                        <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2 sm:mb-3">
                            Tipo de Negocio <span className="text-red-500">*</span>
                        </label>
                        <div className="mb-3 rounded-xl border border-green-200 bg-green-50 px-3 py-2.5 text-xs sm:text-sm text-green-800">
                            Se va a crear una cuenta de <span className="font-semibold">{selectedType.name}</span> dentro del mismo sistema SaaS.
                        </div>
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 sm:gap-2">
                            {getBusinessTypeOptions().map((type) => (
                                <button
                                    key={type.value}
                                    type="button"
                                    onClick={() => {
                                        setFormData(prev => ({ ...prev, businessType: type.value }));
                                        if (errors.businessType) {
                                            setErrors(prev => ({ ...prev, businessType: '' }));
                                        }
                                    }}
                                    disabled={creating}
                                    className={`
                                        relative p-2 sm:p-3 rounded-lg border-2 transition-all duration-200 flex flex-col items-center justify-center min-h-[70px] sm:min-h-[90px]
                                        ${formData.businessType === type.value
                                            ? `${type.color} border-transparent text-white shadow-md`
                                            : 'border-gray-200 hover:border-gray-300 hover:shadow-sm bg-white'
                                        }
                                        ${creating ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                                    `}
                                >
                                    {/* Check mark cuando está seleccionado */}
                                    {formData.businessType === type.value && (
                                        <div className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1 bg-green-500 text-white rounded-full p-0.5">
                                            <Check className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                                        </div>
                                    )}
                                    
                                    {/* Icono */}
                                    <div className="text-xl sm:text-2xl mb-1 sm:mb-1.5">
                                        {type.icon}
                                    </div>
                                    
                                    {/* Nombre */}
                                    <div className={`text-[10px] sm:text-xs font-semibold text-center leading-tight ${
                                        formData.businessType === type.value 
                                            ? 'text-white' 
                                            : 'text-gray-900'
                                    }`}>
                                        {type.label}
                                    </div>
                                </button>
                            ))}
                        </div>
                        {errors.businessType && (
                            <p className="mt-2 text-xs sm:text-sm text-red-600">{errors.businessType}</p>
                        )}
                    </div>

                    {message && (
                        <div className={`mt-4 sm:mt-6 p-3 sm:p-4 rounded-lg text-sm ${message.includes('✅') ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
                            {message}
                        </div>
                    )}

                    <div className="mt-4 sm:mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 sm:gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={creating}
                            className="w-full sm:w-auto px-4 py-2.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-sm sm:text-base"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={creating}
                            className="w-full sm:w-auto px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center space-x-2 disabled:opacity-50 text-sm sm:text-base"
                        >
                            {creating && <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />}
                            <span>{creating ? 'Creando...' : 'Crear Cliente'}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ============================================================================
// WIDGET: ESTADÍSTICAS POR TIPO DE NEGOCIO
// ============================================================================

function BusinessTypeStatsWidget({ businesses }) {
    const typeStats = calculateBusinessTypeStats(businesses);
    
    // Ordenar por cantidad (mayor a menor)
    const sortedTypes = Object.entries(typeStats)
        .sort(([, a], [, b]) => b.count - a.count)
        .filter(([, stats]) => stats.count > 0); // Solo mostrar tipos con clientes

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-500 to-indigo-600 px-4 sm:px-6 py-3 sm:py-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 sm:space-x-3">
                        <div className="bg-white/20 p-1.5 sm:p-2 rounded-lg">
                            <TrendingUp className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                        </div>
                        <div>
                            <h3 className="text-base sm:text-xl font-bold text-white">
                                Clientes por Tipo
                            </h3>
                            <p className="text-purple-100 text-xs sm:text-sm hidden sm:block">
                                Distribución de tu cartera
                            </p>
                        </div>
                    </div>
                    <div className="text-right">
                        <div className="text-2xl sm:text-3xl font-bold text-white">
                            {businesses.length}
                        </div>
                        <div className="text-purple-100 text-xs sm:text-sm">
                            Total
                        </div>
                    </div>
                </div>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-6">
                {sortedTypes.length === 0 ? (
                    <div className="text-center py-6 sm:py-8 text-gray-500">
                        <Users className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-2 sm:mb-3 text-gray-400" />
                        <p className="text-sm sm:text-base">No hay clientes registrados aún</p>
                    </div>
                ) : (
                    <div className="space-y-3 sm:space-y-4">
                        {sortedTypes.map(([typeId, stats]) => {
                            const type = BUSINESS_TYPES[typeId];
                            
                            return (
                                <div 
                                    key={typeId}
                                    className="bg-gray-50 rounded-lg p-3 sm:p-4 hover:bg-gray-100 transition-colors"
                                >
                                    <div className="flex items-center justify-between mb-2 sm:mb-3">
                                        {/* Tipo de negocio */}
                                        <div className="flex items-center space-x-2 sm:space-x-3">
                                            <div className={`text-2xl sm:text-3xl p-1.5 sm:p-2 rounded-lg ${type.color}/10`}>
                                                {type.icon}
                                            </div>
                                            <div>
                                                <h4 className="font-semibold text-gray-900 text-sm sm:text-base">
                                                    {type.name}
                                                </h4>
                                                <p className="text-xs sm:text-sm text-gray-600">
                                                    {stats.count} cliente{stats.count !== 1 ? 's' : ''}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Porcentaje */}
                                        <div className="text-right">
                                            <div className={`text-xl sm:text-2xl font-bold bg-gradient-to-r ${type.gradient} bg-clip-text text-transparent`}>
                                                {stats.percentage}%
                                            </div>
                                        </div>
                                    </div>

                                    {/* Barra de progreso */}
                                    <div className="w-full bg-gray-200 rounded-full h-1.5 sm:h-2 mb-2 sm:mb-3">
                                        <div 
                                            className={`${type.color} h-1.5 sm:h-2 rounded-full transition-all duration-500`}
                                            style={{ width: `${stats.percentage}%` }}
                                        />
                                    </div>

                                    {/* Desglose de estados */}
                                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 sm:gap-2 text-center">
                                        <div className="bg-white rounded-lg p-1.5 sm:p-2">
                                            <div className="text-[10px] sm:text-xs text-gray-500 mb-0.5 sm:mb-1">Prueba</div>
                                            <div className="text-sm sm:text-lg font-bold text-purple-600">
                                                {stats.trial}
                                            </div>
                                        </div>
                                        <div className="bg-white rounded-lg p-1.5 sm:p-2">
                                            <div className="text-[10px] sm:text-xs text-gray-500 mb-0.5 sm:mb-1">Activos</div>
                                            <div className="text-sm sm:text-lg font-bold text-green-600">
                                                {stats.active}
                                            </div>
                                        </div>
                                        <div className="bg-white rounded-lg p-1.5 sm:p-2">
                                            <div className="text-[10px] sm:text-xs text-gray-500 mb-0.5 sm:mb-1">Especiales</div>
                                            <div className="text-sm sm:text-lg font-bold text-blue-600">
                                                {stats.especial || 0}
                                            </div>
                                        </div>
                                        <div className="bg-white rounded-lg p-1.5 sm:p-2">
                                            <div className="text-[10px] sm:text-xs text-gray-500 mb-0.5 sm:mb-1">Pausados</div>
                                            <div className="text-sm sm:text-lg font-bold text-gray-600">
                                                {stats.paused}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Insight */}
                {sortedTypes.length > 0 && (
                    <div className="mt-4 sm:mt-6 bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4">
                        <div className="flex items-start space-x-2 sm:space-x-3">
                            <div className="flex-shrink-0">
                                <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                            </div>
                            <div>
                                <h5 className="font-semibold text-blue-900 mb-0.5 sm:mb-1 text-sm sm:text-base">
                                    Tipo dominante
                                </h5>
                                <p className="text-xs sm:text-sm text-blue-700">
                                    {BUSINESS_TYPES[sortedTypes[0][0]].name} representa el {sortedTypes[0][1].percentage}% de tus clientes 
                                    ({sortedTypes[0][1].count} {sortedTypes[0][1].count === 1 ? 'cliente' : 'clientes'})
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================

export default function AdminPanel() {
    const [loading, setLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [createClientType, setCreateClientType] = useState('pasteleria');
    const [creatingClient, setCreatingClient] = useState(false);
    const [toast, setToast] = useState(null);
    const [businessesData, setBusinessesData] = useState([]);
    const [stats, setStats] = useState({
        totalBusinesses: 0,
        activeBusinesses: 0,
        trialBusinesses: 0,
        dueToday: 0,
        dueTomorrow: 0,
        dueThisWeek: 0,
        mrr: 0,
        newThisMonth: 0
    });
    const [recentActivity, setRecentActivity] = useState([]);

    useEffect(() => {
        loadDashboardData();
    }, []);

    const loadDashboardData = async () => {
        try {
            setLoading(true);

            const userBusinessSnapshot = await getDocs(collection(db, 'user_businesses'));
            const userBusinessRelations = userBusinessSnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            const usersSnapshot = await getDocs(collection(db, 'users'));
            const allUsers = {};
            usersSnapshot.docs.forEach(doc => {
                allUsers[doc.id] = { id: doc.id, ...doc.data() };
            });

            const businessesSnapshot = await getDocs(
                query(collection(db, 'businesses'), orderBy('createdAt', 'desc'))
            );

            let activeCount = 0;
            let trialCount = 0;
            let dueTodayCount = 0;
            let dueTomorrowCount = 0;
            let dueThisWeekCount = 0;
            let newThisMonthCount = 0;
            let totalPagado = 0;

            const now = new Date();
            now.setHours(0, 0, 0, 0);
            const tomorrow = new Date(now);
            tomorrow.setDate(tomorrow.getDate() + 1);
            const weekEnd = new Date(now);
            weekEnd.setDate(weekEnd.getDate() + 7);
            const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

            const recentActivities = [];
            const allBusinesses = [];

            for (const businessDoc of businessesSnapshot.docs) {
                const businessData = { id: businessDoc.id, ...businessDoc.data() };

                const relation = userBusinessRelations.find(rel => rel.businessId === businessDoc.id && rel.role === 'owner');
                if (relation && allUsers[relation.userId]) {
                    const owner = allUsers[relation.userId];
                    businessData.owner = {
                        email: owner.email,
                        name: owner.displayName || owner.name || owner.email.split('@')[0]
                    };
                }

                const subscriptionInfo = calculateSubscriptionStatus(businessData);
                businessData.subscriptionInfo = subscriptionInfo;

                if (subscriptionInfo.status === 'trial') trialCount++;
                else if (subscriptionInfo.status === 'active') activeCount++;

                if (subscriptionInfo.nextPaymentDue) {
                    const dueDate = new Date(subscriptionInfo.nextPaymentDue);
                    dueDate.setHours(0, 0, 0, 0);

                    if (dueDate.getTime() === now.getTime()) dueTodayCount++;
                    else if (dueDate.getTime() === tomorrow.getTime()) dueTomorrowCount++;
                    else if (dueDate > tomorrow && dueDate <= weekEnd) dueThisWeekCount++;
                }

                if (businessData.createdAt?.toDate) {
                    const createdDate = businessData.createdAt.toDate();
                    if (createdDate >= monthStart) {
                        newThisMonthCount++;
                        recentActivities.push({
                            type: 'new_client',
                            business: businessData.name,
                            date: createdDate
                        });
                    }
                }

                if (businessData.subscription?.paymentHistory) {
                    businessData.subscription.paymentHistory.forEach(payment => {
                        totalPagado += payment.amount || 0;
                        const paymentDate = payment.date?.toDate ? payment.date.toDate() : null;
                        if (paymentDate && paymentDate >= monthStart) {
                            recentActivities.push({
                                type: 'payment',
                                business: businessData.name,
                                amount: payment.amount,
                                date: paymentDate
                            });
                        }
                    });
                }

                allBusinesses.push(businessData);
            }

            // const mrr = activeCount * 10000;

            recentActivities.sort((a, b) => b.date - a.date);

            setBusinessesData(allBusinesses);
            setStats({
                totalBusinesses: businessesSnapshot.size,
                activeBusinesses: activeCount,
                trialBusinesses: trialCount,
                dueToday: dueTodayCount,
                dueTomorrow: dueTomorrowCount,
                dueThisWeek: dueThisWeekCount,
                totalPagado,
                newThisMonth: newThisMonthCount
            });

            setRecentActivity(recentActivities.slice(0, 10));

        } catch (error) {
            console.error('Error cargando dashboard:', error);
        } finally {
            setLoading(false);
        }
    };

    const createNewClient = async (clientData) => {
        setCreatingClient(true);
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, clientData.email, clientData.password);
            const user = userCredential.user;

            await setDoc(doc(db, "users", user.uid), {
                email: user.email,
                name: clientData.name,
                createdAt: new Date(),
                lastActive: new Date(),
                role: "client"
            });

            const businessId = `${clientData.businessType}_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

            const trialStart = new Date();
            trialStart.setHours(0, 0, 0, 0);

            const trialEnd = new Date(trialStart);
            trialEnd.setDate(trialEnd.getDate() + 30);
            trialEnd.setHours(23, 59, 59, 999);

            const businessTypeConfig = BUSINESS_TYPES[clientData.businessType] || BUSINESS_TYPES.pasteleria;
            const defaultLogoIcon = businessTypeConfig.logoIcon || 'Cake';

            await setDoc(doc(db, "businesses", businessId), {
                id: businessId,
                name: clientData.businessName,
                description: clientData.description || `${clientData.businessName}`,
                address: clientData.address || '',
                phone: clientData.phone || '',
                instagram: clientData.instagram || '',
                email: clientData.email,
                type: clientData.businessType,
                logoType: 'icon',
                logoIcon: defaultLogoIcon,
                status: 'active',
                owner: user.uid,
                currency: "ARS",
                timezone: "America/Argentina/Buenos_Aires",
                createdAt: new Date(),
                createdBy: 'admin',
                subscription: {
                    status: 'trial',
                    trialStartDate: trialStart,
                    trialEndDate: trialEnd,
                    paymentHistory: []
                }
            });

            await setDoc(doc(db, "user_businesses", `${user.uid}_${businessId}`), {
                userId: user.uid,
                businessId,
                role: "owner",
                joinedAt: new Date()
            });

            await signOut(auth);
            alert(`✅ Cliente creado!\n\nEmail: ${clientData.email}\n\n⚠️ Debes volver a loguearte como admin.`);
            window.location.reload();

            return { success: true, message: `Cliente ${clientData.name} creado` };
        } catch (error) {
            console.error('Error:', error);
            let errorMessage = 'Error desconocido';
            if (error.code === 'auth/email-already-in-use') errorMessage = 'El email ya está en uso';
            else if (error.code === 'auth/weak-password') errorMessage = 'Contraseña muy débil';
            else if (error.code === 'auth/invalid-email') errorMessage = 'Email inválido';
            return { success: false, message: errorMessage };
        } finally {
            setCreatingClient(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 sm:h-16 sm:w-16 border-4 border-blue-500 border-t-transparent mx-auto mb-4"></div>
                    <p className="text-gray-600 font-semibold text-base sm:text-lg">Cargando Dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-purple-700 shadow-lg">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
                        <div className="flex items-center space-x-3 sm:space-x-4">
                            <div className="bg-white/20 p-2 sm:p-3 rounded-xl">
                                <TrendingUp className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-3xl font-bold text-white">Dashboard Admin</h1>
                                <p className="text-blue-100 text-xs sm:text-base">Panel de control principal</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 sm:gap-3">
                            <button
                                onClick={() => {
                                    setCreateClientType('pasteleria');
                                    setShowCreateModal(true);
                                }}
                                className="flex-1 sm:flex-none flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 text-white px-3 sm:px-4 py-2 rounded-lg transition-colors text-sm sm:text-base"
                            >
                                <Plus className="h-4 w-4 sm:h-5 sm:w-5" />
                                <span>Crear Cliente</span>
                            </button>
                            <button
                                onClick={() => signOut(auth)}
                                className="flex items-center justify-center space-x-1 sm:space-x-2 bg-white/20 hover:bg-white/30 text-white px-3 sm:px-4 py-2 rounded-lg transition-colors text-sm sm:text-base"
                            >
                                <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
                                <span className="hidden sm:inline">Salir</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-6 mb-4 sm:mb-8">
                    <div className="bg-white rounded-xl shadow-lg border-2 border-blue-200 p-3 sm:p-6">
                        <div className="flex items-center justify-between mb-2 sm:mb-4">
                            <div className="bg-blue-100 p-2 sm:p-3 rounded-lg">
                                <Building2 className="h-4 w-4 sm:h-6 sm:w-6 text-blue-600" />
                            </div>
                            <span className="text-xl sm:text-3xl font-bold text-blue-600">{stats.totalBusinesses}</span>
                        </div>
                        <h3 className="text-gray-600 font-medium text-xs sm:text-base">Total Clientes</h3>
                        <p className="text-[10px] sm:text-sm text-gray-500 mt-0.5 sm:mt-1">+{stats.newThisMonth} este mes</p>
                    </div>

                    <div className="bg-white rounded-xl shadow-lg border-2 border-green-200 p-3 sm:p-6">
                        <div className="flex items-center justify-between mb-2 sm:mb-4">
                            <div className="bg-green-100 p-2 sm:p-3 rounded-lg">
                                <DollarSign className="h-4 w-4 sm:h-6 sm:w-6 text-green-600" />
                            </div>
                            <span className="text-base sm:text-2xl font-bold text-green-600">{formatCurrency(stats.totalPagado)}</span>
                        </div>
                        <h3 className="text-gray-600 font-medium text-xs sm:text-base">Total Pagado</h3>
                        <p className="text-[10px] sm:text-sm text-gray-500 mt-0.5 sm:mt-1">{stats.activeBusinesses} activos</p>
                    </div>

                    {/* Tarjeta 'Vencen HOY' eliminada por solicitud */}

                    <div className="bg-white rounded-xl shadow-lg border-2 border-purple-200 p-3 sm:p-6">
                        <div className="flex items-center justify-between mb-2 sm:mb-4">
                            <div className="bg-purple-100 p-2 sm:p-3 rounded-lg">
                                <UserCheck className="h-4 w-4 sm:h-6 sm:w-6 text-purple-600" />
                            </div>
                            <span className="text-xl sm:text-3xl font-bold text-purple-600">{stats.trialBusinesses}</span>
                        </div>
                        <h3 className="text-gray-600 font-medium text-xs sm:text-base">En Prueba</h3>
                        <p className="text-[10px] sm:text-sm text-gray-500 mt-0.5 sm:mt-1">Período gratuito</p>
                    </div>
                </div>

                {/* Acciones Rápidas */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-4 sm:mb-8">
                    <Link
                        to="/admin/metricas"
                        className="bg-gradient-to-br from-orange-500 to-pink-600 rounded-xl shadow-lg p-4 sm:p-6 hover:shadow-xl transition-all transform hover:scale-105 group"
                    >
                        <div className="flex items-center justify-between mb-3 sm:mb-4">
                            <div className="bg-white/20 p-2 sm:p-3 rounded-lg">
                                <BarChart3 className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                            </div>
                            <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6 text-white group-hover:translate-x-1 transition-transform" />
                        </div>
                        <h3 className="text-lg sm:text-2xl font-bold text-white mb-1 sm:mb-2">Métricas de validación</h3>
                        <p className="text-orange-100 text-xs sm:text-base">Qué hace cada negocio nuevo</p>
                    </Link>

                    {/* Sección temporal: se borra junto con AdminProspectos.jsx */}
                    <Link
                        to="/admin/prospectos"
                        className="bg-gradient-to-br from-blue-600 to-purple-700 rounded-xl shadow-lg p-4 sm:p-6 hover:shadow-xl transition-all transform hover:scale-105 group"
                    >
                        <div className="flex items-center justify-between mb-3 sm:mb-4">
                            <div className="bg-white/20 p-2 sm:p-3 rounded-lg">
                                <Target className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                            </div>
                            <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6 text-white group-hover:translate-x-1 transition-transform" />
                        </div>
                        <h3 className="text-lg sm:text-2xl font-bold text-white mb-1 sm:mb-2">Prospectos</h3>
                        <p className="text-blue-100 text-xs sm:text-base">A quién contactar y cómo va</p>
                    </Link>

                    <Link
                        to="/admin/cobros"
                        className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl shadow-lg p-4 sm:p-6 hover:shadow-xl transition-all transform hover:scale-105 group"
                    >
                        <div className="flex items-center justify-between mb-3 sm:mb-4">
                            <div className="bg-white/20 p-2 sm:p-3 rounded-lg">
                                <Calendar className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                            </div>
                            <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6 text-white group-hover:translate-x-1 transition-transform" />
                        </div>
                        <h3 className="text-lg sm:text-2xl font-bold text-white mb-1 sm:mb-2">Calendario de Cobros</h3>
                        <p className="text-green-100 text-xs sm:text-base">Gestiona vencimientos y recordatorios</p>
                        <div className="mt-3 sm:mt-4 text-white">
                            <span className="font-semibold text-sm sm:text-base">{stats.dueToday + stats.dueTomorrow} pagos urgentes</span>
                        </div>
                    </Link>

                    <Link
                        to="/admin/clientes"
                        className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg p-4 sm:p-6 hover:shadow-xl transition-all transform hover:scale-105 group"
                    >
                        <div className="flex items-center justify-between mb-3 sm:mb-4">
                            <div className="bg-white/20 p-2 sm:p-3 rounded-lg">
                                <Users className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                            </div>
                            <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6 text-white group-hover:translate-x-1 transition-transform" />
                        </div>
                        <h3 className="text-lg sm:text-2xl font-bold text-white mb-1 sm:mb-2">Gestionar Clientes</h3>
                        <p className="text-blue-100 text-xs sm:text-base">Ver y administrar todos los clientes</p>
                        <div className="mt-3 sm:mt-4 text-white">
                            <span className="font-semibold text-sm sm:text-base">{stats.totalBusinesses} clientes totales</span>
                        </div>
                    </Link>

                    <Link
                        to="/admin/codigos"
                        className="bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl shadow-lg p-4 sm:p-6 hover:shadow-xl transition-all transform hover:scale-105 group"
                    >
                        <div className="flex items-center justify-between mb-3 sm:mb-4">
                            <div className="bg-white/20 p-2 sm:p-3 rounded-lg">
                                <KeyRound className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                            </div>
                            <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6 text-white group-hover:translate-x-1 transition-transform" />
                        </div>
                        <h3 className="text-lg sm:text-2xl font-bold text-white mb-1 sm:mb-2">Códigos de invitación</h3>
                        <p className="text-purple-100 text-xs sm:text-base">Generá y administrá códigos de registro</p>
                    </Link>
                </div>

                {/* Widget de Estadísticas por Tipo de Negocio */}
                <div className="mb-4 sm:mb-8">
                    <BusinessTypeStatsWidget businesses={businessesData} />
                </div>

                {/* Actividad Reciente */}
                <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-4 sm:p-6">
                    <div className="flex items-center justify-between mb-4 sm:mb-6">
                        <h3 className="text-base sm:text-xl font-bold text-gray-900 flex items-center">
                            <Activity className="h-5 w-5 sm:h-6 sm:w-6 mr-2 text-blue-600" />
                            Actividad Reciente
                        </h3>
                        <span className="text-xs sm:text-sm text-gray-500">Últimas 10</span>
                    </div>

                    {recentActivity.length > 0 ? (
                        <div className="space-y-2 sm:space-y-3">
                            {recentActivity.map((activity, idx) => (
                                <div key={idx} className="flex items-center justify-between py-2 sm:py-3 border-b border-gray-100 last:border-0">
                                    <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
                                        {activity.type === 'new_client' ? (
                                            <div className="bg-green-100 p-1.5 sm:p-2 rounded-lg flex-shrink-0">
                                                <UserCheck className="h-3 w-3 sm:h-4 sm:w-4 text-green-600" />
                                            </div>
                                        ) : (
                                            <div className="bg-blue-100 p-1.5 sm:p-2 rounded-lg flex-shrink-0">
                                                <DollarSign className="h-3 w-3 sm:h-4 sm:w-4 text-blue-600" />
                                            </div>
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">
                                                {activity.type === 'new_client'
                                                    ? `Nuevo: ${activity.business}`
                                                    : `Pago: ${activity.business}`
                                                }
                                            </p>
                                            <p className="text-[10px] sm:text-xs text-gray-500">
                                                {activity.date.toLocaleDateString('es-AR', {
                                                    day: '2-digit',
                                                    month: 'short',
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}
                                            </p>
                                        </div>
                                    </div>
                                    {activity.amount && (
                                        <span className="text-xs sm:text-sm font-semibold text-green-600 flex-shrink-0 ml-2">
                                            {formatCurrency(activity.amount)}
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-6 sm:py-8 text-gray-500">
                            <Activity className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-2 opacity-20" />
                            <p className="text-sm sm:text-base">No hay actividad reciente</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal Crear Cliente */}
            {showCreateModal && (
                <CreateClientModal
                    onClose={() => setShowCreateModal(false)}
                    onCreate={createNewClient}
                    creating={creatingClient}
                    initialBusinessType={createClientType}
                />
            )}
        </div>
    );
}