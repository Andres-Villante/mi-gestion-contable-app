import React from 'react';
import { MessageCircle, Instagram, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useBusiness } from '../../contexts/BusinessContext';
import { getBusinessModules } from '../../utils/businessModules';

export default function AppFooter({ onContactClick, onComunidadClick }) {
  const navigate = useNavigate();
  const { currentBusiness } = useBusiness();

  // Scroll al top al navegar desde el footer
  const handleFooterNav = (to) => {
    navigate(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const currentYear = new Date().getFullYear();

  const navLinks = getBusinessModules(currentBusiness?.type).map(m => ({
    href: `/app${m.path}`,
    label: m.label
  }));

  const legalLinks = [
    { href: '/terminos?from=app', label: 'Términos de Servicio' },
    { href: '/privacidad?from=app', label: 'Política de Privacidad' },
  ];

  return (
    <footer
      className="w-full border-t font-sans"
      style={{ background: 'var(--footer-bg, #0f172a)', color: 'var(--footer-text, #e2e8f0)', borderColor: 'var(--footer-border, #334155)' }}
    >
  <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 font-sans">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Logo & Social */}
          <div className="flex flex-col items-start">
            <div className="bg-white rounded-lg shadow p-3 mb-3 flex items-center justify-center" style={{height: '60px', width: '200px'}}>
              <img src="/logo-completo.png" alt="Mi Gestión Contable" className="h-12 w-auto" style={{maxWidth: '180px'}} />
            </div>
            <p className="text-xs mb-6 leading-relaxed max-w-xs text-slate-700 font-sans">
              Gestiona tu negocio de forma profesional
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
                  <Instagram className="w-4 h-4" style={{ color: '#E4405F' }} />
                </a>
              </div>
              {/* Comunidad: abre la ventana para sumarse al grupo de WhatsApp */}
              <button
                type="button"
                onClick={onComunidadClick}
                className="mt-2 flex items-center gap-2 rounded-lg bg-green-500 px-4 py-2 text-sm font-semibold text-white shadow transition-colors duration-200 hover:bg-green-600 font-sans"
              >
                <Users className="w-4 h-4" />
                Sumate a la comunidad
              </button>
          </div>

          {/* Funcionalidades */}
          <div
            className="rounded-lg p-5 border"
            style={{ background: 'var(--footer-bg, #fff)', borderColor: 'var(--footer-border, #e5e7eb)' }}
          >
            <h3 className="text-sm font-semibold text-slate-700 mb-4 font-sans">Funcionalidades</h3>
            <div className="grid grid-cols-2 gap-3 text-left">
              {navLinks.map(link => (
                <button
                  key={link.href}
                  onClick={() => handleFooterNav(link.href)}
                  className="text-xs text-slate-700 font-sans leading-relaxed hover:text-blue-400 transition-colors duration-200 bg-transparent border-none cursor-pointer text-left"
                  type="button"
                >
                  {link.label}
                </button>
              ))}
            </div>
          </div>

          {/* Legal */}
          <div
            className="rounded-lg p-5 border"
            style={{ background: 'var(--footer-bg, #fff)', borderColor: 'var(--footer-border, #e5e7eb)' }}
          >
            <h3 className="text-sm font-semibold text-slate-700 mb-4 font-sans">Legal</h3>
            <div className="space-y-3">
              {legalLinks.map(link => (
                <button
                  key={link.href}
                  onClick={() => handleFooterNav(link.href)}
                  className="block text-xs text-slate-700 font-sans leading-relaxed hover:text-blue-400 transition-colors duration-200 bg-transparent border-none cursor-pointer text-left"
                  type="button"
                >
                  {link.label}
                </button>
              ))}
            </div>
          </div>

          {/* CTA Mejorada */}
          <div
            className="flex flex-col items-start rounded-lg p-5 border w-full font-sans"
            style={{ background: 'var(--footer-bg, #fff)', borderColor: 'var(--footer-border, #e5e7eb)' }}
          >
            <h3 className="text-sm font-semibold text-slate-700 mb-2 font-sans">¿Necesitás ayuda?</h3>
            <p className="text-xs text-slate-700 font-sans leading-relaxed mb-4">
              Nuestro equipo de soporte está disponible para ayudarte con cualquier consulta o inconveniente técnico. ¡No dudes en contactarnos!
            </p>
            <button
              onClick={onContactClick}
              className="flex items-center gap-2 font-semibold px-4 py-2 rounded-lg transition-colors duration-200 text-sm shadow font-sans"
              style={{ background: 'var(--footer-border, #e5e7eb)', color: '#fff' }}
              type="button"
            >
              <MessageCircle className="w-4 h-4" style={{color: '#fff'}} />
              Contactar soporte
            </button>
          </div>
        </div>
      {/* Cierre del grid principal */}
      {/* Divider */}
      <div className="border-t my-8" style={{ borderColor: 'var(--footer-border, #e5e7eb)', borderWidth: '1px' }}></div>
      {/* Footer Bottom */}
      <div className="text-center text-xs text-slate-700 font-sans leading-relaxed mt-2">
        © {currentYear} <span className="font-semibold">Mi Gestión Contable</span>. Todos los derechos reservados.
      </div>
    </div>
  </footer>
);
}
