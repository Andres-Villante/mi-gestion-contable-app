import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

const AdminContext = createContext();

export const useAdmin = () => {
    const context = useContext(AdminContext);
    if (!context) {
        throw new Error('useAdmin debe ser usado dentro de AdminProvider');
    }
    return context;
};

export const AdminProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const [adminData, setAdminData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            setLoading(true);
            
            if (firebaseUser) {
                try {
                    // Verificar si es administrador
                    const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
                    
                    if (adminDoc.exists()) {
                        const adminInfo = adminDoc.data();
                        setUser(firebaseUser);
                        setIsAdmin(true);
                        setAdminData(adminInfo);
                    } else {
                        // No es admin, limpiar estado admin
                        setUser(firebaseUser);
                        setIsAdmin(false);
                        setAdminData(null);
                    }
                } catch (error) {
                    console.error('❌ Error verificando admin:', error);
                    setUser(firebaseUser);
                    setIsAdmin(false);
                    setAdminData(null);
                }
            } else {
                // Usuario no autenticado
                setUser(null);
                setIsAdmin(false);
                setAdminData(null);
            }
            
            setLoading(false);
        });

        return unsubscribe;
    }, []);

    // Funciones útiles para el admin
    const hasPermission = (permission) => {
        return adminData?.permissions?.includes(permission) || false;
    };

    const isActive = () => {
        return adminData?.active === true;
    };

    const getAdminLevel = () => {
        return adminData?.role || 'admin';
    };

    const value = {
        user,
        isAdmin,
        adminData,
        loading,
        hasPermission,
        isActive,
        getAdminLevel,
        // Información específica del admin
        adminName: adminData?.name || 'Administrador',
        adminRole: adminData?.role || 'admin',
        adminPermissions: adminData?.permissions || []
    };

    return (
        <AdminContext.Provider value={value}>
            {children}
        </AdminContext.Provider>
    );
};