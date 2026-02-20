// src/routes/servicios.routes.js
const router = require('express').Router();
const verificarToken = require('../services/auth.middleware');
const {
  obtenerServicios,
  obtenerServicio,
  crearServicio,
  actualizarServicio,
  eliminarServicio
} = require('../controllers/servicios.controller');

// helper roles
const checkRole = (...allowedRoles) => (req, res, next) => {
  const usuario = req.usuario;
  if (!usuario) return res.status(401).json({ ok: false, msg: 'No autenticado' });
  if (!allowedRoles.includes(usuario.rol)) return res.status(403).json({ ok: false, msg: 'Acceso denegado' });
  next();
};

// Rutas
router.get('/', verificarToken, obtenerServicios);               // listar (opcional ?categoria_id=)
router.get('/:id', verificarToken, obtenerServicio);            // obtener 1 servicio

// Solo admin/superadmin pueden crear/editar/eliminar
router.post('/', verificarToken, checkRole('admin','superadmin'), crearServicio);
router.put('/:id', verificarToken, checkRole('admin','superadmin'), actualizarServicio);
router.delete('/:id', verificarToken, checkRole('admin','superadmin'), eliminarServicio);

module.exports = router;
