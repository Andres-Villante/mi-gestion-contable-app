import React from 'react';
import { AlertTriangle, CheckCircle, X } from 'lucide-react';

export default function ConfirmModal({
  isOpen,
  title = '¿Estás seguro?',
  description = '',
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  onConfirm,
  onCancel,
  type = 'warning', // 'warning' | 'success' | 'error'
  loading = false
}) {
  if (!isOpen) return null;

  const icon = type === 'success' ? (
    <CheckCircle className="h-8 w-8 text-green-600" />
  ) : type === 'error' ? (
    <X className="h-8 w-8 text-red-600" />
  ) : (
    <AlertTriangle className="h-8 w-8 text-yellow-500" />
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl p-8 max-w-xs w-full text-center animate-in fade-in zoom-in duration-200">
        <div className="flex flex-col items-center mb-4">
          {icon}
          <h2 className="text-lg font-bold mt-2 mb-1 text-gray-800">{title}</h2>
          {description && <p className="text-sm text-gray-600 mb-2">{description}</p>}
        </div>
        <div className="flex gap-2 mt-4">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 px-4 py-2 rounded-lg text-white transition-colors disabled:opacity-50 ${
              type === 'success'
                ? 'bg-green-600 hover:bg-green-700'
                : type === 'error'
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-yellow-500 hover:bg-yellow-600'
            }`}
          >
            {loading ? 'Procesando...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
