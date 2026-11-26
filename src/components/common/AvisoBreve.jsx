import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle } from 'lucide-react';

// Aviso chico que aparece abajo y se va solo a los 3 segundos, para confirmar
// cosas que salieron bien (ej. "Insumo creado") sin un modal que haya que cerrar.
// Uso: const [aviso, mostrarAviso] = useAvisoBreve(); ... mostrarAviso("Listo"); ... {aviso}
export function useAvisoBreve() {
    const [texto, setTexto] = useState(null);
    const timer = useRef(null);

    useEffect(() => () => clearTimeout(timer.current), []);

    const mostrarAviso = (nuevoTexto) => {
        clearTimeout(timer.current);
        setTexto(nuevoTexto);
        timer.current = setTimeout(() => setTexto(null), 3000);
    };

    const aviso = (
        <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex justify-center px-4">
            {texto && (
                <div role="status" className="flex max-w-md items-center gap-2 rounded-xl bg-gray-900/95 px-4 py-3 text-sm font-medium text-white shadow-2xl">
                    <CheckCircle className="h-5 w-5 flex-shrink-0 text-green-400" aria-hidden="true" />
                    <span>{texto}</span>
                </div>
            )}
        </div>
    );

    return [aviso, mostrarAviso];
}
