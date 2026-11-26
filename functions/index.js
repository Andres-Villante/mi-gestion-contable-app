/**
 * Cloud Functions para SGC Pastelería
 *
 * Funciones:
 * - sendWelcomeEmail: Envía email de bienvenida cuando se crea un nuevo usuario
 * - scheduledFirestoreBackup: Backup automático diario de Firestore
 * - setOffline: Marca al usuario offline al cerrar la pestaña (en setOffline.js)
 */

const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { HttpsError } = require('firebase-functions/v2/https');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const admin = require('firebase-admin');
// nodemailer y googleapis son dependencias pesadas que solo usan el email de
// bienvenida y los backups — se requieren de forma perezosa (dentro de cada
// función que los necesita) para no inflar el cold start de TODAS las
// funciones de este archivo.
// Importar función para presencia online
exports.setOffline = require('./setOffline').setOffline;

// Inicializar Firebase Admin
admin.initializeApp();

/**
 * Configuración del transporter de Nodemailer
 * 
 * IMPORTANTE: Configura el archivo .env en /functions/.env con:
 * EMAIL_USER=tu-email@gmail.com
 * EMAIL_PASSWORD=tu-app-password
 * 
 * Para Gmail, necesitas crear una "App Password":
 * 1. Ve a tu cuenta de Google
 * 2. Seguridad > Verificación en 2 pasos (debe estar activada)
 * 3. Busca "Contraseñas de aplicaciones"
 * 4. Genera una nueva para "Correo" en "Otro"
 */
function getEmailTransporter() {
  const nodemailer = require('nodemailer');
  const emailUser = process.env.EMAIL_USER;
  const emailPassword = process.env.EMAIL_PASSWORD;

  if (!emailUser || !emailPassword) {
    console.error('❌ EMAIL_USER o EMAIL_PASSWORD no están configurados');
    throw new Error('Credenciales de email no configuradas');
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: emailUser,
      pass: emailPassword
    }
  });
}

/**
 * Función: Enviar Email de Bienvenida
 * 
 * Se dispara automáticamente cuando se crea un nuevo documento en /users/{userId}
 * 
 * Trigger: onCreate de Firestore
 */
exports.sendWelcomeEmail = onDocumentCreated('users/{userId}', async (event) => {
    try {
      const snap = event.data;
      const userData = snap.data();
      const userId = event.params.userId;

      // Validar que el usuario tenga email y sea un cliente (no admin)
      if (!userData.email || userData.role === 'admin') {
        return null;
      }


      // Buscar el negocio asociado al usuario
      const userBusinessSnapshot = await admin.firestore()
        .collection('user_businesses')
        .where('userId', '==', userId)
        .limit(1)
        .get();

      let businessName = 'tu negocio';
      let businessData = null;

      if (!userBusinessSnapshot.empty) {
        const businessId = userBusinessSnapshot.docs[0].data().businessId;
        const businessDoc = await admin.firestore()
          .collection('businesses')
          .doc(businessId)
          .get();

        if (businessDoc.exists) {
          businessData = businessDoc.data();
          businessName = businessData.name;
        }
      }

      // Configurar el transporter
      const transporter = getEmailTransporter();

      // Obtener datos del negocio para personalizar
      const logoUrl = businessData?.logoUrl || 'https://via.placeholder.com/150x150?text=Logo';
      const businessType = businessData?.type || 'negocio';

      // Si vino de un código de invitación ya eligió su propia contraseña al
      // registrarse, así que no tiene sentido pedirle que la contacte para
      // recibirla — en cambio le pedimos que se presente por WhatsApp (así
      // queda su contacto guardado). Si la cuenta la creó el admin a mano,
      // sí necesita contactarnos para que le pasemos la contraseña.
      const isInviteSignup = businessData?.createdBy === 'invite';
      const whatsappLabel = isInviteSignup
        ? 'Contanos que ya arrancaste, escribinos por WhatsApp:'
        : 'Contactanos por WhatsApp para recibir tu contraseña:';
      const whatsappMessage = isInviteSignup
        ? `Hola! Soy ${userData.name || 'nuevo'} y estoy probando el sistema para ${businessName}.`
        : `Hola! Acabo de crear mi cuenta para ${businessName} y necesito mi contraseña. Mi email es: ${userData.email}`;
      const whatsappUrl = `https://wa.me/5491161237788?text=${encodeURIComponent(whatsappMessage)}`;

      // Emojis según tipo de negocio
      const businessEmojis = {
        'pasteleria': '🎂',
        'panaderia': '🥖',
        'reposteria': '🧁',
        'cafeteria': '☕',
        'restaurante': '🍽️',
        'tienda': '🏪',
        'otro': '🏢'
      };
      const emoji = businessEmojis[businessType] || '🏢';

      // Contenido del email
      const mailOptions = {
        from: `"Sistema de Gestión Contable" <${process.env.EMAIL_USER}>`,
        replyTo: 'noreply@migestioncontable.com',
        to: userData.email,
        subject: `¡Bienvenido a ${businessName}!`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
              body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                line-height: 1.6;
                color: #333;
                margin: 0;
                padding: 0;
                background-color: #f4f4f4;
              }
              .container {
                max-width: 600px;
                margin: 20px auto;
                background-color: #ffffff;
                border-radius: 12px;
                overflow: hidden;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
              }
              .header {
                background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
                color: white;
                padding: 40px 20px;
                text-align: center;
              }
              .logo {
                width: 150px;
                height: auto;
                margin: 0 auto 20px;
                background-color: white;
                padding: 15px;
                border-radius: 12px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
              }
              .logo img {
                width: 100%;
                height: auto;
                object-fit: contain;
              }
              .header h1 {
                margin: 0;
                font-size: 28px;
                font-weight: 700;
              }
              .content {
                padding: 40px 30px;
              }
              .content h2 {
                color: #2563eb;
                font-size: 22px;
                margin-top: 0;
              }
              .content p {
                margin: 15px 0;
                color: #555;
              }
              .trial-box {
                background-color: #eff6ff;
                border-left: 4px solid #2563eb;
                padding: 20px;
                margin: 25px 0;
                border-radius: 4px;
              }
              .trial-box strong {
                color: #2563eb;
                font-size: 18px;
              }
              .button {
                display: inline-block;
                background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
                color: white;
                padding: 14px 32px;
                text-decoration: none;
                border-radius: 8px;
                font-weight: 600;
                margin: 20px 0;
                text-align: center;
              }
              .button-whatsapp {
                display: inline-block;
                background: #25D366;
                color: white;
                padding: 14px 32px;
                text-decoration: none;
                border-radius: 8px;
                font-weight: 600;
                margin: 10px 0;
                text-align: center;
              }
              .button-whatsapp:hover {
                background: #20ba5a;
              }
              .features {
                margin: 30px 0;
              }
              .feature-item {
                padding: 12px 0;
                border-bottom: 1px solid #e9ecef;
              }
              .feature-item:last-child {
                border-bottom: none;
              }
              .feature-item strong {
                color: #2563eb;
              }
              .footer {
                background-color: #f8f9fa;
                padding: 25px;
                text-align: center;
                font-size: 14px;
                color: #6c757d;
              }
              .emoji {
                font-size: 24px;
                margin-right: 8px;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <div class="logo">
                  <img src="https://firebasestorage.googleapis.com/v0/b/sgc-negocio.firebasestorage.app/o/logo-completo.png?alt=media&token=97fda63f-d837-4af3-b900-4defec3ff88b" alt="Mi Gestión Contable" />
                </div>
                <h1>¡Bienvenido a Mi Gestión Contable!</h1>
                <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Tu sistema para gestionar <strong>${businessName}</strong></p>
              </div>
              
              <div class="content">
                <h2>¡Hola ${userData.name || 'emprendedor'}!</h2>
                
                <p>¡Estamos muy emocionados de tenerte con nosotros! Tu cuenta para gestionar <strong>${businessName}</strong> está lista.</p>
                
                <div class="trial-box">
                  <strong>¡Tenés 30 días de prueba gratis!</strong>
                  <p style="margin: 10px 0 0 0; color: #555;">
                    Explora todas las funcionalidades sin compromiso. Después, solo $10,000 ARS/mes.
                  </p>
                </div>

                <p style="text-align: center; margin-top: 30px;">
                  <strong style="color: #333;">${whatsappLabel}</strong>
                </p>

                <p style="text-align: center;">
                  <a href="${whatsappUrl}" class="button-whatsapp">
                    Contactar por WhatsApp
                  </a>
                </p>

                <div class="features">
                  <h3 style="color: #333; margin-bottom: 15px;">Lo que podés hacer con tu Sistema de Gestión:</h3>

                  <div class="feature-item">
                    <strong>Gestión de Ventas:</strong> Registrá y controlá todas tus ventas en tiempo real
                  </div>

                  <div class="feature-item">
                    <strong>Catálogo de Productos:</strong> Administrá tus productos y precios fácilmente
                  </div>

                  <div class="feature-item">
                    <strong>Control de Insumos:</strong> Mantené tu inventario organizado
                  </div>

                  <div class="feature-item">
                    <strong>Cotizaciones y Cobros:</strong> Gestioná cotizaciones y cobros de manera eficiente
                  </div>

                  <div class="feature-item">
                    <strong>Reportes y Análisis:</strong> Visualizá el rendimiento de tu negocio
                  </div>
                </div>

                <p style="margin-top: 30px;">
                  Si tenés alguna pregunta o necesitás ayuda, no dudes en contactarnos. ¡Estamos para ayudarte a crecer!
                </p>

                <p style="color: #667eea; font-weight: 600;">
                  ¡Éxitos en tu emprendimiento!
                </p>
              </div>

              <div class="footer">
                <p style="margin: 5px 0;">
                  <strong>Mi Gestión Contable</strong>
                </p>
                <p style="margin: 5px 0; color: #999; font-size: 13px;">
                  Sistema para gestionar ${businessName}
                </p>
                <p style="margin: 5px 0; font-size: 12px; color: #999;">
                  Este email fue enviado automáticamente desde una dirección de solo envío.
                </p>
                <p style="margin: 5px 0; font-size: 12px; color: #25D366; font-weight: 600;">
                  Para cualquier consulta, contactanos por WhatsApp
                </p>
              </div>
            </div>
          </body>
          </html>
        `,
        // Versión en texto plano como fallback
  text: `
¡Bienvenido a Mi Gestión Contable!

Tu sistema para gestionar ${businessName}

Hola ${userData.name || 'emprendedor'},

¡Estamos muy emocionados de tenerte con nosotros! Tu cuenta está lista.

¡Tenés 30 días de prueba gratis!
Explorá todas las funcionalidades sin compromiso. Después, solo $10,000 ARS/mes.

${whatsappLabel}
${whatsappUrl}

Lo que podés hacer con tu Sistema de Gestión:
- Gestión de Ventas: Registrá y controlá todas tus ventas en tiempo real
- Catálogo de Productos: Administrá tus productos y precios fácilmente
- Control de Insumos: Mantené tu inventario organizado
- Cotizaciones y Cobros: Gestioná cotizaciones y cobros de manera eficiente
- Reportes y Análisis: Visualizá el rendimiento de tu negocio

Si tenés alguna pregunta o necesitás ayuda, no dudes en contactarnos. ¡Estamos para ayudarte a crecer!

¡Éxitos en tu emprendimiento!

---
Mi Gestión Contable - Sistema para gestionar ${businessName}
Este email fue enviado automáticamente. Por favor no respondas a este mensaje.
  `
      };

      // Enviar el email
      await transporter.sendMail(mailOptions);


      // Opcional: Actualizar el documento del usuario para registrar que se envió el email
      await snap.ref.update({
        welcomeEmailSent: true,
        welcomeEmailSentAt: admin.firestore.FieldValue.serverTimestamp()
      });

      return { success: true, email: userData.email };

    } catch (error) {
      console.error('❌ Error al enviar email de bienvenida:', error);

      // No lanzar el error para que no afecte la creación del usuario
      // Solo registrar el error
      return { success: false, error: error.message };
    }
  });

/**
 * Función que se ejecuta automáticamente todos los días a las 3 AM (hora Argentina)
 * Hace un backup completo de Firestore
 */
exports.scheduledFirestoreBackup = onSchedule({
  schedule: '0 3 * * *', // Cron: todos los días a las 3 AM
  timeZone: 'America/Argentina/Buenos_Aires',
  region: 'southamerica-east1',
  timeoutSeconds: 540,
  memory: '1GiB',
}, async (event) => {
    const { google } = require('googleapis');
    const firestore = google.firestore('v1');
    const projectId = process.env.GCP_PROJECT || process.env.GCLOUD_PROJECT;
    const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    // ✅ Usar bucket regional
    const bucketName = `sgc-negocio-sa`;


    try {
      // Obtener credenciales
      const client = await google.auth.getClient({
        scopes: [
          'https://www.googleapis.com/auth/datastore',
          'https://www.googleapis.com/auth/cloud-platform'
        ]
      });

      // Configurar ruta de salida
      const databaseName = `projects/${projectId}/databases/(default)`;
      const outputUriPrefix = `gs://${bucketName}/firestore-backups/${timestamp}`;

      // Ejecutar export
      const response = await firestore.projects.databases.exportDocuments({
        auth: client,
        name: databaseName,
        requestBody: {
          outputUriPrefix: outputUriPrefix,
          // collectionIds: [] significa TODAS las colecciones
          collectionIds: []
        }
      });


      // Opcional: Limpiar backups antiguos (mantener solo últimos 30 días)
      await cleanOldBackups(bucketName);

      return {
        success: true,
        timestamp: timestamp,
        location: outputUriPrefix,
        operation: response.data.name
      };

    } catch (error) {
      console.error('❌ Error en backup automático:', error);
      throw new HttpsError(
        'internal',
        'Error ejecutando backup de Firestore',
        error.message
      );
    }
  });


/**
 * Función para limpiar backups antiguos (mantener solo últimos 30 días)
 */
async function cleanOldBackups(bucketName) {
  try {
    // ✅ Usar bucket regional
    const bucket = admin.storage().bucket('sgc-negocio-sa');
    const [files] = await bucket.getFiles({
      prefix: 'firestore-backups/'
    });

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    let deletedCount = 0;

    for (const file of files) {
      const [metadata] = await file.getMetadata();
      const createdDate = new Date(metadata.timeCreated);

      if (createdDate < thirtyDaysAgo) {
        await file.delete();
        deletedCount++;
      }
    }

    // Optionally log cleanup summary if needed

  } catch (error) {
    console.error('⚠️  Error limpiando backups antiguos:', error);
    // No lanzar error, solo loguear
  }
}
