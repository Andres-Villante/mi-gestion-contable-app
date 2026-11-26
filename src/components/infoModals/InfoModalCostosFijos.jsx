// InfoModalCostosFijos.jsx - Modal "Cómo usar Costos Fijos", compartido entre la
// página de Costos Fijos y las tarjetas de Home.
import React from "react";
import { Info } from "lucide-react";

export default function InfoModalCostosFijos({ isOpen, onClose }) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[70] p-4 sm:p-8" onClick={onClose}>
            <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-xl sm:max-w-2xl animate-scale-in flex flex-col border border-primary-400" style={{ maxHeight: 'calc(100vh - 4rem)', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
                <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-5 py-6 sm:px-7 sm:py-7 text-center">
                    <div className="w-14 h-14 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-3">
                        <Info className="h-7 w-7 text-white" />
                    </div>
                    <h2 className="text-xl sm:text-2xl font-bold text-white mb-1">Costos Fijos</h2>
                    <p className="text-white text-opacity-90 text-xs sm:text-sm">Tu ganancia real mes a mes</p>
                </div>
                <div className="px-5 py-6 sm:px-7 sm:py-7 space-y-4">
                    {[
                        { n: "1", title: "Elegí el tipo de costo", desc: "Seleccioná un tipo principal (alquiler, sueldos, luz, amortización de equipos, etc.) o creá uno personalizado como packaging, contador o una suscripción." },
                        { n: "2", title: "Configurá los datos y, si corresponde, una fecha de fin", desc: "Un modal te guía con los campos y muestra el cálculo en tiempo real. La fecha de fin es opcional: usala para costos temporales (un plan de cuotas, un alquiler que sabés que termina) — a partir de esa fecha deja de descontarse solo, sin que tengas que acordarte de borrarlo." },
                        { n: "3", title: "Revisá el resumen", desc: "La sección final muestra el total de los costos vigentes hoy y un gráfico por categoría. Si un costo ya venció, se ve atenuado en la lista con la etiqueta \"Venció el...\" y deja de sumar al total automáticamente." },
                        { n: "4", title: "¿Ya no tenés un costo?", desc: "Tocá \"Eliminar\" y elegí \"Ya no lo tengo más\" (lo marca como vencido desde hoy, sin tocar tus ganancias pasadas). Reservá \"Lo cargué por error\" solo para costos que nunca debieron existir — ese sí borra el historial." },
                    ].map(({ n, title, desc }) => (
                        <div key={n} className="flex items-start gap-3">
                            <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                <span className="text-primary-600 font-bold">{n}</span>
                            </div>
                            <div>
                                <h3 className="font-semibold text-gray-800 mb-1 text-sm sm:text-base">{title}</h3>
                                <p className="text-gray-600 text-xs sm:text-sm">{desc}</p>
                            </div>
                        </div>
                    ))}
                    <div className="flex justify-center mt-2">
                        <button onClick={onClose}
                            className="bg-gradient-to-r from-primary-500 to-secondary-600 text-white px-6 py-3 rounded-xl hover:from-primary-600 hover:to-secondary-700 transition-all font-semibold shadow-lg text-sm sm:text-base">
                            ¡Entendido!
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
