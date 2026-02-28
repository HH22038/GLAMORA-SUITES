// src/routes/citas.routes.js
const router = require('express').Router();
const verificarToken = require('../services/auth.middleware');

const checkRole = (...allowedRoles) => (req, res, next) => {
  const usuario = req.usuario;
  if (!usuario) return res.status(401).json({ ok: false, msg: 'No autenticado' });
  if (!allowedRoles.includes(usuario.rol)) return res.status(403).json({ ok: false, msg: 'Acceso denegado' });
  next();
};

const {
  crearCita,
  obtenerCitas,
  obtenerCita,
  actualizarCita,
  cancelarCita,
  // ── Nuevos controllers ──
  obtenerCitasDia,
  cambiarEstado,
  obtenerSelectData,
} = require('../controllers/citas.controller');

// ── IMPORTANTE: rutas estáticas ANTES de /:id ──────────────
// Si van después, Express interpreta 'select-data' y 'dia' como un :id

// Datos para llenar los selects del formulario
// GET /api/citas/select-data?sucursal_id=1
router.get('/select-data', verificarToken, obtenerSelectData);

// Citas de un día específico
// GET /api/citas/dia?fecha=2026-02-26&sucursal_id=1
router.get('/dia', verificarToken, obtenerCitasDia);

// ── CRUD base (ya existían) ─────────────────────────────────
// GET /api/citas?mes=2&anio=2026&sucursal_id=1
router.get('/',     verificarToken, obtenerCitas);
router.get('/:id',  verificarToken, obtenerCita);

router.post('/',    verificarToken, checkRole('admin', 'empleado', 'superadmin'), crearCita);
router.put('/:id',  verificarToken, checkRole('admin', 'empleado', 'superadmin'), actualizarCita);
router.delete('/:id', verificarToken, checkRole('admin', 'superadmin'), cancelarCita);

// ── Cambiar solo estado/pago sin editar todo el registro ────
// PATCH /api/citas/:id/estado
router.patch('/:id/estado', verificarToken, checkRole('admin', 'empleado', 'superadmin'), cambiarEstado);

module.exports = router;