const r   = require('express').Router();
const vt  = require('../services/auth.middleware');
const C   = require('../controllers/reportes.controller');
const adm = (req,res,next) =>
  ['admin','superadmin','gerente'].includes(req.usuario?.rol)
    ? next() : res.status(403).json({ok:false,msg:'Acceso denegado'});
r.get('/ventas',        vt,adm,C.ventas);
r.get('/serv-prod',     vt,adm,C.servProd);
r.get('/empleados',     vt,adm,C.empleados);
r.get('/clientes',      vt,adm,C.clientes);
r.get('/citas',         vt,adm,C.citas);
r.get('/insumos-gastos',vt,adm,C.insumosGastos);
r.get('/financiero',    vt,adm,C.financiero);
r.get('/comparativa',   vt,adm,C.comparativa);
module.exports = r;