// Helpers compartidos del sistema de códigos de invitación.
// Un código puede ser suelto (issuerId null, repartido directamente por el admin,
// ej. en un volante) o pertenecer a un emisor (codeIssuer) como una academia.

import { collection, getDocs, updateDoc, deleteDoc, doc, query, where } from 'firebase/firestore';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin O, 0, I, 1 para evitar confusión

export const generateCode = (prefix) => {
    let suffix = '';
    for (let i = 0; i < 5; i++) {
        suffix += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    return `${prefix.toUpperCase()}-${suffix}`;
};

export const generateUniqueCodes = (prefix, quantity, existingCodes = []) => {
    const codes = new Set(existingCodes);
    const newCodes = [];
    let attempts = 0;
    while (newCodes.length < quantity && attempts < quantity * 10) {
        const code = generateCode(prefix);
        if (!codes.has(code)) {
            codes.add(code);
            newCodes.push(code);
        }
        attempts++;
    }
    return newCodes;
};

// Libera el código de invitación de un negocio (vuelve a 'available') y borra
// la cuenta completa asociada: relación user_businesses, usuario y negocio.
// Usado tanto al eliminar un cliente desde AdminCodigos como desde AdminClientes.
export async function releaseInviteCodeAndDeleteAccount(db, business) {
    let userDeleteFailed = false;
    const ownerId = business.owner?.id || business.owner;

    // 1. Liberar el código de invitación (si tiene)
    if (business.inviteCode || business.inviteCodeId) {
        let codeSnap = await getDocs(query(collection(db, 'inviteCodes'), where('businessId', '==', business.id)));
        if (codeSnap.empty && business.inviteCode) {
            codeSnap = await getDocs(query(collection(db, 'inviteCodes'), where('code', '==', business.inviteCode)));
        }
        if (!codeSnap.empty) {
            await updateDoc(doc(db, 'inviteCodes', codeSnap.docs[0].id), {
                status: 'available',
                usedBy: null,
                businessId: null,
                usedAt: null,
            });
        }
    }

    // 2. Borrar relaciones user_businesses
    const userBusinessSnap = await getDocs(query(collection(db, 'user_businesses'), where('businessId', '==', business.id)));
    for (const rel of userBusinessSnap.docs) {
        await deleteDoc(doc(db, 'user_businesses', rel.id));
    }

    // 3. Borrar usuario — si falla por permisos, avisamos al admin
    if (ownerId) {
        try {
            await deleteDoc(doc(db, 'users', ownerId));
        } catch (userErr) {
            console.warn('[DELETE] No se pudo borrar users/' + ownerId + ':', userErr.message);
            userDeleteFailed = true;
        }
    }

    // 4. Borrar negocio
    await deleteDoc(doc(db, 'businesses', business.id));

    return { userDeleteFailed };
}
