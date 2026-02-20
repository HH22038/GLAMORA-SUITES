// src/routes/configuracion.routes.js
const router = require('express').Router();
const verificarToken = require('../services/auth.middleware');
const { obtenerConfiguracion, crearConfiguracion, actualizarConfiguracion } = require('../controllers/configuracion.controller');

// Obtener (publico para admin/propietario - protegido)
router.get('/', verificarToken, obtenerConfiguracion);

// Crear (solo admin)
router.post('/', verificarToken, crearConfiguracion);

// Actualizar (solo admin)
router.put('/:id', verificarToken, actualizarConfiguracion);

module.exports = router;
