// businessTypes.js - Tipos de negocios gastronómicos

export const BUSINESS_TYPES = {
    pasteleria: {
        id: 'pasteleria',
        name: 'Pastelería',
        description: 'Pastelerías y confiterías',
        icon: '🎂',
        logoIcon: 'Cake', // Icono de Lucide para el logo
        color: 'bg-pink-500',
        gradient: 'from-pink-500 to-rose-600',
        defaultCategories: ['Tortas', 'Postres', 'Desayunos'],
        defaultUnits: ['unidad', 'porción', 'docena']
    },
    panaderia: {
        id: 'panaderia',
        name: 'Panadería',
        description: 'Panaderías y productos de panadería',
        icon: '🥖',
        logoIcon: 'Croissant', // Icono de Lucide para el logo
        color: 'bg-amber-500',
        gradient: 'from-amber-500 to-orange-600',
        defaultCategories: ['Panificados', 'Facturas', 'Especialidades'],
        defaultUnits: ['unidad', 'kg', 'docena']
    },
    rotiseria: {
        id: 'rotiseria',
        name: 'Rotisería',
        description: 'Rotiserías y comidas elaboradas',
        icon: '🍖',
        logoIcon: 'Soup', // Icono de Lucide para el logo
        color: 'bg-red-500',
        gradient: 'from-red-500 to-rose-600',
        defaultCategories: ['Platos', 'Combos', 'Bebidas'],
        defaultUnits: ['unidad', 'porción', 'bandeja']
    },
    empanadas: {
        id: 'empanadas',
        name: 'Empanadas',
        description: 'Fabricación y venta de empanadas',
        icon: '🥟',
        logoIcon: 'Cookie', // Icono de Lucide para el logo
        color: 'bg-yellow-500',
        gradient: 'from-yellow-500 to-amber-600',
        defaultCategories: ['Empanadas', 'Promos', 'Congelados'],
        defaultUnits: ['unidad', 'docena', 'caja']
    },
    pizzeria: {
        id: 'pizzeria',
        name: 'Pizzería',
        description: 'Pizzerías y productos relacionados',
        icon: '🍕',
        logoIcon: 'Pizza', // Icono de Lucide para el logo
        color: 'bg-orange-500',
        gradient: 'from-orange-500 to-red-600',
        defaultCategories: ['Pizzas', 'Bebidas', 'Promociones'],
        defaultUnits: ['unidad', 'porción', 'combo']
    },
    viandas: {
        id: 'viandas',
        name: 'Viandas caseras',
        description: 'Preparación de viandas y comidas caseras',
        icon: '🍽️',
        logoIcon: 'UtensilsCrossed', // Icono de Lucide para el logo
        color: 'bg-emerald-500',
        gradient: 'from-emerald-500 to-green-600',
        defaultCategories: ['Viandas', 'Semanal', 'Congelados'],
        defaultUnits: ['unidad', 'bandeja', 'porción']
    },
    catering: {
        id: 'catering',
        name: 'Catering',
        description: 'Servicios de catering y eventos',
        icon: '🎪',
        logoIcon: 'ChefHat', // Icono de Lucide para el logo
        color: 'bg-purple-500',
        gradient: 'from-purple-500 to-indigo-600',
        defaultCategories: ['Eventos', 'Menús', 'Servicios'],
        defaultUnits: ['evento', 'persona', 'servicio']
    },
    otros: {
        id: 'otros',
        name: 'Otros',
        description: 'Otro tipo de negocio',
        icon: '🏷️',
        logoIcon: 'Tag', // Icono de Lucide para el logo
        color: 'bg-gray-500',
        gradient: 'from-gray-500 to-gray-700',
        defaultCategories: ['General'],
        defaultUnits: ['unidad']
    }
};

// Categorías con las que arranca cada negocio, para no tener que crearlas antes
// de cargar el primer insumo o la primera receta (se pueden editar después).
export const CATEGORIAS_INSUMOS_INICIALES = ['Harinas', 'Lácteos', 'Secos', 'Envases'];
export const categoriasProductosIniciales = (tipoNegocio) =>
    [...(BUSINESS_TYPES[tipoNegocio] || BUSINESS_TYPES.otros).defaultCategories];

// Unidades básicas universales
export const BASIC_UNITS = [
    'unidad',
    'kg', 
    'gramos',
    'litro',
    'ml',
    'metro',
    'cm',
    'caja',
    'paquete',
    'docena',
    'porción'
];

// Monedas disponibles
export const CURRENCY_OPTIONS = [
    { code: 'ARS', symbol: '$', name: 'Peso Argentino' },
    { code: 'USD', symbol: 'US$', name: 'Dólar Estadounidense' },
    { code: 'EUR', symbol: '€', name: 'Euro' }
];

// Helper functions
export const getBusinessTypeById = (id) => {
    return BUSINESS_TYPES[id] || BUSINESS_TYPES.pasteleria; // Fallback a pastelería
};

export const getAllBusinessTypes = () => {
    return Object.values(BUSINESS_TYPES);
};

export const getBusinessTypeOptions = () => {
    return Object.values(BUSINESS_TYPES)
        .map(type => ({
            value: type.id,
            label: type.name,
            description: type.description,
            icon: type.icon,
            color: type.color,
            gradient: type.gradient
        }));
};

export const getBasicUnits = () => {
    return BASIC_UNITS;
};

export const getCurrencySymbol = (currencyCode) => {
    const currency = CURRENCY_OPTIONS.find(c => c.code === currencyCode);
    return currency ? currency.symbol : '$';
};

// Función para crear un negocio completamente VACÍO 
export const createEmptyBusiness = (basicInfo, businessType) => {
    return {
        ...basicInfo,
        type: businessType, // Solo el TIPO (pasteleria), sin contenido predefinido
        settings: {
            currency: basicInfo.currency || 'ARS',
            timezone: basicInfo.timezone || 'America/Argentina/Buenos_Aires',
            // ✅ COMPLETAMENTE VACÍO - El usuario crea todo
            categories: [],
            customUnits: []
        },
        // Contadores para generar IDs únicos
        counters: {
            products: 0,
            sales: 0,
            insumos: 0
        },
        // Estadísticas iniciales vacías
        stats: {
            totalProducts: 0,
            totalSales: 0,
            totalRevenue: 0,
            totalInsumos: 0
        },
        subscription: {
            plan: "free",
            limits: { 
                products: 100, 
                sales_per_month: 500, 
                users: 1 
            }
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
};

/**
 * Calcula estadísticas por tipo de negocio
 * @param {Array} businesses - Array de negocios
 * @returns {Object} - Estadísticas agrupadas por tipo
 */
export const calculateBusinessTypeStats = (businesses) => {
    const stats = {};

    // Inicializar contadores para cada tipo
    Object.keys(BUSINESS_TYPES).forEach(typeId => {
        stats[typeId] = {
            count: 0,
            active: 0,
            trial: 0,
            overdue: 0,
            especial: 0,
            paused: 0,
            percentage: 0
        };
    });

    // Contar negocios por tipo
    businesses.forEach(business => {
        const typeId = business.type || 'pasteleria'; // Fallback para negocios antiguos
        
        if (stats[typeId]) {
            stats[typeId].count++;

            // Contar por estado de suscripción
            // Primero verificar si es especial
            if (business.especial) {
                stats[typeId].especial++;
            } else {
                const subStatus = business.subscription?.status;
                if (subStatus === 'trial') stats[typeId].trial++;
                else if (subStatus === 'active') stats[typeId].active++;
                else if (subStatus === 'overdue') stats[typeId].overdue++;
            }
            
            // Contar pausados
            if (business.status === 'paused') stats[typeId].paused++;
        }
    });

    // Calcular porcentajes
    const total = businesses.length;
    Object.keys(stats).forEach(typeId => {
        stats[typeId].percentage = total > 0 
            ? ((stats[typeId].count / total) * 100).toFixed(1)
            : 0;
    });

    return stats;
};