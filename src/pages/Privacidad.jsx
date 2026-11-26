import React, { useEffect } from 'react';
import { ArrowLeft, Shield, Lock, Eye, Database, UserCheck } from 'lucide-react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import LandingFooter from '../components/common/LandingFooter';

export default function Privacidad() {
    // Efecto para scroll suave y resaltado de sección
    useEffect(() => {
        const handleHashChange = () => {
            const hash = window.location.hash;
            if (hash) {
                const element = document.querySelector(hash);
                if (element) {
                    // Calcular posición considerando el header sticky
                    const headerOffset = 100;
                    const elementPosition = element.getBoundingClientRect().top;
                    const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
                    
                    // Scroll suave con offset
                    window.scrollTo({
                        top: offsetPosition,
                        behavior: 'smooth'
                    });
                    
                    // Remover clase de resaltado de otras secciones
                    document.querySelectorAll('.section-highlight').forEach(el => {
                        el.classList.remove('section-highlight');
                    });
                    
                    // Agregar clase de resaltado
                    setTimeout(() => {
                        element.classList.add('section-highlight');
                        // Remover después de 2 segundos
                        setTimeout(() => {
                            element.classList.remove('section-highlight');
                        }, 2000);
                    }, 500);
                }
            }
        };

        // Ejecutar al cargar si hay hash
        if (window.location.hash) {
            setTimeout(handleHashChange, 100);
        }

        // Escuchar cambios de hash
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, []);

    // Función para scroll suave con resaltado
    const scrollToSection = (e, sectionId) => {
        e.preventDefault();
        const element = document.getElementById(sectionId);
        if (element) {
            // Calcular posición considerando el header sticky (80px de altura + 20px de margen)
            const headerOffset = 100;
            const elementPosition = element.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
            
            // Scroll suave con offset
            window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth'
            });
            
            // Actualizar URL sin recargar
            window.history.pushState(null, '', `#${sectionId}`);
            
            // Remover clase de resaltado de otras secciones
            document.querySelectorAll('.section-highlight').forEach(el => {
                el.classList.remove('section-highlight');
            });
            
            // Agregar clase de resaltado después del scroll
            setTimeout(() => {
                element.classList.add('section-highlight');
                // Remover después de 2 segundos
                setTimeout(() => {
                    element.classList.remove('section-highlight');
                }, 2000);
            }, 600);
        }
    };

    const navigate = useNavigate();
    const location = useLocation();
    const from = new URLSearchParams(location.search).get('from');

    const handleBack = () => {
        if (from === 'app') {
            navigate('/app');
        } else {
            navigate('/');
        }
    };

    return (
    <>
        <style>{`
            .section-highlight {
                animation: highlight-pulse 2s ease-out;
            }
            @keyframes highlight-pulse {
                0% {
                    background-color: rgba(59, 130, 246, 0.2);
                    border-radius: 12px;
                    box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.3);
                }
                100% {
                    background-color: transparent;
                    box-shadow: 0 0 0 0 transparent;
                }
            }
        `}</style>
        <div className="min-h-screen bg-white flex flex-col">
            {/* Header Profesional */}
            <header className="bg-white/80 backdrop-blur-md border-b border-blue-100 sticky top-0 z-50 shadow-sm">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-20">
                        {/* Logo */}
                        <button 
                            onClick={handleBack}
                            className="flex items-center gap-3 group transition-transform hover:scale-105"
                        >
                            <img 
                                src="/logo-completo.png" 
                                alt="Mi Gestión Contable" 
                                className="h-12 w-auto rounded-lg shadow-sm border-2 border-blue-400 group-hover:border-blue-500 transition-colors" 
                                style={{maxWidth: '180px'}} 
                            />
                        </button>

                        {/* Navegación Legal */}
                        <nav className="hidden md:flex items-center gap-8">
                            <Link
                                to={`/terminos?from=${from || 'app'}`}
                                className="relative text-gray-600 hover:text-blue-700 font-semibold text-sm tracking-wide transition-colors group"
                            >
                                Términos y Condiciones
                                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-blue-700 rounded-full group-hover:w-full transition-all duration-300"></span>
                            </Link>
                            <Link
                                to={`/privacidad?from=${from || 'app'}`}
                                className="relative text-blue-700 font-semibold text-sm tracking-wide group"
                            >
                                Privacidad y Seguridad
                                <span className="absolute -bottom-1 left-0 w-full h-0.5 bg-blue-700 rounded-full"></span>
                            </Link>
                        </nav>

                        {/* Botón Volver Desktop */}
                        <button
                            onClick={handleBack}
                            className="hidden md:flex items-center gap-2 px-4 py-2 text-blue-600 hover:text-white hover:bg-blue-600 font-medium rounded-lg border-2 border-blue-600 transition-all duration-200"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Volver
                        </button>

                        {/* Botón Volver Mobile */}
                        <button
                            onClick={handleBack}
                            className="md:hidden flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium"
                        >
                            <ArrowLeft className="h-5 w-5" />
                        </button>
                    </div>

                    {/* Nav Mobile */}
                    <nav className="md:hidden flex items-center gap-4 pb-3 border-t border-blue-100 pt-3">
                        <Link
                            to={`/terminos?from=${from || 'app'}`}
                            className="text-gray-600 hover:text-blue-700 font-semibold text-sm border-b-2 border-transparent hover:border-blue-400 pb-1 transition-colors"
                        >
                            Términos
                        </Link>
                        <Link
                            to={`/privacidad?from=${from || 'app'}`}
                            className="text-blue-700 font-semibold text-sm border-b-2 border-blue-700 pb-1"
                        >
                            Privacidad
                        </Link>
                    </nav>
                </div>
            </header>

            {/* Contenido Principal */}
            <main className="flex-1 py-12 px-4 sm:px-6 lg:px-8">
                <div className="max-w-4xl mx-auto">
                    <div className="text-center mb-12">
                        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4 tracking-tight">
                            Política de Privacidad y Seguridad
                        </h1>
                        <p className="text-lg text-gray-600">
                            Última actualización: Octubre 2026
                        </p>
                    </div>

                    {/* Índice */}
                    <div className="bg-blue-50 rounded-2xl border border-blue-200 p-6 mb-8">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">Índice</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                            <a href="#seccion-1" onClick={(e) => scrollToSection(e, 'seccion-1')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">1. Introducción</a>
                            <a href="#seccion-2" onClick={(e) => scrollToSection(e, 'seccion-2')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">2. Información que Recopilamos</a>
                            <a href="#seccion-3" onClick={(e) => scrollToSection(e, 'seccion-3')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">3. Cómo Utilizamos Tu Información</a>
                            <a href="#seccion-4" onClick={(e) => scrollToSection(e, 'seccion-4')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">4. Almacenamiento de Datos</a>
                            <a href="#seccion-5" onClick={(e) => scrollToSection(e, 'seccion-5')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">5. Compartir Información con Terceros</a>
                            <a href="#seccion-6" onClick={(e) => scrollToSection(e, 'seccion-6')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">6. Seguridad de Datos</a>
                            <a href="#seccion-7" onClick={(e) => scrollToSection(e, 'seccion-7')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">7. Tus Derechos sobre los Datos</a>
                            <a href="#seccion-8" onClick={(e) => scrollToSection(e, 'seccion-8')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">8. Retención de Datos</a>
                            <a href="#seccion-9" onClick={(e) => scrollToSection(e, 'seccion-9')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">9. Cookies y Tecnologías Similares</a>
                            <a href="#seccion-11" onClick={(e) => scrollToSection(e, 'seccion-11')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">10. Transferencias Internacionales</a>
                            <a href="#seccion-12" onClick={(e) => scrollToSection(e, 'seccion-12')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">11. Cambios en la Política</a>
                            <a href="#seccion-14" onClick={(e) => scrollToSection(e, 'seccion-14')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">12. Contacto</a>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl shadow-xl border border-gray-200 overflow-hidden">
                        <div className="p-8 md:p-12 space-y-10">
                            <section id="seccion-1">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">1</span>
                                    Introducción
                                </h2>
                                <p className="text-gray-700 leading-relaxed">
                                    En Mi Gestión Contable, respetamos tu privacidad y nos comprometemos a proteger tus datos personales. Esta Política de Privacidad explica qué información recopilamos, cómo la usamos y tus derechos sobre esos datos.
                                </p>
                            </section>
                            <section id="seccion-2">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">2</span>
                                    Información que Recopilamos
                                </h2>
                                <h3 className="font-semibold text-gray-900 mb-2">Información de Cuenta</h3>
                                <ul className="list-disc pl-6 text-gray-700 mb-4">
                                    <li>Nombre completo</li>
                                    <li>Dirección de correo electrónico</li>
                                    <li>Número de teléfono</li>
                                    <li>Contraseña (encriptada)</li>
                                    <li>Foto de perfil (opcional)</li>
                                    <li>Información de tu emprendimiento (nombre, tipo de negocio, logo)</li>
                                    <li>Ciudad (opcional)</li>
                                    <li>Redes sociales de tu negocio como Instagram (opcional)</li>
                                    <li>Cómo nos conociste (opcional)</li>
                                </ul>
                                <h3 className="font-semibold text-gray-900 mb-2">Información de Uso del Sistema</h3>
                                <ul className="list-disc pl-6 text-gray-700 mb-4">
                                    <li>Productos y recetas que creás</li>
                                    <li>Insumos y costos registrados</li>
                                    <li>Cotizaciones y ventas</li>
                                    <li>Información de clientes que vos ingreses</li>
                                    <li>Reportes y estadísticas generadas</li>
                                </ul>
                                <h3 className="font-semibold text-gray-900 mb-2">Información Técnica</h3>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>Dirección IP</li>
                                    <li>Tipo de navegador y dispositivo</li>
                                    <li>Sistema operativo</li>
                                    <li>Fecha y hora de acceso, y los días en que usás el sistema</li>
                                    <li>Páginas visitadas dentro del sistema</li>
                                    <li>La primera vez que cargás un insumo, una receta, una cotización, una venta o un costo fijo (sin el contenido, solo la fecha)</li>
                                </ul>
                            </section>
                            <section id="seccion-3">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">3</span>
                                    Cómo Utilizamos Tu Información
                                </h2>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>Gestionar tu cuenta, registrar tus ventas y cotizaciones y darte acceso a las funcionalidades.</li>
                                    <li>Analizar el uso del sistema para mejorarlo y agregar nuevas funciones.</li>
                                    <li>Tu teléfono lo usamos solo para sumarte al grupo de WhatsApp de la comunidad y ayudarte si tenés dudas.</li>
                                    <li>Enviar notificaciones importantes (como el email de bienvenida), actualizaciones del servicio y soporte técnico.</li>
                                    <li>Detectar y prevenir fraudes, abusos o usos no autorizados.</li>
                                </ul>
                            </section>
                            <section id="seccion-4">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">4</span>
                                    Almacenamiento de Datos
                                </h2>
                                <p className="text-gray-700">
                                    Tus datos se almacenan de forma segura en servidores de Firebase (Google Cloud Platform), que cumplen con altos estándares de seguridad.
                                </p>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>Encriptación SSL/TLS</li>
                                    <li>Respaldos automáticos</li>
                                    <li>Servidores seguros</li>
                                </ul>
                            </section>
                            <section id="seccion-5">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">5</span>
                                    Compartir Información con Terceros
                                </h2>
                                <p className="text-gray-700">
                                    No vendemos, alquilamos ni compartimos tu información personal con terceros para fines de marketing o publicidad. Solo compartimos datos con terceros si vos lo autorizás expresamente.
                                </p>
                                <p className="text-gray-700 mt-4">
                                    Para que el servicio funcione usamos proveedores de Google, que procesan los datos por cuenta nuestra:
                                </p>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>Firebase: guarda tus datos y maneja el inicio de sesión.</li>
                                    <li>Google Analytics: mide de forma general cómo se usa la página (visitas, páginas vistas, tipo de dispositivo). No lo usamos para publicidad.</li>
                                </ul>
                                <p className="text-gray-700 mt-4">
                                    Grupo de WhatsApp: sumarte al grupo de la comunidad es voluntario. Si te sumás, los demás miembros del grupo pueden ver tu nombre y tu número de teléfono, como en cualquier grupo de WhatsApp. Podés salir del grupo cuando quieras.
                                </p>
                            </section>
                            <section id="seccion-6">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">6</span>
                                    Seguridad de Datos
                                </h2>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>Encriptación de datos mediante HTTPS (SSL/TLS).</li>
                                    <li>Contraseñas encriptadas mediante Firebase Authentication.</li>
                                    <li>Acceso controlado mediante autenticación segura.</li>
                                    <li>Respaldos automáticos para prevenir pérdida de datos.</li>
                                </ul>
                            </section>
                            <section id="seccion-7">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">7</span>
                                    Tus Derechos sobre los Datos
                                </h2>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>Acceso: Podés solicitar una copia de tus datos en cualquier momento.</li>
                                    <li>Rectificación: Podés corregir datos inexactos desde tu cuenta.</li>
                                    <li>Eliminación: Podés solicitar la eliminación de tu cuenta y datos asociados.</li>
                                    <li>Descarga: Podés descargar en PDF tus recetas, tus cotizaciones y tu historial de ventas desde el sistema.</li>
                                    <li>Oposición: Podés oponerte al procesamiento de tus datos para ciertos fines.</li>
                                </ul>
                                <p className="text-gray-700 mt-4">Para ejercer estos derechos, contactanos por WhatsApp o email (ver sección de Contacto).</p>
                            </section>
                            <section id="seccion-8">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">8</span>
                                    Retención de Datos
                                </h2>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>Mientras tu cuenta esté activa: Conservamos todos tus datos para que puedas acceder al servicio.</li>
                                    <li>Si querés darte de baja: pedínoslo por WhatsApp o email y borramos tu cuenta y todos tus datos. Las copias de respaldo automáticas se borran solas a los 30 días.</li>
                                    <li>Información necesaria para resolver disputas o cumplir obligaciones legales.</li>
                                </ul>
                            </section>
                            <section id="seccion-9">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">9</span>
                                    Cookies y Tecnologías Similares
                                </h2>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>Mantener tu sesión iniciada.</li>
                                    <li>Recordar tus preferencias.</li>
                                    <li>Analizar el uso del servicio.</li>
                                    <li>Mejorar la seguridad.</li>
                                </ul>
                                <p className="mt-4 text-gray-700">Podés configurar tu navegador para rechazar cookies, pero esto puede afectar la funcionalidad del servicio.</p>
                            </section>
                            <section id="seccion-11">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">10</span>
                                    Transferencias Internacionales de Datos
                                </h2>
                                <p className="text-gray-700">
                                    Tus datos pueden ser transferidos y procesados en países fuera de Argentina, específicamente en Estados Unidos, donde están ubicados los servidores de Firebase/Google. Estas transferencias se realizan con las protecciones adecuadas según las leyes de protección de datos.
                                </p>
                            </section>
                            <section id="seccion-12">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">11</span>
                                    Cambios en la Política de Privacidad
                                </h2>
                                <p className="text-gray-700">
                                    Nos reservamos el derecho de modificar esta Política de Privacidad en cualquier momento. Los cambios significativos serán notificados por email o mediante un aviso en el servicio. El uso continuado del servicio después de dichos cambios constituye tu aceptación de la nueva política.
                                </p>
                            </section>
                            <section id="seccion-14">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">12</span>
                                    Contacto y Autoridad de Control
                                </h2>
                                <div className="space-y-4">
                                    <div>
                                        <p className="text-gray-700 font-medium">Para consultas sobre privacidad:</p>
                                        <p className="text-gray-900 font-semibold">WhatsApp: +54 9 11 6123-7788</p>
                                        <p className="text-gray-900 font-semibold">Email: migestioncontable1@gmail.com</p>
                                        <p className="text-gray-900 font-semibold">Instagram: @migestion.contable</p>
                                        <p className="text-gray-900 font-semibold">Sitio Web: migestioncontable.com.ar</p>
                                    </div>
                                    <div>
                                        <p className="text-gray-900 font-semibold">Autoridad de Control (Argentina):</p>
                                        <p className="text-gray-900 font-medium">Agencia de Acceso a la Información Pública</p>
                                        <a href="https://www.argentina.gob.ar/aaip" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-700 font-medium underline">www.argentina.gob.ar/aaip</a>
                                    </div>
                                </div>
                            </section>
                            <div className="border-t-2 border-gray-200 pt-6 mt-8">
                                <p className="text-sm text-gray-500 text-center leading-relaxed">
                                    Esta Política de Privacidad entra en vigencia desde Diciembre de 2025 y se aplica a todos los usuarios del servicio.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <LandingFooter />
        </div>
    </>
    );
}