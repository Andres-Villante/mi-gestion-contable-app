// App.jsx
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from './firebase.js';
import React, { useState, useEffect, useRef } from 'react';

// Contextos
import { BusinessProvider, useBusiness } from './contexts/BusinessContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { AdminProvider, useAdmin } from './contexts/AdminContext.jsx';

// Páginas PÚBLICAS
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Terminos from './pages/Terminos.jsx';
import Privacidad from './pages/Privacidad.jsx';

// Páginas PROTEGIDAS
import Home from './pages/Home.jsx';
import Productos from './pages/gastronomia/Productos.jsx';
import Resumen from './pages/gastronomia/Resumen.jsx';
import Ventas from './pages/gastronomia/Ventas.jsx';
import Insumos from './pages/gastronomia/Insumos.jsx';
import CostosFijos from './pages/gastronomia/Costosfijos.jsx';
import AdminPanel from './pages/admin/AdminPanel.jsx';
import AdminCobros from './pages/admin/AdminCobros.jsx';
import AdminClientes from './pages/admin/AdminClientes.jsx';
import Cotizaciones from './pages/gastronomia/Cotizaciones.jsx';
import Configuracion from './pages/Configuracion.jsx';
import HistorialVentas from './pages/gastronomia/HistorialVentas.jsx';
import AdminCodigos from './pages/admin/AdminCodigos.jsx';
import AdminMetricas from './pages/admin/AdminMetricas.jsx';
import AdminProspectos from './pages/admin/AdminProspectos.jsx'; // sección temporal
import Register from './pages/Register.jsx';

// Componentes
import MainLayout from './components/layout/MainLayout.jsx';
import SystemSplashScreen from './components/common/SystemSplashScreen.jsx';
import SessionTimeoutModal from './components/common/SessionTimeoutModal.jsx';

// Componente para rutas protegidas
function ProtectedRoute({ children }) {
    const { user, loading, accessDenied, error, isAdmin, currentBusiness, recargarNegocios } = useBusiness();
    const { isAdmin: isAdminFromContext } = useAdmin();
    const location = useLocation();
    const [showSplash, setShowSplash] = useState(true);
    const [isLoaded, setIsLoaded] = useState(false);
    const [sessionExpired, setSessionExpired] = useState(false);
    const timeoutRef = useRef(null);

    // Efecto para manejar el splash screen del sistema
    useEffect(() => {
        // Si la navegación viene de términos o privacidad, no mostrar splash
        if (location.state && location.state.noSplash) {
            setShowSplash(false);
            return;
        }
        // Sin espera fija: apenas están los datos del negocio, se entra
        if (!loading && user && currentBusiness) {
            setIsLoaded(true);
            setShowSplash(false);
        }
    }, [loading, user, currentBusiness, location.state]);

    // Timeout de sesión por inactividad (30 minutos)
    useEffect(() => {
        if (!loading && user) {
            const resetTimeout = () => {
                if (timeoutRef.current) clearTimeout(timeoutRef.current);
                timeoutRef.current = setTimeout(() => {
                    setSessionExpired(true);
                }, 30 * 60 * 1000); // 30 minutos
            };
            // touchstart y scroll: en el celular no hay mouse (scroll con captura,
            // para que cuente también el de las listas y modales internos)
            window.addEventListener('mousemove', resetTimeout);
            window.addEventListener('keydown', resetTimeout);
            window.addEventListener('click', resetTimeout);
            window.addEventListener('touchstart', resetTimeout, { passive: true });
            window.addEventListener('scroll', resetTimeout, { capture: true, passive: true });
            resetTimeout();
            return () => {
                window.removeEventListener('mousemove', resetTimeout);
                window.removeEventListener('keydown', resetTimeout);
                window.removeEventListener('click', resetTimeout);
                window.removeEventListener('touchstart', resetTimeout);
                window.removeEventListener('scroll', resetTimeout, { capture: true });
                if (timeoutRef.current) clearTimeout(timeoutRef.current);
            };
        }
    }, [loading, user]);

    // Mostrar modal de timeout de sesión
    if (sessionExpired) {
        return <SessionTimeoutModal onConfirm={async () => { await signOut(auth); window.location.reload(); }} />;
    }

    // Mostrar splash screen personalizado cuando ya tenemos los datos del negocio
    if (!loading && user && currentBusiness && showSplash) {
        return <SystemSplashScreen currentBusiness={currentBusiness} isLoaded={isLoaded} />;
    }

    // Pantalla de carga inicial (cuando aún no tenemos datos)
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-secondary-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Cargando...</p>
                </div>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // Si es admin y NO está en una ruta de admin, redirigir a /admin
    if ((isAdmin || isAdminFromContext) && !location.pathname.startsWith('/admin')) {
        return <Navigate to="/admin" replace />;
    }

    // Si NO es admin y está intentando acceder a rutas de admin, redirigir a /app
    if (!(isAdmin || isAdminFromContext) && location.pathname.startsWith('/admin')) {
        return <Navigate to="/app" replace />;
    }

    if (accessDenied) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-50 p-4">
                <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full text-center">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <X className="h-8 w-8 text-red-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">Acceso No Autorizado</h2>
                    <p className="text-gray-600 mb-6">
                        {error || 'Tu cuenta no está autorizada para acceder a este sistema.'}
                    </p>
                    <button
                        onClick={async () => await signOut(auth)}
                        className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 transition-colors"
                    >
                        Cerrar Sesión
                    </button>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-yellow-50 to-orange-50 p-4">
                <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full text-center">
                    <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <X className="h-8 w-8 text-yellow-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">No pudimos cargar tu negocio</h2>
                    <p className="text-gray-600 mb-6">
                        {error || 'No tienes negocios asignados. Contacta al administrador para que te asigne uno.'}
                    </p>
                    {/* Muchas veces es la conexión: se puede volver a intentar sin salir */}
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <button
                            onClick={() => recargarNegocios()}
                            className="bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700 transition-colors font-medium"
                        >
                            Reintentar
                        </button>
                        <button
                            onClick={async () => await signOut(auth)}
                            className="bg-gray-200 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-300 transition-colors"
                        >
                            Cerrar Sesión
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return children;
}

// Componente para redirigir usuarios logueados que intenten acceder al login
function PublicRoute({ children }) {
    const { user, loading } = useBusiness();
    const location = useLocation();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600"></div>
            </div>
        );
    }

    // Si está logueado y está en /login, redirigir a /app
    if (user && location.pathname === '/login') {
        return <Navigate to="/app" replace />;
    }

    return children;
}

function App() {
    return (
        <ThemeProvider>
            <AdminProvider>
                <BusinessProvider>
                    <BrowserRouter>
                        <Routes>
                            {/* ========== RUTAS PÚBLICAS ========== */}
                            <Route path="/" element={<Landing />} />
                            <Route path="/login" element={
                                <PublicRoute>
                                    <Login />
                                </PublicRoute>
                            } />

                            {/* ========== RUTAS PROTEGIDAS (SISTEMA) ========== */}
                            <Route path="/app" element={
                                <ProtectedRoute>
                                    <MainLayout />
                                </ProtectedRoute>
                            }>
                                <Route index element={<Home />} />
                                <Route path="productos" element={<Productos />} />
                                <Route path="ventas" element={<Ventas />} />
                                <Route path="insumos" element={<Insumos />} />
                                <Route path="costosfijos" element={<CostosFijos />} />
                                <Route path="resumen" element={<Resumen />} />
                                <Route path="cotizaciones" element={<Cotizaciones />} />
                                <Route path="configuracion" element={<Configuracion />} />
                                <Route path="historial-ventas" element={<HistorialVentas />} />
                            </Route>

                            {/* ========== ADMIN PANEL ========== */}
                            <Route path="/admin" element={
                                <ProtectedRoute>
                                    <AdminPanel />
                                </ProtectedRoute>
                            } />

                            <Route path="/admin/cobros" element={
                                <ProtectedRoute>
                                    <AdminCobros />
                                </ProtectedRoute>
                            } />

                            <Route path="/admin/clientes" element={
                                <ProtectedRoute>
                                    <AdminClientes />
                                </ProtectedRoute>
                            } />

                            <Route path="/admin/codigos" element={
                                <ProtectedRoute>
                                    <AdminCodigos />
                                </ProtectedRoute>
                            } />

                            <Route path="/admin/metricas" element={
                                <ProtectedRoute>
                                    <AdminMetricas />
                                </ProtectedRoute>
                            } />

                            {/* Sección temporal: se borra junto con AdminProspectos.jsx */}
                            <Route path="/admin/prospectos" element={
                                <ProtectedRoute>
                                    <AdminProspectos />
                                </ProtectedRoute>
                            } />

                            <Route path="/register" element={<Register />} />

                            {/* Redirección para rutas no encontradas */}
                            <Route path="/terminos" element={<Terminos />} />
                            <Route path="/privacidad" element={<Privacidad />} />
                            <Route path="*" element={<Navigate to="/" replace />} />
                        </Routes>
                    </BrowserRouter>
                </BusinessProvider>
            </AdminProvider>
        </ThemeProvider>
    );
}

export default App;