// prospectos.js - Cuentas de la sección temporal Prospectos del admin
// (src/pages/admin/AdminProspectos.jsx). Para sacar la sección, borrar este
// archivo junto con la página, su ruta, su tarjeta y la regla de firestore.rules.

// Estados en orden: de "contactado" en adelante cuenta como contactado, y de
// "respondió" en adelante, como que contestó.
export const ESTADOS = [
    { key: 'pendiente', label: 'Pendiente', color: 'bg-gray-100 text-gray-700' },
    { key: 'seguido', label: 'Seguido', color: 'bg-sky-100 text-sky-700' },
    { key: 'contactado', label: 'Contactado', color: 'bg-amber-100 text-amber-800' },
    { key: 'respondio', label: 'Respondió', color: 'bg-blue-100 text-blue-700' },
    { key: 'se_registro', label: 'Se registró', color: 'bg-green-100 text-green-700' },
    { key: 'no_interesado', label: 'No interesado', color: 'bg-rose-100 text-rose-700' },
    { key: 'no_contactar', label: 'No contactar', color: 'bg-red-100 text-red-700' },
];

const ORDEN = Object.fromEntries(ESTADOS.map((e, i) => [e.key, i]));
const IDX_CONTACTADO = ORDEN.contactado;
const IDX_RESPONDIO = ORDEN.respondio;

// El JSON puede traer el estado escrito a mano ("Se registró", "no contactar"...)
export const normalizarEstado = (estado) => {
    const k = String(estado || '')
        .toLowerCase().trim()
        .normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[\s-]+/g, '_');
    return k in ORDEN ? k : 'pendiente';
};

export const fueContactado = (estado) => (ORDEN[estado] ?? 0) >= IDX_CONTACTADO;
export const contesto = (estado) => (ORDEN[estado] ?? 0) >= IDX_RESPONDIO;

// Fecha de hoy en Argentina como YYYY-MM-DD
export const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });

// Qué fechas hay que grabar al pasar a un estado nuevo (solo la primera vez)
export const fechasAlCambiar = (prospecto, estadoNuevo) => {
    const cambios = {};
    if (fueContactado(estadoNuevo) && !prospecto.fechaContactado) cambios.fechaContactado = hoy();
    if (contesto(estadoNuevo) && !prospecto.fechaRespuesta) cambios.fechaRespuesta = hoy();
    return cambios;
};

// Link de perfil comparable: minúsculas, sin https://, sin www., sin lo que va
// después de ? y sin / al final
export const normalizarLink = (link) =>
    String(link || '')
        .trim().toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .replace(/[?#].*$/, '')
        .replace(/\/+$/, '');

// Clave para detectar repetidos: el link de Instagram, si no el de Facebook,
// si no el de TikTok; sin ningún link, el nombre + la zona
export const claveProspecto = (p) => {
    const link = normalizarLink(p.instagram) || normalizarLink(p.facebook) || normalizarLink(p.tiktok);
    if (link) return 'link:' + link;
    return 'nombre:' + String(p.nombreEmprendimiento || '').trim().toLowerCase() + '|' + String(p.zona || '').trim().toLowerCase();
};

// "@usuario" a partir del link de Instagram
export const usuarioInstagram = (link) => {
    const n = normalizarLink(link);
    if (!n) return '';
    const partes = n.split('/');
    const usuario = partes[0].includes('instagram.com') ? partes[1] : partes[0];
    return usuario ? '@' + usuario.replace(/^@/, '') : '';
};

// Link de WhatsApp: "11 1234-5678", "011 15 1234-5678" o "+54 9 11..." → https://wa.me/5491112345678
export const linkWhatsapp = (telefono) => {
    let d = String(telefono || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.startsWith('549')) d = d.slice(3);
    else if (d.startsWith('54')) d = d.slice(2);
    if (d.startsWith('0')) d = d.slice(1);
    // Con el 15 quedan 12 números: se saca el 15 que va después de la característica (2 a 4 números)
    if (d.length === 12) {
        for (const largo of [2, 3, 4]) {
            if (d.slice(largo, largo + 2) === '15') { d = d.slice(0, largo) + d.slice(largo + 2); break; }
        }
    }
    return 'https://wa.me/549' + d;
};

// Lunes de la semana de una fecha YYYY-MM-DD (también como YYYY-MM-DD)
export const lunesDeLaSemana = (dia) => {
    const [y, m, d] = dia.split('-').map(Number);
    const fecha = new Date(Date.UTC(y, m - 1, d));
    const desdeLunes = (fecha.getUTCDay() + 6) % 7;
    fecha.setUTCDate(fecha.getUTCDate() - desdeLunes);
    return fecha.toISOString().slice(0, 10);
};

// Cuentas de un grupo de prospectos (todos, o los de una zona)
export const calcularEstadisticas = (lista) => {
    const cuenta = (key) => lista.filter(p => p.estado === key).length;
    const contactados = lista.filter(p => fueContactado(p.estado)).length;
    const contestaron = lista.filter(p => contesto(p.estado)).length;
    const registrados = cuenta('se_registro');
    const tasa = (n) => (contactados ? Math.round((n / contactados) * 100) : 0);
    return {
        total: lista.length,
        contactados,
        contestaron,
        sinRespuesta: cuenta('contactado'),
        registrados,
        noInteresados: cuenta('no_interesado'),
        tasaRespuesta: tasa(contestaron),
        tasaRegistro: tasa(registrados),
        pendientes: cuenta('pendiente') + cuenta('seguido'),
    };
};

// Contactados por semana (según fechaContactado), de la más nueva a la más vieja
export const contactadosPorSemana = (lista) => {
    const semanas = {};
    lista.forEach(p => {
        if (!p.fechaContactado) return;
        const lunes = lunesDeLaSemana(p.fechaContactado);
        semanas[lunes] = (semanas[lunes] || 0) + 1;
    });
    return Object.entries(semanas).sort((a, b) => b[0].localeCompare(a[0])).map(([lunes, cantidad]) => ({ lunes, cantidad }));
};
