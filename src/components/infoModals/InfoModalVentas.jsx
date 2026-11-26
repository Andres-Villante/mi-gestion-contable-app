// InfoModalVentas.jsx - Modal "Cómo usar Ventas", compartido entre la página de
// Ventas y las tarjetas de Home.
import React from "react";
import { Info, AlertCircle, Lightbulb } from "lucide-react";

export default function InfoModalVentas({ isOpen, onClose }) {
    if (!isOpen) return null;
    return (
        <>
            <style>{`body { overflow: hidden !important; }`}</style>
            <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[70] p-4 sm:p-8" onClick={onClose}>
                <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-xl sm:max-w-2xl my-8 sm:my-12 animate-scale-in flex flex-col" style={{ maxHeight: 'calc(100vh - 4rem)', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
                    <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-5 py-6 sm:px-7 sm:py-7 text-center">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-3">
                            <Info className="h-7 w-7 sm:h-8 sm:w-8 text-white" />
                        </div>
                        <h2 className="text-xl sm:text-2xl font-bold text-white mb-1">Cómo usar Ventas</h2>
                        <p className="text-white text-opacity-90 text-xs sm:text-sm">Registro rápido de ventas del catálogo</p>
                    </div>

                    <div className="px-5 py-6 sm:px-7 sm:py-7">
                        <div className="bg-amber-50 border-l-4 border-amber-500 p-3 mb-5 rounded-r-lg">
                            <div className="flex items-start gap-2">
                                <AlertCircle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                                <div>
                                    <h3 className="font-semibold text-amber-900 text-sm mb-1">⚠️ Importante sobre Ventas</h3>
                                    <p className="text-amber-800 text-xs">
                                        <strong>Ventas:</strong> Solo para productos de tu catálogo<br />
                                        <strong>Cotizaciones:</strong> Tiene integrado registrar las ventas
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4 mb-6">
                            <div className="flex items-start gap-3">
                                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                    <span className="text-primary-600 font-bold">1</span>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-800 mb-1 text-sm sm:text-base">Seleccioná productos del catálogo</h3>
                                    <p className="text-gray-600 text-xs sm:text-sm">Elegí solo productos ya creados en "Productos"</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                    <span className="text-primary-600 font-bold">2</span>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-800 mb-1 text-sm sm:text-base">Agregá cantidades</h3>
                                    <p className="text-gray-600 text-xs sm:text-sm">Podés aplicar descuentos (en % o en $) y elegir método de pago. Si el descuento es del 100%, igual podés registrar la venta — te va a mostrar la pérdida del costo, útil para regalos o degustaciones.</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                    <span className="text-primary-600 font-bold">3</span>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-800 mb-1 text-sm sm:text-base">Registrá la venta</h3>
                                    <p className="text-gray-600 text-xs sm:text-sm">Se guarda automáticamente en el historial de ventas</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                    <Lightbulb className="h-4 w-4 text-blue-600" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-800 mb-1 text-sm sm:text-base">Consejos importantes</h3>
                                    <p className="text-gray-600 text-xs sm:text-sm">• Esta pantalla no guarda el nombre del cliente — es para ventas rápidas de mostrador<br />• Si necesitás llevar registro de quién compró, o armar un pedido personalizado, usá "Cotizaciones"<br />• Las ventas desde cotizaciones se convierten automáticamente</p>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-center">
                            <button
                                onClick={onClose}
                                className="bg-gradient-to-r from-primary-500 to-secondary-600 text-white px-6 py-3 sm:px-8 sm:py-3 rounded-xl hover:from-primary-600 hover:to-secondary-700 transition-all duration-200 font-semibold shadow-lg text-sm sm:text-base"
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
