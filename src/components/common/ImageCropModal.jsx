import React, { useState, useCallback, useEffect } from 'react';
import Cropper from 'react-easy-crop';
import { X, RotateCcw, Check, ZoomIn, ZoomOut, Square, Circle, RectangleHorizontal } from 'lucide-react';

const ImageCropModal = ({ 
    isOpen, 
    onClose, 
    imageSrc, 
    onCropComplete, 
    initialCropShape = 'rect', // 'rect' o 'round'
    initialAspectRatio = 1 // 1 para cuadrado, 16/9 para rectangular, etc.
}) => {
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
    const [rotation, setRotation] = useState(0);
    const [cropShape, setCropShape] = useState(initialCropShape);
    const [aspectRatio, setAspectRatio] = useState(initialAspectRatio);

    // Bloquear scroll del body cuando el modal está abierto
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }

        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    const onCropChange = useCallback((crop) => {
        setCrop(crop);
    }, []);

    const onZoomChange = useCallback((zoom) => {
        setZoom(zoom);
    }, []);

    const onCropCompleteHandler = useCallback((croppedArea, croppedAreaPixels) => {
        setCroppedAreaPixels(croppedAreaPixels);
    }, []);

    const handleRotate = () => {
        setRotation(prev => (prev + 90) % 360);
    };

    const handleReset = () => {
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setRotation(0);
        setCropShape(initialCropShape);
        setAspectRatio(initialAspectRatio);
    };

    const handleSave = async () => {
        if (!croppedAreaPixels) return;
        
        try {
            const croppedImage = await getCroppedImg(imageSrc, croppedAreaPixels, rotation);
            onCropComplete(croppedImage);
            onClose();
        } catch (error) {
            console.error('Error al recortar imagen:', error);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-200 flex-shrink-0">
                    <h3 className="text-lg font-semibold text-gray-900">Ajustar Imagen</h3>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                    >
                        <X className="h-5 w-5 text-gray-500" />
                    </button>
                </div>

                {/* Crop Area - más compacto */}
                <div className="relative flex-1 min-h-[350px] bg-gray-900 overflow-hidden">
                    <Cropper
                        image={imageSrc}
                        crop={crop}
                        zoom={zoom}
                        rotation={rotation}
                        aspect={aspectRatio}
                        cropShape={cropShape}
                        onCropChange={onCropChange}
                        onZoomChange={onZoomChange}
                        onCropComplete={onCropCompleteHandler}
                        showGrid={true}
                        style={{
                            containerStyle: {
                                backgroundColor: '#111827',
                                width: '100%',
                                height: '100%'
                            }
                        }}
                    />
                </div>

                {/* Controls - más compacto */}
                <div className="p-4 space-y-3 border-t border-gray-200 flex-shrink-0 overflow-y-auto max-h-[250px]">
                    {/* Zoom Control */}
                    <div className="flex items-center space-x-2">
                        <ZoomOut className="h-4 w-4 text-gray-500 flex-shrink-0" />
                        <input
                            type="range"
                            min={1}
                            max={3}
                            step={0.1}
                            value={zoom}
                            onChange={(e) => setZoom(parseFloat(e.target.value))}
                            className="flex-1 h-1 bg-gray-300 rounded-lg appearance-none cursor-pointer slider"
                        />
                        <ZoomIn className="h-4 w-4 text-gray-500 flex-shrink-0" />
                        <span className="text-xs text-gray-600 min-w-[2.5rem]">{Math.round(zoom * 100)}%</span>
                    </div>

                    {/* Shape Controls */}
                    <div className="space-y-2">
                        <span className="text-xs font-medium text-gray-700">Forma:</span>
                        <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
                            <button
                                onClick={() => {
                                    setCropShape('rect');
                                    setAspectRatio(1);
                                }}
                                className={`p-1.5 rounded transition-colors ${
                                    cropShape === 'rect' && aspectRatio === 1 
                                        ? 'bg-blue-500 text-white' 
                                        : 'hover:bg-gray-200 text-gray-600'
                                }`}
                                title="Cuadrado"
                            >
                                <Square className="h-3 w-3" />
                            </button>
                            <button
                                onClick={() => {
                                    setCropShape('rect');
                                    setAspectRatio(16 / 9);
                                }}
                                className={`p-1.5 rounded transition-colors ${
                                    cropShape === 'rect' && aspectRatio === 16/9 
                                        ? 'bg-blue-500 text-white' 
                                        : 'hover:bg-gray-200 text-gray-600'
                                }`}
                                title="Rectangular"
                            >
                                <RectangleHorizontal className="h-3 w-3" />
                            </button>
                            <button
                                onClick={() => {
                                    setCropShape('round');
                                    setAspectRatio(1);
                                }}
                                className={`p-1.5 rounded transition-colors ${
                                    cropShape === 'round' 
                                        ? 'bg-blue-500 text-white' 
                                        : 'hover:bg-gray-200 text-gray-600'
                                }`}
                                title="Circular"
                            >
                                <Circle className="h-3 w-3" />
                            </button>
                            <button
                                onClick={() => {
                                    setCropShape('rect');
                                    setAspectRatio(null);
                                }}
                                className={`px-2 py-1.5 rounded transition-colors text-xs font-medium ${
                                    cropShape === 'rect' && aspectRatio === null 
                                        ? 'bg-blue-500 text-white' 
                                        : 'hover:bg-gray-200 text-gray-600'
                                }`}
                                title="Libre"
                            >
                                Libre
                            </button>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                        <div className="flex space-x-1">
                            <button
                                onClick={handleRotate}
                                className="flex items-center space-x-1 px-3 py-1.5 text-xs text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                <RotateCcw className="h-3 w-3" />
                                <span>Rotar</span>
                            </button>
                            <button
                                onClick={handleReset}
                                className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                Reiniciar
                            </button>
                        </div>

                        <div className="flex space-x-2">
                            <button
                                onClick={onClose}
                                className="px-4 py-1.5 text-xs text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleSave}
                                className="flex items-center space-x-1 bg-blue-600 text-white px-4 py-1.5 text-xs rounded-lg hover:bg-blue-700 transition-colors"
                            >
                                <Check className="h-3 w-3" />
                                <span>Aplicar</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Función helper para crear la imagen recortada
const getCroppedImg = (imageSrc, pixelCrop, rotation = 0) => {
    return new Promise((resolve) => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const image = new Image();
        
        image.crossOrigin = 'anonymous';
        
        image.onload = () => {
            const { width, height, x, y } = pixelCrop;
            
            // Set canvas size to the crop size
            canvas.width = width;
            canvas.height = height;
            
            // If rotation is needed, adjust canvas and context
            if (rotation) {
                const centerX = width / 2;
                const centerY = height / 2;
                
                ctx.translate(centerX, centerY);
                ctx.rotate((rotation * Math.PI) / 180);
                ctx.translate(-centerX, -centerY);
            }
            
            // Draw the cropped portion of the image
            ctx.drawImage(
                image,
                x, y, width, height, // source rectangle
                0, 0, width, height  // destination rectangle
            );
            
            // Convert to blob
            canvas.toBlob((blob) => {
                const fileReader = new FileReader();
                fileReader.onload = () => {
                    resolve(fileReader.result);
                };
                fileReader.readAsDataURL(blob);
            }, 'image/jpeg', 0.9);
        };
        
        image.src = imageSrc;
    });
};

export default ImageCropModal;