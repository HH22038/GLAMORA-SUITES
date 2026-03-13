const router = require('express').Router();
const verificarToken  = require('../services/auth.middleware');
// Inline role check (igual que en citas.routes.js)
const checkRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.usuario?.rol)) {
    return res.status(403).json({ ok: false, msg: 'Acceso denegado' });
  }
  next();
};

const {
  obtenerSelectData, obtenerCitasDia, obtenerCitaPOS,
  crearVenta, listarVentas, obtenerVenta, obtenerStats,
  anularVenta, categoriasDia, listarAnulaciones,
} = require('../controllers/ventas.controller');

// Estáticas ANTES de /:id
router.get('/select-data',    verificarToken, obtenerSelectData);
router.get('/citas-dia',      verificarToken, obtenerCitasDia);
router.get('/stats',          verificarToken, obtenerStats);
router.get('/cita/:id',       verificarToken, obtenerCitaPOS);
router.get('/categorias-dia',  verificarToken, categoriasDia);
router.get('/anulaciones',     verificarToken, listarAnulaciones);

// CRUD
router.post('/',   verificarToken, crearVenta);
router.get('/',    verificarToken, listarVentas);
router.get('/:id', verificarToken, obtenerVenta);

// Anulación — solo admin/gerente
router.post('/:id/anular', verificarToken, checkRole('admin','gerente','superadmin'), anularVenta);

module.exports = router;