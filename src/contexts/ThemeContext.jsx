import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme debe usarse dentro de ThemeProvider');
    }
    return context;
};

// Definición de todos los temas disponibles
export const themes = {
    rosa: {
        name: 'Rosa',
        description: 'Ideal para pastelerías',
        colors: {
            primary: 'pink',
            secondary: 'rose'
        }
    },
    azul: {
        name: 'Azul',
        description: 'Profesional y confiable',
        colors: {
            primary: 'blue',
            secondary: 'sky'
        }
    },
    verde: {
        name: 'Verde',
        description: 'Natural y fresco',
        colors: {
            primary: 'emerald',
            secondary: 'green'
        }
    },
    naranja: {
        name: 'Naranja',
        description: 'Energético y vibrante',
        colors: {
            primary: 'orange',
            secondary: 'amber'
        }
    },
    gris: {
        name: 'Gris',
        description: 'Elegante y neutro',
        colors: {
            primary: 'slate',
            secondary: 'gray'
        }
    }
};

export const ThemeProvider = ({ children }) => {
    // CORREGIDO: Inicializar el estado directamente desde localStorage
    const [currentTheme, setCurrentTheme] = useState(() => {
        const savedTheme = localStorage.getItem('selectedTheme');
        return (savedTheme && themes[savedTheme]) ? savedTheme : 'rosa';
    });

    // Aplicar tema al documento
    useEffect(() => {
        const root = document.documentElement;
        
        // Remover todas las clases de tema previas
        Object.keys(themes).forEach(themeKey => {
            root.classList.remove(`theme-${themeKey}`);
        });
        
        // Aplicar nueva clase de tema
        root.classList.add(`theme-${currentTheme}`);
        
        // Guardar en localStorage
        localStorage.setItem('selectedTheme', currentTheme);
    }, [currentTheme]);

    const changeTheme = (themeKey) => {
        if (themes[themeKey]) {
            setCurrentTheme(themeKey);
        }
    };

    const value = {
        currentTheme,
        themes,
        changeTheme,
        currentThemeData: themes[currentTheme]
    };

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
};