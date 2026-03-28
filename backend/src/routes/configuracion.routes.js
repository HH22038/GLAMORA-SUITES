// backend/src/routes/configuracion.routes.js
const router         = require('express').Router();
const verificarToken = require('../services/auth.middleware');
const { obtenerConfig, guardarConfig } = require('../controllers/configuracion.controller');

const soloAdmin = (req, res, next) => {
  if (!['admin','superadmin'].includes(req.usuario?.rol))
    return res.status(403).json({ ok:false, msg:'Solo administradores' });
  next();
};

router.get('/',  verificarToken, obtenerConfig);
router.put('/',  verificarToken, soloAdmin, guardarConfig);
router.post('/', verificarToken, soloAdmin, guardarConfig);

module.exports = router;