import React from 'react';
import { ArrowLeft, FileText, CheckCircle } from 'lucide-react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import LandingFooter from '../components/common/LandingFooter';
import { useEffect } from 'react';

export default function Terminos() {
    // Efecto para scroll suave y resaltado de sección
    useEffect(() => {
        const handleHashChange = () => {
            const hash = window.location.hash;
            if (hash) {
                const element = document.querySelector(hash);
                if (element) {
                    // Scroll suave
                    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    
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
                                className="relative text-blue-700 font-semibold text-sm tracking-wide group"
                            >
                                Términos y Condiciones
                                <span className="absolute -bottom-1 left-0 w-full h-0.5 bg-blue-700 rounded-full"></span>
                            </Link>
                            <Link
                                to={`/privacidad?from=${from || 'app'}`}
                                className="relative text-gray-600 hover:text-blue-700 font-semibold text-sm tracking-wide transition-colors group"
                            >
                                Privacidad y Seguridad
                                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-blue-700 rounded-full group-hover:w-full transition-all duration-300"></span>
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
                            className="text-blue-700 font-semibold text-sm border-b-2 border-blue-700 pb-1"
                        >
                            Términos
                        </Link>
                        <Link
                            to={`/privacidad?from=${from || 'app'}`}
                            className="text-gray-600 hover:text-blue-700 font-semibold text-sm border-b-2 border-transparent hover:border-blue-400 pb-1 transition-colors"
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
                            Términos y Condiciones
                        </h1>
                        <p className="text-lg text-gray-600">
                            Última actualización: Octubre 2026
                        </p>
                    </div>

                    {/* Índice */}
                    <div className="bg-blue-50 rounded-2xl border border-blue-200 p-6 mb-8">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">Índice</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                            <a href="#seccion-1" onClick={(e) => scrollToSection(e, 'seccion-1')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">1. Aceptación de los Términos</a>
                            <a href="#seccion-2" onClick={(e) => scrollToSection(e, 'seccion-2')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">2. Descripción del Servicio</a>
                            <a href="#seccion-3" onClick={(e) => scrollToSection(e, 'seccion-3')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">3. Registro y Cuenta de Usuario</a>
                            <a href="#seccion-4" onClick={(e) => scrollToSection(e, 'seccion-4')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">4. Etapa inicial sin costo</a>
                            <a href="#seccion-5" onClick={(e) => scrollToSection(e, 'seccion-5')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">5. Uso Aceptable</a>
                            <a href="#seccion-6" onClick={(e) => scrollToSection(e, 'seccion-6')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">6. Propiedad Intelectual</a>
                            <a href="#seccion-7" onClick={(e) => scrollToSection(e, 'seccion-7')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">7. Tus Datos</a>
                            <a href="#seccion-8" onClick={(e) => scrollToSection(e, 'seccion-8')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">8. Respaldos y Seguridad de Datos</a>
                            <a href="#seccion-9" onClick={(e) => scrollToSection(e, 'seccion-9')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">9. Limitación de Responsabilidad</a>
                            <a href="#seccion-10" onClick={(e) => scrollToSection(e, 'seccion-10')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">10. Decisiones de Negocio</a>
                            <a href="#seccion-11" onClick={(e) => scrollToSection(e, 'seccion-11')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">11. Modificaciones del Servicio</a>
                            <a href="#seccion-12" onClick={(e) => scrollToSection(e, 'seccion-12')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">12. Terminación</a>
                            <a href="#seccion-13" onClick={(e) => scrollToSection(e, 'seccion-13')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">13. Reporte de Fallas</a>
                            <a href="#seccion-14" onClick={(e) => scrollToSection(e, 'seccion-14')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">14. Ley Aplicable</a>
                            <a href="#seccion-15" onClick={(e) => scrollToSection(e, 'seccion-15')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">15. Cambios en los Términos</a>
                            <a href="#seccion-16" onClick={(e) => scrollToSection(e, 'seccion-16')} className="text-blue-700 hover:text-blue-900 hover:underline cursor-pointer">16. Contacto</a>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl shadow-xl border border-gray-200 overflow-hidden">
                        <div className="p-8 md:p-12 space-y-10">
                            <section id="seccion-1">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">1</span>
                                    Aceptación de los Términos
                                </h2>
                                <p className="text-gray-700 leading-relaxed">
                                    Al acceder y utilizar Mi Gestión Contable, aceptás estar sujeto a estos Términos y Condiciones. Si no estás de acuerdo con alguna parte de estos términos, no deberás utilizar nuestro servicio.
                                </p>
                            </section>

                            <section id="seccion-2">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">2</span>
                                    Descripción del Servicio
                                </h2>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>Control de costos de productos y recetas</li>
                                    <li>Lista de insumos con sus precios</li>
                                    <li>Registro de cotizaciones y ventas</li>
                                    <li>Registro de costos fijos y cálculo de la ganancia real</li>
                                    <li>Generación de reportes y estadísticas</li>
                                </ul>
                            </section>

                            <section id="seccion-3">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">3</span>
                                    Registro y Cuenta de Usuario
                                </h2>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>Proporcionar información veraz y actualizada</li>
                                    <li>Mantener la seguridad de tu contraseña</li>
                                    <li>Ser mayor de 18 años o contar con autorización de un tutor legal</li>
                                    <li>Notificarnos inmediatamente sobre cualquier uso no autorizado de tu cuenta</li>
                                </ul>
                                <p className="font-medium text-gray-700 mt-2">Sos responsable de todas las actividades que ocurran bajo tu cuenta.</p>
                            </section>

                            <section id="seccion-4">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">4</span>
                                    Etapa inicial sin costo
                                </h2>
                                <p className="text-gray-700">
                                    Mi Gestión Contable se encuentra en una etapa inicial. Durante esta etapa,
                                    el servicio se ofrece sin costo y con acceso a todas las funcionalidades.
                                    En el futuro podremos incorporar planes pagos. Si eso ocurre, te vamos a
                                    avisar por email o WhatsApp con al menos 30 días de anticipación, y vas a
                                    poder decidir si continuar. Tus datos no se borran por ese cambio.
                                </p>
                            </section>

                            <section id="seccion-5">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">5</span>
                                    Uso Aceptable
                                </h2>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>No utilizar el servicio para fines ilegales o no autorizados</li>
                                    <li>No intentar acceder a datos de otros usuarios</li>
                                    <li>No compartir tu cuenta con terceros</li>
                                    <li>No utilizar el servicio de manera que pueda dañar, deshabilitar o sobrecargar nuestros servidores</li>
                                </ul>
                            </section>

                            <section id="seccion-6">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">6</span>
                                    Propiedad Intelectual
                                </h2>
                                <p className="text-gray-700 leading-relaxed">
                                    El Servicio, incluyendo su código, diseño, marca y contenido, es propiedad de Mi Gestión Contable y está protegido por leyes de propiedad intelectual. Te otorgamos una licencia limitada, no exclusiva y no transferible para usar el Servicio de acuerdo con estos términos.
                                </p>
                            </section>

                            <section id="seccion-7">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">7</span>
                                    Tus Datos
                                </h2>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>Los datos que ingresás en el sistema (productos, ventas, clientes, etc.) son de tu propiedad.</li>
                                    <li>No vendemos ni compartimos tus datos con terceros.</li>
                                    <li>Utilizamos tus datos únicamente para proporcionar el servicio.</li>
                                    <li>Almacenamos tus datos de forma segura en servidores de Firebase (Google).</li>
                                </ul>
                            </section>

                            <section id="seccion-8">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">8</span>
                                    Respaldos y Seguridad de Datos
                                </h2>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>Realizamos respaldos automáticos de los datos.</li>
                                    <li>Recomendamos descargar cada tanto en PDF tu información importante (recetas, cotizaciones e historial de ventas).</li>
                                    <li>No nos hacemos responsables por la pérdida de datos causada por fallos técnicos, errores del usuario o circunstancias fuera de nuestro control.</li>
                                </ul>
                            </section>

                            <section id="seccion-9">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">9</span>
                                    Limitación de Responsabilidad
                                </h2>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>No garantizamos que el servicio esté libre de errores o interrupciones.</li>
                                    <li>No somos responsables por pérdidas económicas, de ventas o de clientes que puedan ocurrir debido a fallas del sistema o interrupciones del servicio.</li>
                                </ul>
                            </section>

                            <section id="seccion-10">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">10</span>
                                    Decisiones de Negocio
                                </h2>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>Mi Gestión Contable es una herramienta de gestión.</li>
                                    <li>Las decisiones sobre precios, costos, rentabilidad y estrategias de negocio son de tu exclusiva responsabilidad.</li>
                                    <li>No somos responsables de pérdidas económicas derivadas de decisiones tomadas en base a la información proporcionada por el sistema.</li>
                                </ul>
                            </section>

                            <section id="seccion-11">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">11</span>
                                    Modificaciones y Actualizaciones del Servicio
                                </h2>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>Trabajamos continuamente para mejorar el servicio.</li>
                                    <li>Esto puede incluir agregar nuevas funciones, actualizar las existentes o hacer cambios técnicos.</li>
                                    <li>Te notificaremos sobre cambios importantes que puedan afectar tu uso del sistema.</li>
                                </ul>
                            </section>

                            <section id="seccion-12">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">12</span>
                                    Terminación
                                </h2>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>Podemos suspender o terminar tu acceso al Servicio si violás estos Términos y Condiciones.</li>
                                    <li>Podemos suspender o terminar tu acceso si utilizás el servicio de manera fraudulenta o ilegal.</li>
                                </ul>
                            </section>

                            <section id="seccion-13">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">13</span>
                                    Reporte de Fallas y Errores
                                </h2>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>Si encontrás alguna falla, error o comportamiento inesperado en el sistema, te pedimos que nos lo comuniques.</li>
                                    <li>Podés reportar fallas por WhatsApp o email (ver datos de contacto abajo).</li>
                                    <li>Tu feedback nos ayuda a mejorar el servicio para todos los usuarios.</li>
                                    <li>Haremos lo posible por resolver los problemas reportados en el menor tiempo posible.</li>
                                </ul>
                            </section>

                            <section id="seccion-14">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">14</span>
                                    Ley Aplicable
                                </h2>
                                <p className="text-gray-700">
                                    Estos Términos se rigen por las leyes de la República Argentina.
                                </p>
                            </section>

                            <section id="seccion-15">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">15</span>
                                    Cambios en los Términos
                                </h2>
                                <ul className="list-disc pl-6 text-gray-700">
                                    <li>Nos reservamos el derecho de modificar estos términos en cualquier momento.</li>
                                    <li>Los cambios significativos serán notificados por email o mediante un aviso en el servicio con al menos 15 días de anticipación.</li>
                                    <li>El uso continuado del Servicio después de dichos cambios constituye tu aceptación de los nuevos términos.</li>
                                </ul>
                            </section>

                            <section id="seccion-16">
                                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
                                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-lg">16</span>
                                    Contacto
                                </h2>
                                <div className="space-y-4">
                                    <p className="text-gray-700 font-medium">Si tenés preguntas sobre estos Términos y Condiciones, o querés reportar una falla, podés contactarnos:</p>
                                    <p className="text-gray-900 font-semibold">WhatsApp: +54 9 11 6123-7788</p>
                                    <p className="text-gray-900 font-semibold">Email: migestioncontable1@gmail.com</p>
                                    <p className="text-gray-900 font-semibold">Instagram: @migestion.contable</p>
                                    <p className="text-gray-900 font-semibold">Sitio Web: migestioncontable.com.ar</p>
                                </div>
                            </section>

                            <div className="border-t-2 border-gray-200 pt-6 mt-8">
                                <p className="text-sm text-gray-500 text-center leading-relaxed">
                                    Estos términos entran en vigencia desde Diciembre de 2025 y se aplican a todos los usuarios del servicio.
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