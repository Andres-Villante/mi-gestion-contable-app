// ejemplosReceta.js
// Las tres recetas de ejemplo (costo, precio y ganancia) que van pasando solas
// en la tarjeta del hero de la Landing y en el panel de Login/Registro.
// Son ejemplos, no datos de una usuaria. Para cambiarlas, editá esta lista.

import { useEffect, useState } from 'react';
import { Cake, Cookie, Pizza } from 'lucide-react';

export const EJEMPLOS_RECETA = [
    {
        nombre: 'Torta de chocolate',
        detalle: 'Rinde 12 porciones',
        costo: 8400,
        precio: 18000,
        Icono: Cake,
        colorIcono: 'text-rose-500',
        // Foto provisoria: Anete Lusina en Pexels (licencia Pexels: uso comercial libre)
        foto: {
            src: '/fotos/hero-provisoria-960.webp',
            srcSet: '/fotos/hero-provisoria-640.webp 640w, /fotos/hero-provisoria-960.webp 960w, /fotos/hero-provisoria-1400.webp 1400w',
            ancho: 1400,
            alto: 932,
            alt: 'Manos terminando de decorar una torta casera de chocolate con frutos rojos',
            posicion: '60% 35%',
        },
    },
    {
        nombre: 'Docena de empanadas',
        detalle: '12 unidades',
        costo: 6300,
        precio: 15000,
        Icono: Cookie,
        colorIcono: 'text-amber-500',
        // Anton, Unsplash photo-1624128082323 (la misma del rosco de rubros)
        foto: { src: '/fotos/rubros/empanadas.webp', alt: 'Fuente de empanadas al horno con repulgue', posicion: '50% 50%' },
    },
    {
        nombre: 'Pizza napolitana',
        detalle: 'Grande, 8 porciones',
        costo: 3900,
        precio: 10500,
        Icono: Pizza,
        colorIcono: 'text-orange-500',
        // Andres Alaniz, Pexels 26968409 (la misma del rosco de rubros)
        foto: { src: '/fotos/rubros/pizzeria.webp', alt: 'Pizza napolitana con tomate y aceitunas verdes', posicion: '50% 50%' },
    },
].map(e => {
    const ganancia = e.precio - e.costo;
    return { ...e, ganancia, margen: Math.round((ganancia / e.precio) * 100) };
});

export const formatPesos = (n) => '$' + n.toLocaleString('es-AR');

// Cuál ejemplo se ve: pasa solo al siguiente cada `ms` milisegundos. No se
// puede mover a mano. Con "reducir movimiento" se queda en el primero.
export function useEjemploActual(ms = 4500) {
    const [actual, setActual] = useState(0);
    useEffect(() => {
        const reducir = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reducir) return;
        const t = setInterval(() => setActual(i => (i + 1) % EJEMPLOS_RECETA.length), ms);
        return () => clearInterval(t);
    }, [ms]);
    return actual;
}
