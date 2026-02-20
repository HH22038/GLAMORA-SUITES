// src/routes/clientes.routes.js
const router = require('express').Router();
const verificarToken = require('../services/auth.middleware');
const { crearCliente, obtenerClientes, obtenerCliente } = require('../controllers/clientes.controller');

// Crear cliente (protegido)
router.post('/', verificarToken, crearCliente);

// Listar clientes
router.get('/', verificarToken, obtenerClientes);

// Obtener cliente por id
router.get('/:id', verificarToken, obtenerCliente);

module.exports = router;
