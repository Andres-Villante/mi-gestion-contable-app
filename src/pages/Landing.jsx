import React, { useState, useEffect, useRef, useId } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowRight,
    ChevronRight,
    LogIn,
    MessageCircle,
    X,
    Menu,
    Users,
    Calculator,
    HelpCircle,
    Gift,
    Heart,
    HeartHandshake,
    Rocket,
    KeyRound,
    Lock,
    Plus,
    Settings,
    Smartphone,
    Sparkles,
    UserPlus,
    Cake,
    ChefHat,
    Cherry,
    Cookie,
    Croissant,
    Egg,
    FileText,
    Frown,
    PiggyBank,
    Pizza,
    Receipt,
    RefreshCw,
    Send,
    Soup,
    Tag,
    UtensilsCrossed,
    Wheat
} from 'lucide-react';
import { LINK_WHATSAPP_ANDRES } from '../utils/comunidad';
import { BUSINESS_TYPES } from '../utils/businessTypes';
import { EJEMPLOS_RECETA, formatPesos, useEjemploActual } from '../components/common/ejemplosReceta';
import ChatGrupo, { FOTO_COMUNIDAD, PUNTOS_GRUPO } from '../components/common/ChatComunidad';

// "Reducir movimiento" activado en el sistema operativo
const prefiereMenosMovimiento = () =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Con "reducir movimiento" los scrolls son instantáneos
const comportamientoScroll = () => (prefiereMenosMovimiento() ? 'auto' : 'smooth');

// --- Scroll a sección con hash en carga inicial (SPA) ---
function useScrollToHashOnLoad() {
    useEffect(() => {
        if (window.location.hash) {
            const hash = window.location.hash;
            // Esperar a que el DOM esté listo y React haya renderizado
            setTimeout(() => {
                const el = document.querySelector(hash);
                if (el) {
                    el.scrollIntoView({ behavior: comportamientoScroll() });
                }
            }, 400);
        }
    }, []);
}

// Ajuste para que el scroll con anclas (#) funcione bien con navbar fijo
const sectionScrollMarginStyle = {
    scrollMarginTop: '100px'
};


// ─── Fotos ───────────────────────────────────────────────────────────────────
// Todas las fotos van en public/fotos/. Si una foto no está (src null) o no
// carga, en su lugar se muestra una ilustración, así nunca queda un hueco roto.

// Foto de la sección "Si te pasa alguna de estas" (una pastelera a la que no le dan
// las cuentas, con su local de fondo). Formato: { src, alt, posicion }. La pasó Andrés.
const FOTO_PROBLEMA = {
    src: '/fotos/problema.webp',
    alt: 'Pastelera preocupada revisando tickets y cuentas en la mesa de su local, con cupcakes y tortas alrededor',
    posicion: '50% 40%',
};

// Fotos del rosco de rubros (cuadradas, se muestran en un círculo).
// Formato de cada una: { src, alt }. Provisorias, de Pexels y Unsplash (uso
// comercial libre, sin atribución obligatoria); créditos al lado de cada una.
const FOTOS_RUBRO = {
    pasteleria: { src: '/fotos/rubros/pasteleria.webp', alt: 'Lemon pie con merengue y una porción cortada' }, // Alex Lvrs, Unsplash photo-1519915028121
    panaderia: { src: '/fotos/rubros/panaderia.webp', alt: 'Pancitos de pan francés recién horneados en la vitrina' }, // Vinícius Caricatte, Pexels 17301616
    rotiseria: { src: '/fotos/rubros/rotiseria.webp', alt: 'Pollo asado en bandeja de aluminio para llevar' }, // Nano Erdozain, Pexels 27643003
    empanadas: { src: '/fotos/rubros/empanadas.webp', alt: 'Fuente de empanadas al horno con repulgue' }, // Anton, Unsplash photo-1624128082323 (recortada con las empanadas al centro)
    pizzeria: { src: '/fotos/rubros/pizzeria.webp', alt: 'Pizza napolitana con tomate y aceitunas verdes' }, // Andres Alaniz, Pexels 26968409
    viandas: { src: '/fotos/rubros/viandas.webp', alt: 'Viandas caseras en envases listas para entregar' }, // Thais Freires, Pexels 12050951
    catering: { src: '/fotos/rubros/catering.webp', alt: 'Bandeja de sandwichitos con aceitunas para un evento' }, // Xuân Thống Trần, Pexels 16436249
};

// ─── Rubros ──────────────────────────────────────────────────────────────────

// Íconos de Lucide para los rubros de businessTypes.js (campo logoIcon)
const ICONOS_RUBRO = { Cake, Croissant, Soup, Cookie, Pizza, UtensilsCrossed, ChefHat };
const RUBROS = Object.values(BUSINESS_TYPES).filter(t => ICONOS_RUBRO[t.logoIcon] && t.id !== 'otros');

// Color del resplandor de fondo del rosco para cada rubro (el mismo tono de su
// ícono, en "R G B")
const COLOR_RUBRO = {
    pasteleria: '236 72 153',
    panaderia: '245 158 11',
    rotiseria: '239 68 68',
    empanadas: '234 179 8',
    pizzeria: '249 115 22',
    viandas: '16 185 129',
    catering: '168 85 247',
};

// Íconos que flotan a los costados del rosco (en tablet y compu): dónde, qué
// tamaño y cuánto inclinados
const COSTADOS_ROSCO = [
    { lugar: { left: '6%', top: '22%' }, tam: 'h-20 w-20', giro: -12 },
    { lugar: { left: '14%', top: '58%' }, tam: 'h-14 w-14', giro: 10 },
    { lugar: { left: '5%', top: '80%' }, tam: 'h-11 w-11', giro: -6 },
    { lugar: { right: '7%', top: '18%' }, tam: 'h-14 w-14', giro: 14 },
    { lugar: { right: '13%', top: '48%' }, tam: 'h-20 w-20', giro: -8 },
    { lugar: { right: '5%', top: '76%' }, tam: 'h-12 w-12', giro: 6 },
    // Estos solo en la compu (en tablet pisarían el rosco)
    { lugar: { left: '16%', top: '30%' }, tam: 'h-12 w-12', giro: 8, compu: true },
    { lugar: { left: '22%', top: '40%' }, tam: 'h-9 w-9', giro: -14, compu: true },
    { lugar: { left: '2%', top: '46%' }, tam: 'h-12 w-12', giro: 4, compu: true },
    { lugar: { left: '21%', top: '78%' }, tam: 'h-16 w-16', giro: -10, compu: true },
    { lugar: { left: '12%', top: '92%' }, tam: 'h-9 w-9', giro: 12, compu: true },
    { lugar: { right: '18%', top: '30%' }, tam: 'h-10 w-10', giro: -6, compu: true },
    { lugar: { right: '2%', top: '38%' }, tam: 'h-11 w-11', giro: 10, compu: true },
    { lugar: { right: '22%', top: '68%' }, tam: 'h-10 w-10', giro: 16, compu: true },
    { lugar: { right: '15%', top: '90%' }, tam: 'h-14 w-14', giro: -4, compu: true },
];

// Rubros cuyos íconos acompañan la etiqueta de arriba del título
const RUBROS_ETIQUETA = ['pasteleria', 'panaderia', 'viandas'];

// ─── Ejemplo del hero ────────────────────────────────────────────────────────

// La torta del hero (la ganancia y el % se calculan solos)

// ─── Textos ──────────────────────────────────────────────────────────────────

// Mini resumen del hero: qué hace la app y la comunidad
const RESUMEN_HERO = [
    { icon: Calculator, texto: 'Calculá el costo de cada receta y poné precios que te dejen ganancia.' },
    { icon: Receipt, texto: 'Mirá cuánto te queda de verdad, con los gastos fijos ya descontados.' },
    { icon: Users, texto: 'Sumate a la comunidad de emprendedores en WhatsApp.' },
];

const PROBLEMAS = [
    { icon: Cake, texto: 'Subió la manteca y no sabés si seguís ganando con tus tortas.' },
    { icon: Receipt, texto: 'Vendés un montón, pero a fin de mes la plata no aparece.' },
    { icon: Tag, texto: 'Ponés el precio mirando lo que cobran otros, porque no sabés cuánto te cuesta a vos.' },
    { icon: Calculator, texto: 'Tenés las cuentas en un cuaderno, en el Excel y en la cabeza.' },
];

// Lo que vas a saber: cada punto es un "cartel" de color con el título y un
// ícono animado (`animacion`, ver IconoAnimado), y abajo la explicación. `marca`
// es el ícono grande de fondo. Sin números ni ejemplos.
const FUNCIONES = [
    {
        animacion: 'receta',
        marca: ChefHat,
        titulo: 'Cuánto te cuesta cada receta',
        texto: 'Cargás los ingredientes una vez y la app calcula el costo exacto, entero o por porción.',
        color: 'from-pink-600 to-rose-700',
    },
    {
        animacion: 'precio',
        marca: Tag,
        titulo: 'Qué precio cobrar',
        texto: 'Mientras escribís el precio, ves cuánto ganás y qué margen te queda.',
        color: 'from-emerald-700 to-green-700',
    },
    {
        animacion: 'inflacion',
        marca: Wheat,
        titulo: 'Tus costos al día, aunque haya inflación',
        texto: 'Si sube un insumo, actualizás el precio una vez y todas tus recetas se recalculan solas.',
        color: 'from-amber-700 to-orange-700',
    },
    {
        animacion: 'ganancia',
        marca: PiggyBank,
        titulo: 'Cuánto ganaste de verdad',
        texto: 'Registrás tus ventas y ves tu ganancia real de la semana, con alquiler, luz y demás gastos ya descontados.',
        color: 'from-blue-600 to-purple-600',
    },
    {
        animacion: 'presupuesto',
        marca: FileText,
        titulo: 'Presupuestos prolijos',
        texto: 'Armás el presupuesto de un pedido, lo mandás en PDF y, cuando te confirman, lo pasás a venta con un clic.',
        color: 'from-sky-700 to-blue-700',
    },
];

// Tarjetas de la comunidad fundadora
const BENEFICIOS_FUNDADORES = [
    { emoji: '🎁', titulo: 'Gratis en esta etapa', texto: 'Usás la herramienta completa sin pagar nada mientras la construimos juntos.', franja: 'from-orange-400 to-rose-500', borde: 'border-orange-400', fondo: 'from-orange-100 to-rose-100' },
    { emoji: '💬', titulo: 'Un grupo para no estar solo', texto: 'Hablás de costos, precios y ventas con otros que están en la misma.', franja: 'from-emerald-400 to-green-600', borde: 'border-emerald-500', fondo: 'from-emerald-100 to-green-100' },
    { emoji: '🗳️', titulo: 'Tu opinión decide', texto: 'Lo que piden los fundadores es lo primero que se mejora.', franja: 'from-blue-500 to-purple-600', borde: 'border-blue-500', fondo: 'from-blue-100 to-purple-100' },
];

// Lo que se hace en el grupo (al lado del chat)
const FAQS = [
    { icon: Gift, q: '¿Es gratis?', a: 'Sí, durante esta etapa. Si en el futuro hay planes pagos, te vamos a avisar con tiempo y no vas a perder tus datos.' },
    { icon: ChefHat, q: '¿Para quién es?', a: 'Para emprendimientos gastronómicos chicos o caseros: pastelería, repostería, panadería, viandas, rotisería, empanadas, pizzas, catering y más.' },
    { icon: Calculator, q: '¿Necesito saber de contabilidad?', a: 'No. Está pensada para alguien que nunca hizo estos cálculos.' },
    { icon: Smartphone, q: '¿Funciona en el celular?', a: 'Sí, en el celular, en la tablet o en la computadora.' },
    { icon: Lock, q: '¿Mis datos son privados?', a: 'Sí. Solo vos ves la información de tu negocio.' },
    { icon: MessageCircle, q: '¿Cómo entro al grupo de WhatsApp?', a: 'Cuando creás tu cuenta, te aparece la invitación.' },
    { icon: KeyRound, q: '¿Qué hago si olvidé mi contraseña?', a: "En la pantalla de inicio de sesión, hacé clic en '¿Olvidaste tu contraseña?' y seguí los pasos." },
    { icon: Settings, q: '¿Puedo cambiar mi contraseña?', a: 'Sí, podés cambiarla desde la sección de configuración de tu cuenta.' },
];

// ─── Componentes generales ───────────────────────────────────────────────────

// Avisa (una sola vez) cuando el elemento entra en pantalla. Usa
// IntersectionObserver (no scroll listener). Con "reducir movimiento" arranca
// visible, sin esperar.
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

// Hace aparecer su contenido (fade + subida suave) la primera vez que entra en
// pantalla. Marca data-visible="true" para que lo de adentro pueda animarse
// recién ahí (con group-data-[visible=true]:...).
function Reveal({ children, delay = 0, className = '', ...rest }) {
    const [ref, visible] = useAparece();

    return (
        <div
            ref={ref}
            data-visible={visible}
            className={`transition-all duration-700 motion-reduce:transition-none ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'} ${className}`}
            style={{ transitionDelay: visible ? `${delay}ms` : '0ms', transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)' }}
            {...rest}
        >
            {children}
        </div>
    );
}

// Preguntas frecuentes: cada pregunta se abre y se cierra por separado.
// Colores de los íconos de las preguntas (se van turnando)
const COLORES_FAQ = [
    'bg-orange-100 text-orange-600',
    'bg-blue-100 text-blue-600',
    'bg-purple-100 text-purple-600',
    'bg-emerald-100 text-emerald-600',
    'bg-rose-100 text-rose-600',
];

function FAQAccordion({ faqs }) {
    const [abierta, setAbierta] = useState(null);
    const baseId = useId();

    // Desde la tablet, dos columnas: la mitad de las preguntas a cada lado
    // (cada columna crece por su cuenta cuando se abre una respuesta)
    const mitad = Math.ceil(faqs.length / 2);
    const columnas = [faqs.slice(0, mitad), faqs.slice(mitad)];

    return (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:items-start md:gap-5">
            {columnas.map((columna, c) => (
                <div key={c} className="space-y-3 md:space-y-5">
                    {columna.map((faq, i) => {
                        const idx = c * mitad + i;
                        const Icon = faq.icon;
                        const estaAbierta = abierta === idx;
                        return (
                            <div
                                key={faq.q}
                                className={`rounded-2xl bg-white transition-all duration-300 ${estaAbierta ? 'shadow-xl shadow-blue-900/10 ring-2 ring-blue-500/70' : 'shadow-sm ring-1 ring-black/5 hover:shadow-md hover:ring-blue-200'}`}
                            >
                                <h3>
                                    <button
                                        id={`${baseId}-p${idx}`}
                                        className="flex w-full items-center gap-4 rounded-2xl px-4 py-4 text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-300 md:px-5"
                                        onClick={() => setAbierta(estaAbierta ? null : idx)}
                                        aria-expanded={estaAbierta}
                                        aria-controls={`${baseId}-r${idx}`}
                                    >
                                        <span className={`grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl ${COLORES_FAQ[idx % COLORES_FAQ.length]}`} aria-hidden="true">
                                            {Icon && <Icon className="h-5 w-5" />}
                                        </span>
                                        <span className="flex-1 text-base font-bold text-gray-900 md:text-lg">{faq.q}</span>
                                        <span
                                            className={`grid h-8 w-8 flex-shrink-0 place-items-center rounded-full transition-all duration-300 motion-reduce:transition-none ${estaAbierta ? 'rotate-45 bg-gradient-to-br from-blue-600 to-purple-600 text-white' : 'bg-gray-100 text-gray-500'}`}
                                            aria-hidden="true"
                                        >
                                            <Plus className="h-4 w-4" />
                                        </span>
                                    </button>
                                </h3>
                                {/* Se abre deslizando (el alto pasa de 0 al del texto) */}
                                <div
                                    id={`${baseId}-r${idx}`}
                                    role="region"
                                    aria-labelledby={`${baseId}-p${idx}`}
                                    inert={!estaAbierta}
                                    className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${estaAbierta ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                                >
                                    <div className="overflow-hidden">
                                        <p className="pb-5 pl-[4.5rem] pr-5 text-sm leading-relaxed text-gray-600 md:pl-[4.75rem] md:pr-14 md:text-base">{faq.a}</p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ))}
        </div>
    );
}

// Línea decorativa debajo de los títulos de sección
function LineaTitulo() {
    return <div className="mx-auto mt-4 h-1.5 w-20 rounded-full bg-gradient-to-r from-orange-300 to-rose-300" />;
}

// Fichas de colores que flotan a los costados de un título (solo en pantallas anchas,
// para que no tapen el título).
// Formato de cada una: { contenido, clase } (clase: lugar, tamaño, color y giro).
function FichasFlotantes({ fichas }) {
    return (
        <div aria-hidden="true" className="hidden xl:block">
            {fichas.map((ficha, i) => (
                <span
                    key={i}
                    className={`absolute grid place-items-center font-black text-white shadow-lg animate-flotar motion-reduce:animate-none ${ficha.clase}`}
                    style={{ animationDelay: `${i * -2}s` }}
                >
                    {ficha.contenido}
                </span>
            ))}
        </div>
    );
}

// Foto que llena su contenedor; si no hay foto o no carga, muestra `respaldo`
function FotoOIlustracion({ foto, respaldo, cargaInmediata = false, sizes }) {
    const [fallo, setFallo] = useState(false);
    if (!foto || !foto.src || fallo) return respaldo;
    return (
        <img
            src={foto.src}
            srcSet={foto.srcSet || undefined}
            sizes={foto.srcSet ? sizes : undefined}
            width={foto.ancho}
            height={foto.alto}
            alt={foto.alt}
            loading={cargaInmediata ? 'eager' : 'lazy'}
            fetchPriority={cargaInmediata ? 'high' : undefined}
            decoding="async"
            onError={() => setFallo(true)}
            className="absolute inset-0 h-full w-full object-cover"
            style={foto.posicion ? { objectPosition: foto.posicion } : undefined}
        />
    );
}

// Ilustración de comida (si no hay foto): puntos naranjas y tres íconos
function IlustracionComida({ iconos = [Croissant, Cake, Pizza] }) {
    const [Izq, Centro, Der] = iconos;
    return (
        <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(#fdba74_1.2px,transparent_1.2px)] [background-size:18px_18px]" aria-hidden="true">
            <div className="flex items-end gap-3">
                <span className="grid h-14 w-14 -rotate-6 place-items-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md lg:h-20 lg:w-20">
                    <Izq className="h-7 w-7 lg:h-10 lg:w-10" />
                </span>
                <span className="grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-pink-500 to-rose-600 text-white shadow-lg lg:h-28 lg:w-28">
                    <Centro className="h-10 w-10 lg:h-14 lg:w-14" />
                </span>
                <span className="grid h-14 w-14 rotate-6 place-items-center rounded-2xl bg-gradient-to-br from-orange-500 to-red-600 text-white shadow-md lg:h-20 lg:w-20">
                    <Der className="h-7 w-7 lg:h-10 lg:w-10" />
                </span>
            </div>
        </div>
    );
}

// ─── Hero ────────────────────────────────────────────────────────────────────

// Etiqueta arriba del título: nombra a quién está dirigido en lo primero que se lee
function EtiquetaRubros() {
    return (
        <p className="inline-flex self-start items-center gap-2 rounded-full bg-orange-100 py-1 pl-1.5 pr-3 text-[13px] font-bold text-orange-800 ring-1 ring-inset ring-orange-200 max-[374px]:pl-3 lg:text-sm">
            <span className="flex -space-x-1.5 max-[374px]:hidden" aria-hidden="true">
                {RUBROS_ETIQUETA.map(id => {
                    const rubro = BUSINESS_TYPES[id];
                    const Icon = ICONOS_RUBRO[rubro.logoIcon];
                    return (
                        <span key={id} className={`grid h-5 w-5 place-items-center rounded-full bg-gradient-to-br ${rubro.gradient} ring-2 ring-orange-100`}>
                            <Icon className="h-3 w-3 text-white" />
                        </span>
                    );
                })}
            </span>
            Para pastelería, panadería, viandas y más
        </p>
    );
}

// Ficha de receta: la foto y los números en una sola tarjeta. En la compu
// estira la foto para tener el mismo alto que el texto del hero. Muestra tres
// recetas de ejemplo que pasan solas cada unos segundos (ejemplosReceta.js);
// no se pueden mover a mano.
const DESCRIPCION_EJEMPLOS = 'Ejemplos: ' + EJEMPLOS_RECETA.map(e =>
    `${e.nombre}, costo ${formatPesos(e.costo)}, precio ${formatPesos(e.precio)}, ganancia ${formatPesos(e.ganancia)} (${e.margen}%)`).join('; ');

function FichaReceta() {
    const actual = useEjemploActual();
    const t = EJEMPLOS_RECETA[actual];
    const Icono = t.Icono;
    return (
        <figure
            aria-label={DESCRIPCION_EJEMPLOS}
            className="overflow-hidden rounded-[28px] bg-white shadow-lg shadow-orange-900/10 ring-1 ring-black/5 lg:flex lg:flex-1 lg:flex-col lg:rounded-[32px]"
        >
            {/* Celular: alto según la pantalla (130 a 280px, en px para que no crezca si se agranda la letra), así el botón entra sin bajar */}
            <div className="relative bg-gradient-to-br from-amber-100 via-orange-100 to-rose-100 max-lg:h-[clamp(130px,calc(100vh-530px),280px)] max-lg:supports-[height:100svh]:h-[clamp(130px,calc(100svh-530px),280px)] lg:min-h-[240px] lg:flex-1">
                {/* Las tres fotos una arriba de la otra: se ve la del ejemplo actual (se funden al cambiar) */}
                {EJEMPLOS_RECETA.map((e, i) => (
                    <div key={e.nombre} className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${i === actual ? 'opacity-100' : 'opacity-0'}`} aria-hidden={i !== actual}>
                        <FotoOIlustracion
                            foto={e.foto}
                            cargaInmediata={i === 0}
                            sizes="(min-width: 1024px) 600px, (min-width: 640px) 576px, calc(100vw - 32px)"
                            respaldo={<IlustracionComida />}
                        />
                    </div>
                ))}
                {/* Cuál de los tres se ve (solo indica, no se toca) */}
                <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/25 px-2 py-1 backdrop-blur-sm" aria-hidden="true">
                    {EJEMPLOS_RECETA.map((e, i) => (
                        <span key={e.nombre} className={`h-1.5 rounded-full bg-white transition-all duration-300 ${i === actual ? 'w-4' : 'w-1.5 opacity-60'}`} />
                    ))}
                </div>
            </div>
            {/* key: al cambiar de ejemplo, los números entran con una animación corta */}
            <figcaption key={actual} className="px-4 py-2.5 animate-entrada motion-reduce:animate-none lg:px-6 lg:py-5" aria-hidden="true">
                <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-sm font-bold text-gray-900 lg:text-lg">
                            <Icono className={`h-4 w-4 flex-shrink-0 ${t.colorIcono} lg:h-5 lg:w-5`} aria-hidden="true" />
                            <span className="truncate">{t.nombre}</span>
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500 tabular-nums lg:hidden">
                            <span className="whitespace-nowrap">Costo {formatPesos(t.costo)}</span> · <span className="whitespace-nowrap">Precio {formatPesos(t.precio)}</span>
                        </p>
                    </div>
                    <div className="text-right lg:hidden">
                        <p className="text-xs font-semibold uppercase tracking-wide text-green-700">Ganancia</p>
                        <p className="flex items-center justify-end gap-1.5 whitespace-nowrap text-base font-black leading-tight text-green-600 tabular-nums">
                            {formatPesos(t.ganancia)}
                            <span className="rounded-full bg-green-100 px-1.5 py-0.5 text-xs leading-none text-green-700">{t.margen}%</span>
                        </p>
                    </div>
                    <p className="hidden text-sm text-gray-500 lg:block">{t.detalle}</p>
                </div>
                <div className="hidden lg:block">
                    <dl className="mt-4 grid grid-cols-3 gap-3">
                        <div className="rounded-2xl bg-orange-50 px-4 py-3">
                            <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Costo</dt>
                            <dd className="text-xl font-black text-gray-900 tabular-nums">{formatPesos(t.costo)}</dd>
                        </div>
                        <div className="rounded-2xl bg-orange-50 px-4 py-3">
                            <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Precio</dt>
                            <dd className="text-xl font-black text-gray-900 tabular-nums">{formatPesos(t.precio)}</dd>
                        </div>
                        <div className="rounded-2xl bg-green-50 px-4 py-3">
                            <dt className="text-xs font-semibold uppercase tracking-wide text-green-700">Ganancia</dt>
                            <dd className="flex items-center gap-x-1.5 text-xl font-black text-green-600 tabular-nums">
                                {formatPesos(t.ganancia)}
                                {/* En compus angostas no entra al lado: ahí el % lo cuenta la barra */}
                                <span className="hidden rounded-full bg-green-100 px-1.5 py-0.5 text-xs leading-none text-green-700 xl:inline-block">{t.margen}%</span>
                            </dd>
                        </div>
                    </dl>
                    <div className="mt-4 flex h-2.5 overflow-hidden rounded-full" aria-hidden="true">
                        <div className="h-full bg-orange-400" style={{ width: `${100 - t.margen}%` }} />
                        <div className="h-full bg-green-500" style={{ width: `${t.margen}%` }} />
                    </div>
                    <div className="mt-1 flex justify-between text-xs text-gray-500" aria-hidden="true">
                        <span>Costo</span>
                        <span>Ganancia</span>
                    </div>
                </div>
            </figcaption>
        </figure>
    );
}

// ─── Si te pasa alguna de estas ──────────────────────────────────────────────

function FotoProblema() {
    return (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-orange-100 via-rose-100 to-amber-100 shadow-lg shadow-orange-900/10 ring-1 ring-black/5 lg:h-full lg:min-h-[300px]">
            {/* En el celular, relleno invisible que le da forma 4:3 (en vez de aspect-ratio,
                que los iPhone con iOS 14 o anterior no entienden y dejaban la foto con alto 0) */}
            <div className="pb-[75%] lg:hidden" aria-hidden="true" />
            <FotoOIlustracion
                foto={FOTO_PROBLEMA}
                respaldo={<IlustracionComida iconos={[Receipt, Frown, Calculator]} />}
            />
        </div>
    );
}

// ─── Rosco de rubros ─────────────────────────────────────────────────────────

// Sección del rosco: los rubros alrededor de un círculo. Al pasar el mouse (o
// tocar) uno, su foto aparece en el centro con el nombre encima, el fondo de la
// sección se tiñe del color del rubro, el aro gira hacia ese lado y sale una
// onda desde la foto. Solo, avanza al rubro siguiente (en sentido horario) cada
// 5 segundos (pasar el mouse muestra un rubro y sigue desde ahí); se frena del
// todo cuando alguien toca o elige un rubro. Con "reducir movimiento" no avanza solo.
function RoscoRubros() {
    const [activo, setActivo] = useState(RUBROS[0].id);
    const [giro, setGiro] = useState(0);
    const [cambios, setCambios] = useState(0);
    const rubro = RUBROS.find(r => r.id === activo);
    const cantidad = RUBROS.length;

    const elegir = (id) => {
        if (id === activo) return;
        // El aro gira por el camino más corto (hasta media vuelta)
        let paso = RUBROS.findIndex(r => r.id === id) - RUBROS.findIndex(r => r.id === activo);
        if (paso > cantidad / 2) paso -= cantidad;
        if (paso < -cantidad / 2) paso += cantidad;
        setGiro(g => g + paso * (360 / cantidad));
        setCambios(c => c + 1);
        setActivo(id);
    };

    const [pausado, setPausado] = useState(prefiereMenosMovimiento);
    const elegirYPausar = (id) => {
        setPausado(true);
        elegir(id);
    };

    useEffect(() => {
        if (pausado) return;
        const t = setTimeout(() => {
            const i = RUBROS.findIndex(r => r.id === activo);
            elegir(RUBROS[(i + 1) % cantidad].id);
        }, 5000);
        return () => clearTimeout(t);
    }, [activo, pausado]);

    return (
        <section
            className="relative overflow-hidden py-16 md:py-20"
        >
            {/* A los costados: íconos del rubro elegido que flotan suave (cambian con el rubro) */}
            <div className="pointer-events-none absolute inset-0 hidden md:block" aria-hidden="true">
                {COSTADOS_ROSCO.map((p, i) => {
                    const Icon = ICONOS_RUBRO[rubro.logoIcon];
                    return (
                        <span key={i} className={`absolute animate-flotar motion-reduce:animate-none ${p.compu ? 'hidden lg:block' : ''}`} style={{ ...p.lugar, animationDelay: `${i * -1.3}s` }}>
                            <span
                                key={activo}
                                className={`grid place-items-center rounded-full bg-white/80 shadow-lg ring-1 ring-black/5 animate-pop motion-reduce:animate-none ${p.tam}`}
                                style={{ color: `rgb(${COLOR_RUBRO[activo]})`, animationDelay: `${i * 60}ms`, rotate: `${p.giro}deg` }}
                            >
                                <Icon className="h-1/2 w-1/2" />
                            </span>
                        </span>
                    );
                })}
            </div>
            <div className="relative mx-auto flex max-w-6xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
                <Reveal>
                    <h2 className="text-balance text-3xl font-bold text-gray-900 md:text-5xl">
                        Para emprendimientos <span className="whitespace-nowrap text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">como el tuyo</span>
                    </h2>
                    <LineaTitulo />
                    <p className="mt-4 text-base text-gray-600 md:text-lg">Elegí tu rubro.</p>
                </Reveal>

                <div className="relative mt-8 w-full max-w-[340px] sm:mt-10 sm:max-w-[440px] lg:max-w-[500px]">
                    {/* Relleno invisible que hace el rosco cuadrado (alto = ancho). No usamos
                        aspect-ratio: los iPhone con iOS 14 o anterior no lo entienden y el rosco
                        quedaba con alto 0, o sea, desaparecía */}
                    <div className="pb-[100%]" aria-hidden="true" />
                    {/* Fondo: un resplandor del color del rubro elegido, que se funde al cambiar */}
                    <div className="pointer-events-none absolute -inset-[18%]" aria-hidden="true">
                        {RUBROS.map(r => (
                            <div
                                key={r.id}
                                className={`absolute inset-0 rounded-full transition-opacity duration-700 motion-reduce:transition-none ${r.id === activo ? 'opacity-100' : 'opacity-0'}`}
                                style={{ background: `radial-gradient(closest-side, rgb(${COLOR_RUBRO[r.id]} / 0.42), rgb(${COLOR_RUBRO[r.id]} / 0.2) 55%, rgb(${COLOR_RUBRO[r.id]} / 0) 100%)` }}
                            />
                        ))}
                    </div>

                    {/* Aro que une los rubros: gira un poco con cada cambio */}
                    <div
                        className="absolute inset-[11%] rounded-full border-2 border-dashed border-orange-300 transition-transform duration-700 ease-out motion-reduce:transition-none"
                        style={{ transform: `rotate(${giro}deg)` }}
                        aria-hidden="true"
                    />

                    {/* Onda que sale de la foto en cada cambio (se vuelve a crear con la key) */}
                    {cambios > 0 && (
                        <div
                            key={cambios}
                            className="pointer-events-none absolute inset-[23%] animate-onda rounded-full border-4 opacity-0 motion-reduce:hidden min-[360px]:inset-[22%]"
                            style={{ borderColor: `rgb(${COLOR_RUBRO[activo]})` }}
                            aria-hidden="true"
                        />
                    )}

                    {/* Centro: la foto del rubro elegido (se funden al cambiar) */}
                    <div className="absolute inset-[23%] overflow-hidden rounded-full bg-gradient-to-br from-amber-100 via-orange-100 to-rose-100 shadow-xl shadow-orange-900/15 ring-4 ring-white min-[360px]:inset-[22%]">
                        {RUBROS.map(r => {
                            const Icon = ICONOS_RUBRO[r.logoIcon];
                            return (
                                <div
                                    key={r.id}
                                    className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${r.id === activo ? 'opacity-100' : 'opacity-0'}`}
                                    aria-hidden={r.id !== activo}
                                >
                                    <FotoOIlustracion
                                        foto={FOTOS_RUBRO[r.id]}
                                        respaldo={
                                            <div className={`absolute inset-0 grid place-items-center bg-gradient-to-br ${r.gradient}`}>
                                                <Icon className="h-1/3 w-1/3 text-white" aria-hidden="true" />
                                            </div>
                                        }
                                    />
                                </div>
                            );
                        })}
                    </div>

                    {/* Nombre del rubro elegido, como etiqueta sobre la parte de abajo de la foto */}
                    <span className="pointer-events-none absolute left-1/2 top-[69%] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-gray-900 shadow-lg ring-1 ring-black/5 min-[360px]:top-[71%] min-[360px]:px-3.5 min-[360px]:py-1.5 min-[360px]:text-sm sm:text-base" aria-hidden="true">
                        {rubro.name}
                    </span>

                    {/* Los rubros alrededor */}
                    {RUBROS.map((r, i) => {
                        const angulo = ((-90 + (360 / cantidad) * i) * Math.PI) / 180;
                        const x = 50 + 39 * Math.cos(angulo);
                        const y = 50 + 39 * Math.sin(angulo);
                        const arriba = Math.sin(angulo) < -0.2; // en la mitad de arriba, el nombre va arriba del ícono
                        const Icon = ICONOS_RUBRO[r.logoIcon];
                        const elegido = r.id === activo;
                        return (
                            <button
                                key={r.id}
                                type="button"
                                aria-pressed={elegido}
                                aria-label={r.name}
                                onMouseEnter={() => elegir(r.id)}
                                onFocus={() => elegirYPausar(r.id)}
                                onClick={() => elegirYPausar(r.id)}
                                className="group absolute -translate-x-1/2 -translate-y-1/2 rounded-full outline-none"
                                style={{ left: `${x}%`, top: `${y}%` }}
                            >
                                {/* Con teclado el foco se ve como un anillo azul (separado del naranja de "elegido") */}
                                <span className={`grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br ${r.gradient} text-white shadow-md transition-transform duration-200 group-focus-visible:ring-4 group-focus-visible:ring-blue-500 group-focus-visible:ring-offset-2 min-[360px]:h-12 min-[360px]:w-12 sm:h-14 sm:w-14 ${elegido ? 'scale-110 ring-4 ring-orange-300' : 'ring-2 ring-white hover:scale-105'}`}>
                                    <Icon className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
                                </span>
                                {/* El nombre va por fuera (arriba o abajo del ícono) sin correr el ícono de su lugar */}
                                <span className={`absolute left-1/2 block -translate-x-1/2 whitespace-nowrap rounded-full px-1 py-0.5 text-[10px] font-semibold shadow-sm min-[360px]:px-1.5 min-[360px]:text-[11px] sm:px-2 sm:text-xs ${arriba ? 'bottom-full mb-2 sm:mb-2.5' : 'top-full mt-2 sm:mt-2.5'} ${elegido ? 'bg-white text-gray-900 ring-1 ring-orange-300' : 'bg-white text-gray-700'}`} aria-hidden="true">
                                    {r.name}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

// ─── Lo que vas a saber ──────────────────────────────────────────────────────

// Ingredientes que salta el gorro de cocinero (--tx/--ty: hacia dónde salen)
const INGREDIENTES = [
    { Icono: Egg, clase: '[--tx:-17px] [--ty:-14px]' },
    { Icono: Wheat, clase: '[--tx:0px] [--ty:-21px]' },
    { Icono: Cherry, clase: '[--tx:17px] [--ty:-14px]' },
];

// Ícono de cada cartel con su animación. Se mueve apenas aparece el cartel y
// después cada tanto (no todo el tiempo). Con "reducir movimiento" queda quieto.
function IconoAnimado({ tipo, espera }) {
    if (tipo === 'receta') {
        // El gorro da un saltito y salen volando los ingredientes
        return (
            <>
                {INGREDIENTES.map(({ Icono, clase }) => (
                    <Icono key={clase} className={`absolute left-1/2 top-1/2 -ml-1.5 -mt-1.5 h-3 w-3 opacity-0 group-data-[visible=true]:animate-ingrediente motion-reduce:hidden ${clase}`} style={espera} />
                ))}
                <ChefHat className="h-7 w-7 group-data-[visible=true]:animate-saltito motion-reduce:!animate-none" style={espera} />
            </>
        );
    }
    if (tipo === 'precio') {
        // La etiqueta se balancea colgada de su agujerito
        return <Tag className="h-7 w-7 origin-[29%_29%] group-data-[visible=true]:animate-balanceo motion-reduce:!animate-none" style={espera} />;
    }
    if (tipo === 'inflacion') {
        // Las flechas dan una vuelta: se recalcula solo
        return <RefreshCw className="h-7 w-7 group-data-[visible=true]:animate-giro motion-reduce:!animate-none" style={espera} />;
    }
    if (tipo === 'ganancia') {
        // Cae una moneda en el chanchito
        return (
            <>
                <span className="absolute left-[37%] top-1 h-2.5 w-2.5 rounded-full bg-yellow-300 opacity-0 ring-1 ring-yellow-600 group-data-[visible=true]:animate-moneda motion-reduce:hidden" style={espera} />
                <PiggyBank className="h-7 w-7 origin-bottom group-data-[visible=true]:animate-chanchito motion-reduce:!animate-none" style={espera} />
            </>
        );
    }
    // presupuesto: sale volando un avioncito de papel desde el documento
    return (
        <>
            <Send className="absolute right-1 top-1.5 h-3.5 w-3.5 opacity-0 group-data-[visible=true]:animate-avion motion-reduce:hidden" style={espera} />
            <FileText className="h-7 w-7 group-data-[visible=true]:animate-hoja motion-reduce:!animate-none" style={espera} />
        </>
    );
}

// Cartel de una funcionalidad: sobre color, el ícono animado y el título; abajo,
// la explicación.
function TarjetaCartel({ funcion, indice, className = '' }) {
    const Marca = funcion.marca;
    const delay = (indice % 3) * 70;
    // En la compu se ven varios a la vez: cada uno arranca en su turno
    const espera = { animationDelay: `${0.4 + (indice % 3) * 0.6}s` };
    return (
        <Reveal delay={delay} className={`group ${className}`}>
            <div className="flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-md shadow-blue-900/5 ring-1 ring-black/5 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-blue-900/15 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
            <div className={`relative flex items-center gap-4 overflow-hidden bg-gradient-to-br ${funcion.color} px-5 py-5 pr-12 text-white sm:py-6`}>
                <span className="absolute right-4 top-3 text-xs font-black tracking-wider text-white/70" aria-hidden="true">{String(indice + 1).padStart(2, '0')}</span>
                <span
                    className="relative grid h-14 w-14 flex-shrink-0 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/30 group-data-[visible=true]:animate-pop motion-reduce:!animate-none"
                    style={{ animationDelay: `${delay + 150}ms` }}
                    aria-hidden="true"
                >
                    <IconoAnimado tipo={funcion.animacion} espera={espera} />
                </span>
                <h3 className="relative min-w-0 flex-1 text-balance text-lg font-extrabold leading-tight sm:text-xl">{funcion.titulo}</h3>
                {/* Ícono grande de fondo, como marca de agua */}
                <Marca className="pointer-events-none absolute -bottom-5 -right-4 h-28 w-28 text-white/10" aria-hidden="true" />
            </div>
            <div className="flex-1 p-5">
                <p className="text-sm leading-relaxed text-gray-600 md:text-base">{funcion.texto}</p>
            </div>
            </div>
        </Reveal>
    );
}

// ─── Comunidad ───────────────────────────────────────────────────────────────

// Ícono de Instagram (mismo SVG que antes). Cada copia usa su propio id de
// degradado, para no repetir ids en la página.
function InstagramIcon({ className }) {
    const idDegradado = `ig-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className} aria-hidden="true">
            <linearGradient id={idDegradado} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fd5" />
                <stop offset="50%" stopColor="#ff543e" />
                <stop offset="100%" stopColor="#c837ab" />
            </linearGradient>
            <path fill={`url(#${idDegradado})`} d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 1.5A4.25 4.25 0 0 0 3.5 7.75v8.5A4.25 4.25 0 0 0 7.75 20.5h8.5A4.25 4.25 0 0 0 20.5 16.25v-8.5A4.25 4.25 0 0 0 16.25 3.5h-8.5zm4.25 3.25a5.25 5.25 0 1 1 0 10.5 5.25 5.25 0 0 1 0-10.5zm0 1.5a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5zm5.13.88a1.13 1.13 0 1 1-2.25 0 1.13 1.13 0 0 1 2.25 0z" />
        </svg>
    );
}

// ─── Landing ─────────────────────────────────────────────────────────────────

export default function Landing() {
    useScrollToHashOnLoad();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const botonMenuRef = useRef(null);
    const botonCerrarMenuRef = useRef(null);
    const menuEstuvoAbierto = useRef(false);

    // Menú del celular: frena el scroll de atrás, se cierra con Escape y el foco
    // va al botón de cerrar (y al cerrarlo, vuelve al botón ☰)
    useEffect(() => {
        if (!mobileMenuOpen) {
            if (menuEstuvoAbierto.current) {
                menuEstuvoAbierto.current = false;
                botonMenuRef.current?.focus({ preventScroll: true });
            }
            return;
        }
        menuEstuvoAbierto.current = true;
        document.body.style.overflow = 'hidden';
        botonCerrarMenuRef.current?.focus({ preventScroll: true });
        const alApretarTecla = (e) => {
            if (e.key === 'Escape') setMobileMenuOpen(false);
        };
        document.addEventListener('keydown', alApretarTecla);
        return () => {
            document.body.style.overflow = 'unset';
            document.removeEventListener('keydown', alApretarTecla);
        };
    }, [mobileMenuOpen]);

    const scrollToSection = (id) => {
        const ir = () => document.querySelector(id)?.scrollIntoView({ behavior: comportamientoScroll() });
        if (mobileMenuOpen) {
            // Espera a que se cierre el menú
            setMobileMenuOpen(false);
            setTimeout(ir, 350);
        } else {
            ir();
        }
    };

    const irArriba = () => window.scrollTo({ top: 0, behavior: comportamientoScroll() });

    const navLinks = [
        { id: '#funciones', label: 'Beneficios', icon: Calculator },
        { id: '#comunidad', label: 'Comunidad', icon: Users },
        { id: '#faq', label: 'Preguntas', icon: HelpCircle },
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-sky-200 via-sky-100 to-blue-200 overflow-x-hidden">
            {/* NAVBAR */}
            {/* En el celular la barra mide 60px (en la compu 80px) para dejar lugar a la foto del hero.
                Compu: logo y al lado las secciones; a la derecha Iniciar sesión + Crear cuenta.
                Celular: logo, Crear cuenta (siempre a mano) y el botón de menú. */}
            <nav inert={mobileMenuOpen} className="fixed top-0 left-0 right-0 z-50 w-full h-[60px] min-[1001px]:h-20 border-b border-sky-200 bg-white/95 shadow-sm shadow-sky-900/5 backdrop-blur">
                <div className="max-w-7xl mx-auto h-full flex items-center gap-3 px-4 min-[1001px]:px-6">
                    <button
                        onClick={irArriba}
                        className="flex-shrink-0 rounded-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
                        aria-label="Ir arriba"
                    >
                        <img src="/logo-completo.webp" width="480" height="147" alt="Mi Gestión Contable" className="h-9 w-auto min-[1001px]:h-11" />
                    </button>

                    {/* Compu: secciones */}
                    <div className="flex max-[1000px]:hidden ml-6 items-center gap-2">
                        {navLinks.map(link => (
                            <button
                                key={link.id}
                                onClick={() => scrollToSection(link.id)}
                                className="rounded-full border-2 border-blue-300 bg-white px-4 py-2 text-[15px] font-semibold text-slate-700 shadow-sm transition hover:bg-blue-50 hover:text-blue-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-200"
                            >
                                {link.label}
                            </button>
                        ))}
                    </div>

                    {/* Compu: cuenta */}
                    <div className="flex max-[1000px]:hidden ml-auto flex-shrink-0 items-center gap-2">
                        <Link
                            to="/login"
                            className="rounded-full border-2 border-blue-300 bg-white px-5 py-2 text-[15px] font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50"
                        >
                            Iniciar sesión
                        </Link>
                        <Link
                            to="/register"
                            className="group flex items-center gap-2 rounded-full border-2 border-blue-300 bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2 text-[15px] font-bold text-white shadow-md shadow-purple-600/25 transition hover:shadow-lg hover:shadow-purple-600/30 active:scale-[0.98]"
                        >
                            Crear cuenta gratis
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                        </Link>
                    </div>

                    {/* Celular: Crear cuenta y el menú */}
                    <div className="ml-auto flex items-center gap-2 min-[1001px]:hidden">
                        <Link
                            to="/register"
                            className="whitespace-nowrap rounded-full border-2 border-blue-300 bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-1.5 text-sm font-bold text-white shadow-md shadow-purple-600/20 active:scale-95 max-[359px]:hidden"
                        >
                            Crear cuenta
                        </Link>
                        <button
                            ref={botonMenuRef}
                            className="grid h-10 w-10 place-items-center rounded-xl border-2 border-blue-300 bg-white text-blue-700 shadow-sm transition hover:bg-blue-50 hover:text-blue-700 active:scale-95"
                            onClick={() => setMobileMenuOpen(true)}
                            aria-label="Abrir menú"
                            aria-expanded={mobileMenuOpen}
                            aria-controls="menu-movil"
                        >
                            <Menu className="h-6 w-6" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </nav>

            <div className="h-[60px] min-[1001px]:h-20"></div>

            {/* MENÚ MOBILE */}
            {/* Cerrado queda fuera de pantalla: sin sombra (si no, la sombra se veía como
                una franja gris en el borde derecho) e invisible (no se puede tabular a sus links). */}
            <div
                id="menu-movil"
                role="dialog"
                aria-modal="true"
                aria-label="Menú"
                className={`fixed top-0 right-0 z-[60] h-full w-80 max-w-[85vw] bg-white transition-all duration-300 ${mobileMenuOpen ? 'translate-x-0 shadow-2xl visible' : 'translate-x-full shadow-none invisible'} flex flex-col`}
                aria-hidden={!mobileMenuOpen}
            >
                <div className="flex h-[60px] flex-shrink-0 items-center justify-between border-b border-sky-100 px-4">
                    <button
                        onClick={() => { irArriba(); setMobileMenuOpen(false); }}
                        className="rounded-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
                        aria-label="Ir arriba"
                    >
                        <img src="/logo-completo.webp" width="480" height="147" alt="Mi Gestión Contable" className="h-9 w-auto" />
                    </button>
                    <button ref={botonCerrarMenuRef} onClick={() => setMobileMenuOpen(false)} className="grid h-10 w-10 place-items-center rounded-xl border-2 border-blue-300 text-blue-700 transition hover:bg-blue-50 active:scale-95" aria-label="Cerrar menú">
                        <X className="h-6 w-6" aria-hidden="true" />
                    </button>
                </div>

                {/* Secciones */}
                <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4">
                    {navLinks.map(link => {
                        const Icon = link.icon;
                        return (
                            <button key={link.id} onClick={() => scrollToSection(link.id)} className="flex w-full items-center gap-3 rounded-xl border-2 border-blue-300 bg-white px-3 py-2.5 text-left shadow-sm text-base font-semibold text-slate-800 transition hover:bg-blue-50 active:bg-blue-100">
                                <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600" aria-hidden="true">
                                    <Icon className="h-5 w-5" />
                                </span>
                                <span className="flex-1">{link.label}</span>
                                <ChevronRight className="h-5 w-5 text-slate-400" aria-hidden="true" />
                            </button>
                        );
                    })}
                </div>

                {/* Cuenta */}
                <div className="flex-shrink-0 space-y-2.5 border-t border-sky-100 px-4 py-4">
                    <Link
                        to="/register"
                        className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-blue-300 bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-3 text-base font-bold text-white shadow-md shadow-purple-600/20 active:scale-[0.98]"
                        onClick={() => setMobileMenuOpen(false)}
                    >
                        <UserPlus className="h-5 w-5" aria-hidden="true" /> Crear cuenta gratis
                    </Link>
                    <Link
                        to="/login"
                        className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-blue-300 bg-white px-5 py-3 text-base font-semibold text-blue-700 transition hover:bg-slate-50 active:scale-[0.98]"
                        onClick={() => setMobileMenuOpen(false)}
                    >
                        <LogIn className="h-5 w-5" aria-hidden="true" /> Iniciar sesión
                    </Link>
                    <a href="https://www.instagram.com/migestion.contable/" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 pt-2 text-sm font-semibold text-slate-600">
                        <InstagramIcon className="h-5 w-5" /> @migestion.contable
                    </a>
                </div>
            </div>

            {mobileMenuOpen && (
                <div
                    className="fixed inset-0 z-[55] bg-black/50 backdrop-blur-sm"
                    onClick={() => setMobileMenuOpen(false)}
                />
            )}

            <main inert={mobileMenuOpen}>
                {/* 1. HERO: ficha de receta arriba de todo (en la compu, a la derecha y del mismo alto que el texto) */}
                <section className="pt-3 pb-10 sm:pt-6 md:pb-14 lg:pt-14 lg:pb-20">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="mx-auto grid max-w-xl grid-cols-1 lg:max-w-none lg:grid-cols-2 lg:gap-14 xl:gap-20">
                            <div className="mt-4 lg:mt-0 lg:flex lg:flex-col lg:justify-center">
                                <EtiquetaRubros />
                                <h1 className="mt-3 text-balance text-[clamp(1.75rem,7.6vw,2.25rem)] font-extrabold leading-[1.12] tracking-tight text-gray-900 lg:mt-4 lg:text-5xl lg:leading-[1.08] xl:text-[3.5rem]">
                                    ¿Sabés cuánto ganás <span className="whitespace-nowrap text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">de verdad</span> con cada cosa que vendés?
                                </h1>
                                <ul className="mt-4 space-y-2 lg:mt-6 lg:space-y-3">
                                    {RESUMEN_HERO.map(({ icon: Icon, texto }) => (
                                        <li key={texto} className="flex items-start gap-2.5 text-pretty text-sm leading-snug text-gray-700 sm:text-base lg:text-lg">
                                            <span className="grid h-6 w-6 flex-shrink-0 place-items-center rounded-lg bg-orange-100 text-orange-600 lg:h-7 lg:w-7" aria-hidden="true">
                                                <Icon className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
                                            </span>
                                            {texto}
                                        </li>
                                    ))}
                                </ul>
                                <div className="mt-4 lg:mt-8">
                                    <Link
                                        to="/register"
                                        className="w-full sm:w-auto sm:inline-flex bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 md:px-8 py-4 rounded-full hover:from-blue-700 hover:to-purple-700 transition-all flex items-center justify-center gap-2 md:gap-3 text-base md:text-lg font-bold shadow-lg shadow-purple-600/25 hover:shadow-xl hover:scale-105"
                                    >
                                        Crear mi cuenta gratis
                                        <ArrowRight className="h-5 w-5 md:h-6 md:w-6" aria-hidden="true" />
                                    </Link>
                                </div>
                            </div>

                            <div className="order-first lg:order-last lg:flex lg:flex-col">
                                <FichaReceta />
                            </div>
                        </div>
                    </div>
                </section>

                {/* 2. EL PROBLEMA (desde la compu, la foto al lado de las frases) */}
                <section className="py-16 md:py-20">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                        <Reveal className="text-center mb-8 md:mb-12">
                            <h2 className="text-balance text-3xl md:text-5xl font-bold text-gray-900">
                                Si te pasa alguna de estas, <span className="whitespace-nowrap text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">esto es para vos</span>
                            </h2>
                            <LineaTitulo />
                        </Reveal>
                        <div className="grid grid-cols-1 gap-4 mb-10 md:mb-12 md:gap-6 lg:grid-cols-5">
                            <Reveal className="lg:col-span-2">
                                <FotoProblema />
                            </Reveal>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-3 lg:grid-cols-1 md:gap-4">
                                {PROBLEMAS.map((problema, idx) => {
                                    const Icon = problema.icon;
                                    return (
                                        <Reveal key={idx} delay={idx * 70}>
                                            <div className="bg-white rounded-2xl p-5 shadow-sm border-2 border-orange-100 flex items-start gap-3 h-full">
                                                <div className="bg-gradient-to-br from-orange-100 to-rose-100 rounded-xl p-2 flex-shrink-0">
                                                    <Icon className="h-5 w-5 text-orange-500" aria-hidden="true" />
                                                </div>
                                                <p className="text-gray-800 text-base md:text-lg leading-snug">{problema.texto}</p>
                                            </div>
                                        </Reveal>
                                    );
                                })}
                            </div>
                        </div>
                        <Reveal className="text-center max-w-3xl mx-auto">
                            <p className="text-lg md:text-2xl text-gray-700 leading-relaxed">
                                No es que estés haciendo algo mal. Nadie te enseñó a calcular esto.{' '}
                                <span className="font-bold text-blue-700">Para eso hicimos Mi Gestión Contable.</span>
                            </p>
                        </Reveal>
                    </div>
                </section>

                {/* 3. PARA EMPRENDIMIENTOS COMO EL TUYO (rosco de rubros, centrado; la sección está en RoscoRubros) */}
                <RoscoRubros />

                {/* 4. ASÍ TE AYUDA (beneficios: carteles animados) */}
                <section id="funciones" style={sectionScrollMarginStyle} className="py-16 md:py-20">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                        <Reveal className="text-center mb-10 md:mb-14">
                            <h2 className="text-balance text-3xl md:text-5xl font-bold text-gray-900">
                                Así te ayuda <span className="whitespace-nowrap text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">Mi Gestión Contable</span>
                            </h2>
                            <LineaTitulo />
                        </Reveal>
                        {/* Celular: uno abajo del otro. Tablet: de a dos. Compu: tres arriba y dos centrados abajo. */}
                        <div className="mx-auto grid max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2 lg:max-w-none lg:grid-cols-6 lg:gap-5">
                            {FUNCIONES.map((funcion, idx) => (
                                <TarjetaCartel
                                    key={funcion.titulo}
                                    funcion={funcion}
                                    indice={idx}
                                    className={[
                                        'lg:col-span-2',
                                        idx === 3 ? 'lg:col-start-2' : '',
                                        idx === FUNCIONES.length - 1 ? 'sm:col-span-2 sm:mx-auto sm:w-full sm:max-w-[calc(50%-0.5rem)] lg:col-span-2 lg:max-w-none' : '',
                                    ].join(' ')}
                                />
                            ))}
                        </div>
                    </div>
                </section>

                {/* 5. COMUNIDAD FUNDADORA */}
                <section id="comunidad" style={sectionScrollMarginStyle} className="py-16 md:py-20">
                    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                        <Reveal className="relative text-center mb-10 md:mb-12">
                            <FichasFlotantes
                                fichas={[
                                    { contenido: <Rocket className="h-10 w-10" />, clase: 'left-0 top-4 h-20 w-20 -rotate-6 rounded-3xl bg-gradient-to-br from-orange-400 to-rose-500 shadow-rose-900/20' },
                                    { contenido: <Heart className="h-5 w-5" />, clase: 'left-24 top-24 h-11 w-11 rotate-6 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600' },
                                    { contenido: <Users className="h-7 w-7" />, clase: 'right-2 top-0 h-14 w-14 rotate-6 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600' },
                                    { contenido: <Sparkles className="h-5 w-5" />, clase: 'right-20 top-20 h-11 w-11 -rotate-3 rounded-2xl bg-gradient-to-br from-emerald-400 to-green-600' },
                                ]}
                            />
                            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-200 to-rose-200 text-orange-900 px-4 py-1.5 rounded-full font-black text-xs md:text-sm shadow mb-4">
                                <Sparkles className="h-4 w-4" aria-hidden="true" />
                                COMUNIDAD FUNDADORA
                            </div>
                            <h2 className="text-balance text-3xl md:text-5xl font-bold text-gray-900 mb-4">
                                Estamos empezando y queremos hacerlo <span className="whitespace-nowrap text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">con vos</span>
                            </h2>
                            <p className="text-pretty text-base md:text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
                                Mi Gestión Contable no salió de una oficina. Creció con los pedidos de una emprendedora real y queremos que siga creciendo así. Por eso buscamos a los primeros emprendedores gastronómicos que se animen a usarla y a contarnos qué le falta.
                            </p>
                        </Reveal>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                            {BENEFICIOS_FUNDADORES.map((beneficio, idx) => (
                                <Reveal key={beneficio.titulo} delay={idx * 100} className="group h-full">
                                    <div className={`relative h-full overflow-hidden rounded-3xl border-2 ${beneficio.borde} bg-white px-6 pb-7 pt-9 text-center shadow-lg shadow-orange-900/10 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-orange-900/15 motion-reduce:transition-none motion-reduce:hover:translate-y-0`}>
                                        {/* Franja de color arriba y número grande de fondo */}
                                        <div className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${beneficio.franja}`} aria-hidden="true" />
                                        <span className="absolute right-5 top-3 text-5xl font-black text-gray-100" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
                                        <div
                                            className={`relative mx-auto mb-5 grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br ${beneficio.fondo} text-4xl shadow-inner ring-4 ring-white transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 group-data-[visible=true]:animate-pop motion-reduce:!animate-none motion-reduce:transition-none`}
                                            style={{ animationDelay: `${idx * 100 + 200}ms` }}
                                            aria-hidden="true"
                                        >
                                            {beneficio.emoji}
                                        </div>
                                        <h3 className="relative mb-2 text-lg font-black text-gray-900 md:text-xl">{beneficio.titulo}</h3>
                                        <p className="relative text-sm leading-relaxed text-gray-700 md:text-base">{beneficio.texto}</p>
                                    </div>
                                </Reveal>
                            ))}
                        </div>
                        <Reveal className="mt-8 text-center md:mt-10">
                            {/* El trato: como una nota con borde punteado */}
                            <div className="mx-auto mb-7 flex max-w-2xl items-center gap-4 rounded-2xl border-2 border-dashed border-orange-300 bg-white/80 px-5 py-4 text-left shadow-sm">
                                <span className="grid h-12 w-12 flex-shrink-0 -rotate-6 place-items-center rounded-2xl bg-gradient-to-br from-orange-400 to-rose-500 text-white shadow-md" aria-hidden="true">
                                    <HeartHandshake className="h-6 w-6" />
                                </span>
                                <p className="text-pretty text-base italic text-gray-700 md:text-lg">
                                    <span className="font-semibold text-gray-900">A cambio te pedimos una sola cosa.</span> Que la uses de verdad y nos cuentes cómo te va.
                                </p>
                            </div>
                            <Link
                                to="/register"
                                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 whitespace-nowrap px-5 py-4 text-[15px] font-bold text-white shadow-lg shadow-purple-600/25 transition-all hover:scale-105 hover:from-blue-700 hover:to-purple-700 min-[360px]:px-8 min-[360px]:text-base sm:inline-flex sm:w-auto md:text-lg"
                            >
                                Quiero ser de los primeros
                                <ArrowRight className="h-5 w-5" aria-hidden="true" />
                            </Link>
                        </Reveal>
                    </div>
                </section>

                {/* 6. LA COMUNIDAD: el chat del grupo de WhatsApp */}
                <section className="py-16 md:py-20 bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-72 h-72 bg-blue-500 rounded-full opacity-10 blur-3xl"></div>
                    <div className="absolute bottom-0 right-0 w-72 h-72 bg-purple-500 rounded-full opacity-10 blur-3xl"></div>
                    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative">
                        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-16">
                            <Reveal className="text-center lg:text-left">
                                <img
                                    src={FOTO_COMUNIDAD}
                                    alt="Logo de la Comunidad Mi Gestión Contable"
                                    width="320"
                                    height="320"
                                    loading="lazy"
                                    className="mx-auto h-20 w-20 rounded-full shadow-xl shadow-black/30 ring-4 ring-white/15 md:h-24 md:w-24 lg:mx-0"
                                />
                                <h2 className="mt-5 text-balance text-3xl md:text-5xl font-bold text-white">No estás solo en esto</h2>
                                <p className="mt-4 text-base md:text-xl text-blue-100 leading-relaxed">
                                    Emprender en gastronomía tiene un montón de preguntas que nadie te responde. En el grupo nos ayudamos entre todos.
                                </p>
                                <ul className="mx-auto mt-6 max-w-md space-y-4 text-left lg:mx-0">
                                    {PUNTOS_GRUPO.map(({ icon: Icon, titulo, texto }) => (
                                        <li key={titulo} className="flex items-start gap-3">
                                            <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl bg-white/10 text-green-300 ring-1 ring-white/15" aria-hidden="true">
                                                <Icon className="h-5 w-5" />
                                            </span>
                                            <p className="text-pretty text-base leading-snug text-blue-100 md:text-lg">
                                                <span className="font-semibold text-white">{titulo}</span> {texto}
                                            </p>
                                        </li>
                                    ))}
                                </ul>
                                <Link
                                    to="/register"
                                    className="mt-8 flex w-full items-center justify-center gap-2 rounded-full bg-green-700 px-8 py-4 text-base font-bold text-white shadow-lg shadow-black/30 transition-all hover:scale-105 hover:bg-green-800 sm:inline-flex sm:w-auto md:text-lg"
                                >
                                    Crear mi cuenta y sumarme
                                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
                                </Link>
                            </Reveal>
                            <Reveal delay={100}>
                                <ChatGrupo />
                            </Reveal>
                        </div>
                    </div>
                </section>

                {/* 7. PREGUNTAS FRECUENTES */}
                <section id="faq" style={sectionScrollMarginStyle} className="relative overflow-hidden py-16 md:py-20">
                    <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-orange-200/40 blur-3xl" aria-hidden="true"></div>
                    <div className="absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-purple-200/50 blur-3xl" aria-hidden="true"></div>
                    <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                        <Reveal className="relative mb-10 text-center md:mb-12">
                            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-100 to-purple-100 px-4 py-1.5 text-xs font-black text-blue-800 shadow-sm md:text-sm">
                                <HelpCircle className="h-4 w-4" aria-hidden="true" />
                                ¿TENÉS DUDAS?
                            </div>
                            <h2 className="text-3xl font-bold text-gray-900 md:text-5xl">
                                Preguntas <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">frecuentes</span>
                            </h2>
                            <LineaTitulo />
                            {/* Burbujas que flotan a los costados del título (desde la tablet) */}
                            <div aria-hidden="true" className="hidden md:block">
                                <span className="absolute left-0 top-2 grid h-20 w-20 -rotate-6 place-items-center rounded-3xl bg-gradient-to-br from-blue-600 to-purple-600 text-5xl font-black text-white shadow-xl shadow-purple-900/20 animate-flotar motion-reduce:animate-none lg:left-[12%]">?</span>
                                <span className="absolute right-0 -top-2 grid h-14 w-14 rotate-6 place-items-center rounded-2xl bg-gradient-to-br from-orange-400 to-rose-500 text-white shadow-lg animate-flotar [animation-delay:-2s] motion-reduce:animate-none lg:right-[12%]">
                                    <MessageCircle className="h-7 w-7" />
                                </span>
                                <span className="absolute right-14 top-16 grid h-11 w-11 -rotate-3 place-items-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-2xl font-black text-white shadow-lg animate-flotar [animation-delay:-4s] motion-reduce:animate-none lg:right-[18%]">!</span>
                            </div>
                        </Reveal>
                        <Reveal delay={100}>
                            <FAQAccordion faqs={FAQS} />
                        </Reveal>
                    </div>
                </section>

                {/* 8. CIERRE */}
                <section className="py-16 md:py-20 bg-gradient-to-br from-blue-600 to-purple-700 text-white">
                    <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
                        <h2 className="text-3xl md:text-5xl font-bold mb-4 md:mb-6">Dejá de calcular a ojo</h2>
                        <p className="text-base md:text-xl text-blue-100 mb-8 md:mb-10">
                            Sumate a la comunidad fundadora y empezá a saber cuánto ganás de verdad.
                        </p>
                        <Link
                            to="/register"
                            className="inline-flex items-center gap-3 bg-white text-blue-600 px-8 md:px-10 py-4 md:py-5 rounded-full hover:bg-gray-100 transition-all text-lg md:text-xl font-bold shadow-2xl hover:scale-105"
                        >
                            Crear mi cuenta gratis
                            <ArrowRight className="h-6 w-6 md:h-7 md:w-7" aria-hidden="true" />
                        </Link>
                    </div>
                </section>
            </main>

            {/* FOOTER */}
            <footer inert={mobileMenuOpen} className="w-full border-t" style={{ background: '#e0f2fe', color: '#2563eb', borderColor: '#38bdf8' }}>
                <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
                        <div className="flex flex-col items-start">
                            <div className="bg-white rounded-lg shadow p-3 mb-3 flex items-center justify-center" style={{ height: '60px', width: '200px', border: '2px solid #38bdf8' }}>
                                <button
                                    type="button"
                                    onClick={irArriba}
                                    className="rounded-lg cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
                                    aria-label="Ir arriba"
                                >
                                    <img src="/logo-completo.webp" width="480" height="147" alt="Mi Gestión Contable" className="h-12 w-auto" />
                                </button>
                            </div>
                            <p className="text-xs mb-6 leading-relaxed max-w-xs text-slate-700">
                                Herramienta para emprendedores gastronómicos: costos, precios y ganancia real.
                            </p>
                            <div className="flex items-center mb-2 gap-4">
                                <h3 className="text-sm font-semibold text-slate-700">Redes Sociales</h3>
                                <a
                                    href="https://www.instagram.com/migestion.contable/"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label="Instagram de Mi Gestión Contable"
                                    className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors duration-200"
                                    style={{ background: '#fff' }}
                                >
                                    <InstagramIcon className="w-6 h-6" />
                                </a>
                            </div>
                        </div>

                        <div className="rounded-lg p-5 border" style={{ background: '#e0f2fe', borderColor: '#38bdf8' }}>
                            <h3 className="text-sm font-semibold text-blue-700 mb-4">Enlaces</h3>
                            <div className="grid grid-cols-2 gap-3 text-left">
                                {navLinks.map(link => (
                                    <button key={link.id} type="button" onClick={() => scrollToSection(link.id)} className="text-xs text-slate-700 leading-relaxed hover:text-blue-400 transition-colors bg-transparent border-none cursor-pointer text-left">{link.label}</button>
                                ))}
                                <Link to="/register" className="text-xs text-slate-700 leading-relaxed hover:text-blue-400 transition-colors">Crear cuenta</Link>
                                <Link to="/login" className="text-xs text-slate-700 leading-relaxed hover:text-blue-400 transition-colors">Iniciar Sesión</Link>
                            </div>
                        </div>

                        <div className="rounded-lg p-5 border" style={{ background: '#e0f2fe', borderColor: '#38bdf8' }}>
                            <h3 className="text-sm font-semibold text-blue-700 mb-4">Legal</h3>
                            <div className="space-y-3">
                                <a href="/terminos?from=landing" className="block text-xs text-slate-700 leading-relaxed hover:text-blue-400 transition-colors">Términos y Condiciones</a>
                                <a href="/privacidad?from=landing" className="block text-xs text-slate-700 leading-relaxed hover:text-blue-400 transition-colors">Política de Privacidad</a>
                            </div>
                        </div>

                        <div className="flex flex-col items-start rounded-lg p-5 border w-full" style={{ background: '#e0f2fe', borderColor: '#38bdf8' }}>
                            <h3 className="text-sm font-semibold text-blue-700 mb-2">¿Querés contactarnos?</h3>
                            <p className="text-xs text-slate-700 leading-relaxed mb-4">
                                Si tenés dudas sobre la herramienta, escribinos por WhatsApp.
                            </p>
                            <a
                                href={LINK_WHATSAPP_ANDRES}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 font-semibold px-4 py-2 rounded-lg transition-colors duration-200 text-sm shadow"
                                style={{ background: '#2563eb', color: '#fff' }}
                            >
                                <MessageCircle className="w-5 h-5" aria-hidden="true" />
                                Contactar
                            </a>
                        </div>
                    </div>

                    <div className="border-t my-8" style={{ borderColor: '#2563eb', borderWidth: '2px' }}></div>
                    <div className="text-center text-xs text-slate-700 leading-relaxed">
                        © {new Date().getFullYear()} <span className="font-semibold">Mi Gestión Contable</span>. Todos los derechos reservados.
                    </div>
                </div>
            </footer>
        </div>
    );
}
