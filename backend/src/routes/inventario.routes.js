// backend/src/routes/inventario.routes.js
const router         = require('express').Router();
const verificarToken = require('../services/auth.middleware');
const M              = require('../controllers/inventario.controller');

const soloAdmin     = (req,res,next) => ['admin','superadmin'].includes(req.usuario?.rol)?next():res.status(403).json({ok:false,msg:'Solo administradores'});
const adminOGerente = (req,res,next) => ['admin','superadmin','gerente'].includes(req.usuario?.rol)?next():res.status(403).json({ok:false,msg:'Acceso denegado'});

// Stats generales
router.get('/stats',                        verificarToken, M.stats);

// Insumos
router.get('/insumos',                      verificarToken, M.listarInsumos);
router.post('/insumos',                     verificarToken, adminOGerente, M.crearInsumo);
router.put('/insumos/:id',                  verificarToken, adminOGerente, M.actualizarInsumo);
router.post('/insumos/:id/stock',           verificarToken, adminOGerente, M.ajustarStock);
router.get('/insumos/:id/movimientos',      verificarToken, M.movimientosInsumo);

// Vinculación insumos-servicios
router.get('/servicios-insumos',            verificarToken, M.serviciosConInsumos);
router.post('/vincular',                    verificarToken, soloAdmin, M.vincularInsumo);
router.delete('/vincular/:id',              verificarToken, soloAdmin, M.desvincularInsumo);

// Herramientas
router.get('/herramientas',                 verificarToken, M.listarHerramientas);
router.post('/herramientas',                verificarToken, adminOGerente, M.crearHerramienta);
router.put('/herramientas/:id',             verificarToken, adminOGerente, M.actualizarHerramienta);

module.exports = router;