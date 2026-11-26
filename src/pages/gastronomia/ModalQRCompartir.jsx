// ModalQRCompartir.jsx - Modal que muestra QR para compartir cotización por WhatsApp
import React, { useState, useEffect } from 'react';
import { X, Smartphone, CheckCircle, Share2, Monitor } from 'lucide-react';
import QRCode from 'qrcode';

function ModalQRCompartir({ isOpen, onClose, cotizacion, currentBusiness, userData }) {
    const [qrCodeUrl, setQrCodeUrl] = useState('');

    useEffect(() => {
        if (isOpen && cotizacion) {
            generarQR();
        }
    }, [isOpen, cotizacion]);

    // Lock body scroll when modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    const generarQR = async () => {
        const pdfUrl = cotizacion?.pdfUrl;
        if (!pdfUrl) {
            setQrCodeUrl('');
            return;
        }
        try {
            const qrDataUrl = await QRCode.toDataURL(pdfUrl, {
                width: 400,
                margin: 2,
                color: {
                    dark: '#000000',
                    light: '#FFFFFF'
                }
            });
            setQrCodeUrl(qrDataUrl);
        } catch (error) {
            console.error('Error generando QR:', error);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[70] p-2 animate-fadeIn">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[95vw] sm:max-w-[600px] md:max-w-[700px] lg:max-w-[800px] animate-scale-in overflow-hidden border border-gray-200 mx-auto">
                {/* Header */}
                <div className="bg-gradient-to-r from-green-500 to-green-600 p-4 relative">
                    <button 
                        onClick={onClose}
                        className="absolute top-4 right-4 text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-colors"
                    >
                        <X size={24} />
                    </button>
                    
                    <div className="text-center">
                        <div className="w-14 h-14 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-3">
                            <CheckCircle className="h-7 w-7 text-white" />
                        </div>
                        <h2 className="text-2xl font-bold text-white mb-2">
                            ¡Cotización lista!
                        </h2>
                        <p className="text-white text-opacity-90 text-sm">
                            Elegí cómo querés compartir el PDF
                        </p>
                    </div>
                </div>

                {/* Body */}
                <div className="p-6">
                    <div className="flex flex-col md:flex-row gap-6 items-start">
                        {/* QR Code - Primero en mobile, lado izquierdo en desktop */}
                        <div className="w-full md:w-1/2 flex flex-col items-center justify-center">
                            <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-5 border-2 border-gray-200 w-full max-w-[280px]">
                                <div className="bg-white rounded-lg p-4 shadow-sm">
                                    {qrCodeUrl ? (
                                        <img 
                                            src={qrCodeUrl} 
                                            alt="Código QR" 
                                            className="w-full h-auto mx-auto"
                                            style={{ imageRendering: 'pixelated' }}
                                        />
                                    ) : (
                                        <div className="w-full aspect-square flex items-center justify-center">
                                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <p className="text-center text-sm text-gray-600 mt-3 font-medium">
                                Escaneá con la cámara del celular
                            </p>
                        </div>

                        {/* Instrucciones y botón */}
                        <div className="w-full md:w-1/2 flex flex-col justify-center">
                            <div className="space-y-4">
                                {/* Opción Celular */}
                                <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="bg-blue-500 p-2 rounded-lg">
                                            <Smartphone className="h-5 w-5 text-white" />
                                        </div>
                                        <h3 className="font-bold text-blue-900 text-lg">
                                            Desde el celular
                                        </h3>
                                    </div>
                                    <p className="text-blue-800 text-sm ml-11">
                                        Escaneá el código QR y se abrirá el PDF. Tocá <strong>Compartir</strong> para enviarlo.
                                    </p>
                                </div>

                                {/* Opción PC */}
                                <div className="bg-green-50 border-2 border-green-200 rounded-xl p-4">
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="bg-green-500 p-2 rounded-lg">
                                            <Monitor className="h-5 w-5 text-white" />
                                        </div>
                                        <h3 className="font-bold text-green-900 text-lg">
                                            Desde la PC
                                        </h3>
                                    </div>
                                    <p className="text-green-800 text-sm ml-11 mb-3">
                                        Usá el botón para abrir el PDF y descargarlo o copiar el enlace.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (cotizacion.pdfUrl) {
                                                window.open(cotizacion.pdfUrl, '_blank', 'noopener,noreferrer');
                                            }
                                        }}
                                        className="w-full bg-green-500 text-white px-4 py-3 rounded-lg hover:bg-green-600 transition-all duration-200 font-semibold shadow-md flex items-center justify-center gap-2"
                                    >
                                        <Share2 size={18} />
                                        Abrir PDF en nueva pestaña
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes fadeIn {
                    from {
                        opacity: 0;
                    }
                    to {
                        opacity: 1;
                    }
                }
                
                @keyframes scale-in {
                    from {
                        opacity: 0;
                        transform: scale(0.9) translateY(-20px);
                    }
                    to {
                        opacity: 1;
                        transform: scale(1) translateY(0);
                    }
                }
                
                .animate-fadeIn {
                    animation: fadeIn 0.2s ease-out;
                }
                
                .animate-scale-in {
                    animation: scale-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
                }
            `}</style>
        </div>
    );
}

export default ModalQRCompartir;