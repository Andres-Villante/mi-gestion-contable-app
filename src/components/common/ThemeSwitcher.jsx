import React, { useState } from 'react';
import { Palette, Check, ChevronDown } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

const ThemeSwitcher = ({ scrolled = false }) => {
    const { currentTheme, themes, changeTheme } = useTheme();
    const [isOpen, setIsOpen] = useState(false);

    const themePreviewColors = {
        rosa: '#ec4899',
        azul: '#3b82f6',
        verde: '#10b981',
        naranja: '#f97316',
        gris: '#64748b'
    };

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`flex items-center space-x-2 p-2 rounded-lg transition-all duration-200 ${
                    scrolled
                        ? 'text-gray-600 hover:bg-gray-100'
                        : 'text-white hover:bg-white/20'
                } ${isOpen ? 'ring-2 ring-primary-300' : ''}`}
                title="Cambiar tema de colores"
            >
                <Palette className="h-4 w-4" />
                <span className="text-sm font-medium hidden md:inline">
                    {themes[currentTheme].name}
                </span>
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                }`} />
            </button>

            {isOpen && (
                <>
                    {/* Overlay para cerrar */}
                    <div 
                        className="fixed inset-0 z-40" 
                        onClick={() => setIsOpen(false)}
                    />
                    
                    {/* Dropdown */}
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50 transform transition-all duration-200 origin-top-right">
                        <div className="px-4 py-2 border-b border-gray-100">
                            <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">
                                Tema de colores
                            </p>
                        </div>
                        
                        <div className="py-2">
                            {Object.entries(themes).map(([themeKey, theme]) => (
                                <button
                                    key={themeKey}
                                    onClick={() => {
                                        changeTheme(themeKey);
                                        setIsOpen(false);
                                    }}
                                    className={`w-full flex items-center space-x-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors duration-200 ${
                                        currentTheme === themeKey ? 'bg-primary-50 text-primary-700' : 'text-gray-700'
                                    }`}
                                >
                                    <div 
                                        className="w-4 h-4 rounded-full flex-shrink-0 border-2 border-white shadow-sm"
                                        style={{ backgroundColor: themePreviewColors[themeKey] }}
                                    />
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium truncate">{theme.name}</p>
                                        <p className="text-xs text-gray-500">{theme.description}</p>
                                    </div>
                                    {currentTheme === themeKey && (
                                        <Check className="h-4 w-4 text-primary-600 flex-shrink-0" />
                                    )}
                                </button>
                            ))}
                        </div>
                        
                        <div className="px-4 py-2 border-t border-gray-100">
                            <p className="text-xs text-gray-500">
                                El tema se aplica automáticamente a toda la aplicación
                            </p>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default ThemeSwitcher;