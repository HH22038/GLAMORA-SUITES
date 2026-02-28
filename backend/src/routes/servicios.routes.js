// src/routes/servicios.routes.js
const router = require('express').Router();
const verificarToken = require('../services/auth.middleware');

const checkRole = (...roles) => (req, res, next) => {
  if (!req.usuario) return res.status(401).json({ ok:false, msg:'No autenticado' });
  if (!roles.includes(req.usuario.rol)) return res.status(403).json({ ok:false, msg:'Acceso denegado' });
  next();
};

const {
  obtenerCategorias, crearCategoria, actualizarCategoria, eliminarCategoria,
  obtenerServicios, obtenerServicio, crearServicio, actualizarServicio, toggleEstado, eliminarServicio,
} = require('../controllers/servicios.controller');

// ── Categorías ────────────────────────────────────────────
router.get('/categorias',         verificarToken, obtenerCategorias);
router.post('/categorias',        verificarToken, checkRole('admin','superadmin'), crearCategoria);
router.put('/categorias/:id',     verificarToken, checkRole('admin','superadmin'), actualizarCategoria);
router.delete('/categorias/:id',  verificarToken, checkRole('admin','superadmin'), eliminarCategoria);

// ── Servicios ─────────────────────────────────────────────
router.get('/',           verificarToken, obtenerServicios);
router.get('/:id',        verificarToken, obtenerServicio);
router.post('/',          verificarToken, checkRole('admin','superadmin'), crearServicio);
router.put('/:id',        verificarToken, checkRole('admin','superadmin'), actualizarServicio);
router.patch('/:id/toggle', verificarToken, checkRole('admin','superadmin'), toggleEstado);
router.delete('/:id',     verificarToken, checkRole('admin','superadmin'), eliminarServicio);

module.exports = router;