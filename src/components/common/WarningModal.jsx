import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function WarningModal({ isOpen, title = 'Advertencia', message, onClose }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl p-8 max-w-xs w-full text-center animate-in fade-in zoom-in duration-200 relative">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-400 hover:text-gray-700 p-1 rounded-full"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="flex flex-col items-center mb-4">
          <AlertTriangle className="h-10 w-10 text-yellow-500 mb-2" />
          <h2 className="text-lg font-bold mb-1 text-gray-800">{title}</h2>
          <p className="text-sm text-gray-600 mb-2">{message}</p>
        </div>
        <button
          onClick={onClose}
          className="mt-2 px-5 py-2 rounded-lg bg-yellow-500 hover:bg-yellow-600 text-white font-semibold transition-colors"
        >
          Cerrar
        </button>
      </div>
    </div>
  );
}
