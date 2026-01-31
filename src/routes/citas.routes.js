// src/routes/citas.routes.js
const router = require('express').Router();
const verificarToken = require('../services/auth.middleware');

const checkRole = (...allowedRoles) => (req,res,next) => {
  const usuario = req.usuario;
  if (!usuario) return res.status(401).json({ ok:false, msg:'No autenticado' });
  if (!allowedRoles.includes(usuario.rol)) return res.status(403).json({ ok:false, msg:'Acceso denegado' });
  next();
};

const {
  crearCita,
  obtenerCitas,
  obtenerCita,
  actualizarCita,
  cancelarCita
} = require('../controllers/citas.controller');

router.get('/', verificarToken, obtenerCitas);
router.get('/:id', verificarToken, obtenerCita);

router.post('/', verificarToken, checkRole('admin','empleado','superadmin'), crearCita);
router.put('/:id', verificarToken, checkRole('admin','empleado','superadmin'), actualizarCita);
router.delete('/:id', verificarToken, checkRole('admin','superadmin'), cancelarCita);

module.exports = router;
