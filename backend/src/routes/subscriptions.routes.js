// src/routes/subscriptions.routes.js
const express = require('express');
const router = express.Router();

const subsCtrl = require('../controllers/subscriptions.controller');
const verificarToken = require('../services/auth.middleware');

// Crear suscripción
router.post('/', verificarToken, subsCtrl.crearSuscripcion);

// 🔥 RENOVAR SUSCRIPCIÓN
router.post('/renew', verificarToken, subsCtrl.renovarSuscripcion);

// Obtener estado
router.get('/status', verificarToken, subsCtrl.obtenerEstadoSuscripcion);

// Listar suscripciones del usuario
router.get('/mis-suscripciones', verificarToken, subsCtrl.listarSuscripciones);

// Webhook público (NO protegido)
router.post('/webhook', express.json(), subsCtrl.webhookPago);

// Redirección después del pago
router.get('/redirect-success', (req, res) => {
  res.redirect('http://localhost:3001/pre-dashboard/contratar/exito');
});

module.exports = router;
