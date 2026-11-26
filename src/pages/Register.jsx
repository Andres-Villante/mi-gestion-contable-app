// Register.jsx
// Formulario de registro abierto (sin código de invitación).
// Al completar el registro:
//   - Crea el usuario en Firebase Auth
//   - Crea el documento en Firestore (users, businesses, user_businesses)
//   - Redirige a /app mostrando la bienvenida con la invitación a la comunidad

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { useBusiness, avisarRegistroEnCurso } from '../contexts/BusinessContext';
import { doc, setDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { BUSINESS_TYPES, getBusinessTypeOptions, CATEGORIAS_INSUMOS_INICIALES, categoriasProductosIniciales } from '../utils/businessTypes';
import {
    Mail, Lock, Eye, EyeOff, User, Store, Phone, MapPin, AtSign, Sparkles,
    ArrowRight, Check, AlertTriangle, ArrowLeft
} from 'lucide-react';
import PantallaAcceso, { Campo, claseInput, claseBotonPrincipal } from '../components/acceso/PantallaAcceso';


// Respuestas posibles a "¿Cómo nos conociste?" — se guardan en business.origen
// y se ven en el detalle del cliente del panel admin.
const ORIGENES =['Instagram', 'TikTok', 'WhatsApp', 'Me lo recomendó alguien', 'Google', 'Otro'];

export default function Register() {
    const navigate = useNavigate();
    const { recargarNegocios } = useBusiness();

    const [step, setStep] = useState(1); // 1: cuenta, 2: negocio, 3: contacto
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        businessName: '',
        businessType: 'pasteleria',
        phone: '',
        address: '',
        instagram: '',
        origen: '',
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [generalError, setGeneralError] = useState('');

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
    };

    const validateStep1 = () => {
        const errs = {};
        if (!formData.name.trim()) errs.name = 'Tu nombre es requerido';
        if (!formData.email.trim()) errs.email = 'El email es requerido';
        else if (!/\S+@\S+\.\S+/.test(formData.email)) errs.email = 'Email inválido';
        if (!formData.password) errs.password = 'La contraseña es requerida';
        else if (formData.password.length < 6) errs.password = 'Mínimo 6 caracteres';
        if (formData.password !== formData.confirmPassword) errs.confirmPassword = 'Las contraseñas no coinciden';
        setErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const validateStep2 = () => {
        const errs = {};
        if (!formData.businessName.trim()) errs.businessName = 'El nombre del negocio es requerido';
        const phoneDigits = formData.phone.replace(/\D/g, '');
        if (!formData.phone.trim()) errs.phone = 'El teléfono es requerido';
        else if (phoneDigits.length < 10 || phoneDigits.length > 13) errs.phone = 'Ingresá un teléfono argentino válido (ej: 11 6123-7788)';
        setErrors(errs);
        return Object.keys(errs).length === 0;
    };

    // Paso 2: el nombre del negocio, con la misma regla y el mismo mensaje que
    // validateStep2 (que lo vuelve a revisar, junto con el teléfono, al crear la cuenta)
    const validarNegocio = () => {
        if (!formData.businessName.trim()) {
            setErrors({ businessName: 'El nombre del negocio es requerido' });
            return false;
        }
        setErrors({});
        return true;
    };

    const handleNext = () => {
        if (step === 1 && validateStep1()) setStep(2);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validateStep2()) return;

        setLoading(true);
        setGeneralError('');

        let user = null;

        try {
            // 1. Crear usuario en Firebase Auth (las reglas exigen estar
            //    autenticado para crear los documentos de los pasos siguientes)
            // Que la app no busque el negocio hasta que esté todo escrito (ver BusinessContext)
            avisarRegistroEnCurso(true);
            const userCredential = await createUserWithEmailAndPassword(
                auth, formData.email, formData.password
            );
            user = userCredential.user;

            // 2. Crear documento de usuario en Firestore
            await setDoc(doc(db, 'users', user.uid), {
                email: user.email,
                name: formData.name.trim(),
                createdAt: Timestamp.now(),
                lastActive: Timestamp.now(),
                isOnline: false,
                role: 'client',
            });

            // 3. Crear negocio
            // Sin `subscription`: en esta etapa no se cobra, así que no hay prueba
            // que venza (el panel admin funciona igual sin ese campo).
            const businessId = `${formData.businessType}_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

            const businessTypeConfig = BUSINESS_TYPES[formData.businessType] || BUSINESS_TYPES.pasteleria;

            await setDoc(doc(db, 'businesses', businessId), {
                id: businessId,
                name: formData.businessName.trim(),
                type: formData.businessType,
                phone: formData.phone || '',
                address: formData.address || '',
                instagram: formData.instagram || '',
                email: formData.email,
                logoType: 'icon',
                logoIcon: businessTypeConfig.logoIcon || 'Cake',
                status: 'active',
                owner: user.uid,
                currency: 'ARS',
                timezone: 'America/Argentina/Buenos_Aires',
                createdAt: Timestamp.now(),
                createdBy: 'registro',
                origen: formData.origen || null,
                categoriasInsumos: CATEGORIAS_INSUMOS_INICIALES,
                productosCategories: categoriasProductosIniciales(formData.businessType),
            });

            // 4. Crear relación user_businesses
            await setDoc(doc(db, 'user_businesses', `${user.uid}_${businessId}`), {
                userId: user.uid,
                businessId,
                role: 'owner',
                joinedAt: Timestamp.now(),
            });

            // 5. Actualizar lastActive
            await updateDoc(doc(db, 'users', user.uid), {
                lastActive: Timestamp.now(),
                isOnline: true,
            });

            // 6. Ya está todo escrito: cargar el negocio y entrar a la app.
            //    MainLayout muestra la bienvenida con la invitación a la comunidad al ver este state.
            avisarRegistroEnCurso(false);
            await recargarNegocios(user.uid);
            navigate('/app', { state: { bienvenida: true } });

        } catch (err) {
            avisarRegistroEnCurso(false);
            console.error('Error en registro:', err);
            if (err.code === 'auth/email-already-in-use') {
                setGeneralError('Este email ya tiene una cuenta. Iniciá sesión desde el login.');
            } else if (err.code === 'auth/weak-password') {
                setGeneralError('La contraseña es muy débil.');
            } else {
                setGeneralError('Ocurrió un error al crear tu cuenta. Intentá de nuevo.');
            }
            // Si el negocio no quedó armado, borramos la cuenta de Auth recién
            // creada para no dejar un usuario fantasma.
            if (user) await user.delete().catch(() => {});
        } finally {
            setLoading(false);
        }
    };

    // Solo para la animación: al volver a un paso anterior, entra desde la izquierda
    const [haciaAtras, setHaciaAtras] = useState(false);
    const irAlPaso = (n) => { setHaciaAtras(n < step); setStep(n); };
    const animacionPaso = haciaAtras ? 'animate-pasoAtras' : 'animate-paso';

    // El error de email repetido llega al final, pero corresponde al paso 1:
    // se muestra también debajo del campo Email
    const emailEnUso = generalError.startsWith('Este email ya tiene una cuenta');

    const NOMBRES_PASO = { 1: 'Tu cuenta', 2: 'Tu negocio', 3: 'Contacto' };

    const ojito = (visible, cambiar, etiqueta) => (
        <button type="button" onClick={cambiar} aria-label={etiqueta} className="grid h-9 w-9 place-items-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-blue-600 active:scale-90">
            {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
    );

    const botonAtras = (paso) => (
        <button
            type="button"
            onClick={() => irAlPaso(paso)}
            className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-base font-semibold text-gray-700 lg:px-5 lg:text-lg celbajo:py-2.5 pcbaja:py-2.5 pcbaja:text-base transition hover:border-gray-300 hover:bg-gray-50 active:scale-[0.98]"
        >
            <ArrowLeft className="h-5 w-5" /> Atrás
        </button>
    );

    return (
        <PantallaAcceso>
            <div className="mb-3 sm:mb-5 celbajo:mb-2 pcbaja:mb-3">
                <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl xl:text-4xl celbajo:text-xl pcbaja:text-3xl grande:text-5xl">
                    Creá tu cuenta <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">gratis</span>
                </h1>
            </div>

            {/* Indicador de pasos */}
            <div className="mb-4 celbajo:mb-3 pcbaja:mb-3" aria-live="polite">
                <p className="text-sm font-semibold text-gray-700 lg:text-base celmuybajo:sr-only pcbaja:text-sm grande:text-lg">
                    Paso {step} de 3 · <span className="text-blue-700">{NOMBRES_PASO[step]}</span>
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2 celmuybajo:mt-0" aria-hidden="true">
                    {[1, 2, 3].map(n => (
                        <div key={n} className="h-1.5 overflow-hidden rounded-full bg-gray-200">
                            <div className={`h-full rounded-full bg-gradient-to-r from-blue-600 to-purple-600 transition-all duration-300 ease-out motion-reduce:transition-none ${step >= n ? 'w-full' : 'w-0'}`} />
                        </div>
                    ))}
                </div>
            </div>

            <div>
                {/* PASO 1: tu cuenta */}
                {step === 1 && (
                    <form
                        key="paso1"
                        onSubmit={(e) => { e.preventDefault(); setHaciaAtras(false); handleNext(); }}
                        className={`space-y-3 celbajo:space-y-2.5 celmuybajo:space-y-2 pcbaja:space-y-2.5 motion-reduce:animate-none ${haciaAtras ? animacionPaso : ''}`}
                        noValidate
                    >
                        <Campo id="name" etiqueta="Tu nombre" icono={User} error={errors.name}
                            type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Ej: María González" autoComplete="name" />
                        <Campo id="email" etiqueta="Email" icono={Mail} error={errors.email || (emailEnUso ? generalError : '')}
                            type="email" name="email" value={formData.email} onChange={handleChange} placeholder="correo@ejemplo.com" autoComplete="email" inputMode="email" />
                        {/* En la compu, las dos contraseñas una al lado de la otra */}
                        <div className="grid grid-cols-1 gap-3 celmuybajo:gap-2 sm:grid-cols-2">
                            <Campo id="password" etiqueta="Contraseña" icono={Lock} error={errors.password}
                                derecha={ojito(showPassword, () => setShowPassword(!showPassword), showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña')}
                                type={showPassword ? 'text' : 'password'} name="password" value={formData.password} onChange={handleChange} placeholder="Mín. 6 caracteres" autoComplete="new-password" />
                            <Campo id="confirmPassword" etiqueta="Repetila" icono={Lock} error={errors.confirmPassword}
                                derecha={ojito(showConfirmPassword, () => setShowConfirmPassword(!showConfirmPassword), showConfirmPassword ? 'Ocultar contraseña' : 'Mostrar contraseña')}
                                type={showConfirmPassword ? 'text' : 'password'} name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} placeholder="La misma" autoComplete="new-password" />
                        </div>

                        <button type="submit" className={`${claseBotonPrincipal} !mt-4`}>
                            Siguiente <ArrowRight className="h-5 w-5" />
                        </button>
                    </form>
                )}

                {/* PASO 2: tu negocio */}
                {step === 2 && (
                    <form
                        key="paso2"
                        onSubmit={(e) => { e.preventDefault(); if (validarNegocio()) irAlPaso(3); }}
                        className={`space-y-4 celbajo:space-y-3 pcbaja:space-y-3 ${animacionPaso} motion-reduce:animate-none`}
                        noValidate
                    >
                        <Campo id="businessName" etiqueta="Nombre de tu negocio" icono={Store} error={errors.businessName}
                            type="text" name="businessName" value={formData.businessName} onChange={handleChange} placeholder="Ej: Tortas de María" autoComplete="organization" />

                        {/* Rubro: tarjetas que se marcan al tocarlas */}
                        <fieldset>
                            <legend className="mb-1.5 block text-sm font-semibold text-gray-700 lg:text-base celbajo:mb-1 pcbaja:mb-1 pcbaja:text-sm grande:text-lg">¿Qué hacés?</legend>
                            <div className="grid grid-cols-2 gap-2 pcbaja:grid-cols-4">
                                {getBusinessTypeOptions().map((type) => {
                                    const elegido = formData.businessType === type.value;
                                    return (
                                        <button
                                            key={type.value}
                                            type="button"
                                            aria-pressed={elegido}
                                            onClick={() => setFormData(prev => ({ ...prev, businessType: type.value }))}
                                            className={`relative flex min-h-[46px] items-center justify-center rounded-xl border-2 px-3 py-2 text-center text-sm font-semibold lg:min-h-[48px] lg:text-base celbajo:min-h-[42px] pcbaja:min-h-[44px] pcbaja:px-2 pcbaja:text-sm grande:min-h-[60px] grande:text-lg leading-tight transition duration-200 active:scale-95 ${elegido ? 'border-blue-600 bg-blue-50 text-blue-800 shadow-md shadow-blue-600/10' : 'border-gray-200 bg-white text-gray-700 hover:border-blue-300 hover:bg-blue-50/40'}`}
                                        >
                                            {elegido && (
                                                <span className="absolute right-1.5 top-1.5 grid h-4 w-4 place-items-center rounded-full bg-blue-600 text-white animate-pop motion-reduce:animate-none" aria-hidden="true">
                                                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                                                </span>
                                            )}
                                            {type.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </fieldset>

                        <div className="flex gap-3">
                            {botonAtras(1)}
                            <button type="submit" className={`${claseBotonPrincipal} flex-1`}>
                                Siguiente <ArrowRight className="h-5 w-5" />
                            </button>
                        </div>
                    </form>
                )}

                {/* PASO 3: contacto */}
                {step === 3 && (
                    <form key="paso3" onSubmit={handleSubmit} className={`space-y-3 celbajo:space-y-2.5 pcbaja:space-y-2.5 ${animacionPaso} motion-reduce:animate-none`} noValidate>
                        <Campo id="phone" etiqueta="Teléfono" icono={Phone} error={errors.phone}
                            ayuda="Lo usamos solo para sumarte al grupo y ayudarte si tenés dudas."
                            type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="11 6123-7788" autoComplete="tel" inputMode="tel" />

                        <div className="grid grid-cols-2 gap-3">
                            <Campo id="address" etiqueta="Ciudad" opcional icono={MapPin}
                                type="text" name="address" value={formData.address} onChange={handleChange} placeholder="Morón" autoComplete="address-level2" />
                            <Campo id="instagram" etiqueta="Instagram" opcional icono={AtSign}
                                type="text" name="instagram" value={formData.instagram} onChange={handleChange} placeholder="tuperfil" autoCapitalize="none" />
                        </div>

                        <Campo id="origen" etiqueta="¿Cómo nos conociste?" opcional icono={Sparkles}>
                            <select id="origen" name="origen" value={formData.origen} onChange={handleChange} className={`${claseInput({ conIcono: true })} appearance-none`}>
                                <option value="">Elegí una opción</option>
                                {ORIGENES.map(o => <option key={o} value={o}>{o}</option>)}
                            </select>
                        </Campo>

                        {/* Si al guardar falta el nombre del negocio (no debería: se revisa en el paso 2) */}
                        {errors.businessName && (
                            <p role="alert" className="text-sm font-medium text-red-600">
                                {errors.businessName}.{' '}
                                <button type="button" onClick={() => irAlPaso(2)} className="font-semibold text-blue-700 hover:underline">Completarlo</button>
                            </p>
                        )}

                        {generalError && !emailEnUso && (
                            <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 animate-entrada motion-reduce:animate-none">
                                <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" />
                                <p className="text-sm text-red-700">{generalError}</p>
                            </div>
                        )}
                        {emailEnUso && (
                            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 animate-entrada motion-reduce:animate-none">
                                <p className="flex items-start gap-2 text-sm text-red-700">
                                    <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" /> {generalError}
                                </p>
                                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 pl-6 text-sm font-semibold">
                                    <button type="button" onClick={() => irAlPaso(1)} className="text-blue-700 hover:underline">Cambiar el email</button>
                                    <button type="button" onClick={() => navigate('/login')} className="text-blue-700 hover:underline">Iniciar sesión</button>
                                </div>
                            </div>
                        )}

                        <div className="flex gap-3 !mt-4">
                            {botonAtras(2)}
                            <button type="submit" disabled={loading} className={`${claseBotonPrincipal} flex-1`}>
                                {loading && <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />}
                                {loading ? 'Creando cuenta...' : 'Crear mi cuenta'}
                            </button>
                        </div>
                    </form>
                )}
            </div>

            <p className="mt-4 text-center text-sm text-gray-600 lg:text-base celbajo:mt-3 pcbaja:mt-3 pcbaja:text-sm grande:text-lg">
                ¿Ya tenés cuenta?{' '}
                <button type="button" onClick={() => navigate('/login')} className="font-semibold text-blue-700 hover:underline">
                    Iniciá sesión
                </button>
            </p>
        </PantallaAcceso>
    );
}
