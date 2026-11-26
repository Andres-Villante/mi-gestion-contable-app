// EmptyStateCategories.jsx - Empty State profesional para cuando no hay categorías

import React from 'react';
import { FolderPlus, Package, ShoppingBag } from 'lucide-react';

function EmptyStateCategories({
    tipo = 'insumos', // 'insumos' o 'productos'
    onCreateCategory 
}) {
    const config = {
        insumos: {
            icon: Package,
            title: 'No hay categorías de insumos',
            subtitle: 'Creá tu primera categoría para comenzar a organizar tus insumos',
            examples: [
                'Lácteos',
                'Harinas',
                'Ingredientes secos',
                'Envases'
            ]
        },
        productos: {
            icon: ShoppingBag,
            title: 'No hay categorías de productos',
            subtitle: 'Creá tu primera categoría para comenzar a organizar tus productos',
            examples: [
                'Tortas',
                'Galletas',
                'Panadería',
                'Servicios'
            ]
        }
    };

    const { icon: Icon, title, subtitle, examples } = config[tipo] || config.insumos;

    return (
        <div className="flex items-center justify-center py-16">
            <div className="max-w-md w-full">
                {/* Card principal */}
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
                    
                    {/* Icono */}
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary-100 dark:bg-primary-900/30 mb-4">
                        <Icon className="h-8 w-8 text-primary-600 dark:text-primary-400" />
                    </div>

                    {/* Título */}
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                        {title}
                    </h3>

                    {/* Subtítulo */}
                    <p className="text-gray-600 dark:text-gray-400 mb-6">
                        {subtitle}
                    </p>

                    {/* Botón principal CTA */}
                    <button
                        onClick={onCreateCategory}
                        className="inline-flex items-center justify-center space-x-2 bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white font-medium py-3 px-6 rounded-lg transition-colors duration-200 w-full"
                    >
                        <FolderPlus className="h-5 w-5" />
                        <span>Crear Primera Categoría</span>
                    </button>

                    {/* Ejemplos discretos */}
                    <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                            Ejemplos de categorías:
                        </p>
                        <div className="flex flex-wrap justify-center gap-2">
                            {examples.map((example, index) => (
                                <span 
                                    key={index}
                                    className="text-xs px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full"
                                >
                                    {example}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default EmptyStateCategories;
