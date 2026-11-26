// src/pages/Configuracion.jsx

import React, { useState, useEffect } from 'react';
import { useBusiness } from '../contexts/BusinessContext';
import { User, Lock, Building2, Palette, Mail, Phone, Calendar, Save, Upload, Check, Eye, EyeOff, X, Cake, Coffee, UtensilsCrossed, Truck, Pizza, IceCream, ChefHat, Soup, Cookie, Apple, Trash2 } from 'lucide-react';
import { updateDoc, doc, getDoc } from 'firebase/firestore';
import { db, storage } from '../firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import { auth } from '../firebase';
import ImageCropModal from '../components/common/ImageCropModal';
import ModalRecuperarPassword from '../components/common/ModalRecuperarPassword';
import { BUSINESS_TYPES } from '../utils/businessTypes';

const Configuracion = () => {
    const { user, currentBusiness, userBusinesses } = useBusiness();
    const [activeTab, setActiveTab] = useState('perfil');
    const [showRecoveryModal, setShowRecoveryModal] = useState(false);

    // Estados para Perfil Personal
    const [profileData, setProfileData] = useState({
        name: '',
        email: user?.email || '',
        phone: '',
        bio: '',
        photoURL: null
    });
    const [savingProfile, setSavingProfile] = useState(false);
    const [profileSuccess, setProfileSuccess] = useState('');
    const [profileError, setProfileError] = useState('');

    // Cargar datos del usuario desde Firestore
    useEffect(() => {
        const loadUserData = async () => {
            if (!user?.uid) return;

            try {
                const userDoc = await getDoc(doc(db, 'users', user.uid));
                if (userDoc.exists()) {
                    const userData = userDoc.data();
                    setProfileData({
                        name: userData.name || user?.displayName || user?.email?.split('@')[0] || '',
                        email: user?.email || '',
                        phone: userData.phone || '',
                        bio: userData.bio || '',
                        photoURL: userData.photoURL || null
                    });
                } else {
                    setProfileData({
                        name: user?.displayName || user?.email?.split('@')[0] || '',
                        email: user?.email || '',
                        phone: '',
                        bio: '',
                        photoURL: null
                    });
                }
            } catch (error) {
                console.error('Error cargando datos del usuario:', error);
            }
        };

        loadUserData();
    }, [user]);

    // Actualizar datos del negocio cuando cambia currentBusiness
    useEffect(() => {
        if (currentBusiness) {
            setBusinessData({
                phone: currentBusiness.phone || '',
                instagram: currentBusiness.instagram || ''
            });
        }
    }, [currentBusiness]);

    // Estados para Logo
    const [selectedIcon, setSelectedIcon] = useState(currentBusiness?.logoIcon || 'Cake');
    const [customLogo, setCustomLogo] = useState(currentBusiness?.logoUrl || null);
    const [logoType, setLogoType] = useState(currentBusiness?.logoType || 'icon');
    const [uploadingLogo, setUploadingLogo] = useState(false);
    const [savingLogo, setSavingLogo] = useState(false);
    const [logoSuccess, setLogoSuccess] = useState('');
    const [logoError, setLogoError] = useState('');
    
    // Estados para el crop modal
    const [showCropModal, setShowCropModal] = useState(false);
    const [tempImageSrc, setTempImageSrc] = useState(null);

    // Estados para Contraseña
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [showPasswords, setShowPasswords] = useState({
        current: false,
        new: false,
        confirm: false
    });
    const [savingPassword, setSavingPassword] = useState(false);
    const [passwordSuccess, setPasswordSuccess] = useState('');
    const [passwordError, setPasswordError] = useState('');

    // Estados para Datos del Negocio
    const [businessData, setBusinessData] = useState({
        phone: currentBusiness?.phone || '',
        instagram: currentBusiness?.instagram || ''
    });
    const [savingBusiness, setSavingBusiness] = useState(false);
    const [businessSuccess, setBusinessSuccess] = useState('');
    const [businessError, setBusinessError] = useState('');

    // Iconos disponibles
    const availableIcons = [
        { name: 'Cake', icon: Cake, label: 'Pastelería' },
        { name: 'Coffee', icon: Coffee, label: 'Cafetería' },
        { name: 'UtensilsCrossed', icon: UtensilsCrossed, label: 'Restaurante' },
        { name: 'Truck', icon: Truck, label: 'Food Truck' },
        { name: 'Pizza', icon: Pizza, label: 'Pizzería' },
        { name: 'IceCream', icon: IceCream, label: 'Heladería' },
        { name: 'ChefHat', icon: ChefHat, label: 'Chef' },
        { name: 'Soup', icon: Soup, label: 'Sopas' },
        { name: 'Cookie', icon: Cookie, label: 'Panadería' },
        { name: 'Apple', icon: Apple, label: 'Saludable' }
    ];

    const tabs = [
        { id: 'perfil', label: 'Perfil Personal', icon: User },
        { id: 'negocio', label: 'Datos del Negocio', icon: Building2 },
        { id: 'logo', label: 'Logo del Negocio', icon: Palette },
        { id: 'seguridad', label: 'Seguridad', icon: Lock }
    ];

    // ============= FUNCIONES PARA PERFIL PERSONAL =============
    const handleProfilePhotoUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setProfileError('Por favor selecciona una imagen válida');
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            setProfileError('La imagen no debe superar los 2MB');
            return;
        }

        try {
            const storageRef = ref(storage, `profile_photos/${user.uid}/${Date.now()}_${file.name}`);
            await uploadBytes(storageRef, file);
            const photoURL = await getDownloadURL(storageRef);

            await updateDoc(doc(db, 'users', user.uid), {
                photoURL,
                updatedAt: new Date()
            });

            setProfileData(prev => ({ ...prev, photoURL }));
            setProfileSuccess('Foto de perfil actualizada correctamente');
            setTimeout(() => window.location.reload(), 1500);
        } catch (error) {
            console.error('Error al subir foto:', error);
            setProfileError('Error al subir la foto. Intenta nuevamente.');
        }
    };

    const handleRemovePhoto = async () => {
        try {
            await updateDoc(doc(db, 'users', user.uid), {
                photoURL: null,
                updatedAt: new Date()
            });

            setProfileData(prev => ({ ...prev, photoURL: null }));
            setProfileSuccess('Foto de perfil eliminada correctamente');
            setTimeout(() => window.location.reload(), 1500);
        } catch (error) {
            console.error('Error al eliminar foto:', error);
            setProfileError('Error al eliminar la foto. Intenta nuevamente.');
        }
    };

    const handleProfileChange = (e) => {
        const { name, value } = e.target;
        setProfileData(prev => ({ ...prev, [name]: value }));
        setProfileError('');
        setProfileSuccess('');
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setSavingProfile(true);
        setProfileError('');

        try {
            await updateDoc(doc(db, 'users', user.uid), {
                name: profileData.name,
                phone: profileData.phone || '',
                bio: profileData.bio || '',
                lastUpdated: new Date().toISOString()
            });

            setProfileSuccess('Perfil actualizado correctamente');
            setTimeout(() => setProfileSuccess(''), 3000);
        } catch (error) {
            console.error('Error actualizando perfil:', error);
            setProfileError('Error al actualizar el perfil. Intenta nuevamente.');
        } finally {
            setSavingProfile(false);
        }
    };

    // ============= FUNCIONES PARA LOGO =============
    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setLogoError('Por favor selecciona una imagen válida');
            return;
        }

        if (file.size > 5 * 1024 * 1024) { // Aumentamos el límite a 5MB
            setLogoError('La imagen no debe superar los 5MB');
            return;
        }

        setLogoError('');

        // Crear URL temporal para mostrar en el crop modal
        const reader = new FileReader();
        reader.onload = () => {
            setTempImageSrc(reader.result);
            setShowCropModal(true);
        };
        reader.readAsDataURL(file);
    };

    const handleCropComplete = async (croppedImageDataUrl) => {
        setUploadingLogo(true);
        setLogoError('');

        try {
            // Convertir data URL a blob
            const response = await fetch(croppedImageDataUrl);
            const blob = await response.blob();

            // Subir la imagen recortada a Firebase Storage
            const storageRef = ref(storage, `logos/${currentBusiness.id}/${Date.now()}_cropped_logo.jpg`);
            await uploadBytes(storageRef, blob);
            const downloadURL = await getDownloadURL(storageRef);

            setCustomLogo(downloadURL);
            setLogoType('custom');
            setLogoSuccess('Imagen cargada y recortada correctamente');
            setTimeout(() => setLogoSuccess(''), 3000);
        } catch (err) {
            console.error('Error subiendo imagen recortada:', err);
            setLogoError('Error al subir la imagen. Intenta nuevamente.');
        } finally {
            setUploadingLogo(false);
        }
    };

    const handleCropModalClose = () => {
        setShowCropModal(false);
        setTempImageSrc(null);
    };

    const handleRemoveCustomLogo = () => {
        setCustomLogo(null);
        setLogoType('icon');
        setLogoSuccess('Logo personalizado eliminado');
        setTimeout(() => setLogoSuccess(''), 3000);
    };

    const handleSaveLogo = async () => {
        setSavingLogo(true);
        setLogoError('');

        try {
            const updateData = {
                logoType,
                logoIcon: logoType === 'icon' ? selectedIcon : null,
                logoUrl: logoType === 'custom' ? customLogo : null,
                updatedAt: new Date()
            };

            await updateDoc(doc(db, 'businesses', currentBusiness.id), updateData);

            setLogoSuccess('Logo guardado correctamente');
            setTimeout(() => {
                window.location.reload();
            }, 1500);
        } catch (err) {
            console.error('Error guardando logo:', err);
            setLogoError('Error al guardar. Intenta nuevamente.');
        } finally {
            setSavingLogo(false);
        }
    };

    // ============= FUNCIONES PARA DATOS DEL NEGOCIO =============
    const handleBusinessDataChange = (e) => {
        const { name, value } = e.target;
        let cleanValue = value;
        
        // Si es el campo de Instagram, limpiar @ automáticamente
        if (name === 'instagram') {
            cleanValue = value.replace(/^@/, '').replace(/\s+/g, '');
        }
        
        setBusinessData(prev => ({ ...prev, [name]: cleanValue }));
        setBusinessError('');
        setBusinessSuccess('');
    };

    const handleSaveBusiness = async (e) => {
        e.preventDefault();
        
        if (!currentBusiness?.id) {
            setBusinessError('No se encontró el negocio');
            return;
        }

        setSavingBusiness(true);
        try {
            // El Instagram ya está limpio del onChange, solo por seguridad:
            const cleanInstagram = businessData.instagram.replace(/^@/, '').trim();
            
            await updateDoc(doc(db, 'businesses', currentBusiness.id), {
                phone: businessData.phone || '',
                instagram: cleanInstagram,
                updatedAt: new Date()
            });

            setBusinessSuccess('Datos del negocio guardados correctamente');
            // Recargar para actualizar currentBusiness
            setTimeout(() => {
                window.location.reload();
            }, 1500);
        } catch (err) {
            console.error('Error guardando datos del negocio:', err);
            setBusinessError('Error al guardar. Intenta nuevamente.');
        } finally {
            setSavingBusiness(false);
        }
    };

    // ============= FUNCIONES PARA CONTRASEÑA =============
    const handlePasswordChange = (e) => {
        const { name, value } = e.target;
        setPasswordData(prev => ({ ...prev, [name]: value }));
        setPasswordError('');
        setPasswordSuccess('');
    };

    const toggleShowPassword = (field) => {
        setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }));
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            setPasswordError('Las contraseñas nuevas no coinciden');
            return;
        }

        if (passwordData.newPassword.length < 6) {
            setPasswordError('La contraseña debe tener al menos 6 caracteres');
            return;
        }

        setSavingPassword(true);
        setPasswordError('');

        try {
            const credential = EmailAuthProvider.credential(
                user.email,
                passwordData.currentPassword
            );
            await reauthenticateWithCredential(user, credential);
            await updatePassword(user, passwordData.newPassword);

            setPasswordSuccess('Contraseña actualizada correctamente');
            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
            setTimeout(() => setPasswordSuccess(''), 3000);
        } catch (err) {
            console.error('Error al cambiar contraseña:', err);

            switch (err.code) {
                case 'auth/wrong-password':
                    setPasswordError('La contraseña actual es incorrecta');
                    break;
                case 'auth/weak-password':
                    setPasswordError('La contraseña es demasiado débil');
                    break;
                case 'auth/requires-recent-login':
                    setPasswordError('Por seguridad, debes iniciar sesión nuevamente');
                    break;
                default:
                    setPasswordError('Error al cambiar la contraseña. Intenta nuevamente.');
            }
        } finally {
            setSavingPassword(false);
        }
    };

    // ============= UTILIDADES =============
    const getUserInitials = () => {
        if (!profileData.name) return 'U';
        return profileData.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'No disponible';
        return new Date(dateString).toLocaleDateString('es-AR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    const getBusinessTypeLabel = (type) => {
        const labels = {
            'pasteleria': 'Pastelería',
            'panaderia': 'Panadería',
            'viandas': 'Viandas',
            'cocina_general': 'Cocina General',
            'food_truck': 'Food Truck',
            'bar_cafeteria': 'Bar / Cafetería'
        };
        return labels[type] || 'Negocio';
    };

    const getCurrentIcon = () => {
        const iconData = availableIcons.find(i => i.name === selectedIcon);
        return iconData || availableIcons[0];
    };

    const IconComponent = getCurrentIcon().icon;

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-primary-50/30 py-8">
            <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header mejorado */}
                <div className="mb-8 bg-white rounded-lg shadow-sm p-6 border-l-4 border-primary-600">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">Configuración</h1>
                            <p className="text-gray-600 mt-2">Administra tu perfil, preferencias y seguridad</p>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="text-right">
                                <p className="text-sm text-gray-600">Negocio Activo</p>
                                <p className="text-lg font-semibold text-gray-900">{currentBusiness?.name || 'Cargando...'}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tabs horizontales */}
                <div className="mb-6 bg-white rounded-xl shadow-sm p-2 flex gap-1 overflow-x-auto">
                    {tabs.map((tab) => {
                        const Icon = tab.icon;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex-1 min-w-fit flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-all whitespace-nowrap text-sm font-medium ${activeTab === tab.id
                                    ? 'bg-primary-50 text-primary-700'
                                    : 'text-gray-600 hover:bg-gray-50'
                                    }`}
                            >
                                <Icon className="h-4 w-4" />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Contenido principal */}
                <div className="bg-white rounded-xl shadow-sm p-6">

                            {/* TAB: Perfil Personal */}
                            {activeTab === 'perfil' && (
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Perfil Personal</h2>

                                    {profileError && (
                                        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                                            {profileError}
                                        </div>
                                    )}

                                    {profileSuccess && (
                                        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
                                            {profileSuccess}
                                        </div>
                                    )}

                                    <form onSubmit={handleSaveProfile} className="space-y-6">
                                        {/* Avatar con foto */}
                                        <div className="flex items-center space-x-6 pb-6 border-b">
                                            <div className="relative">
                                                {profileData.photoURL ? (
                                                    <img
                                                        src={profileData.photoURL}
                                                        alt="Avatar"
                                                        className="w-24 h-24 rounded-full object-cover border-4 border-gray-200"
                                                    />
                                                ) : (
                                                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary-500 to-secondary-600 flex items-center justify-center text-white text-3xl font-bold">
                                                        {getUserInitials()}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex-1">
                                                <h3 className="text-sm font-medium text-gray-700 mb-2">Foto de Perfil</h3>
                                                <div className="flex gap-2">
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        onChange={handleProfilePhotoUpload}
                                                        className="hidden"
                                                        id="profile-photo-upload"
                                                    />
                                                    <label
                                                        htmlFor="profile-photo-upload"
                                                        className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 cursor-pointer transition-colors"
                                                    >
                                                        <Upload className="h-4 w-4 mr-2" />
                                                        {profileData.photoURL ? 'Cambiar foto' : 'Subir foto'}
                                                    </label>

                                                    {profileData.photoURL && (
                                                        <button
                                                            onClick={handleRemovePhoto}
                                                            className="inline-flex items-center px-4 py-2 border border-red-300 rounded-lg shadow-sm text-sm font-medium text-red-700 bg-white hover:bg-red-50 transition-colors"
                                                        >
                                                            <X className="h-4 w-4 mr-2" />
                                                            Eliminar
                                                        </button>
                                                    )}
                                                </div>
                                                <p className="mt-1 text-xs text-gray-500">JPG, PNG o GIF (máx. 5MB)</p>
                                            </div>
                                        </div>

                                        {/* Campos del formulario */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Nombre completo
                                                </label>
                                                <input
                                                    type="text"
                                                    name="name"
                                                    value={profileData.name}
                                                    onChange={handleProfileChange}
                                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                                                    placeholder="Tu nombre completo"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Email
                                                </label>
                                                <div className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-600">
                                                    {profileData.email}
                                                    <span className="ml-2 text-xs text-gray-500">(No editable)</span>
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Nombre del Negocio
                                                </label>
                                                <div className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-600">
                                                    {currentBusiness?.name || 'No asignado'}
                                                    <span className="ml-2 text-xs text-gray-500">(No editable)</span>
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Tipo de Negocio
                                                </label>
                                                <div className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-600">
                                                    {BUSINESS_TYPES[currentBusiness?.type]?.label || 'No asignado'}
                                                    <span className="ml-2 text-xs text-gray-500">(No editable)</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex justify-end pt-4 border-t">
                                            <button
                                                type="submit"
                                                disabled={savingProfile}
                                                className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors flex items-center gap-2"
                                            >
                                                {savingProfile && (
                                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                                )}
                                                <Save className="h-4 w-4" />
                                                <span>Guardar Cambios</span>
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            )}

                            {/* TAB: Datos del Negocio */}
                            {activeTab === 'negocio' && (
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Datos del Negocio</h2>
                                    <p className="text-gray-600 mb-6">Actualiza los datos de contacto de tu negocio que aparecerán en los PDF y documentos</p>
                                    
                                    {businessSuccess && (
                                        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2 text-green-700">
                                            <Check size={20} />
                                            {businessSuccess}
                                        </div>
                                    )}
                                    {businessError && (
                                        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
                                            <X size={20} />
                                            {businessError}
                                        </div>
                                    )}

                                    <form onSubmit={handleSaveBusiness}>
                                        <div className="space-y-6">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    <Phone size={16} className="inline mr-2" />
                                                    Teléfono del Negocio
                                                </label>
                                                <input
                                                    type="tel"
                                                    name="phone"
                                                    value={businessData.phone}
                                                    onChange={handleBusinessDataChange}
                                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                                    placeholder="Ej: +54 9 11 1234-5678"
                                                />
                                                <p className="mt-2 text-xs text-gray-500">Este número aparecerá en los PDF de cotizaciones y documentos</p>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Instagram
                                                </label>
                                                <div className="relative">
                                                    <span className="absolute left-4 top-3 text-gray-500">@</span>
                                                    <input
                                                        type="text"
                                                        name="instagram"
                                                        value={businessData.instagram}
                                                        onChange={handleBusinessDataChange}
                                                        className="w-full px-4 py-3 pl-8 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                                                        placeholder="nombre_usuario"
                                                    />
                                                </div>
                                                <p className="mt-2 text-xs text-gray-500">Tu Instagram aparecerá en los PDF de cotizaciones</p>
                                            </div>
                                        </div>

                                        <div className="flex justify-end pt-6 border-t">
                                            <button
                                                type="submit"
                                                disabled={savingBusiness}
                                                className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors flex items-center gap-2"
                                            >
                                                {savingBusiness && (
                                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                                )}
                                                <Save className="h-4 w-4" />
                                                <span>Guardar Cambios</span>
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            )}

                            {/* TAB: Logo del Negocio */}
                            {activeTab === 'logo' && (
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Logo del Negocio</h2>

                                    {logoError && (
                                        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                                            {logoError}
                                        </div>
                                    )}

                                    {logoSuccess && (
                                        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
                                            {logoSuccess}
                                        </div>
                                    )}




                                    {/* Imagen personalizada */}
                                    <div className="mb-6">
                                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary-400 transition-colors">
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={handleFileUpload}
                                                className="hidden"
                                                id="logo-upload"
                                                disabled={uploadingLogo}
                                            />
                                            <label htmlFor="logo-upload" className="cursor-pointer flex flex-col items-center">
                                                <Upload className="h-12 w-12 text-gray-400 mb-3" />
                                                <p className="text-sm font-medium text-gray-700 mb-1">
                                                    {uploadingLogo ? 'Subiendo...' : 'Click para subir y recortar imagen'}
                                                </p>
                                                <p className="text-xs text-gray-500">PNG, JPG o GIF (máx. 5MB) - Incluye editor de recorte</p>
                                            </label>
                                        </div>

                                        {customLogo && (
                                            <div className="mt-4 p-3 bg-green-50 rounded-lg flex items-center justify-between">
                                                <div className="flex items-center space-x-3">
                                                    <img src={customLogo} alt="Preview" className="w-12 h-12 rounded object-contain" />
                                                    <span className="text-sm text-green-700">Imagen cargada</span>
                                                </div>
                                                <button
                                                    onClick={handleRemoveCustomLogo}
                                                    className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="Eliminar imagen personalizada"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex justify-end pt-4 border-t">
                                        <button
                                            onClick={handleSaveLogo}
                                            disabled={savingLogo || uploadingLogo}
                                            className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors flex items-center gap-2"
                                        >
                                            {savingLogo && (
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                            )}
                                            <Save className="h-4 w-4" />
                                            <span>Guardar Logo</span>
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* TAB: Seguridad */}
                            {activeTab === 'seguridad' && (
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Seguridad</h2>

                                    {passwordError && (
                                        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                                            {passwordError}
                                        </div>
                                    )}

                                    {passwordSuccess && (
                                        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
                                            {passwordSuccess}
                                        </div>
                                    )}

                                    <form onSubmit={handleChangePassword} className="space-y-6">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Contraseña Actual
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type={showPasswords.current ? 'text' : 'password'}
                                                    name="currentPassword"
                                                    value={passwordData.currentPassword}
                                                    onChange={handlePasswordChange}
                                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none pr-12"
                                                    placeholder="Ingresa tu contraseña actual"
                                                    required
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => toggleShowPassword('current')}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                                                >
                                                    {showPasswords.current ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                                </button>
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Nueva Contraseña
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type={showPasswords.new ? 'text' : 'password'}
                                                    name="newPassword"
                                                    value={passwordData.newPassword}
                                                    onChange={handlePasswordChange}
                                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none pr-12"
                                                    placeholder="Mínimo 6 caracteres"
                                                    required
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => toggleShowPassword('new')}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                                                >
                                                    {showPasswords.new ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                                </button>
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Confirmar Nueva Contraseña
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type={showPasswords.confirm ? 'text' : 'password'}
                                                    name="confirmPassword"
                                                    value={passwordData.confirmPassword}
                                                    onChange={handlePasswordChange}
                                                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none pr-12 ${
                                                        passwordData.confirmPassword && passwordData.newPassword !== passwordData.confirmPassword
                                                            ? 'border-red-500 bg-red-50'
                                                            : 'border-gray-300'
                                                    }`}
                                                    placeholder="Repite la nueva contraseña"
                                                    required
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => toggleShowPassword('confirm')}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                                                >
                                                    {showPasswords.confirm ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                                </button>
                                            </div>
                                            {passwordData.confirmPassword && passwordData.newPassword !== passwordData.confirmPassword && (
                                                <p className="mt-1 text-sm text-red-600">Las contraseñas no coinciden</p>
                                            )}
                                        </div>

                                        <div className="flex justify-between items-center pt-4 border-t">
                                            <button
                                                type="button"
                                                onClick={() => setShowRecoveryModal(true)}
                                                className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                                            >
                                                ¿Olvidaste tu contraseña?
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={savingPassword || (passwordData.confirmPassword && passwordData.newPassword !== passwordData.confirmPassword)}
                                                className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors flex items-center gap-2"
                                            >
                                                {savingPassword && (
                                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                                )}
                                                <Lock className="h-4 w-4" />
                                                <span>Cambiar Contraseña</span>
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            )}

                            {/* TAB: Mis Negocios */}
                            {activeTab === 'negocios' && (
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-900 mb-6">Mis Negocios</h2>
                                    <div className="space-y-4">
                                        {userBusinesses.map((business) => (
                                            <div key={business.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
                                                <div className="flex items-center space-x-4">
                                                    <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-secondary-600 rounded-lg flex items-center justify-center">
                                                        <Building2 className="h-6 w-6 text-white" />
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold text-gray-900">{business.name}</p>
                                                        <p className="text-sm text-gray-500">{getBusinessTypeLabel(business.type)}</p>
                                                    </div>
                                                </div>
                                                {currentBusiness?.id === business.id && (
                                                    <span className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-xs font-medium">
                                                        Actual
                                                    </span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                        </div>
            </div>

            {/* Modal de crop de imagen (logo) */}
            <ImageCropModal
                isOpen={showCropModal}
                onClose={handleCropModalClose}
                imageSrc={tempImageSrc}
                onCropComplete={handleCropComplete}
                initialCropShape="rect"
                initialAspectRatio={1}
            />

            {/* Modal de recuperar contraseña */}
            <ModalRecuperarPassword
                isOpen={showRecoveryModal}
                onClose={() => setShowRecoveryModal(false)}
            />
        </div>
    );
};

export default Configuracion;