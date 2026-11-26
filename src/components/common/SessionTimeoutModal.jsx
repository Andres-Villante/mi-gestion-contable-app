import React from 'react';
import { LogOut } from 'lucide-react';

export default function SessionTimeoutModal({ onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
      <div className="bg-white rounded-xl shadow-lg p-8 max-w-sm w-full text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <LogOut className="h-8 w-8 text-red-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Sesión expirada</h2>
        <p className="text-gray-600 mb-6">Por seguridad, tu sesión ha expirado por inactividad.</p>
        <button
          onClick={onConfirm}
          className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 transition-colors"
        >
          Volver a iniciar sesión
        </button>
      </div>
    </div>
  );
}
