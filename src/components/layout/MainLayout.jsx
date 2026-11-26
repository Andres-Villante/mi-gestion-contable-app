// src/components/layout/MainLayout.jsx
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { Layers, Boxes, Box, LogOut, Menu, X, Settings, ChevronDown, Building2, Coffee, UtensilsCrossed, Truck, Pizza, IceCream, ChefHat, Soup, Cookie, Apple, Phone, Mail, Copy, Check, Croissant, Tag, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import React from 'react';
import { signOut } from 'firebase/auth';
import { auth, db } from '../../firebase.js';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useBusiness } from '../../contexts/BusinessContext';
import { getBusinessModules, getBusinessTypeLabel } from '../../utils/businessModules';

import ThemeSwitcher from '../common/ThemeSwitcher';
import AppFooter from './AppFooter.jsx';
import WelcomeModal from '../common/WelcomeModal';
import { registrarDiaActivo, hoyArgentina } from '../../utils/medicion';

export default function MainLayout() {
    const { user, currentBusiness, userBusinesses, switchBusiness } = useBusiness();
    // Hamburguesa solo para mobile (< 1024px, alineado con lg: de Tailwind)
    const [showHamburger, setShowHamburger] = useState(window.innerWidth < 1024);
    useEffect(() => {
        const handleResize = () => {
            setShowHamburger(window.innerWidth < 1024);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Beacon al cerrar
    const [savedScroll, setSavedScroll] = useState(0);
    useEffect(() => {
        const handleUnload = () => {
            if (user?.uid) {
                const url = 'https://us-central1-sgc-negocio.cloudfunctions.net/setOffline?uid=' + user.uid;
                navigator.sendBeacon(url);
            }
        };
        window.addEventListener('beforeunload', handleUnload);
        return () => window.removeEventListener('beforeunload', handleUnload);
    }, [user]);

    const location = useLocation();
    const navigate = useNavigate();

    // Bienvenida con la invitación a la comunidad: Register.jsx navega a /app
    // con state.bienvenida al terminar el alta. Al cerrarla se limpia el state
    // para que no vuelva a aparecer si se recarga la página.
    const [showWelcomeModal, setShowWelcomeModal] = useState(() => !!location.state?.bienvenida);
    const handleCloseWelcome = () => {
        setShowWelcomeModal(false);
        navigate(location.pathname, { replace: true, state: null });
    };

    // Actualiza lastActive cada vez que el usuario navega, máximo 1 vez cada 30 min
    useEffect(() => {
        if (!user?.uid) return;
        const key = `la_${user.uid}`;
        const last = parseInt(localStorage.getItem(key) || '0');
        if (Date.now() - last < 30 * 60 * 1000) return;
        localStorage.setItem(key, Date.now().toString());
        updateDoc(doc(db, 'users', user.uid), { lastActive: new Date(), isOnline: true }).catch(() => {});
    }, [location.pathname, user?.uid]);

    // Medición: anota el día en businesses/{id}.diasActivos la primera vez que
    // el dueño navega por la app ese día (también si dejó la pestaña abierta
    // desde ayer). localStorage solo evita repetir la escritura en el mismo día.
    useEffect(() => {
        if (!user?.uid || !currentBusiness?.id || currentBusiness.owner !== user.uid) return;
        const key = `da_${currentBusiness.id}`;
        const hoy = hoyArgentina();
        let ultimoDia = null;
        try { ultimoDia = localStorage.getItem(key); } catch { /* sin localStorage: se escribe igual */ }
        if (ultimoDia === hoy) return;
        registrarDiaActivo(currentBusiness.id).then((ok) => {
            if (!ok) return;
            try { localStorage.setItem(key, hoy); } catch { /* nada */ }
        });
    }, [location.pathname, user?.uid, currentBusiness?.id]);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [businessMenuOpen, setBusinessMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [userData, setUserData] = useState(null);
    const [showContactModal, setShowContactModal] = useState(false);
    // Comunidad: abre la misma ventana de la bienvenida (invitación al grupo de WhatsApp)
    const [showComunidad, setShowComunidad] = useState(false);

    useEffect(() => {
        if (showContactModal) {
            document.body.classList.add('overflow-hidden');
        } else {
            document.body.classList.remove('overflow-hidden');
        }
        return () => {
            document.body.classList.remove('overflow-hidden');
        };
    }, [showContactModal]);

    const [copiedEmail, setCopiedEmail] = useState(false);
    const [menuVisible, setMenuVisible] = useState(false);

    const isActive = (path) => {
        if (path === '/app') {
            return location.pathname === '/app';
        }
        return location.pathname === `/app${path}`;
    };

    const handleNavClick = (to) => {
        navigate(to);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const navItems = getBusinessModules();

    const iconMap = {
        'Cake': Layers,
        'Coffee': Coffee,
        'UtensilsCrossed': UtensilsCrossed,
        'Truck': Truck,
        'Pizza': Pizza,
        'IceCream': IceCream,
        'ChefHat': ChefHat,
        'Soup': Soup,
        'Cookie': Cookie,
        'Apple': Apple,
        'Croissant': Croissant,
        'Tag': Tag
    };

    useEffect(() => {
        const loadUserData = async () => {
            if (!user?.uid) return;
            try {
                const userDoc = await getDoc(doc(db, 'users', user.uid));
                if (userDoc.exists()) {
                    setUserData(userDoc.data());
                }
            } catch (error) {
                console.error('Error cargando datos del usuario:', error);
            }
        };
        loadUserData();
    }, [user]);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 10);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        const handleClickOutside = () => {
            setUserMenuOpen(false);
            setBusinessMenuOpen(false);
        };
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, []);

    useEffect(() => {
        if (mobileMenuOpen) {
            setMenuVisible(true);
            setSavedScroll(window.scrollY);
            document.body.style.overflow = 'hidden';
        } else {
            setTimeout(() => setMenuVisible(false), 300);
            document.body.style.overflow = '';
            window.scrollTo({ top: savedScroll });
        }
    }, [mobileMenuOpen]);

    const toggleMobileMenu = (e) => {
        e.stopPropagation();
        setMobileMenuOpen(!mobileMenuOpen);
    };

    const toggleUserMenu = (e) => {
        e.stopPropagation();
        setUserMenuOpen(!userMenuOpen);
        setBusinessMenuOpen(false);
    };

    const toggleBusinessMenu = (e) => {
        e.stopPropagation();
        setBusinessMenuOpen(!businessMenuOpen);
        setUserMenuOpen(false);
    };

    const getUserInitials = () => {
        if (userData?.name) return userData.name.charAt(0).toUpperCase();
        if (user?.email) return user.email.charAt(0).toUpperCase();
        return 'U';
    };

    const getUserName = () => {
        if (userData?.name) return userData.name;
        if (user?.email) return user.email.split('@')[0];
        return 'Usuario';
    };

    const getActiveNavItem = () => {
        return navItems.find(item => isActive(item.path)) || navItems[0];
    };

    const handleGoToConfig = (e) => {
        e.stopPropagation();
        setUserMenuOpen(false);
        navigate('/app/configuracion');
    };

    const handleOpenSupport = (e) => {
        e.stopPropagation();
        setUserMenuOpen(false);
        setShowContactModal(true);
    };

    const copyToClipboard = async (text, type) => {
        try {
            await navigator.clipboard.writeText(text);
            if (type === 'email') {
                setCopiedEmail(true);
                setTimeout(() => setCopiedEmail(false), 2000);
            }
        } catch (err) {
            console.error('Error al copiar:', err);
        }
    };

    const handleLogout = async () => {
        try {
            const { doc, updateDoc } = await import('firebase/firestore');
            const { db } = await import('../../firebase');
            if (user?.uid) {
                await updateDoc(doc(db, 'users', user.uid), { isOnline: false });
            }
        } catch (e) {
            console.error('Error actualizando isOnline:', e);
        }
        await signOut(auth);
        navigate('/login');
    };

    const getBusinessLogo = () => {
        if (currentBusiness?.logoType === 'custom' && currentBusiness?.logoUrl) {
            return (
                <img
                    src={currentBusiness.logoUrl}
                    alt="Logo"
                    className="h-12 w-auto object-contain max-w-56"
                />
            );
        }
        const IconComponent = iconMap[currentBusiness?.logoIcon] || Layers;
        return <IconComponent className="h-8 w-8" strokeWidth={1.5} />;
    };

    const getBusinessLogoSmall = () => {
        if (currentBusiness?.logoType === 'custom' && currentBusiness?.logoUrl) {
            return (
                <img
                    src={currentBusiness.logoUrl}
                    alt="Logo"
                    className="h-7 w-auto object-contain"
                />
            );
        }
        const IconComponent = iconMap[currentBusiness?.logoIcon] || Layers;
        return <IconComponent className="h-5 w-5" strokeWidth={1.5} />;
    };

    return (
        <div className="min-h-screen flex bg-gradient-to-br from-gray-50 to-primary-50/30">

            {/* ===================== SIDEBAR DESKTOP ===================== */}
            <aside className="hidden lg:flex flex-col fixed top-0 left-0 h-screen w-56 z-30 bg-gradient-to-b from-primary-600 to-primary-700 shadow-xl">

                {/* Logo */}
                <div className="px-4 py-5 border-b border-white/10">
                    <Link to="/app" className="flex items-center gap-3 hover:opacity-90 transition-opacity">
                        <div className={`rounded-lg overflow-hidden flex items-center justify-center flex-shrink-0 ${
                            currentBusiness?.logoType === 'custom' && currentBusiness?.logoUrl
                                ? ''
                                : 'p-2 bg-white/90'
                        }`}>
                            {getBusinessLogoSmall()}
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-sm font-bold text-white truncate">
                                {currentBusiness?.name
                                    ? (currentBusiness.name.length > 14
                                        ? currentBusiness.name.slice(0, 11) + '...'
                                        : currentBusiness.name)
                                    : 'MI NEGOCIO'}
                            </h1>
                            <p className="text-xs text-primary-200">
                                {currentBusiness ? getBusinessTypeLabel(currentBusiness.type) : 'SaaS'}
                            </p>
                        </div>
                    </Link>
                </div>

                {/* Nav items */}
                <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                    <p className="text-xs font-semibold text-primary-300 uppercase tracking-wide px-3 mb-3">Menú</p>
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const active = isActive(item.path);
                        return (
                            <button
                                key={item.path}
                                onClick={() => handleNavClick(`/app${item.path}`)}
                                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                                    active
                                        ? 'bg-white/15 text-white shadow-sm'
                                        : 'text-primary-200 hover:bg-white/10 hover:text-white'
                                }`}
                                type="button"
                            >
                                <Icon className="h-4 w-4 flex-shrink-0" />
                                <span className="text-sm font-medium">{item.label}</span>
                                {active && (
                                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white flex-shrink-0"></div>
                                )}
                            </button>
                        );
                    })}
                </nav>

                {/* Selector de negocio en sidebar (si hay más de uno) */}
                {userBusinesses.length > 1 && (
                    <div className="px-3 pb-3 border-t border-white/10 pt-3">
                        <p className="text-xs font-semibold text-primary-300 uppercase tracking-wide px-3 mb-2">Negocio</p>
                        <div className="space-y-1">
                            {userBusinesses.map((business) => (
                                <button
                                    key={business.id}
                                    onClick={() => switchBusiness(business)}
                                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-200 text-left ${
                                        currentBusiness?.id === business.id
                                            ? 'bg-white/15 text-white'
                                            : 'text-primary-200 hover:bg-white/10 hover:text-white'
                                    }`}
                                >
                                    <Building2 className="h-3.5 w-3.5 flex-shrink-0" />
                                    <span className="text-xs font-medium truncate">{business.name}</span>
                                    {currentBusiness?.id === business.id && (
                                        <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white flex-shrink-0"></div>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Acciones bottom */}
                <div className="px-3 py-3 border-t border-white/10 space-y-1">
                    <button
                        onClick={() => setShowComunidad(true)}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-primary-200 hover:bg-white/10 hover:text-white transition-all duration-200"
                    >
                        <Users className="h-4 w-4 flex-shrink-0" />
                        <span className="text-sm font-medium">Comunidad</span>
                    </button>
                    <button
                        onClick={handleGoToConfig}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-primary-200 hover:bg-white/10 hover:text-white transition-all duration-200"
                    >
                        <Settings className="h-4 w-4 flex-shrink-0" />
                        <span className="text-sm font-medium">Configuración</span>
                    </button>
                    <button
                        onClick={handleOpenSupport}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-primary-200 hover:bg-white/10 hover:text-white transition-all duration-200"
                    >
                        <Phone className="h-4 w-4 flex-shrink-0" />
                        <span className="text-sm font-medium">Soporte</span>
                    </button>
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-primary-200 hover:bg-red-500/20 hover:text-red-200 transition-all duration-200"
                    >
                        <LogOut className="h-4 w-4 flex-shrink-0" />
                        <span className="text-sm font-medium">Cerrar sesión</span>
                    </button>
                </div>

                {/* Usuario */}
                <div className="px-4 py-4 border-t border-white/10">
                    <div className="flex items-center gap-3">
                        {userData?.photoURL ? (
                            <img src={userData.photoURL} alt="Avatar" className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
                        ) : (
                            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm font-semibold text-white flex-shrink-0">
                                {getUserInitials()}
                            </div>
                        )}
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">{getUserName()}</p>
                            <p className="text-xs text-primary-300 truncate">{user?.email}</p>
                        </div>
                    </div>
                </div>
            </aside>

            {/* ===================== CONTENT WRAPPER ===================== */}
            <div className="flex flex-col flex-1 lg:ml-56 min-w-0">

                {/* ===================== NAVBAR (top bar) ===================== */}
                <nav className={`sticky top-0 z-30 transition-all duration-300 ${scrolled
                    ? 'bg-white/95 backdrop-blur-md shadow-lg border-b border-primary-100'
                    : 'bg-gradient-to-r from-primary-500 via-secondary-500 to-primary-600 shadow-xl'
                }`}>
                    <div className="max-w-full px-4 sm:px-6">
                        <div className="flex items-center justify-between h-16">

                            {/* Izquierda: hamburguesa (mobile) + logo (mobile) + breadcrumb (desktop) */}
                            <div className="flex items-center gap-3">
                                {showHamburger && (
                                    <button
                                        onClick={toggleMobileMenu}
                                        className={`p-2 rounded-lg transition-all duration-200 ${scrolled
                                            ? 'text-primary-600 hover:bg-primary-50'
                                            : 'text-white hover:bg-white/20'
                                        }`}
                                        aria-label="Toggle menu"
                                    >
                                        {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                                    </button>
                                )}

                                {/* Logo solo en mobile */}
                                <Link to="/app" className="lg:hidden flex items-center space-x-2 hover:opacity-90 transition-opacity">
                                    <div className={`rounded-lg shadow-md transition-all duration-300 overflow-hidden flex items-center justify-center ${
                                        currentBusiness?.logoType === 'custom' && currentBusiness?.logoUrl ? '' : 'p-2'
                                    } ${
                                        currentBusiness?.logoType === 'custom' && currentBusiness?.logoUrl
                                            ? ''
                                            : scrolled
                                                ? 'bg-gradient-to-br from-primary-500 to-secondary-600 text-white'
                                                : 'bg-white/95 text-primary-600'
                                    }`}>
                                        {getBusinessLogo()}
                                    </div>
                                    <div className="hidden sm:block">
                                        <h1 className={`text-lg font-bold tracking-tight transition-colors duration-300 ${scrolled ? 'text-gray-800' : 'text-white'}`}>
                                            {currentBusiness?.name
                                                ? (currentBusiness.name.length > 15
                                                    ? currentBusiness.name.slice(0, 12) + '...'
                                                    : currentBusiness.name)
                                                : 'MI NEGOCIO'}
                                        </h1>
                                        <p className={`text-xs font-medium tracking-wide transition-colors duration-300 ${scrolled ? 'text-gray-500' : 'text-primary-100'}`}>
                                            {currentBusiness ? getBusinessTypeLabel(currentBusiness.type) : 'SaaS'}
                                        </p>
                                    </div>
                                </Link>

                                {/* Breadcrumb desktop */}
                                {!showHamburger && (
                                    <div className="hidden lg:flex items-center gap-2">
                                        {(() => {
                                            const active = getActiveNavItem();
                                            const Icon = active.icon;
                                            return (
                                                <>
                                                    <Icon className={`h-6 w-6 ${scrolled ? 'text-primary-600' : 'text-white/80'}`} />
                                                    <span className={`text-xl font-bold ${scrolled ? 'text-gray-800' : 'text-white'}`}>
                                                        {active.label}
                                                    </span>
                                                </>
                                            );
                                        })()}
                                    </div>
                                )}
                            </div>

                            {/* Derecha: breadcrumb mobile + theme + negocio + usuario */}
                            <div className="flex items-center space-x-3">
                                {/* Nombre de la página (tablet). En pantallas chicas no va: ocupa mucho lugar */}
                                <div className="hidden sm:block lg:hidden">
                                    <span className={`text-sm font-medium transition-colors duration-300 ${scrolled ? 'text-gray-600' : 'text-primary-100'}`}>
                                        {getActiveNavItem().label}
                                    </span>
                                </div>

                                {/* Comunidad: botón verde con un puntito que late, para que se note.
                                    En pantallas chicas es redondo, solo el ícono (ahí no va la burbuja flotante) */}
                                <button
                                    type="button"
                                    onClick={() => setShowComunidad(true)}
                                    className="relative flex items-center gap-2 rounded-full bg-green-500 p-2 text-white shadow-md shadow-green-900/20 ring-2 ring-white/70 transition hover:bg-green-600 hover:shadow-lg active:scale-95 sm:px-4"
                                    aria-label="Comunidad en WhatsApp"
                                >
                                    <Users className="h-5 w-5 flex-shrink-0" />
                                    <span className="hidden text-sm font-bold sm:inline">Comunidad</span>
                                    <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3" aria-hidden="true">
                                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-yellow-300 opacity-75 motion-reduce:animate-none" />
                                        <span className="relative inline-flex h-3 w-3 rounded-full bg-yellow-400 ring-2 ring-white" />
                                    </span>
                                </button>

                                <ThemeSwitcher scrolled={scrolled} />

                                {/* Selector negocio desktop (respaldo, el principal está en el sidebar) */}
                                {userBusinesses.length > 1 && (
                                    <div className="relative hidden lg:block">
                                        <button
                                            onClick={toggleBusinessMenu}
                                            className={`flex items-center space-x-2 p-2 rounded-lg transition-all duration-200 ${scrolled
                                                ? 'text-gray-600 hover:bg-gray-100'
                                                : 'text-white hover:bg-white/20'
                                            } ${businessMenuOpen ? 'ring-2 ring-primary-300' : ''}`}
                                        >
                                            <Building2 className="h-4 w-4" />
                                            <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${businessMenuOpen ? 'rotate-180' : ''}`} />
                                        </button>

                                        {businessMenuOpen && (
                                            <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50">
                                                <div className="px-4 py-2 border-b border-gray-100">
                                                    <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Cambiar negocio</p>
                                                </div>
                                                {userBusinesses.map((business) => (
                                                    <button
                                                        key={business.id}
                                                        onClick={() => {
                                                            switchBusiness(business);
                                                            setBusinessMenuOpen(false);
                                                        }}
                                                        className={`w-full flex items-center space-x-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors duration-200 ${
                                                            currentBusiness?.id === business.id
                                                                ? 'bg-primary-50 text-primary-700'
                                                                : 'text-gray-700'
                                                        }`}
                                                    >
                                                        <Building2 className="h-4 w-4 flex-shrink-0" />
                                                        <div className="flex-1 min-w-0">
                                                            <p className="font-medium truncate">{business.name}</p>
                                                            <p className="text-xs text-gray-500">{getBusinessTypeLabel(business.type)}</p>
                                                        </div>
                                                        {currentBusiness?.id === business.id && (
                                                            <div className="w-2 h-2 bg-primary-500 rounded-full flex-shrink-0"></div>
                                                        )}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Menú usuario desktop */}
                                <div className="relative hidden lg:block">
                                    <button
                                        onClick={toggleUserMenu}
                                        className={`flex items-center space-x-2 p-2 rounded-lg transition-all duration-200 ${scrolled
                                            ? 'text-gray-600 hover:bg-gray-100'
                                            : 'text-white hover:bg-white/20'
                                        } ${userMenuOpen ? 'ring-2 ring-primary-300' : ''}`}
                                    >
                                        {userData?.photoURL ? (
                                            <img src={userData.photoURL} alt="Avatar" className="w-8 h-8 rounded-full object-cover" />
                                        ) : (
                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300 ${scrolled
                                                ? 'bg-gradient-to-br from-primary-500 to-secondary-600 text-white'
                                                : 'bg-white/90 text-primary-600'
                                            }`}>
                                                {getUserInitials()}
                                            </div>
                                        )}
                                        <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${userMenuOpen ? 'rotate-180' : ''}`} />
                                    </button>

                                    {userMenuOpen && (
                                        <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50">
                                            <div className="px-4 py-3 border-b border-gray-100">
                                                <p className="text-sm font-semibold text-gray-800">{getUserName()}</p>
                                                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                                                {currentBusiness && (
                                                    <div className="mt-1 flex items-center space-x-2">
                                                        <Building2 className="h-3 w-3 text-gray-400" />
                                                        <p className="text-xs text-gray-500 truncate">{currentBusiness.name}</p>
                                                    </div>
                                                )}
                                            </div>
                                            <button
                                                onClick={() => { setShowComunidad(true); setUserMenuOpen(false); }}
                                                className="w-full flex items-center space-x-3 px-4 py-3 text-left text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition-colors duration-200"
                                            >
                                                <Users className="h-4 w-4" />
                                                <span>Comunidad en WhatsApp</span>
                                            </button>
                                            <button
                                                onClick={handleGoToConfig}
                                                className="w-full flex items-center space-x-3 px-4 py-3 text-left text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition-colors duration-200"
                                            >
                                                <Settings className="h-4 w-4" />
                                                <span>Configuración</span>
                                            </button>
                                            <button
                                                onClick={handleOpenSupport}
                                                className="w-full flex items-center space-x-3 px-4 py-3 text-left text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors duration-200"
                                            >
                                                <Phone className="h-4 w-4" />
                                                <span>Soporte</span>
                                            </button>
                                            <div className="border-t border-gray-100 my-1"></div>
                                            <button
                                                onClick={handleLogout}
                                                className="w-full flex items-center space-x-3 px-4 py-3 text-left text-sm text-gray-700 hover:bg-red-50 hover:text-red-700 transition-colors duration-200"
                                            >
                                                <LogOut className="h-4 w-4" />
                                                <span>Cerrar sesión</span>
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Avatar móvil */}
                                <button
                                    onClick={toggleUserMenu}
                                    className={`lg:hidden flex items-center space-x-2 p-2 rounded-lg transition-all duration-200 ${scrolled
                                        ? 'text-gray-600 hover:bg-gray-100'
                                        : 'text-white hover:bg-white/20'
                                    }`}
                                >
                                    {userData?.photoURL ? (
                                        <img src={userData.photoURL} alt="Avatar" className="w-8 h-8 rounded-full object-cover" />
                                    ) : (
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${scrolled
                                            ? 'bg-gradient-to-br from-primary-500 to-secondary-600 text-white'
                                            : 'bg-white/90 text-primary-600'
                                        }`}>
                                            {getUserInitials()}
                                        </div>
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* ===================== DRAWER MOBILE ===================== */}
                        {mobileMenuOpen && (
                            <div className="fixed top-0 left-0 z-50 h-screen w-80 bg-white border-r-2 border-primary-300 shadow-2xl transition-transform duration-300 overflow-y-auto flex flex-col">
                                <div className="sticky top-0 w-full px-6 py-4 border-b border-gray-100 bg-white flex items-center justify-between">
                                    <Link to="/app" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2">
                                        <div className="p-2 bg-gradient-to-br from-primary-500 to-secondary-600 text-white rounded-lg">
                                            {getBusinessLogo()}
                                        </div>
                                        <div>
                                            <h2 className="font-bold text-gray-800 text-sm">
                                                {currentBusiness?.name
                                                    ? (currentBusiness.name.length > 15
                                                        ? currentBusiness.name.slice(0, 12) + '...'
                                                        : currentBusiness.name)
                                                    : 'MI NEGOCIO'}
                                            </h2>
                                            <p className="text-xs text-gray-500">{currentBusiness ? getBusinessTypeLabel(currentBusiness.type) : 'SaaS'}</p>
                                        </div>
                                    </Link>
                                    <button
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                                    >
                                        <X className="h-6 w-6 text-gray-600" />
                                    </button>
                                </div>

                                <div className="flex-1 py-6 px-4 space-y-4">
                                    <div className="space-y-2">
                                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 mb-3">Menú Principal</p>
                                        {navItems.map((item) => {
                                            const Icon = item.icon;
                                            const active = isActive(item.path);
                                            return (
                                                <button
                                                    key={item.path}
                                                    onClick={() => {
                                                        handleNavClick(`/app${item.path}`);
                                                        setMobileMenuOpen(false);
                                                    }}
                                                    className={`flex items-center space-x-3 px-4 py-3 rounded-lg mx-0 transition-all duration-200 w-full ${
                                                        active
                                                            ? 'bg-primary-600 text-white shadow-md'
                                                            : 'text-gray-700 hover:bg-primary-50'
                                                    }`}
                                                >
                                                    <Icon className="h-5 w-5 flex-shrink-0" />
                                                    <div className="flex-1 text-left">
                                                        <div className="text-base font-semibold">{item.label}</div>
                                                        <div className={`text-xs transition-colors duration-300 ${active ? 'text-primary-100' : 'text-gray-500'}`}>
                                                            {item.description}
                                                        </div>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <div className="border-t border-gray-200 my-2"></div>

                                    {userBusinesses.length > 1 && (
                                        <div>
                                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 mb-3">Cambiar Negocio</p>
                                            <div className="space-y-2">
                                                {userBusinesses.map((business) => (
                                                    <button
                                                        key={business.id}
                                                        onClick={() => {
                                                            switchBusiness(business);
                                                            setMobileMenuOpen(false);
                                                        }}
                                                        className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                                                            currentBusiness?.id === business.id
                                                                ? 'bg-primary-100 text-primary-700'
                                                                : 'text-gray-600 hover:bg-gray-100'
                                                        }`}
                                                    >
                                                        <Building2 className="h-4 w-4" />
                                                        <div className="flex-1 text-left">
                                                            <p className="text-sm font-semibold">{business.name}</p>
                                                            <p className="text-xs text-gray-500">{getBusinessTypeLabel(business.type)}</p>
                                                        </div>
                                                        {currentBusiness?.id === business.id && (
                                                            <div className="w-2 h-2 bg-primary-500 rounded-full"></div>
                                                        )}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="border-t border-gray-200 my-2"></div>

                                    <div className="space-y-2">
                                        <button
                                            onClick={() => {
                                                setShowComunidad(true);
                                                setMobileMenuOpen(false);
                                            }}
                                            className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-primary-50 transition-all duration-200"
                                        >
                                            <Users className="h-5 w-5 flex-shrink-0" />
                                            <span className="font-semibold">Comunidad en WhatsApp</span>
                                        </button>
                                        <button
                                            onClick={() => {
                                                handleGoToConfig(new Event('click'));
                                                setMobileMenuOpen(false);
                                            }}
                                            className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-primary-50 transition-all duration-200"
                                        >
                                            <Settings className="h-5 w-5 flex-shrink-0" />
                                            <span className="font-semibold">Configuración</span>
                                        </button>
                                        <button
                                            onClick={() => {
                                                handleOpenSupport(new Event('click'));
                                                setMobileMenuOpen(false);
                                            }}
                                            className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-blue-50 transition-all duration-200"
                                        >
                                            <Phone className="h-5 w-5 flex-shrink-0" />
                                            <span className="font-semibold">Soporte</span>
                                        </button>
                                        <button
                                            onClick={handleLogout}
                                            className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-gray-700 hover:bg-red-50 transition-all duration-200"
                                        >
                                            <LogOut className="h-5 w-5 flex-shrink-0" />
                                            <span className="font-semibold">Cerrar sesión</span>
                                        </button>
                                    </div>
                                </div>

                                <div className="sticky bottom-0 border-t border-gray-200 bg-white px-6 py-4 space-y-3">
                                    <p className="text-xs text-gray-600 text-center">
                                        <span className="font-semibold">{getUserName()}</span><br />
                                        {user?.email}
                                    </p>
                                    <ThemeSwitcher scrolled={scrolled} />
                                </div>
                            </div>
                        )}

                        {/* Overlay drawer mobile */}
                        {mobileMenuOpen && showHamburger && (
                            <div
                                className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
                                style={{ pointerEvents: 'auto', top: 0, left: 0, width: '100vw', height: '100vh' }}
                                onClick={() => setMobileMenuOpen(false)}
                            />
                        )}
                    </div>
                </nav>

                {/* Menú usuario mobile (overlay) */}
                {userMenuOpen && (
                    <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setUserMenuOpen(false)}>
                        <div className="absolute top-20 right-4 w-72 bg-white rounded-xl shadow-lg border border-gray-200 py-2">
                            <div className="px-4 py-3 border-b border-gray-100">
                                <p className="text-sm font-semibold text-gray-800">{getUserName()}</p>
                                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                                {currentBusiness && (
                                    <div className="mt-1 flex items-center space-x-2">
                                        <Building2 className="h-3 w-3 text-gray-400" />
                                        <p className="text-xs text-gray-500 truncate">{currentBusiness.name}</p>
                                    </div>
                                )}
                            </div>
                            <button
                                onClick={() => { setShowComunidad(true); setUserMenuOpen(false); }}
                                className="w-full flex items-center space-x-3 px-4 py-3 text-left text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition-colors duration-200"
                            >
                                <Users className="h-4 w-4" />
                                <span>Comunidad en WhatsApp</span>
                            </button>
                            <button
                                onClick={(e) => { handleGoToConfig(e); setUserMenuOpen(false); }}
                                className="w-full flex items-center space-x-3 px-4 py-3 text-left text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition-colors duration-200"
                            >
                                <Settings className="h-4 w-4" />
                                <span>Configuración</span>
                            </button>
                            <button
                                onClick={(e) => { handleOpenSupport(e); setUserMenuOpen(false); }}
                                className="w-full flex items-center space-x-3 px-4 py-3 text-left text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors duration-200"
                            >
                                <Phone className="h-4 w-4" />
                                <span>Soporte</span>
                            </button>
                            <div className="border-t border-gray-100 my-1"></div>
                            <button
                                onClick={handleLogout}
                                className="w-full flex items-center space-x-3 px-4 py-3 text-left text-sm text-gray-700 hover:bg-red-50 hover:text-red-700 transition-colors duration-200"
                            >
                                <LogOut className="h-4 w-4" />
                                <span>Cerrar sesión</span>
                            </button>
                        </div>
                    </div>
                )}

                {/* ===================== MAIN CONTENT ===================== */}
                <main className="flex-1 transition-all duration-300">
                    <Outlet />
                </main>

                {/* ===================== FOOTER ===================== */}
                <AppFooter onContactClick={handleOpenSupport} onComunidadClick={() => setShowComunidad(true)} />

            </div>{/* fin content wrapper */}

            {/* ===================== MODAL SOPORTE ===================== */}
            {showContactModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                        <div className="bg-gradient-to-r from-blue-500 to-sky-500 px-6 py-4 flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                                <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                                    <Phone className="h-5 w-5 text-white" />
                                </div>
                                <h2 className="text-xl font-bold text-white">Contactar Soporte</h2>
                            </div>
                            <button
                                onClick={() => setShowContactModal(false)}
                                className="text-white hover:bg-white/20 p-2 rounded-lg transition-colors"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <p className="text-gray-600 text-sm">
                                Estamos aquí para ayudarte. Contáctanos por cualquier consulta o problema técnico.
                            </p>
                            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                <div className="flex items-center space-x-3">
                                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                                        <Mail className="h-5 w-5 text-blue-600" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-800">Email</p>
                                        <p className="text-sm text-gray-600">migestioncontable1@gmail.com</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => copyToClipboard('migestioncontable1@gmail.com', 'email')}
                                    className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                                >
                                    {copiedEmail ? <Check className="h-5 w-5 text-green-600" /> : <Copy className="h-5 w-5" />}
                                </button>
                            </div>
                            <a
                                href="https://wa.me/5491161237788?text=Hola,%20necesito%20ayuda%20con%20Mi%20Gestión%20Contable"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg hover:from-green-100 hover:to-emerald-100 transition-all group border border-green-200"
                            >
                                <div className="flex items-center space-x-3">
                                    <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                                        <Phone className="h-5 w-5 text-white" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-800">WhatsApp</p>
                                        <p className="text-sm text-gray-600">+54 9 11 6123-7788</p>
                                    </div>
                                </div>
                                <div className="text-green-600 group-hover:translate-x-1 transition-transform">
                                    <span className="text-sm font-semibold">Abrir chat →</span>
                                </div>
                            </a>
                        </div>
                    </div>
                </div>
            )}

            {/* ===================== MODAL BIENVENIDA ===================== */}
            {/* Burbuja de la comunidad: flota abajo a la derecha (en pantallas chicas no va: ahí está el botón de la barra de arriba).
                Da un saltito cada tanto y le sale una onda verde suave (con "reducir movimiento", quieta).
                Queda por debajo de las ventanas (z-40), así no tapa ningún modal. */}
            <button
                type="button"
                onClick={() => setShowComunidad(true)}
                aria-label="Comunidad en WhatsApp"
                className="group fixed bottom-4 right-4 z-40 hidden rounded-full focus:outline-none focus-visible:ring-4 focus-visible:ring-green-300 sm:bottom-6 sm:right-6 sm:block"
            >
                <span className="absolute inset-0 rounded-full bg-green-400 opacity-60 animate-ping [animation-duration:2.5s] motion-reduce:hidden" aria-hidden="true" />
                <span className="relative grid h-14 w-14 place-items-center rounded-full bg-green-500 text-white shadow-xl shadow-green-900/30 ring-4 ring-white transition-colors animate-saltito group-hover:bg-green-600 motion-reduce:animate-none">
                    <Users className="h-7 w-7" aria-hidden="true" />
                </span>
                {/* En la compu, al pasar el mouse aparece el nombre al costado */}
                <span className="pointer-events-none absolute right-full top-1/2 mr-3 hidden -translate-y-1/2 whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-sm font-bold text-green-700 opacity-0 shadow-lg ring-1 ring-green-100 transition-opacity group-hover:opacity-100 sm:block" aria-hidden="true">
                    Sumate a la comunidad
                </span>
            </button>

            {showComunidad && (
                <WelcomeModal user={user} soloComunidad onClose={() => setShowComunidad(false)} />
            )}
            {showWelcomeModal && (
                <WelcomeModal
                    user={user}
                    onClose={handleCloseWelcome}
                />
            )}
        </div>
    );
}