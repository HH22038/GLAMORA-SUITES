// src/routes/subscriptions.routes.js
const express = require('express');
const router = express.Router();

const subsCtrl = require('../controllers/subscriptions.controller');
const verificarToken = require('../services/auth.middleware');

// Crear suscripción
router.post('/', verificarToken, subsCtrl.crearSuscripcion);

// Renovar suscripción
router.post('/renew', verificarToken, subsCtrl.renovarSuscripcion);

// ✅ /me — alias de /status (el frontend llama a este)
router.get('/me', verificarToken, subsCtrl.obtenerEstadoSuscripcion);

// /status — igual que /me
router.get('/status', verificarToken, subsCtrl.obtenerEstadoSuscripcion);

// Listar suscripciones del usuario
router.get('/mis-suscripciones', verificarToken, subsCtrl.listarSuscripciones);

// Webhook público (NO requiere token)
router.post('/webhook', express.json(), subsCtrl.webhookPago);

// ✅ Redirección post-pago Wompi → manda al /redirect del frontend
router.get('/redirect-success', subsCtrl.redirectSuccess);

module.exports = router;