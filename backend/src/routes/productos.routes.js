// backend/src/routes/productos.routes.js
const router         = require('express').Router();
const verificarToken = require('../services/auth.middleware');
const M              = require('../controllers/productos.controller');

const soloAdmin     = (req,res,next) => ['admin','superadmin'].includes(req.usuario?.rol) ? next() : res.status(403).json({ ok:false, msg:'Solo administradores' });
const adminOGerente = (req,res,next) => ['admin','superadmin','gerente'].includes(req.usuario?.rol) ? next() : res.status(403).json({ ok:false, msg:'Acceso denegado' });

router.get('/categorias',       verificarToken, M.listarCategorias);
router.post('/categorias',      verificarToken, soloAdmin, M.crearCategoria);
router.put('/categorias/:id',   verificarToken, soloAdmin, M.editarCategoria);
router.patch('/categorias/:id', verificarToken, soloAdmin, M.toggleCategoria);
router.get('/stats',            verificarToken, M.stats);
router.get('/alertas',          verificarToken, M.alertas);
router.get('/movimientos',      verificarToken, M.movimientos);
router.get('/',                 verificarToken, M.listarProductos);
router.get('/:id',              verificarToken, M.obtenerProducto);
router.post('/',                verificarToken, adminOGerente, M.crearProducto);
router.put('/:id',              verificarToken, adminOGerente, M.actualizarProducto);
router.post('/:id/stock',       verificarToken, adminOGerente, M.ajustarStock);
router.get('/:id/movimientos',  verificarToken, M.movimientos);

module.exports = router;