import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { X, Users, ArrowRight, Package } from 'lucide-react';
import { LINK_GRUPO_WHATSAPP } from '../../utils/comunidad';
import { FOTO_COMUNIDAD, PUNTOS_GRUPO } from './ChatComunidad';

// Bienvenida con la invitación al grupo de WhatsApp de la comunidad.
// Se muestra una vez después de crear la cuenta (MainLayout) y se puede
// volver a abrir desde la tarjeta "Comunidad en WhatsApp" de Inicio y desde el
// botón "Comunidad" del menú (barra de arriba, barra lateral y menú del usuario).
// soloComunidad: cuando se abre desde el menú, la barra de arriba o la burbuja,
// no es la bienvenida: es una ventana como el banner de la comunidad de Inicio
// (azul oscuro, los tres puntos y el botón al grupo), sin el celular.
export default function WelcomeModal({ user, onClose, soloComunidad = false }) {
    const [personName, setPersonName] = useState('');
    const navigate = useNavigate();

    // BLOQUEAR SCROLL DEL FONDO
    useEffect(() => {
        document.body.classList.add('overflow-hidden');
        return () => {
            document.body.classList.remove('overflow-hidden');
        };
    }, []);

    // El objeto `user` del contexto es el de Firebase Auth y no trae el
    // nombre cargado al registrarse: lo leemos de users/{uid}.
    useEffect(() => {
        if (!user?.uid) return;
        getDoc(doc(db, 'users', user.uid))
            .then(snap => { if (snap.exists()) setPersonName((snap.data().name || '').split(' ')[0]); })
            .catch(() => {});
    }, [user?.uid]);

    if (soloComunidad) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="titulo-comunidad"
                    onClick={(e) => e.stopPropagation()}
                    className="relative max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto overflow-x-hidden rounded-3xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 px-6 pb-6 pt-7 text-center celbajo:px-5 celbajo:pb-4 celbajo:pt-5 shadow-2xl ring-1 ring-white/10 sm:px-8"
                >
                    {/* Manchas de luz, recortadas adentro de la tarjeta (si sobresalen, la ventana hace scroll) */}
                    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl" aria-hidden="true">
                        <div className="absolute -left-16 -top-16 h-56 w-56 rounded-full bg-blue-500 opacity-15 blur-3xl" />
                        <div className="absolute -bottom-16 -right-16 h-56 w-56 rounded-full bg-purple-500 opacity-15 blur-3xl" />
                    </div>

                    <button
                        onClick={onClose}
                        className="absolute right-4 top-4 rounded-lg p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                        aria-label="Cerrar"
                    >
                        <X className="h-5 w-5" />
                    </button>

                    <div className="relative">
                        <img src={FOTO_COMUNIDAD} alt="" width="64" height="64" className="mx-auto h-16 w-16 celbajo:h-12 celbajo:w-12 rounded-full shadow-lg shadow-black/30 ring-4 ring-white/15" />
                        <span className="mt-4 celbajo:mt-3 inline-block rounded-full bg-green-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-green-300 ring-1 ring-green-400/30">
                            Comunidad en WhatsApp
                        </span>
                        <h2 id="titulo-comunidad" className="mt-3 text-balance text-2xl font-bold text-white sm:text-3xl celbajo:mt-2 celbajo:text-xl">
                            No estás solo en esto{personName ? `, ${personName}` : ''}
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-blue-100 sm:text-base celmuybajo:hidden">
                            Emprender en gastronomía tiene un montón de preguntas que nadie te responde. En el grupo nos ayudamos entre todos.
                        </p>

                        <ul className="mt-5 space-y-3 text-left celbajo:mt-4 celbajo:space-y-2.5">
                            {PUNTOS_GRUPO.map(({ icon: Icon, titulo, texto }) => (
                                <li key={titulo} className="flex items-start gap-3">
                                    <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl bg-white/10 text-green-300 ring-1 ring-white/15" aria-hidden="true">
                                        <Icon className="h-5 w-5" />
                                    </span>
                                    <p className="text-pretty text-sm leading-snug text-blue-100">
                                        <span className="font-semibold text-white">{titulo}</span> {texto}
                                    </p>
                                </li>
                            ))}
                        </ul>

                        <a
                            href={LINK_GRUPO_WHATSAPP}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-6 celbajo:mt-4 flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-green-500 px-4 py-3.5 text-[15px] font-bold sm:px-6 sm:text-base text-white shadow-lg shadow-black/30 transition-all hover:scale-[1.02] hover:bg-green-600"
                        >
                            Unirme al grupo de WhatsApp
                            <ArrowRight className="h-5 w-5 max-[359px]:hidden" aria-hidden="true" />
                        </a>
                        <button
                            onClick={onClose}
                            className="mt-2 w-full rounded-full py-2.5 text-sm font-medium text-blue-200 transition-colors hover:bg-white/5 hover:text-white"
                        >
                            Ahora no
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">

                {/* Header */}
                <div className="bg-gradient-to-br from-[#0072D4] to-[#3AB7FF] px-6 py-6 relative">
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 text-white/80 hover:text-white p-1.5 rounded-lg transition-colors"
                        aria-label="Cerrar"
                    >
                        <X className="h-4 w-4" />
                    </button>
                    <h2 className="text-2xl font-bold text-white pr-8">
                        ¡Bienvenido/a{personName ? `, ${personName}` : ''}! 🎉
                    </h2>
                    <p className="text-blue-100 text-sm mt-2 leading-relaxed">
                        Tu cuenta está lista. Ya podés cargar tus insumos, armar tus recetas y empezar a saber cuánto ganás de verdad.
                    </p>
                </div>

                {/* Comunidad */}
                <div className="p-6">
                    <div className="bg-green-50 border-2 border-green-200 rounded-2xl p-4">
                        <div className="flex items-center gap-2 mb-2">
                            <div className="bg-green-500 rounded-lg p-1.5">
                                <Users className="h-4 w-4 text-white" />
                            </div>
                            <p className="font-bold text-gray-900">Sumate a la Comunidad Mi Gestión Contable</p>
                        </div>
                        <p className="text-sm text-gray-700 leading-relaxed mb-4">
                            Un grupo de WhatsApp con otros emprendedores gastronómicos para hablar de costos, precios y ventas, y contarnos qué le falta a la app.
                        </p>
                        <a
                            href={LINK_GRUPO_WHATSAPP}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full py-3 bg-green-500 hover:bg-green-600 text-white rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2"
                        >
                            <Users className="h-4 w-4" />
                            Unirme al grupo de WhatsApp
                        </a>
                    </div>
                </div>

                {/* Footer: el primer paso concreto, y la opción de mirar primero */}
                <div className="px-6 pb-6 space-y-2">
                    <button
                        onClick={() => { onClose(); navigate('/app/insumos'); }}
                        className="w-full py-3 bg-gradient-to-r from-[#3AB7FF] to-[#0072D4] text-white rounded-xl font-semibold text-sm hover:from-[#5DC5FF] hover:to-[#005BBF] transition-all flex items-center justify-center gap-2"
                    >
                        <Package className="h-4 w-4" />
                        Cargar mi primer insumo
                        <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                        onClick={onClose}
                        className="w-full py-2.5 text-gray-600 hover:text-gray-800 hover:bg-gray-50 rounded-xl font-medium text-sm transition-colors"
                    >
                        Empezar a usar la app
                    </button>
                </div>

            </div>
        </div>
    );
}
