// backend/src/routes/solicitudes.routes.js
const router = require('express').Router();
const verificarToken = require('../services/auth.middleware');
const {
  crearSolicitud, listarSolicitudes, aceptarSolicitud,
  rechazarSolicitud, contarPendientes,
  listarNotificaciones, marcarLeida, marcarTodasLeidas,
} = require('../controllers/solicitudes.controller');

// ── SOLICITUDES ────────────────────────────────────────────
// POST público — cliente externo crea solicitud (sin token)
router.post('/solicitudes',              crearSolicitud);

// Rutas protegidas — salón gestiona sus solicitudes
router.get('/solicitudes',               verificarToken, listarSolicitudes);
router.get('/solicitudes/pendientes',    verificarToken, contarPendientes);
router.post('/solicitudes/:id/aceptar', verificarToken, aceptarSolicitud);
router.post('/solicitudes/:id/rechazar',verificarToken, rechazarSolicitud);

// ── NOTIFICACIONES ─────────────────────────────────────────
router.get('/notificaciones',            verificarToken, listarNotificaciones);
router.patch('/notificaciones/leer-todas',verificarToken, marcarTodasLeidas);
router.patch('/notificaciones/:id/leer', verificarToken, marcarLeida);

module.exports = router;