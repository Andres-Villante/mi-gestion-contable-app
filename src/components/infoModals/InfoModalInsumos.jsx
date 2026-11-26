// InfoModalInsumos.jsx - Modal "Cómo usar Insumos", compartido entre la página de
// Insumos y las tarjetas de Home. Un solo lugar para editar el texto de ayuda.
import React from "react";
import { Info, Lightbulb } from "lucide-react";

export default function InfoModalInsumos({ isOpen, onClose }) {
    if (!isOpen) return null;
    return (
        <>
            <style>{`body { overflow: hidden !important; }`}</style>
            <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[70] p-4 sm:p-8" onClick={onClose}>
                <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-xl sm:max-w-2xl animate-scale-in flex flex-col" style={{ maxHeight: 'calc(100vh - 4rem)', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
                    <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-5 py-6 sm:px-7 sm:py-7 text-center">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-3">
                            <Info className="h-7 w-7 sm:h-8 sm:w-8 text-white" />
                        </div>
                        <h2 className="text-xl sm:text-2xl font-bold text-white mb-1">Cómo usar Insumos</h2>
                        <p className="text-white text-opacity-90 text-xs sm:text-sm">Guía paso a paso</p>
                    </div>
                    <div className="px-5 py-6 sm:px-7 sm:py-7">
                        <div className="space-y-4 mb-6">
                            {[
                                { n: "1", title: "Creá tus categorías", desc: "Organizá por tipo (ej: Harinas, Lácteos, Condimentos)." },
                                { n: "2", title: "Agregá tus insumos", desc: "Registrá cada ingrediente con su precio, unidad y proveedor. La unidad importa: es la que se usa después para calcular el costo de tus recetas." },
                                { n: "3", title: "Actualizá el precio cuando cambie", desc: "El costo que se usa en tus productos es el ÚLTIMO precio que cargaste, aunque sea más bajo. Si te equivocaste al cargar el primero, corregilo desde \"Editar\"; si ya hay varios, borrá el que está mal desde \"Ver historial\"." },
                                { n: "4", title: "Si le cambiás el nombre a un insumo", desc: "Tranquilo: actualizamos solos ese nombre en todas las recetas que lo usaban, para que no pierdan el costo." },
                            ].map(({ n, title, desc }) => (
                                <div key={n} className="flex items-start gap-3">
                                    <div className="w-7 h-7 sm:w-8 sm:h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                        <span className="text-primary-600 font-bold text-sm">{n}</span>
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-gray-800 mb-1 text-sm sm:text-base">{title}</h3>
                                        <p className="text-gray-600 text-xs sm:text-sm">{desc}</p>
                                    </div>
                                </div>
                            ))}
                            <div className="flex items-start gap-3">
                                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                    <Lightbulb className="h-4 w-4 text-blue-600" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-800 mb-1 text-sm sm:text-base">Consejos</h3>
                                    <p className="text-gray-600 text-xs sm:text-sm">
                                        • Los costos de tus productos se recalculan solos cuando cambia el precio de un insumo — no hace falta reabrir y regrabar cada receta<br />
                                        • Comprá por volumen para reducir costos unitarios<br />
                                        • Usá la vista tabla para una gestión más ágil en desktop
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-center">
                            <button
                                onClick={onClose}
                                className="bg-gradient-to-r from-primary-500 to-secondary-600 text-white px-6 py-3 sm:px-8 sm:py-3 rounded-xl hover:from-primary-600 hover:to-secondary-700 transition-all font-semibold shadow-lg text-sm sm:text-base"
                            >
                                ¡Entendido!
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
