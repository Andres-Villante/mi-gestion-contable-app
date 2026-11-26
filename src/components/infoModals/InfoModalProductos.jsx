// InfoModalProductos.jsx - Modal "Cómo usar Productos", compartido entre la página
// de Productos y las tarjetas de Home.
import React from "react";
import { Info } from "lucide-react";

export default function InfoModalProductos({ isOpen, onClose }) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[70] p-4 sm:p-8" onClick={onClose}>
            <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-xl my-8 animate-scale-in flex flex-col" style={{ maxHeight: 'calc(100vh - 4rem)', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
                <div className="bg-gradient-to-r from-primary-500 to-secondary-600 px-5 py-6 text-center">
                    <div className="w-14 h-14 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-3"><Info className="h-7 w-7 text-white" /></div>
                    <h2 className="text-xl sm:text-2xl font-bold text-white mb-1">Cómo usar Productos</h2>
                    <p className="text-white text-opacity-90 text-xs sm:text-sm">Guía paso a paso</p>
                </div>
                <div className="px-5 py-6 space-y-4">
                    {[
                        { n: 1, title: "Creá tus categorías", desc: "Organizá tus productos (ej: Tortas, Pasteles, Galletas). Necesitás tener insumos cargados en Insumos antes de poder armar recetas." },
                        { n: 2, title: "Elegí cómo lo vendés", desc: "\"Por porción\" si vendés de a uno (ej: cookies, alfajores), \"Completo\" si vendés el producto entero (ej: una torta)." },
                        { n: 3, title: "Cargá los ingredientes y el precio de venta", desc: "El sistema calcula el costo según los precios de tus insumos, y te muestra ganancia y margen en tiempo real, antes de guardar." },
                        { n: 4, title: "El costo se mantiene al día solo", desc: "Si más adelante cambia el precio de un insumo, el costo y la ganancia de los productos que lo usan se recalculan automáticamente en la lista — no hace falta reabrir y regrabar cada receta." },
                        { n: 5, title: "Para editar o compartir después", desc: "Usá el lápiz para modificar un producto ya creado, y \"Exportar receta\" para generar un PDF con QR listo para compartir." },
                    ].map(step => (
                        <div key={step.n} className="flex items-start gap-3">
                            <div className="w-7 h-7 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1"><span className="text-primary-600 font-bold text-sm">{step.n}</span></div>
                            <div><h3 className="font-semibold text-gray-800 mb-0.5 text-sm">{step.title}</h3><p className="text-gray-600 text-xs">{step.desc}</p></div>
                        </div>
                    ))}
                </div>
                <div className="px-5 pb-6">
                    <button onClick={onClose} className="w-full bg-gradient-to-r from-primary-500 to-secondary-600 text-white px-6 py-3 rounded-xl hover:from-primary-600 hover:to-secondary-700 transition-all font-semibold shadow-lg text-sm">¡Entendido!</button>
                </div>
            </div>
        </div>
    );
}
