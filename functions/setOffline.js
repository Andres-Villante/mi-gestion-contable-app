// Cloud Function para marcar usuario como offline
const { onRequest } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');

exports.setOffline = onRequest(async (req, res) => {
  const uid = req.query.uid;
  if (!uid) {
    return res.status(400).send('Missing uid');
  }
  try {
    await admin.firestore().collection('users').doc(uid).update({ isOnline: false });
    return res.status(200).send('User set offline');
  } catch (err) {
    console.error('Error setting offline:', err);
    return res.status(500).send('Error');
  }
});
