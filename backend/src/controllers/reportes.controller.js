const M = require('../models/reportes.model');
const sid = req => parseInt(req.usuario?.sucursal_id);
const hoy  = () => new Date(Date.now()-6*3600000).toISOString().split('T')[0];
const ini  = () => hoy().substring(0,8)+'01';
const fechas = q => ({ fi: q.fecha_ini||ini(), ff: q.fecha_fin||hoy() });
const wrap = fn => async(req,res) => {
  try { res.json({ok:true, data:await fn(req)}); }
  catch(e){ console.error('[reportes]',e.message); res.status(500).json({ok:false,msg:e.message}); }
};

module.exports = {
  ventas:       wrap(req=>{ const{fi,ff}=fechas(req.query); return M.ventas(sid(req),fi,ff); }),
  servProd:     wrap(req=>{ const{fi,ff}=fechas(req.query); return M.serviciosProductos(sid(req),fi,ff); }),
  empleados:    wrap(req=>{ const{fi,ff}=fechas(req.query); return M.empleados(sid(req),fi,ff); }),
  clientes:     wrap(req=>{ const{fi,ff}=fechas(req.query); return M.clientes(sid(req),fi,ff); }),
  citas:        wrap(req=>{ const{fi,ff}=fechas(req.query); return M.citas(sid(req),fi,ff); }),
  insumosGastos:wrap(req=>{ const{fi,ff}=fechas(req.query); return M.insumosGastos(sid(req),fi,ff); }),
  financiero:   wrap(req=>{ const{fi,ff}=fechas(req.query); return M.financiero(sid(req),fi,ff); }),
  comparativa:  wrap(req=>{
    const{ini_a,fin_a,ini_b,fin_b}=req.query;
    if(!ini_a||!fin_a||!ini_b||!fin_b) throw new Error('Se requieren ini_a,fin_a,ini_b,fin_b');
    return M.comparativa(sid(req),ini_a,fin_a,ini_b,fin_b);
  }),
};