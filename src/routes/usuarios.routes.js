const express = require('express');
const router = express.Router();

const verificarToken = require('../services/auth.middleware');
const { soloSuperAdmin } = require('../services/roles.middleware');
const { getUsuarios } = require('../controllers/usuarios.controller');

// Ruta protegida SOLO para SuperAdmin
router.get('/', verificarToken, soloSuperAdmin, getUsuarios);

module.exports = router;
