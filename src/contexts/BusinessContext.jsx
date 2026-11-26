// BusinessContext.jsx - Para SaaS controlado (Sin auto-creación de negocios)

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { auth, db } from '../firebase';
import {
    doc,
    getDoc,
    collection,
    query,
    where,
    getDocs
} from 'firebase/firestore';
import { onAuthStateChanged, signOut } from 'firebase/auth';

const BusinessContext = createContext();

export const useBusiness = () => {
    const context = useContext(BusinessContext);
    if (!context) throw new Error('useBusiness debe usarse dentro de BusinessProvider');
    return context;
};

// ============================================================================
// HELPER: esperar N milisegundos
// ============================================================================
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// ============================================================================
// HELPER: buscar negocios del usuario con reintentos
// Necesario porque al registrarse, Firestore puede tardar un momento
// en propagar los documentos recién creados antes de que la query los encuentre.
// ============================================================================
const fetchUserBusinessIds = async (userId, maxRetries = 4, delayMs = 1000) => {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        const businessesQuery = query(
            collection(db, 'user_businesses'),
            where('userId', '==', userId)
        );
        const snap = await getDocs(businessesQuery);
        const ids = snap.docs.map(d => d.data().businessId);

        if (ids.length > 0) return ids;

        // Si no encontró nada y quedan intentos, esperar antes de reintentar
        if (attempt < maxRetries) {
            console.log(`⏳ user_businesses vacío, reintento ${attempt}/${maxRetries} en ${delayMs}ms...`);
            await wait(delayMs);
        }
    }
    return []; // después de todos los reintentos, devolver vacío
};

// ============================================================================
// Registro en curso: Register.jsx crea la cuenta de Auth (eso ya dispara
// onAuthStateChanged) y recién después escribe users, businesses y
// user_businesses. Con la red lenta, buscar el negocio en ese momento terminaba
// en "Sin negocios asignados". Mientras dura el registro no se busca: Register
// llama a recargarNegocios() cuando terminó de escribir todo.
// ============================================================================
let registroEnCurso = false;
export const avisarRegistroEnCurso = (valor) => { registroEnCurso = valor; };

export const BusinessProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [currentBusiness, setCurrentBusiness] = useState(null);
    const [userBusinesses, setUserBusinesses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [accessDenied, setAccessDenied] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    // Cada carga tiene un número: si arranca otra (ej. la de Register), la
    // vieja no pisa el resultado al terminar
    const ultimaCarga = useRef(0);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            setLoading(true);
            setError(null);
            setAccessDenied(false);

            if (firebaseUser) {
                setUser(firebaseUser);

                // Se está registrando: Register avisa cuando terminó (queda "cargando")
                if (registroEnCurso) {
                    setIsAdmin(false);
                    return;
                }

                // Verificar si es admin
                try {
                    const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
                    if (adminDoc.exists()) {
                        setIsAdmin(true);
                        setCurrentBusiness(null);
                        setUserBusinesses([]);
                        setLoading(false);
                        return;
                    }
                } catch (adminCheckError) {
                    console.warn('⚠️ Error verificando admin (continuando como cliente):', adminCheckError);
                }

                setIsAdmin(false);
                await loadUserBusinesses(firebaseUser.uid);
            } else {
                setUser(null);
                setCurrentBusiness(null);
                setUserBusinesses([]);
                setIsAdmin(false);
            }

            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const loadUserBusinesses = async (userId) => {
        const miCarga = ++ultimaCarga.current;
        // Si mientras tanto empezó otra carga, esta no toca nada
        const vigente = () => miCarga === ultimaCarga.current;
        try {
            // 1. Verificar que el usuario existe en Firestore, con reintentos
            // (igual que con user_businesses: alguien recién registrado puede
            // llegar acá antes de que Firestore propague el documento que
            // Register.jsx todavía está terminando de escribir).
            let userDoc = await getDoc(doc(db, 'users', userId));
            for (let attempt = 1; attempt < 4 && !userDoc.exists(); attempt++) {
                await wait(1000);
                userDoc = await getDoc(doc(db, 'users', userId));
            }
            if (!vigente()) return;
            if (!userDoc.exists()) {
                console.error('❌ Usuario no autorizado:', userId);
                setAccessDenied(true);
                setError("Acceso no autorizado. Contacta al administrador.");
                return;
            }

            // 2. Buscar negocios con reintentos
            // (para usuarios recién registrados que llegan antes de que
            // Firestore propague los documentos)
            const businessIds = await fetchUserBusinessIds(userId);
            if (!vigente()) return;

            if (businessIds.length === 0) {
                setError("No encontramos tu negocio. Tocá Reintentar; si sigue igual, escribinos por WhatsApp.");
                setUserBusinesses([]);
                setCurrentBusiness(null);
                return;
            }

            // 3. Cargar datos de los negocios
            const businessesData = await Promise.all(
                businessIds.map(async (businessId) => {
                    try {
                        const businessDoc = await getDoc(doc(db, 'businesses', businessId));
                        if (businessDoc.exists()) {
                            return { id: businessId, ...businessDoc.data() };
                        }
                        console.warn('⚠️ Negocio no encontrado:', businessId);
                        return null;
                    } catch (err) {
                        console.error('❌ Error cargando negocio:', businessId, err);
                        return null;
                    }
                })
            );

            const validBusinesses = businessesData.filter(Boolean);
            if (!vigente()) return;

            if (validBusinesses.length === 0) {
                setError("Los negocios asignados no están disponibles.");
                return;
            }

            // 4. Verificar negocios pausados vs activos
            const activeBusinesses = validBusinesses.filter(b => b.status !== 'paused');
            const pausedBusinesses = validBusinesses.filter(b => b.status === 'paused');

            if (activeBusinesses.length === 0 && pausedBusinesses.length > 0) {
                setError("Tu cuenta está pausada. Escribinos por WhatsApp y lo resolvemos.");
                setAccessDenied(true);
                return;
            }

            // 5. Configurar estado
            setError(null);
            setUserBusinesses(validBusinesses);

            const savedBusinessId = localStorage.getItem('selectedBusinessId');
            let defaultBusiness = null;

            if (savedBusinessId) {
                defaultBusiness =
                    activeBusinesses.find(b => b.id === savedBusinessId) ||
                    activeBusinesses[0] ||
                    validBusinesses.find(b => b.id === savedBusinessId);
            }

            if (!defaultBusiness) {
                defaultBusiness = activeBusinesses[0] || validBusinesses[0];
            }

            setCurrentBusiness(defaultBusiness);

            if (defaultBusiness?.status === 'paused') {
                setError(`Tu negocio "${defaultBusiness.name}" está pausado.`);
            }

        } catch (err) {
            console.error('❌ Error cargando negocios:', err);
            if (vigente()) setError('Error conectando con el servidor. Intentá de nuevo.');
        }
    };

    // Vuelve a buscar los negocios mostrando "Cargando..." (al terminar el
    // registro, o con el botón "Reintentar" de la pantalla de error)
    const recargarNegocios = async (userId = user?.uid) => {
        if (!userId) return;
        setLoading(true);
        setError(null);
        setAccessDenied(false);
        await loadUserBusinesses(userId);
        setLoading(false);
    };

    const switchBusiness = (business) => {
        setCurrentBusiness(business);
        localStorage.setItem('selectedBusinessId', business.id);
        if (business.status !== 'paused' && error) {
            setError(null);
        }
    };

    const getCollectionPath = (col) => {
        if (!currentBusiness) throw new Error('No hay negocio seleccionado');
        return `businesses/${currentBusiness.id}/${col}`;
    };

    const logout = async () => {
        try {
            await signOut(auth);
            setUser(null);
            setCurrentBusiness(null);
            setUserBusinesses([]);
            setAccessDenied(false);
            setError(null);
            setIsAdmin(false);
            localStorage.removeItem('selectedBusinessId');
        } catch (err) {
            console.error('Error al cerrar sesión:', err);
        }
    };

    const value = {
        user,
        currentBusiness,
        userBusinesses,
        loading,
        error,
        accessDenied,
        isAdmin,
        switchBusiness,
        recargarNegocios,
        getCollectionPath,
        logout,
        isOwner: currentBusiness?.owner === user?.uid,
        businessType: currentBusiness?.type,
        businessSettings: currentBusiness?.settings,
        hasActiveBusinesses: userBusinesses.some(b => b.status !== 'paused'),
        hasPausedBusinesses: userBusinesses.some(b => b.status === 'paused'),
        isCurrentBusinessPaused: currentBusiness?.status === 'paused'
    };

    return (
        <BusinessContext.Provider value={value}>
            {children}
        </BusinessContext.Provider>
    );
};

export default BusinessContext;