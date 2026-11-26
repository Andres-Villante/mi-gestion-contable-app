// ModalRecuperarPassword.jsx

import React, { useState, useEffect } from 'react';
import { X, Mail, AlertCircle, CheckCircle, KeyRound } from 'lucide-react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../../firebase';

export default function ModalRecuperarPassword({ isOpen, onClose }) {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    // Bloquear scroll del body cuando el modal está abierto
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    const handleClose = () => {
        setEmail('');
        setError('');
        setSuccess(false);
        onClose();
    };

    const validateEmail = (email) => {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess(false);

        if (!email) {
            setError('Por favor ingresa tu email');
            return;
        }

        if (!validateEmail(email)) {
            setError('Por favor ingresa un email válido');
            return;
        }

        setLoading(true);

        try {
            await sendPasswordResetEmail(auth, email);
            setSuccess(true);
            
            setTimeout(() => {
                handleClose();
            }, 4000);

        } catch (err) {
            console.error('Error al enviar email de recuperación:', err);
            
            switch (err.code) {
                case 'auth/user-not-found':
                    setError('No existe una cuenta con este email');
                    break;
                case 'auth/invalid-email':
                    setError('El email ingresado no es válido');
                    break;
                case 'auth/too-many-requests':
                    setError('Demasiados intentos. Por favor intenta más tarde');
                    break;
                default:
                    setError('Error al enviar el email. Intenta nuevamente.');
            }
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="bg-gradient-to-r from-blue-500 to-cyan-500 px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                            <KeyRound className="h-5 w-5 text-white" />
                        </div>
                        <h2 className="text-xl font-bold text-white">Recuperar Contraseña</h2>
                    </div>
                    <button
                        onClick={handleClose}
                        disabled={loading}
                        className="text-white/80 hover:text-white hover:bg-white/20 p-2 rounded-lg transition-colors disabled:opacity-50"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {success && (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start space-x-3 animate-in fade-in slide-in-from-top-2 duration-300">
                            <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-semibold text-green-800">¡Email enviado!</p>
                                <p className="text-xs text-green-600 mt-1">
                                    Revisa tu bandeja de entrada y sigue las instrucciones para restablecer tu contraseña.
                                </p>
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start space-x-3 animate-in fade-in slide-in-from-top-2 duration-300">
                            <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-semibold text-red-800">Error</p>
                                <p className="text-xs text-red-600 mt-1">{error}</p>
                            </div>
                        </div>
                    )}

                    {!success && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <p className="text-sm text-blue-800">
                                Ingresa tu email y te enviaremos un enlace para restablecer tu contraseña.
                            </p>
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Email
                        </label>
                        <div className="relative">
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                disabled={loading || success}
                                className="w-full px-4 py-3 pl-11 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:cursor-not-allowed transition-all"
                                placeholder="correo@ejemplo.com"
                                required
                            />
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        </div>
                    </div>

                    <div className="flex space-x-3 pt-4">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={loading}
                            className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={loading || success}
                            className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg hover:from-blue-600 hover:to-cyan-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-lg flex items-center justify-center space-x-2"
                        >
                            {loading ? (
                                <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                                    <span>Enviando...</span>
                                </>
                            ) : success ? (
                                <>
                                    <CheckCircle className="h-4 w-4" />
                                    <span>¡Enviado!</span>
                                </>
                            ) : (
                                <>
                                    <Mail className="h-4 w-4" />
                                    <span>Enviar Email</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>

                <div className="bg-gray-50 px-6 py-3 border-t border-gray-200">
                    <p className="text-xs text-gray-500 text-center">
                        Si no recibes el email en unos minutos, revisa tu carpeta de spam
                    </p>
                </div>
            </div>
        </div>
    );
}