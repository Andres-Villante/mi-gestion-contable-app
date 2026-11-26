import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, onSnapshot, collection, query, limit, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { useBusiness } from '../../contexts/BusinessContext';
import { Check, ArrowRight } from 'lucide-react';

// Los tres primeros pasos para ver la ganancia real. Cada uno se tilda con el
// hito del negocio (utils/medicion.js) o, si el hito no está (negocios de antes
// de la medición), con que ya exista algo cargado en la colección.
const PASOS = [
    { hito: 'primerInsumo', coleccion: 'insumos', titulo: 'Cargá un insumo', detalle: 'Un ingrediente con su precio, por ejemplo la harina.', path: '/app/insumos' },
    { hito: 'primerProducto', coleccion: 'productos', titulo: 'Armá una receta', detalle: 'Con tus insumos, y ves cuánto te cuesta hacerla.', path: '/app/productos' },
    { hito: 'primeraVenta', coleccion: 'ventas', titulo: 'Registrá una venta', detalle: 'Y ves cuánto ganaste de verdad.', path: '/app/ventas' },
];

export default function PrimerosPasos() {
    const { currentBusiness, getCollectionPath } = useBusiness();
    const [hitos, setHitos] = useState({});
    const [cargados, setCargados] = useState({});
    const [listo, setListo] = useState(false);

    // Hitos en vivo: se tildan apenas se cargan (también desde otra pestaña)
    useEffect(() => {
        if (!currentBusiness?.id) return;
        return onSnapshot(doc(db, 'businesses', currentBusiness.id),
            snap => setHitos(snap.data()?.hitos || {}),
            () => {});
    }, [currentBusiness?.id]);

    // Respaldo para negocios viejos: ¿ya hay algo cargado en cada colección?
    useEffect(() => {
        if (!currentBusiness?.id) return;
        let cancelado = false;
        setListo(false);
        Promise.all(PASOS.map(p =>
            getDocs(query(collection(db, getCollectionPath(p.coleccion)), limit(1)))
                .then(snap => [p.hito, !snap.empty])
                .catch(() => [p.hito, false])
        )).then(res => {
            if (cancelado) return;
            setCargados(Object.fromEntries(res));
            setListo(true);
        });
        return () => { cancelado = true; };
    }, [currentBusiness?.id]); // getCollectionPath cambia en cada render del contexto

    if (!listo) return null;
    const hechos = PASOS.map(p => !!hitos[p.hito] || !!cargados[p.hito]);
    if (hechos.every(Boolean)) return null; // ya arrancó: no hace falta mostrarlo
    const siguiente = hechos.indexOf(false);

    return (
        <div className="bg-white rounded-2xl shadow-lg border-2 border-primary-200 overflow-hidden">
            <div className="px-5 py-4 sm:px-6 border-b border-gray-100">
                <h2 className="font-bold text-gray-900 text-base sm:text-lg">Primeros pasos</h2>
                <p className="text-sm text-gray-500 mt-0.5">En tres pasos ya sabés cuánto ganás con cada venta.</p>
            </div>
            <ol className="divide-y divide-gray-100">
                {PASOS.map((paso, i) => {
                    const hecho = hechos[i];
                    const esElSiguiente = i === siguiente;
                    return (
                        <li key={paso.hito}>
                            <Link
                                to={paso.path}
                                className={`flex items-center gap-3 sm:gap-4 px-5 py-4 sm:px-6 transition-colors ${esElSiguiente ? 'bg-primary-50 hover:bg-primary-100' : 'hover:bg-gray-50'}`}
                            >
                                <span className={`grid h-9 w-9 flex-shrink-0 place-items-center rounded-full text-sm font-bold ${hecho ? 'bg-green-500 text-white' : esElSiguiente ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-500'}`}>
                                    {hecho ? <Check className="h-5 w-5" aria-label="Hecho" /> : i + 1}
                                </span>
                                <span className="flex-1 min-w-0">
                                    <span className={`block font-semibold text-sm sm:text-base ${hecho ? 'text-gray-400 line-through' : 'text-gray-900'}`}>{paso.titulo}</span>
                                    {!hecho && <span className="block text-xs sm:text-sm text-gray-500 mt-0.5">{paso.detalle}</span>}
                                </span>
                                {esElSiguiente && (
                                    <span className="flex items-center gap-1 text-sm font-semibold text-primary-600 flex-shrink-0">
                                        Empezar <ArrowRight className="h-4 w-4" />
                                    </span>
                                )}
                            </Link>
                        </li>
                    );
                })}
            </ol>
        </div>
    );
}
