// medicion.js - Medición de uso durante la etapa de validación
//
// Guarda en businesses/{id}:
//   - hitos: { primerInsumo, primerProducto, primeraCotizacion, primeraVenta, primerCostoFijo }
//     con la fecha (YYYY-MM-DD) de la PRIMERA vez que pasó cada cosa. Nunca se pisa.
//   - diasActivos: lista de días distintos (YYYY-MM-DD) en los que el dueño entró a la app.
// (El último acceso ya lo guarda MainLayout en users/{uid}.lastActive.)
//
// Todas las funciones son "best effort": si fallan, lo registran en consola y
// siguen, para que la medición nunca rompa la carga de un insumo o una venta.

import { doc, updateDoc, runTransaction, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase';

export const HITOS = [
    { key: 'primerInsumo', label: 'Insumo' },
    { key: 'primerProducto', label: 'Receta' },
    { key: 'primeraCotizacion', label: 'Cotización' },
    { key: 'primeraVenta', label: 'Venta' },
    { key: 'primerCostoFijo', label: 'Costo fijo' },
];

const HITO_KEYS = HITOS.map(h => h.key);

// Fecha de hoy en Argentina como YYYY-MM-DD (el locale en-CA formatea así).
export const hoyArgentina = () =>
    new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });

// Hitos ya confirmados en esta sesión, para no releer el negocio cada vez
// que se carga un insumo o una venta.
const hitosConfirmados = new Set();

export const registrarHito = async (businessId, hito) => {
    if (!businessId || !HITO_KEYS.includes(hito)) return;
    const cacheKey = `${businessId}:${hito}`;
    if (hitosConfirmados.has(cacheKey)) return;

    try {
        const businessRef = doc(db, 'businesses', businessId);
        // Transacción: lee y escribe solo si el hito todavía no existe,
        // así dos pestañas abiertas no pisan la fecha original.
        await runTransaction(db, async (transaction) => {
            const snap = await transaction.get(businessRef);
            if (!snap.exists()) return;
            if (snap.data().hitos?.[hito]) return;
            transaction.update(businessRef, { [`hitos.${hito}`]: hoyArgentina() });
        });
        hitosConfirmados.add(cacheKey);
    } catch (err) {
        console.warn(`No se pudo registrar el hito ${hito}:`, err);
    }
};

// arrayUnion no agrega el día si ya está en la lista. Devuelve true si se guardó.
export const registrarDiaActivo = async (businessId) => {
    if (!businessId) return false;
    try {
        await updateDoc(doc(db, 'businesses', businessId), {
            diasActivos: arrayUnion(hoyArgentina()),
        });
        return true;
    } catch (err) {
        console.warn('No se pudo registrar el día activo:', err);
        return false;
    }
};
