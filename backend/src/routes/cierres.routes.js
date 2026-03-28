const router         = require('express').Router();
const verificarToken = require('../services/auth.middleware');
const M              = require('../controllers/cierres.controller');
const admin  = (req,res,next) => ['admin','superadmin','gerente'].includes(req.usuario?.rol)?next():res.status(403).json({ok:false,msg:'Solo admin'});
const cajero = (req,res,next) => ['admin','superadmin','gerente','cajero'].includes(req.usuario?.rol)?next():res.status(403).json({ok:false,msg:'Acceso denegado'});

router.get('/resumen-dia',  verificarToken, cajero, M.resumenDia);
router.get('/estado-dia',   verificarToken, cajero, M.estadoDia);
router.get('/apertura',     verificarToken, cajero, M.ultimaApertura);
router.post('/apertura',    verificarToken, cajero, M.registrarApertura);
router.get('/empleados',    verificarToken, cajero, M.listarEmpleados);
router.get('/pendientes',   verificarToken, cajero, M.cierresPendientes);
router.get('/',             verificarToken, cajero, M.listarCierres);
router.get('/:id',          verificarToken, cajero, M.obtenerCierre);
router.post('/',            verificarToken, admin,  M.crearCierre);
module.exports = router;