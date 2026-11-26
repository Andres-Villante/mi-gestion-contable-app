// PantallaAcceso.jsx
// Marco común de Login y Registro, con el estilo de la Landing: fondo crema,
// azul y violeta del logo e íconos de gastronomía.
//   - Celular: logo arriba y el formulario.
//   - Compu: una sola tarjeta grande, con la frase y la tarjeta de recetas de
//     ejemplo (costo y ganancia) a la izquierda y el formulario a la derecha.
// También exporta Campo, el campo de formulario con su error debajo.

import React, { useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { EJEMPLOS_RECETA, formatPesos as pesos, useEjemploActual } from '../common/ejemplosReceta';


function Logo({ className = '' }) {
    return (
        <img src="/logo-completo.webp" width="480" height="147" alt="Mi Gestión Contable" className={`w-auto ${className}`} />
    );
}

// Mitad izquierda de la tarjeta en la compu: frase y tarjeta con las mismas
// tres recetas de ejemplo que el hero de la Landing, que pasan solas (no se
// mueven a mano)
function PanelDecorativo() {
    const actual = useEjemploActual();
    const t = EJEMPLOS_RECETA[actual];
    const Icono = t.Icono;
    return (
        <aside className="hidden lg:flex lg:flex-col lg:justify-center lg:border-r lg:border-gray-100 lg:pr-10 xl:pr-14" aria-hidden="true">
            <div className="w-full">
                <Logo className="h-11 xl:h-12 pcbaja:h-9 grande:h-14" />
                <h2 className="mt-5 text-balance text-4xl font-bold leading-tight text-gray-900 xl:text-5xl pcbaja:mt-3 pcbaja:text-3xl grande:text-6xl">
                    Empezá a saber <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">cuánto ganás de verdad</span>
                </h2>

                {/* Tarjeta de receta de ejemplo (como la del hero de la Landing) */}
                <figure className="mt-7 pcbaja:mt-5 overflow-hidden rounded-3xl bg-white shadow-xl shadow-indigo-900/10 ring-1 ring-black/5">
                    <div className="relative h-44 bg-gradient-to-br from-amber-100 via-orange-100 to-rose-100 xl:h-52 pcbaja:h-32 grande:h-72">
                        {EJEMPLOS_RECETA.map((e, i) => (
                            <img
                                key={e.nombre}
                                src={e.foto.src}
                                alt=""
                                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 motion-reduce:transition-none ${i === actual ? 'opacity-100' : 'opacity-0'}`}
                                style={{ objectPosition: e.foto.posicion }}
                                loading="lazy"
                            />
                        ))}
                        <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/25 px-2 py-1 backdrop-blur-sm">
                            {EJEMPLOS_RECETA.map((e, i) => (
                                <span key={e.nombre} className={`h-1.5 rounded-full bg-white transition-all duration-300 ${i === actual ? 'w-4' : 'w-1.5 opacity-60'}`} />
                            ))}
                        </div>
                    </div>
                    <figcaption key={actual} className="px-5 py-4 animate-entrada motion-reduce:animate-none">
                        <div className="flex items-center justify-between gap-3">
                            <p className="flex min-w-0 items-center gap-1.5 font-bold text-gray-900">
                                <Icono className={`h-4 w-4 flex-shrink-0 ${t.colorIcono}`} /> <span className="truncate">{t.nombre}</span>
                            </p>
                            <p className="flex-shrink-0 text-xs text-gray-500">{t.detalle}</p>
                        </div>
                        <dl className="mt-3 grid grid-cols-3 gap-2">
                            <div className="rounded-xl bg-orange-50 px-3 py-2">
                                <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Costo</dt>
                                <dd className="font-black tabular-nums text-gray-900">{pesos(t.costo)}</dd>
                            </div>
                            <div className="rounded-xl bg-orange-50 px-3 py-2">
                                <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Precio</dt>
                                <dd className="font-black tabular-nums text-gray-900">{pesos(t.precio)}</dd>
                            </div>
                            <div className="rounded-xl bg-green-50 px-3 py-2">
                                <dt className="text-[11px] font-semibold uppercase tracking-wide text-green-700">Ganancia</dt>
                                <dd className="font-black tabular-nums text-green-600">{pesos(t.ganancia)}</dd>
                            </div>
                        </dl>
                        <div className="mt-3 flex h-2 overflow-hidden rounded-full">
                            <div className="h-full bg-orange-400" style={{ width: `${100 - t.margen}%` }} />
                            <div className="h-full bg-green-500" style={{ width: `${t.margen}%` }} />
                        </div>
                    </figcaption>
                </figure>
            </div>
        </aside>
    );
}

// En la compu, si la tarjeta no entra en el alto de la ventana (pantalla baja o
// zoom del navegador), la achica lo justo para que entre: nunca hay que scrollear.
// En el celular no se usa (achicar los campos haría que el iPhone haga zoom al tocarlos).
function useEntrarEnLaVentana() {
    const zona = useRef(null);
    const tarjeta = useRef(null);
    const [escala, setEscala] = useState(1);
    const [alto, setAlto] = useState(null);

    useLayoutEffect(() => {
        const medir = () => {
            const z = zona.current, t = tarjeta.current;
            if (!z || !t) return;
            if (window.innerWidth < 1024) { setEscala(1); setAlto(null); return; }
            const natural = t.offsetHeight; // alto sin achicar
            const arriba = z.getBoundingClientRect().top + window.scrollY + parseFloat(getComputedStyle(z).paddingTop);
            const disponible = window.innerHeight - arriba - 16; // 16: margen de abajo de la pantalla
            const k = Math.min(1, disponible / natural);
            setEscala(k);
            setAlto(k < 1 ? Math.floor(natural * k) : null);
        };
        medir();
        // Se vuelve a medir si cambia el tamaño de la ventana o el contenido (ej. otro paso o un error)
        const obs = new ResizeObserver(medir);
        obs.observe(tarjeta.current);
        window.addEventListener('resize', medir);
        return () => { obs.disconnect(); window.removeEventListener('resize', medir); };
    }, []);

    return { zona, tarjeta, escala, alto };
}

export default function PantallaAcceso({ children }) {
    const navigate = useNavigate();
    const { zona, tarjeta, escala, alto } = useEntrarEnLaVentana();
    return (
        <div className="campos-celular relative flex min-h-screen flex-col overflow-x-clip bg-gradient-to-br from-sky-200 via-sky-100 to-blue-200 px-4 pb-4 pt-3 celbajo:pb-3 celbajo:pt-2 pcbaja:pb-3 pcbaja:pt-2 supports-[height:100dvh]:min-h-[100dvh] sm:px-8">
            {/* Un solo fondo para toda la pantalla, celeste claro, con manchas de color suaves. Bien distinto del blanco de la tarjeta, para que el borde se vea en cualquier pantalla.
                overflow-x-clip: las manchas no pueden generar scroll de costado */}
            <div className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-sky-300/40 blur-3xl" aria-hidden="true" />
            <div className="pointer-events-none absolute bottom-0 left-0 h-80 w-80 rounded-full bg-blue-300/40 blur-3xl" aria-hidden="true" />

            <div className="relative mx-auto flex w-full max-w-md items-center justify-between gap-3 sm:max-w-xl lg:max-w-6xl xl:max-w-7xl grande:max-w-[88rem]">
                <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="group flex items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-4 text-sm font-bold text-gray-800 shadow-md shadow-gray-900/5 ring-1 ring-gray-200 transition hover:shadow-lg hover:ring-blue-300 active:scale-95"
                >
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-blue-600 to-purple-600 text-white transition-transform group-hover:-translate-x-0.5" aria-hidden="true">
                        <ArrowLeft className="h-4 w-4" />
                    </span>
                    Volver
                </button>
                {/* Logo arriba a la derecha solo en el celular (en la compu está adentro de la tarjeta) */}
                <span className="rounded-xl bg-white px-2.5 py-1.5 shadow-sm ring-1 ring-black/5 lg:hidden">
                    <Logo className="h-8 celbajo:h-6" />
                </span>
            </div>

            {/* La tarjeta: todo junto en un solo bloque blanco */}
            <div ref={zona} className="relative flex flex-1 items-start justify-center pt-4 sm:items-center sm:pt-4 celbajo:pt-2.5 pcbaja:pt-2">
                {/* Si hace falta achicarla, ocupa solo el alto ya achicado (así no queda lugar de más abajo) */}
                <div className="flex w-full justify-center" style={alto ? { height: alto } : undefined}>
                <div className="w-full" style={escala < 1 ? { transform: `scale(${escala})`, transformOrigin: 'top center' } : undefined}>
                <div ref={tarjeta} className="mx-auto w-full max-w-md rounded-3xl bg-white p-4 shadow-2xl shadow-sky-900/20 ring-1 ring-sky-300/70 animate-entrada motion-reduce:animate-none sm:max-w-xl sm:p-8 lg:grid lg:max-w-6xl lg:grid-cols-2 lg:rounded-[2rem] lg:px-14 lg:py-8 xl:max-w-7xl xl:px-16 xl:py-10 pcbaja:py-6 grande:max-w-[88rem] grande:px-20 grande:py-16">
                    <PanelDecorativo />
                    <main className="lg:pl-10 xl:pl-14">
                        {children}
                    </main>
                </div>
                </div>
                </div>
            </div>
        </div>
    );
}

// Campo de formulario: etiqueta, ícono, el input, el error debajo y una ayuda opcional.
// "derecha" es algo que va adentro del campo, a la derecha (ej. el ojito de la contraseña).
export function Campo({ id, etiqueta, opcional, icono: Icono, error, ayuda, derecha, children, ...inputProps }) {
    const idError = error ? `${id}-error` : undefined;
    const idAyuda = ayuda ? `${id}-ayuda` : undefined;
    return (
        <div>
            <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-gray-700 lg:text-base celbajo:mb-1 pcbaja:mb-1 pcbaja:text-sm grande:text-lg">
                {etiqueta} {opcional && <span className="font-normal text-gray-400">(opcional)</span>}
            </label>
            <div className="relative">
                {Icono && <Icono className={`pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 ${error ? 'text-red-400' : 'text-gray-400'}`} aria-hidden="true" />}
                {children || (
                    <input
                        id={id}
                        aria-invalid={!!error}
                        aria-describedby={[idError, idAyuda].filter(Boolean).join(' ') || undefined}
                        className={claseInput({ error, conIcono: !!Icono, conDerecha: !!derecha })}
                        {...inputProps}
                    />
                )}
                {derecha && <div className="absolute right-2 top-1/2 -translate-y-1/2">{derecha}</div>}
            </div>
            {error && (
                <p id={idError} className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-red-600 animate-entrada motion-reduce:animate-none">
                    <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" /> {error}
                </p>
            )}
            {ayuda && <p id={idAyuda} className="mt-1.5 text-xs text-gray-500 lg:text-sm">{ayuda}</p>}
        </div>
    );
}

// Clases del input (también para el select de "¿Cómo nos conociste?")
export const claseInput = ({ error, conIcono, conDerecha } = {}) =>
    `w-full rounded-xl border-2 bg-white py-3 text-base text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:ring-4 disabled:cursor-not-allowed disabled:bg-gray-100 lg:py-3.5 lg:text-lg celbajo:py-2.5 celmuybajo:py-2 pcbaja:py-2.5 pcbaja:text-base grande:py-4 grande:text-xl ${conIcono ? 'pl-11' : 'pl-3.5'} ${conDerecha ? 'pr-12' : 'pr-3.5'} ${error ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : 'border-gray-200 focus:border-blue-500 focus:ring-blue-100'}`;

// Botón principal (azul a violeta, como en la Landing)
export const claseBotonPrincipal =
    'flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-3.5 text-base font-bold text-white lg:py-4 lg:text-lg celbajo:py-3 pcbaja:py-3 pcbaja:text-base grande:py-5 grande:text-xl shadow-lg shadow-purple-600/25 transition hover:from-blue-700 hover:to-purple-700 hover:shadow-xl active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60';
