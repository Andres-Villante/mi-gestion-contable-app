import React, { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase";
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Phone, X, Copy, Check, Mail, Lock, ArrowRight, AlertTriangle } from "lucide-react";
import ModalRecuperarPassword from "../components/common/ModalRecuperarPassword";
import PantallaAcceso, { Campo, claseBotonPrincipal } from "../components/acceso/PantallaAcceso";

export default function Login() {
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [showRecoveryModal, setShowRecoveryModal] = useState(false);
    const [showContactModal, setShowContactModal] = useState(false);
    const [copiedEmail, setCopiedEmail] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            const { doc, updateDoc } = await import('firebase/firestore');
            const { db } = await import('../firebase');

            await updateDoc(doc(db, 'users', user.uid), {
                lastActive: new Date(),
                isOnline: true
            });

            navigate('/app');

        } catch (err) {
            console.error("Error de login:", err);

            switch (err.code) {
                case 'auth/user-not-found':
                    setError("No existe una cuenta con este email");
                    break;
                case 'auth/wrong-password':
                    setError("Contraseña incorrecta");
                    break;
                case 'auth/invalid-email':
                    setError("El email ingresado no es válido");
                    break;
                case 'auth/user-disabled':
                    setError("Esta cuenta ha sido deshabilitada");
                    break;
                case 'auth/too-many-requests':
                    setError("Demasiados intentos fallidos. Intenta más tarde");
                    break;
                default:
                    setError("Email o contraseña incorrectos");
            }
        } finally {
            setLoading(false);
        }
    };

    const copyToClipboard = async (text, type) => {
        try {
            await navigator.clipboard.writeText(text);
            if (type === 'email') {
                setCopiedEmail(true);
                setTimeout(() => setCopiedEmail(false), 2000);
            }
        } catch (err) {
            console.error('Error al copiar:', err);
        }
    };

    // Cada error del login va debajo del campo que corresponde; los que no son
    // de un campo (cuenta deshabilitada, muchos intentos) van arriba del botón
    const CAMPO_DEL_ERROR = {
        "No existe una cuenta con este email": 'email',
        "El email ingresado no es válido": 'email',
        "Contraseña incorrecta": 'password',
        "Email o contraseña incorrectos": 'password',
    };
    const campoDelError = CAMPO_DEL_ERROR[error];

    return (
        <>
            <PantallaAcceso>
                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl xl:text-4xl grande:text-5xl">
                        ¡Hola de <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">nuevo</span>!
                    </h1>
                    <p className="mt-1 text-sm text-gray-600 lg:text-base">Ingresá a tu cuenta para seguir con tus números.</p>
                </div>

                <div>
                    <form onSubmit={handleLogin} className="space-y-4">
                        <Campo id="email" etiqueta="Email" icono={Mail} error={campoDelError === 'email' ? error : ''}
                            type="email" value={email} onChange={(e) => { setEmail(e.target.value); if (campoDelError === 'email') setError(""); }}
                            disabled={loading} placeholder="correo@ejemplo.com" autoComplete="email" inputMode="email" required />
                        <Campo id="password" etiqueta="Contraseña" icono={Lock} error={campoDelError === 'password' ? error : ''}
                            derecha={
                                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                    className="grid h-9 w-9 place-items-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-blue-600 active:scale-90">
                                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                </button>
                            }
                            type={showPassword ? "text" : "password"} value={password} onChange={(e) => { setPassword(e.target.value); if (campoDelError === 'password') setError(""); }}
                            disabled={loading} placeholder="Tu contraseña" autoComplete="current-password" required />

                        <div className="flex justify-end">
                            <button
                                type="button"
                                onClick={() => setShowRecoveryModal(true)}
                                disabled={loading}
                                className="text-sm font-semibold text-blue-700 transition hover:underline disabled:opacity-50 lg:text-base"
                            >
                                ¿Olvidaste tu contraseña?
                            </button>
                        </div>

                        {error && !campoDelError && (
                            <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 animate-entrada motion-reduce:animate-none">
                                <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" />
                                <p className="text-sm text-red-700">{error}</p>
                            </div>
                        )}

                        <button type="submit" disabled={loading} className={claseBotonPrincipal}>
                            {loading ? (
                                <>
                                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />
                                    Ingresando...
                                </>
                            ) : (
                                <>Ingresar <ArrowRight className="h-5 w-5" /></>
                            )}
                        </button>
                    </form>
                </div>

                <div className="mt-6 space-y-2 text-center text-sm text-gray-600 lg:text-base">
                    <p>
                        ¿No tenés cuenta?{' '}
                        <button type="button" onClick={() => navigate('/register')} className="font-semibold text-blue-700 hover:underline">
                            Creala gratis
                        </button>
                    </p>
                    <p>
                        ¿Necesitás ayuda?{' '}
                        <button type="button" onClick={() => setShowContactModal(true)} className="font-semibold text-blue-700 hover:underline">
                            Escribinos
                        </button>
                    </p>
                </div>
            </PantallaAcceso>

            {/* Modal de recuperación */}
            {showRecoveryModal && (
                <div className="campos-celular">
                    <ModalRecuperarPassword
                        isOpen={showRecoveryModal}
                        onClose={() => setShowRecoveryModal(false)}
                    />
                </div>
            )}

            {/* Modal de contacto */}
            {showContactModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl animate-entrada motion-reduce:animate-none">
                        <div className="flex items-center justify-between bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-4">
                            <div className="flex items-center gap-3">
                                <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/20">
                                    <Phone className="h-5 w-5 text-white" />
                                </div>
                                <h2 className="text-lg font-bold text-white sm:text-xl">Contactar soporte</h2>
                            </div>
                            <button
                                onClick={() => setShowContactModal(false)}
                                aria-label="Cerrar"
                                className="rounded-lg p-2 text-white transition hover:bg-white/20"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="space-y-4 p-6">
                            <p className="text-sm text-gray-600">
                                Estamos para ayudarte. Escribinos por cualquier consulta o problema.
                            </p>

                            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-4">
                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                    <div className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-lg bg-blue-100">
                                        <Mail className="h-5 w-5 text-blue-600" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-medium text-gray-800">Email</p>
                                        <p className="truncate text-xs text-gray-600 sm:text-sm">migestioncontable1@gmail.com</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => copyToClipboard('migestioncontable1@gmail.com', 'email')}
                                    aria-label="Copiar email"
                                    className="ml-2 flex-shrink-0 p-2 text-gray-400 transition-colors hover:text-blue-600"
                                >
                                    {copiedEmail ? <Check className="h-5 w-5 text-green-600" /> : <Copy className="h-5 w-5" />}
                                </button>
                            </div>

                            <a
                                href="https://wa.me/5491161237788?text=Hola,%20necesito%20ayuda%20con%20Mi%20Gestión%20Contable"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group flex items-center justify-between rounded-xl border border-green-200 bg-gradient-to-r from-green-50 to-emerald-50 p-4 transition-all hover:from-green-100 hover:to-emerald-100"
                            >
                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                    <div className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-lg bg-green-500 transition-transform group-hover:scale-110">
                                        <Phone className="h-5 w-5 text-white" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-medium text-gray-800">WhatsApp</p>
                                        <p className="text-xs text-gray-600 sm:text-sm">+54 9 11 6123-7788</p>
                                    </div>
                                </div>
                                <span className="ml-2 flex-shrink-0 whitespace-nowrap text-xs font-semibold text-green-700 transition-transform group-hover:translate-x-1 sm:text-sm">
                                    Abrir chat →
                                </span>
                            </a>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
