const router = require('express').Router();
const verificarToken = require('../services/auth.middleware');

// helper roles inline (si ya tienes un helper, usa ese)
const checkRole = (...allowedRoles) => (req, res, next) => {
  const usuario = req.usuario;
  if (!usuario) return res.status(401).json({ ok: false, msg: 'No autenticado' });
  if (!allowedRoles.includes(usuario.rol)) return res.status(403).json({ ok: false, msg: 'Acceso denegado' });
  next();
};

const {
  obtenerEmpleados,
  obtenerEmpleado,
  crearEmpleado,
  actualizarEmpleado,
  eliminarEmpleado
} = require('../controllers/empleados.controller');

// Rutas (GET público para admin/authenticated; creación/edición solo admin/superadmin)
router.get('/', verificarToken, obtenerEmpleados);
router.get('/:id', verificarToken, obtenerEmpleado);

router.post('/', verificarToken, checkRole('admin','superadmin'), crearEmpleado);
router.put('/:id', verificarToken, checkRole('admin','superadmin'), actualizarEmpleado);
router.delete('/:id', verificarToken, checkRole('admin','superadmin'), eliminarEmpleado);

module.exports = router;
