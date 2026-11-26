// InfoModalResumen.jsx - Modal "Cómo usar Resumen", compartido entre la página de
// Resumen y las tarjetas de Home.
import React from "react";
import { X, Lightbulb } from "lucide-react";

export default function InfoModalResumen({ isOpen, onClose }) {
    if (!isOpen) return null;
    return (
        <>
            <style>{`body { overflow: hidden !important; }`}</style>
            <div className="fixed inset-0 bg-black bg-opacity-60 flex items-end sm:items-center justify-center z-[70] p-0 sm:p-4" onClick={onClose}>
                <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-xl my-0 sm:my-8 animate-scale-in max-h-[90vh] overflow-y-auto flex flex-col" style={{ overscrollBehavior: 'contain' }} onClick={e => e.stopPropagation()}>
                    <div className="bg-gradient-to-r from-primary-500 to-secondary-600 p-4 sm:p-6 sticky top-0 z-10 flex items-center justify-between rounded-t-2xl">
                        <div>
                            <h2 className="text-xl sm:text-2xl font-bold text-white">Resumen de Ventas</h2>
                            <p className="text-white text-opacity-90 text-xs sm:text-sm">Tu panel de control ejecutivo</p>
                        </div>
                        <button onClick={onClose} className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors">
                            <X size={24} />
                        </button>
                    </div>
                    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
                        <div className="space-y-3 sm:space-y-4">
                            <div className="flex items-start gap-3">
                                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                    <span className="text-primary-600 font-bold text-sm">1</span>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-800 mb-1 text-sm sm:text-base">Visualizá métricas clave</h3>
                                    <p className="text-gray-600 text-xs sm:text-sm">Total de ventas, ganancia y mucho más!</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                    <span className="text-primary-600 font-bold text-sm">2</span>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-800 mb-1 text-sm sm:text-base">Seguimiento de la semana actual</h3>
                                    <p className="text-gray-600 text-xs sm:text-sm">El panel muestra un resumen de la semana actual desde el lunes hasta hoy</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                    <span className="text-red-600 font-bold text-sm">3</span>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-800 mb-1 text-sm sm:text-base">La ganancia neta ya descuenta los costos fijos</h3>
                                    <p className="text-gray-600 text-xs sm:text-sm">Tocá "Mas info" en el "Resultado de la Semana" para ver el desglose completo: ingresos, costo de insumos, costos fijos proporcionales a los días de la semana, y la ganancia neta final.</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                    <span className="text-primary-600 font-bold text-sm">4</span>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-800 mb-1 text-sm sm:text-base">Accesos rápidos</h3>
                                    <p className="text-gray-600 text-xs sm:text-sm">Tocá una venta para ver el detalle, o "Historial Completo" para ver todo el período que quieras, no solo esta semana.</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                    <Lightbulb className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-600" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-800 mb-1 text-sm sm:text-base">Consejos importantes</h3>
                                    <p className="text-gray-600 text-xs sm:text-sm">• Revisá el panel seguido para detectar tendencias<br />• Si una venta viene de una cotización, podés abrirla directamente desde acá con "Ver cotización"</p>
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-center">
                            <button
                                onClick={onClose}
                                className="bg-gradient-to-r from-primary-500 to-secondary-600 text-white px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl hover:from-primary-600 hover:to-secondary-700 transition-all duration-200 font-semibold shadow-lg text-sm sm:text-base"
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
