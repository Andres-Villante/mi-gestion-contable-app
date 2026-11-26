// ChatComunidad.jsx
// El celular con el chat del grupo de WhatsApp de la comunidad (los mensajes se
// van escribiendo solos). Lo usan la Landing (sección "No estás solo en esto")
// y el banner de la comunidad en Inicio de la app.

import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Camera, CheckCheck, MessageCircle, Mic, MoreVertical, Paperclip, Smile, Sparkles, Users } from 'lucide-react';

// Logo de la comunidad
export const FOTO_COMUNIDAD = '/fotos/comunidad.webp';

// "Reducir movimiento" activado en el sistema operativo
const prefiereMenosMovimiento = () =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Avisa (una sola vez) cuando el elemento entra en pantalla
function useAparece({ threshold = 0, rootMargin = '0px 0px -40px 0px' } = {}) {
    const ref = useRef(null);
    const [visible, setVisible] = useState(prefiereMenosMovimiento);

    useEffect(() => {
        const node = ref.current;
        if (!node || visible) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setVisible(true);
                    observer.disconnect();
                }
            },
            { threshold, rootMargin }
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, [visible, threshold, rootMargin]);

    return [ref, visible];
}

export const PUNTOS_GRUPO = [
    { icon: MessageCircle, titulo: 'Preguntá lo que necesites.', texto: 'Te responden otros emprendedores que pasaron por lo mismo.' },
    { icon: Users, titulo: 'Compartí lo que te funciona.', texto: 'Precios, proveedores, cómo vender más.' },
    { icon: Sparkles, titulo: 'Proponé mejoras para la app.', texto: 'Lo que pide la comunidad es lo primero que se hace.' },
];

// Charla de ejemplo del grupo de WhatsApp
const MENSAJES_GRUPO = [
    { autor: 'Candela — Pastelería', emoji: '🧁', color: '#c2185b', texto: '¿Ustedes cómo hacen con los aumentos? Siento que aumento los precios y al poco tiempo ya estoy cobrando barato otra vez.', hora: '10:02' },
    { autor: 'Sofía — Repostería', emoji: '🎂', color: '#6a1b9a', texto: 'Yo ahora reviso primero cuánto aumentaron los ingredientes. Antes lo hacía bastante a ojo.', hora: '10:04' },
    { autor: 'Andrés — Mi Gestión Contable', emoji: '📊', color: '#00796b', texto: 'En la app podés actualizar el precio de cada insumo y automáticamente se actualiza el costo de tus recetas.', hora: '10:06' },
    { autor: 'Candela — Pastelería', emoji: '🧁', color: '#c2185b', texto: 'Ahh, eso me re sirve. Porque hacer todas las cuentas de nuevo es un embole jajaja.', hora: '10:07' },
];

// Colita del globo de chat (como en WhatsApp)
function ColitaGlobo({ propio = false }) {
    return (
        <span
            className={`absolute top-0 h-3 w-2 ${propio ? '-right-2 bg-[#d9fdd3] [clip-path:polygon(0_0,100%_0,0_100%)]' : '-left-2 bg-white [clip-path:polygon(0_0,100%_0,100%_100%)]'}`}
            aria-hidden="true"
        />
    );
}

// Globo con los tres puntitos de "escribiendo…"
function PuntitosEscribiendo({ className = '' }) {
    return (
        <div className={`flex ${className}`} aria-hidden="true">
            <div className="relative rounded-lg rounded-tl-none bg-white px-3.5 py-3 shadow-sm">
                <ColitaGlobo />
                <span className="flex gap-1">
                    {[0, 1, 2].map(n => (
                        <span key={n} className="h-2 w-2 animate-escribiendo rounded-full bg-gray-400 motion-reduce:animate-none" style={{ animationDelay: `${n * 0.18}s` }} />
                    ))}
                </span>
            </div>
        </div>
    );
}

// Chat del grupo de WhatsApp, con el logo de la comunidad. Cuando el chat entra
// en pantalla, cada mensaje se va escribiendo letra por letra (antes aparecen
// los puntitos de "escribiendo…" y después queda un rato para leerlo). Al final
// alguien queda escribiendo. Con "reducir movimiento" se ven todos de una.
const ESPERA_PUNTITOS = 1300; // ms con los puntitos antes de cada mensaje
const MS_POR_LETRA = 28;
const ESPERA_LECTURA = 1500; // ms para leer el mensaje antes del siguiente

export default function ChatGrupo({ className = 'max-w-[380px]' }) {
    const [ref, visible] = useAparece({ threshold: 0.3 });
    const [mostrados, setMostrados] = useState(() => (prefiereMenosMovimiento() ? MENSAJES_GRUPO.length : 0));
    const [letras, setLetras] = useState(0); // letras ya escritas del mensaje que se está escribiendo
    const termino = mostrados >= MENSAJES_GRUPO.length;

    useEffect(() => {
        if (!visible || termino) return;
        const largo = MENSAJES_GRUPO[mostrados].texto.length;
        const t = letras < largo
            ? setTimeout(() => setLetras(l => l + 1), letras === 0 ? ESPERA_PUNTITOS : MS_POR_LETRA)
            : setTimeout(() => {
                setMostrados(n => n + 1);
                setLetras(0);
            }, ESPERA_LECTURA);
        return () => clearTimeout(t);
    }, [visible, termino, mostrados, letras]);

    // En la barra de arriba: quién está escribiendo, o los integrantes
    const siguiente = MENSAJES_GRUPO[mostrados];
    const escribe = termino ? 'Sofía' : visible && siguiente.autor.split(' — ')[0];
    const estado = escribe ? `${escribe} está escribiendo…` : 'Andrés, Candela, Sofía, vos';

    return (
        <figure className={`mx-auto w-full ${className}`}>
            {/* Marco de celular */}
            <div ref={ref} className="rounded-[2.4rem] bg-gray-950 p-2 shadow-2xl shadow-black/50 ring-1 ring-white/15">
                <div className="overflow-hidden rounded-[2rem] bg-[#efeae2]">
                    {/* Barra del grupo */}
                    <div className="flex items-center gap-2 bg-[#008069] px-2.5 py-2.5 text-white sm:gap-2.5" aria-hidden="true">
                        <ArrowLeft className="h-5 w-5 flex-shrink-0" />
                        <img src={FOTO_COMUNIDAD} alt="" width="40" height="40" loading="lazy" className="h-10 w-10 flex-shrink-0 rounded-full bg-white object-cover" />
                        {/* El nombre puede ocupar dos renglones en celulares angostos, para que se lea entero */}
                        <div className="min-w-0 flex-1 text-left">
                            <p className="text-[15px] font-semibold leading-tight">Comunidad Mi Gestión Contable</p>
                            <p className="truncate text-xs text-white/80">{estado}</p>
                        </div>
                        <MoreVertical className="h-5 w-5 flex-shrink-0" />
                    </div>

                    {/* Mensajes, sobre el fondo de dibujitos */}
                    <div className="space-y-2 bg-[url('/fotos/fondo-chat.svg')] bg-[length:220px_220px] px-3 pb-2 pt-3 text-left">
                        <p className="mx-auto w-fit rounded-lg bg-white/95 px-3 py-1 text-xs font-medium text-gray-600 shadow-sm">Hoy</p>
                        {MENSAJES_GRUPO.map((m, i) => {
                            const propio = !m.autor;
                            const escribiendo = i === mostrados && visible;
                            const seVe = i < mostrados || (escribiendo && letras > 0);
                            // Mientras se escribe, el resto del texto ocupa su lugar invisible (así el globo no cambia de tamaño)
                            const escrito = i < mostrados ? m.texto : escribiendo ? m.texto.slice(0, letras) : '';
                            return (
                                <div key={m.texto} className={`relative flex ${propio ? 'justify-end' : 'justify-start'}`}>
                                    {escribiendo && letras === 0 && <PuntitosEscribiendo className="absolute left-0 top-0" />}
                                    <div className={`flex w-full transition-all duration-300 motion-reduce:transition-none ${propio ? 'justify-end' : 'justify-start'} ${seVe ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
                                    <div className={`relative max-w-[85%] rounded-lg px-2.5 pb-1.5 pt-1 shadow-sm ${propio ? 'rounded-tr-none bg-[#d9fdd3]' : 'rounded-tl-none bg-white'}`}>
                                        <ColitaGlobo propio={propio} />
                                        {!propio && (
                                            <p className="text-[13px] font-semibold leading-snug" style={{ color: m.color }}>
                                                {m.autor}{m.emoji ? ` ${m.emoji}` : ''}
                                            </p>
                                        )}
                                        <p className={`text-sm leading-snug text-gray-900 sm:text-[15px] ${propio ? 'pt-0.5' : ''}`}>
                                            <span className="sr-only">{m.texto}</span>
                                            <span aria-hidden="true">
                                                {escrito}
                                                <span className="invisible">{m.texto.slice(escrito.length)}</span>
                                            </span>
                                            <span className="float-right ml-2.5 mt-1.5 flex items-center gap-0.5 text-[11px] leading-none text-gray-500">
                                                {m.hora}
                                                {propio && <CheckCheck className="h-4 w-4 text-[#53bdeb]" aria-hidden="true" />}
                                            </span>
                                        </p>
                                    </div>
                                    </div>
                                </div>
                            );
                        })}
                        {/* Alguien escribiendo (aparece al final) */}
                        <PuntitosEscribiendo className={`transition-opacity duration-300 motion-reduce:transition-none ${termino ? 'opacity-100' : 'opacity-0'}`} />
                    </div>

                    {/* Barra para escribir (de adorno) */}
                    <div className="flex items-center gap-1.5 px-2 pb-2.5 pt-1" aria-hidden="true">
                        <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full bg-white px-3 py-2.5 text-gray-500 shadow-sm">
                            <Smile className="h-5 w-5 flex-shrink-0" />
                            <span className="flex-1 truncate text-[15px] leading-none text-gray-400">Mensaje</span>
                            <Paperclip className="h-5 w-5 flex-shrink-0 -rotate-45" />
                            <Camera className="h-5 w-5 flex-shrink-0" />
                        </div>
                        <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-full bg-[#00a884] text-white shadow-sm">
                            <Mic className="h-5 w-5" />
                        </span>
                    </div>
                </div>
            </div>
        </figure>
    );
}
