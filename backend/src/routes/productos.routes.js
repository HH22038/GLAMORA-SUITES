// src/routes/productos.routes.js
const express = require('express');
const router = express.Router();
const verificarToken = require('../services/auth.middleware');
const { obtenerProductos, crearProducto } = require('../controllers/productos.controller');

router.get('/', verificarToken, obtenerProductos);
router.post('/', verificarToken, crearProducto);

module.exports = router;
