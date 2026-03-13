// backend/src/routes/clientes.routes.js
const router  = require('express').Router();
const verificarToken = require('../services/auth.middleware');

const checkRole = (...roles) => (req, res, next) => {
  if (!req.usuario) return res.status(401).json({ ok:false, msg:'No autenticado' });
  if (!roles.includes(req.usuario.rol))
    return res.status(403).json({ ok:false, msg:'Acceso denegado' });
  next();
};

const {
  crearCliente, obtenerClientes, obtenerCliente,
  actualizarCliente, toggleEstado, eliminarCliente,
  activarMembresia, desactivarMembresia, asignarAlianza,
  obtenerAlianzas, crearAlianza, actualizarAlianza, eliminarAlianza,
} = require('../controllers/clientes.controller');

// ── Alianzas — van ANTES de /:id para que no colisionen ──
router.get('/alianzas',        verificarToken, obtenerAlianzas);
router.post('/alianzas',       verificarToken, checkRole('admin','superadmin'), crearAlianza);
router.put('/alianzas/:id',    verificarToken, checkRole('admin','superadmin'), actualizarAlianza);
router.delete('/alianzas/:id', verificarToken, checkRole('admin','superadmin'), eliminarAlianza);

// ── Clientes ──────────────────────────────────────────────
router.get('/',    verificarToken, obtenerClientes);
router.post('/',   verificarToken, crearCliente);
router.get('/:id', verificarToken, obtenerCliente);
router.put('/:id', verificarToken, actualizarCliente);
router.delete('/:id', verificarToken, checkRole('admin','superadmin'), eliminarCliente);

// ── Acciones fidelización ─────────────────────────────────
router.patch('/:id/toggle',               verificarToken, toggleEstado);
router.patch('/:id/membresia',            verificarToken, checkRole('admin','superadmin'), activarMembresia);
router.patch('/:id/membresia/desactivar', verificarToken, checkRole('admin','superadmin'), desactivarMembresia);
router.patch('/:id/alianza',              verificarToken, checkRole('admin','superadmin'), asignarAlianza);

module.exports = router;