// src/routes/ventas.routes.js
const router = require('express').Router();
const verificarToken = require('../services/auth.middleware');
const { crearVenta, listarVentas, obtenerVenta } = require('../controllers/ventas.controller');

// endpoints
router.post('/', verificarToken, crearVenta);       // crear venta (token requerido)
router.get('/', verificarToken, listarVentas);      // listar ventas (filtros)
router.get('/:id', verificarToken, obtenerVenta);  // detalle venta

module.exports = router;
