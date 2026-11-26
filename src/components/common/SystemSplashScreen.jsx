import React, { useState, useEffect } from 'react';
import { Layers, Coffee, Pizza, Croissant, IceCream, Cookie, UtensilsCrossed, Truck, ChefHat, Soup } from 'lucide-react';

const SystemSplashScreen = ({ currentBusiness, isLoaded }) => {
    // Mapa de iconos disponibles (igual que en MainLayout)
    const iconMap = {
        'Cake': Layers,
        'Coffee': Coffee,
        'Pizza': Pizza,
        'Croissant': Croissant,
        'IceCream': IceCream,
        'Cookie': Cookie,
        'UtensilsCrossed': UtensilsCrossed,
        'Truck': Truck,
        'ChefHat': ChefHat,
        'Soup': Soup
    };

    // Función para obtener el logo del negocio
    const getBusinessLogo = () => {
        if (currentBusiness?.logoType === 'custom' && currentBusiness?.logoUrl) {
            return (
                <img
                    src={currentBusiness.logoUrl}
                    alt={currentBusiness.name || 'Logo del negocio'}
                    className="h-20 md:h-24 lg:h-28 max-w-full object-contain"
                />
            );
        }
        
        const IconComponent = iconMap[currentBusiness?.logoIcon] || Layers;
        return (
            <div className="bg-gradient-to-br from-primary-500 to-secondary-600 p-4 md:p-5 rounded-2xl shadow-lg">
                <IconComponent className="h-12 md:h-14 lg:h-16 w-12 md:w-14 lg:w-16 text-white" strokeWidth={1.5} />
            </div>
        );
    };

    // Función para obtener el nombre del negocio
    const getBusinessName = () => {
        return currentBusiness?.name || 'Mi Negocio';
    };

    return (
        <div className="fixed inset-0 bg-gradient-to-br from-primary-50 to-secondary-50 flex items-center justify-center z-50">
            <div className="text-center">
                {/* Logo y contenido integrados en el mismo cuadro */}
                <div className={`transition-all duration-1500 ${isLoaded ? 'scale-100 opacity-100' : 'scale-90 opacity-0'}`}>
                    <div className="bg-white/90 backdrop-blur-sm p-8 md:p-12 rounded-3xl border border-primary-200 shadow-2xl">
                        {/* Logo del negocio */}
                        <div className="mb-6 flex justify-center">
                            {getBusinessLogo()}
                        </div>

                        {/* Texto integrado */}
                        <div className={`transition-all duration-1500 delay-500 ${isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
                            <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
                                Bienvenido a
                            </h1>
                            <h2 className="text-xl md:text-2xl font-semibold text-primary-600 mb-4">
                                {getBusinessName()}
                            </h2>
                            <p className="text-gray-500 mb-6">
                                Cargando tu sistema de gestión...
                            </p>

                            {/* Loading dots */}
                            <div className="flex justify-center items-center gap-1">
                                <div className="w-2 h-2 bg-primary-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                                <div className="w-2 h-2 bg-primary-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                                <div className="w-2 h-2 bg-primary-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SystemSplashScreen;