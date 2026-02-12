// src/routes/subscriptions.routes.js
const express = require('express');
const router = express.Router();
const subsCtrl = require('../controllers/subscriptions.controller');
const verificarToken = require('../services/auth.middleware');

// Crear suscripción (usuario autenticado)
router.post('/', verificarToken, subsCtrl.crearSuscripcion);

// Obtener estado de suscripción del usuario
router.get('/status', verificarToken, subsCtrl.obtenerEstadoSuscripcion);

// Listar todas las suscripciones del usuario
router.get('/mis-suscripciones', verificarToken, subsCtrl.listarSuscripciones);

// Webhook público que recibe Wompi (NO protegido)
router.post('/webhook', express.json(), subsCtrl.webhookPago);

// Ruta para redirigir después del pago exitoso
router.get('/redirect-success', (req, res) => {
  res.redirect('http://localhost:3001/pre-dashboard/contratar/exito');
});

module.exports = router;