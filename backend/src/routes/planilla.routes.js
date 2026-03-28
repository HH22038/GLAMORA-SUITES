// backend/src/routes/planilla.routes.js
const router         = require('express').Router();
const verificarToken = require('../services/auth.middleware');
const M              = require('../controllers/planilla.controller');

const soloAdmin     = (req,res,next) => ['admin','superadmin'].includes(req.usuario?.rol)?next():res.status(403).json({ok:false,msg:'Solo administradores'});
const adminOGerente = (req,res,next) => ['admin','superadmin','gerente'].includes(req.usuario?.rol)?next():res.status(403).json({ok:false,msg:'Acceso denegado'});

router.get('/',                  verificarToken, adminOGerente, M.listarPlanillas);
router.get('/empleados',         verificarToken, adminOGerente, M.empleadosPlanilla);
router.get('/comisiones',        verificarToken, adminOGerente, M.comisionesEmpleado);
router.post('/previsualizar',    verificarToken, adminOGerente, M.previsualizar);
router.post('/enviar-boleta',    verificarToken, soloAdmin,     M.enviarBoleta);
router.post('/',                 verificarToken, soloAdmin,     M.crearPlanilla);
router.get('/constancia/:empleado_id', verificarToken, M.constanciaLaboral);
router.get('/:id',               verificarToken, adminOGerente, M.obtenerPlanilla);
router.delete('/:id',           verificarToken, soloAdmin,     M.eliminarPlanilla);
router.patch('/:id/estado',      verificarToken, soloAdmin,     M.actualizarEstado);
router.post('/:id/enviar-todas', verificarToken, soloAdmin,     M.enviarTodasBoletas);

module.exports = router;