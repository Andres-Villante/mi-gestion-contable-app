// useBusinessData.js - VERSION CORREGIDA

import { useState, useEffect, useMemo } from 'react';
import { 
    collection, 
    doc, 
    addDoc, 
    updateDoc, 
    deleteDoc, 
    getDocs, 
    getDoc,
    onSnapshot, 
    query, 
    orderBy, 
    where,
    Timestamp 
} from 'firebase/firestore';
import { db } from '../firebase';
import { useBusiness } from '../contexts/BusinessContext';
import { registrarHito } from '../utils/medicion';

// Hook principal para operaciones CRUD genéricas
export const useBusinessData = (collectionName) => {
    const { currentBusiness, getCollectionPath } = useBusiness();
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Ruta de la colección específica del negocio
    const collectionPath = currentBusiness ? getCollectionPath(collectionName) : null;

    // Cargar datos en tiempo real
    useEffect(() => {
        
        if (!collectionPath) {
            setLoading(false);
            return;
        }

        // Solo mostrar loading si NO hay datos previos (primera carga)
        // Esto evita el "flash" al cambiar entre páginas
        if (data.length === 0) {
            setLoading(true);
        }
        setError(null);

        const collectionRef = collection(db, collectionPath);
        const q = query(collectionRef, orderBy('createdAt', 'desc'));

        const unsubscribe = onSnapshot(q, 
            (snapshot) => {
                const items = [];
                snapshot.forEach((doc) => {
                    items.push({
                        id: doc.id,
                        ...doc.data()
                    });
                });
                setData(items);
                setLoading(false);
            },
            (error) => {
                console.error(`Error loading ${collectionName}:`, error);
                setError(`Error cargando ${collectionName}`);
                setLoading(false);
            }
        );

        return () => {
            unsubscribe();
        };
    }, [collectionPath, collectionName]); // Agregué collectionName a las dependencias

    // Agregar nuevo documento
    const addItem = async (itemData) => {
        if (!collectionPath) throw new Error('No hay negocio seleccionado');

        try {
            const collectionRef = collection(db, collectionPath);
            const newItem = {
                ...itemData,
                businessId: currentBusiness.id,
                createdAt: Timestamp.now(),
                updatedAt: Timestamp.now()
            };
            
            const docRef = await addDoc(collectionRef, newItem);
            return docRef.id;
        } catch (error) {
            console.error(`Error adding ${collectionName}:`, error);
            throw error;
        }
    };

    // Actualizar documento
    const updateItem = async (itemId, updates) => {
        if (!collectionPath) throw new Error('No hay negocio seleccionado');

        try {
            const docRef = doc(db, collectionPath, itemId);
            const updateData = {
                ...updates,
                updatedAt: Timestamp.now()
            };
            
            await updateDoc(docRef, updateData);
        } catch (error) {
            console.error(`Error updating ${collectionName}:`, error);
            throw error;
        }
    };

    // Eliminar documento
    const deleteItem = async (itemId) => {
        if (!collectionPath) throw new Error('No hay negocio seleccionado');

        try {
            const docRef = doc(db, collectionPath, itemId);
            await deleteDoc(docRef);
        } catch (error) {
            console.error(`Error deleting ${collectionName}:`, error);
            throw error;
        }
    };

    // Obtener documento específico
    const getItem = async (itemId) => {
        if (!collectionPath) throw new Error('No hay negocio seleccionado');

        try {
            const docRef = doc(db, collectionPath, itemId);
            const docSnap = await getDoc(docRef);
            
            if (docSnap.exists()) {
                return { id: docSnap.id, ...docSnap.data() };
            } else {
                throw new Error('Documento no encontrado');
            }
        } catch (error) {
            console.error(`Error getting ${collectionName}:`, error);
            throw error;
        }
    };

    // Helpers memoizados para evitar re-cálculos innecesarios
    const isEmpty = useMemo(() => data.length === 0, [data.length]);
    const count = useMemo(() => data.length, [data.length]);

    return {
        data,
        loading,
        error,
        addItem,
        updateItem,
        deleteItem,
        getItem,
        // Helpers memoizados
        isEmpty,
        count
    };
};

// Hook específico para Insumos - CORREGIDO
export const useInsumos = () => {
    const { currentBusiness } = useBusiness();
    const businessData = useBusinessData('insumos');
    
    const addInsumo = async (insumoData) => {
        const requiredFields = ['name', 'unit', 'category'];
        const missingFields = requiredFields.filter(field => !insumoData[field]);
        
        if (missingFields.length > 0) {
            throw new Error(`Campos requeridos: ${missingFields.join(', ')}`);
        }

        const id = await businessData.addItem({
            ...insumoData,
            cost: insumoData.cost || 0
        });
        registrarHito(currentBusiness?.id, 'primerInsumo');
        return id;
    };

    return {
        ...businessData,
        addInsumo
    };
};

export default useBusinessData;