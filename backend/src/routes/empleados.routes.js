// backend/src/routes/empleados.routes.js
const router = require('express').Router();
const verificarToken = require('../services/auth.middleware');

const checkRole = (...roles) => (req, res, next) => {
  if (!req.usuario) return res.status(401).json({ ok:false, msg:'No autenticado' });
  if (!roles.includes(req.usuario.rol)) return res.status(403).json({ ok:false, msg:'Acceso denegado' });
  next();
};

const {
  obtenerStats, obtenerCategorias, crearCategoria, eliminarCategoria,
  obtenerEmpleados, obtenerEmpleado, crearEmpleado, actualizarEmpleado,
  toggleEstado, eliminarEmpleado,
} = require('../controllers/empleados.controller');

// ── Rutas estáticas ANTES de /:id ─────────────────────
router.get('/stats',              verificarToken, obtenerStats);
router.get('/categorias',         verificarToken, obtenerCategorias);
router.post('/categorias',        verificarToken, checkRole('admin','superadmin'), crearCategoria);
router.delete('/categorias/:id',  verificarToken, checkRole('admin','superadmin'), eliminarCategoria);

// ── CRUD empleados ────────────────────────────────────
router.get('/',    verificarToken, obtenerEmpleados);
router.post('/',   verificarToken, checkRole('admin','superadmin'), crearEmpleado);
router.get('/:id', verificarToken, obtenerEmpleado);
router.put('/:id', verificarToken, checkRole('admin','superadmin'), actualizarEmpleado);
router.patch('/:id/toggle', verificarToken, checkRole('admin','superadmin'), toggleEstado);
router.delete('/:id', verificarToken, checkRole('admin','superadmin'), eliminarEmpleado);

module.exports = router;