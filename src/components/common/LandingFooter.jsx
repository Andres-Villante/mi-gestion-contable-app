import React from 'react';

// Footer de la landing extraído de Landing.jsx
import { useLocation } from 'react-router-dom';

export default function LandingFooter() {
  const location = typeof window !== 'undefined' ? window.location : { pathname: '' };
  // Si estamos en la landing, hace scroll. Si no, redirige a la landing con hash.
  const handleSectionClick = (hash) => {
    if (location.pathname === '/' || location.pathname === '/landing') {
      const el = document.querySelector(hash);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      else window.location.hash = hash;
    } else {
      // Guardar el hash en sessionStorage antes de navegar
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.setItem('landingScrollHash', hash);
      }
      window.location.href = '/landing';
    }
  };
  return (
    <footer
      className="w-full border-t font-sans"
      style={{ background: '#e0f2fe', color: '#2563eb', borderColor: '#38bdf8' }}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 font-sans">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Logo & Social */}
          <div className="flex flex-col items-start">
            <div className="bg-white rounded-lg shadow p-3 mb-3 flex items-center justify-center" style={{height: '60px', width: '200px', border: '2px solid #38bdf8'}}>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="focus:outline-none cursor-pointer"
                aria-label="Ir arriba"
              >
                <img src="/logo-completo.png" alt="Mi Gestión Contable" className="h-12 w-auto" style={{maxWidth: '180px'}} />
              </button>
            </div>
            <p className="text-xs mb-6 leading-relaxed max-w-xs text-slate-700 font-sans">
              Sistema de gestión para emprendedores gastronómicos que trabajan por cotización.
            </p>
            <div className="flex items-center mb-2 gap-4">
              <h3 className="text-sm font-semibold text-slate-700">Redes Sociales</h3>
              <a
                href="https://www.instagram.com/migestion.contable/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors duration-200 ml-2"
                style={{ background: '#fff' }}
              >
                {/* Icono Instagram moderno */}
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-6 h-6">
                  <linearGradient id="ig-gradient" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fd5" />
                    <stop offset="50%" stopColor="#ff543e" />
                    <stop offset="100%" stopColor="#c837ab" />
                  </linearGradient>
                  <path fill="url(#ig-gradient)" d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 1.5A4.25 4.25 0 0 0 3.5 7.75v8.5A4.25 4.25 0 0 0 7.75 20.5h8.5A4.25 4.25 0 0 0 20.5 16.25v-8.5A4.25 4.25 0 0 0 16.25 3.5h-8.5zm4.25 3.25a5.25 5.25 0 1 1 0 10.5 5.25 5.25 0 0 1 0-10.5zm0 1.5a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5zm5.13.88a1.13 1.13 0 1 1-2.25 0 1.13 1.13 0 0 1 2.25 0z" />
                </svg>
              </a>
            </div>
          </div>
          {/* Enlaces */}
          <div className="rounded-lg p-5 border" style={{ background: '#e0f2fe', borderColor: '#38bdf8' }}>
            <h3 className="text-sm font-semibold text-blue-700 mb-4 font-sans">Enlaces</h3>
            <div className="grid grid-cols-2 gap-3 text-left">
              <button type="button" onClick={() => handleSectionClick('#funcionalidades')} className="text-xs text-slate-700 font-sans leading-relaxed hover:text-blue-400 transition-colors duration-200 bg-transparent border-none cursor-pointer text-left">Funcionalidades</button>
              <button type="button" onClick={() => handleSectionClick('#rubros')} className="text-xs text-slate-700 font-sans leading-relaxed hover:text-blue-400 transition-colors duration-200 bg-transparent border-none cursor-pointer text-left">Rubros</button>
              <button type="button" onClick={() => handleSectionClick('#videos')} className="text-xs text-slate-700 font-sans leading-relaxed hover:text-blue-400 transition-colors duration-200 bg-transparent border-none cursor-pointer text-left">Videos</button>
              <button type="button" onClick={() => handleSectionClick('#precios')} className="text-xs text-slate-700 font-sans leading-relaxed hover:text-blue-400 transition-colors duration-200 bg-transparent border-none cursor-pointer text-left">Precios</button>
              <a href="/login" className="text-xs text-slate-700 font-sans leading-relaxed hover:text-blue-400 transition-colors duration-200">Iniciar Sesión</a>
            </div>
          </div>
          {/* Legal */}
          <div className="rounded-lg p-5 border" style={{ background: '#e0f2fe', borderColor: '#38bdf8' }}>
            <h3 className="text-sm font-semibold text-blue-700 mb-4 font-sans">Legal</h3>
            <div className="space-y-3">
              <a href="/terminos?from=landing" className="block text-xs text-slate-700 font-sans leading-relaxed hover:text-blue-400 transition-colors duration-200">Términos y Condiciones</a>
              <a href="/privacidad?from=landing" className="block text-xs text-slate-700 font-sans leading-relaxed hover:text-blue-400 transition-colors duration-200">Política de Privacidad</a>
            </div>
          </div>
          {/* Contacto */}
          <div className="flex flex-col items-start rounded-lg p-5 border w-full font-sans" style={{ background: '#e0f2fe', borderColor: '#38bdf8' }}>
            <h3 className="text-sm font-semibold text-blue-700 mb-2 font-sans">¿Querés contactarnos?</h3>
            <p className="text-xs text-slate-700 font-sans leading-relaxed mb-4">
              Si tenés dudas sobre la plataforma o querés saber más, nuestro equipo de soporte te ayuda rápido.
            </p>
            <a
              href="https://wa.me/5491161237788"
              target="_blank"
              className="flex items-center gap-2 font-semibold px-4 py-2 rounded-lg transition-colors duration-200 text-sm shadow font-sans"
              style={{ background: '#2563eb', color: '#fff' }}
            >
              {/* Icono WhatsApp igual al navbar, solo el ícono */}
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" className="w-5 h-5">
                <path fill="#fff" d="M16 3C9.373 3 4 8.373 4 15c0 2.385.668 4.607 1.938 6.563L4 29l7.625-1.938A12.96 12.96 0 0 0 16 27c6.627 0 12-5.373 12-12S22.627 3 16 3zm0 22c-1.98 0-3.91-.578-5.563-1.672l-.397-.25-4.531 1.15 1.203-4.406-.26-.406A9.93 9.93 0 0 1 6 15c0-5.514 4.486-10 10-10s10 4.486 10 10-4.486 10-10 10zm5.297-7.297c-.297-.148-1.758-.867-2.031-.965-.273-.098-.47-.148-.668.148-.197.297-.765.965-.938 1.164-.172.199-.344.223-.641.074-.297-.148-1.254-.461-2.39-1.461-.883-.789-1.48-1.762-1.656-2.059-.172-.297-.018-.457.13-.605.133-.133.297-.344.446-.516.148-.172.197-.297.297-.496.098-.199.049-.371-.025-.52-.074-.148-.668-1.609-.914-2.203-.242-.582-.488-.504-.668-.512-.172-.008-.371-.008-.57-.008-.199 0-.52.074-.793.371-.273.297-1.043 1.023-1.043 2.496 0 1.473 1.066 2.898 1.215 3.102.148.199 2.094 3.211 5.145 4.316.719.246 1.277.393 1.719.504.723.184 1.379.176 1.914.107.586-.078 1.797-.719 2.051-1.406.254-.688.254-1.285.18-1.406-.074-.121-.273-.195-.57-.34z"/>
              </svg>
              Contactar
            </a>
          </div>
        </div>
        {/* Divider */}
        <div className="border-t my-8" style={{ borderColor: '#2563eb', borderWidth: '2px' }}></div>
        {/* Footer Bottom */}
        <div className="text-center text-xs text-slate-700 font-sans leading-relaxed mt-2">
          © {new Date().getFullYear()} <span className="font-semibold">Mi Gestión Contable</span>. Todos los derechos reservados.
        </div>
      </div>
    </footer>
  );
}
