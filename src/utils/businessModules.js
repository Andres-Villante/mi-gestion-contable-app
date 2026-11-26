import {
    BarChart3,
    DollarSign,
    History,
    Home,
    Layers,
    Package,
    ShoppingBag,
    ShoppingCart,
    TrendingUp
} from 'lucide-react';

const GASTRO_MODULES = [
    { path: '', label: 'Inicio', icon: Home, description: 'Panel principal' },
    { path: '/insumos', label: 'Insumos', icon: Package, description: 'Gestionar ingredientes' },
    { path: '/productos', label: 'Productos', icon: Layers, description: 'Catálogo de productos' },
    { path: '/costosfijos', label: 'Costos Fijos', icon: DollarSign, description: 'Gestionar costos fijos' },
    { path: '/cotizaciones', label: 'Cotizaciones', icon: ShoppingCart, description: 'Gestionar cotizaciones' },
    { path: '/ventas', label: 'Ventas', icon: ShoppingBag, description: 'Registrar ventas' },
    { path: '/resumen', label: 'Resumen Semanal', icon: TrendingUp, description: 'Vista semanal' },
    { path: '/historial-ventas', label: 'Historial de Ventas', icon: History, description: 'Analítica completa' }
];

export const getBusinessModules = () => GASTRO_MODULES;

export const getBusinessTypeLabel = (businessType, fallback = 'Negocio') => {
    const labels = {
        pasteleria: 'Pastelería',
        panaderia: 'Panadería',
        rotiseria: 'Rotisería',
        empanadas: 'Empanadas',
        pizzeria: 'Pizzería',
        viandas: 'Viandas caseras',
        catering: 'Catering',
        otros: 'Negocio'
    };

    return labels[businessType] || fallback;
};

export const getHomeCards = () => [
    {
        title: 'Insumos',
        description: 'Ingredientes y materias primas',
        icon: Package,
        path: '/app/insumos',
        from: 'from-orange-400',
        to: 'to-orange-600',
        border: 'border-orange-300'
    },
    {
        title: 'Productos',
        description: 'Catálogo de tus productos',
        icon: Layers,
        path: '/app/productos',
        from: 'from-violet-500',
        to: 'to-violet-700',
        border: 'border-violet-300'
    },
    {
        title: 'Costos Fijos',
        description: 'Alquiler, sueldos y gastos fijos',
        icon: DollarSign,
        path: '/app/costosfijos',
        from: 'from-sky-500',
        to: 'to-sky-700',
        border: 'border-sky-300'
    },
    {
        title: 'Cotizaciones',
        description: 'Presupuestos para tus clientes',
        icon: ShoppingCart,
        path: '/app/cotizaciones',
        from: 'from-teal-500',
        to: 'to-teal-700',
        border: 'border-teal-300'
    },
    {
        title: 'Ventas',
        description: 'Registrá y controlá tus ventas',
        icon: ShoppingBag,
        path: '/app/ventas',
        from: 'from-emerald-500',
        to: 'to-emerald-700',
        border: 'border-emerald-300'
    },
    {
        title: 'Resumen',
        description: 'Análisis y reportes del negocio',
        icon: BarChart3,
        path: '/app/resumen',
        from: 'from-primary-500',
        to: 'to-secondary-600',
        border: 'border-primary-300'
    }
];
