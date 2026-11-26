import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Info } from 'lucide-react';
import { useBusiness } from '../contexts/BusinessContext';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { getHomeCards } from '../utils/businessModules';
import InfoModalInsumos from '../components/infoModals/InfoModalInsumos';
import InfoModalProductos from '../components/infoModals/InfoModalProductos';
import InfoModalCostosFijos from '../components/infoModals/InfoModalCostosFijos';
import InfoModalCotizaciones from '../components/infoModals/InfoModalCotizaciones';
import InfoModalVentas from '../components/infoModals/InfoModalVentas';
import InfoModalResumen from '../components/infoModals/InfoModalResumen';
import ChatGrupo, { FOTO_COMUNIDAD, PUNTOS_GRUPO } from '../components/common/ChatComunidad';
import { LINK_GRUPO_WHATSAPP } from '../utils/comunidad';
import PrimerosPasos from '../components/common/PrimerosPasos';

// Mapea cada tarjeta (por path) al modal de ayuda de su propia página — el mismo
// texto que ves adentro de cada sección, accesible también desde acá sin navegar.
const INFO_MODALS_POR_PATH = {
    '/app/insumos': { Componente: InfoModalInsumos, key: 'insumos' },
    '/app/productos': { Componente: InfoModalProductos, key: 'productos' },
    '/app/costosfijos': { Componente: InfoModalCostosFijos, key: 'costosFijos' },
    '/app/cotizaciones': { Componente: InfoModalCotizaciones, key: 'cotizaciones' },
    '/app/ventas': { Componente: InfoModalVentas, key: 'ventas' },
    '/app/resumen': { Componente: InfoModalResumen, key: 'resumen' },
};

// ─── Componente principal ──────────────────────────────────────────────────────

const Home = () => {
    const { currentBusiness, user } = useBusiness();
    const [currentTime, setCurrentTime] = useState(new Date());
    const [userName, setUserName] = useState('');
    const [infoAbierto, setInfoAbierto] = useState(null); // key de INFO_MODALS_POR_PATH, o null

    useEffect(() => {
        const loadUserName = async () => {
            if (!user?.uid) return;
            try {
                const userDoc = await getDoc(doc(db, 'users', user.uid));
                if (userDoc.exists()) {
                    const data = userDoc.data();
                    setUserName(data.name || user?.displayName || user?.email?.split('@')[0] || 'Usuario');
                } else {
                    setUserName(user?.displayName || user?.email?.split('@')[0] || 'Usuario');
                }
            } catch {
                setUserName(user?.email?.split('@')[0] || 'Usuario');
            }
        };
        loadUserName();
    }, [user]);

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 60000);
        return () => clearInterval(timer);
    }, []);

    const getGreeting = () => {
        const hour = currentTime.getHours();
        if (hour < 12) return '¡Buenos días';
        if (hour < 18) return '¡Buenas tardes';
        return '¡Buenas noches';
    };

    const formatTime = () =>
        currentTime.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });

    const formatDate = () =>
        currentTime.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });

    const navigationCards = getHomeCards();

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-primary-50/30 p-3 sm:p-4 md:p-6">
            <div className="max-w-5xl mx-auto space-y-6">

                {/* ── HEADER ────────────────────────────────────────────── */}
                <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                    <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-5 py-4 sm:px-6 sm:py-5">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                            <div>
                                <h1 className="text-lg sm:text-xl font-bold text-white">
                                    {getGreeting()}, <span className="text-primary-100">{userName || 'Usuario'}!</span>
                                </h1>
                                <p className="text-white/70 text-xs sm:text-sm mt-0.5">
                                    {currentBusiness?.name || 'Tu negocio'}
                                </p>
                                <p className="text-white/80 text-[11px] sm:text-xs mt-1">
                                    Gestión diaria de tu negocio gastronómico
                                </p>
                            </div>
                            <div className="inline-flex items-center gap-3 bg-white/15 rounded-2xl px-4 py-2.5 sm:px-5 sm:py-3 text-primary-100 self-start sm:self-auto flex-shrink-0">
                                <Clock className="h-7 w-7 sm:h-8 sm:w-8 flex-shrink-0" />
                                <div className="flex flex-col leading-tight">
                                    <span className="font-bold text-2xl sm:text-3xl text-white tabular-nums">{formatTime()}</span>
                                    <span className="capitalize text-xs sm:text-sm text-primary-100">{formatDate()}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── PRIMEROS PASOS (se oculta cuando ya están los tres) ── */}
                <PrimerosPasos />

                {/* ── NAVEGACIÓN ────────────────────────────────────────── */}
                <div>
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3 px-1">
                        Secciones
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                        {navigationCards.map(card => {
                            const Ico = card.icon;
                            const info = INFO_MODALS_POR_PATH[card.path];
                            return (
                                <Link
                                    key={card.path}
                                    to={card.path}
                                    className={`group bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 border-2 ${card.border} overflow-hidden hover:-translate-y-1`}
                                >
                                    <div className={`bg-gradient-to-br ${card.from} ${card.to} p-4 sm:p-5 flex items-center justify-between`}>
                                        <div className="bg-white/20 p-2.5 rounded-xl">
                                            <Ico className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            {info && (
                                                <button
                                                    type="button"
                                                    onClick={e => { e.preventDefault(); e.stopPropagation(); setInfoAbierto(info.key); }}
                                                    className="bg-white/20 hover:bg-white/30 p-1.5 rounded-lg transition-colors"
                                                    aria-label={`Cómo usar ${card.title}`}
                                                >
                                                    <Info className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white" />
                                                </button>
                                            )}
                                            <ArrowRight className="h-4 w-4 text-white/60 group-hover:translate-x-1 transition-transform duration-300" />
                                        </div>
                                    </div>
                                    <div className="px-4 py-3 sm:px-5 sm:py-4">
                                        <h3 className="font-bold text-gray-800 text-sm sm:text-base">{card.title}</h3>
                                        <p className="text-xs text-gray-500 mt-0.5 leading-snug">{card.description}</p>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </div>

                {/* ── COMUNIDAD ─────────────────────────────────────────── */}
                {/* Banner como la sección "No estás solo en esto" de la Landing: texto y botón
                    para sumarse al grupo, y el celular con la charla de ejemplo */}
                <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 px-5 py-8 shadow-xl sm:px-8 md:px-10 md:py-10">
                    <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-blue-500 opacity-15 blur-3xl" aria-hidden="true" />
                    <div className="pointer-events-none absolute -bottom-16 -right-16 h-64 w-64 rounded-full bg-purple-500 opacity-15 blur-3xl" aria-hidden="true" />

                    <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-[1fr_280px] lg:gap-12">
                        <div className="text-center lg:text-left">
                            <div className="flex items-center justify-center gap-3 lg:justify-start">
                                <img src={FOTO_COMUNIDAD} alt="" width="64" height="64" loading="lazy" className="h-14 w-14 rounded-full shadow-lg shadow-black/30 ring-4 ring-white/15" />
                                <span className="rounded-full bg-green-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-green-300 ring-1 ring-green-400/30">
                                    Comunidad en WhatsApp
                                </span>
                            </div>
                            <h2 className="mt-5 text-balance text-2xl font-bold text-white md:text-4xl">No estás solo en esto</h2>
                            <p className="mt-3 text-base leading-relaxed text-blue-100 md:text-lg">
                                Emprender en gastronomía tiene un montón de preguntas que nadie te responde. En el grupo nos ayudamos entre todos.
                            </p>
                            <ul className="mx-auto mt-6 max-w-md space-y-3.5 text-left lg:mx-0">
                                {PUNTOS_GRUPO.map(({ icon: Icon, titulo, texto }) => (
                                    <li key={titulo} className="flex items-start gap-3">
                                        <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl bg-white/10 text-green-300 ring-1 ring-white/15" aria-hidden="true">
                                            <Icon className="h-5 w-5" />
                                        </span>
                                        <p className="text-pretty text-sm leading-snug text-blue-100 md:text-base">
                                            <span className="font-semibold text-white">{titulo}</span> {texto}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                            <a
                                href={LINK_GRUPO_WHATSAPP}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-7 flex w-full items-center justify-center gap-2 rounded-full bg-green-500 px-7 py-3.5 text-base font-bold text-white shadow-lg shadow-black/30 transition-all hover:scale-105 hover:bg-green-600 sm:inline-flex sm:w-auto"
                            >
                                Unirme al grupo de WhatsApp
                                <ArrowRight className="h-5 w-5" aria-hidden="true" />
                            </a>
                        </div>
                        <div>
                            {/* El mismo celular de la Landing (380px), achicado entero para que mantenga sus proporciones */}
                            <ChatGrupo className="max-w-[380px] [zoom:0.72]" />
                        </div>
                    </div>
                </section>

            </div>

            <InfoModalInsumos isOpen={infoAbierto === 'insumos'} onClose={() => setInfoAbierto(null)} />
            <InfoModalProductos isOpen={infoAbierto === 'productos'} onClose={() => setInfoAbierto(null)} />
            <InfoModalCostosFijos isOpen={infoAbierto === 'costosFijos'} onClose={() => setInfoAbierto(null)} />
            <InfoModalCotizaciones isOpen={infoAbierto === 'cotizaciones'} onClose={() => setInfoAbierto(null)} />
            <InfoModalVentas isOpen={infoAbierto === 'ventas'} onClose={() => setInfoAbierto(null)} />
            <InfoModalResumen isOpen={infoAbierto === 'resumen'} onClose={() => setInfoAbierto(null)} />
        </div>
    );
};

export default Home;