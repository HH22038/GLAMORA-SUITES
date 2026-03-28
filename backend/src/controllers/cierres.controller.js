// backend/src/controllers/cierres.controller.js
const CierresModel = require('../models/cierres.model');
const getSid = req => parseInt(req.usuario?.sucursal_id);
const getUid = req => req.usuario?.id;

const resumenDia = async (req,res) => {
  try {
    const { fecha, hora_desde, hora_hasta } = req.query;
    console.log('[resumenDia] sucursal_id:', getSid(req), 'fecha:', fecha||'hoy');
    const r = await CierresModel.resumenDia(getSid(req), fecha, hora_desde, hora_hasta);
    console.log('[resumenDia] OK:', r.num_ventas, 'ventas, total:', r.total_ventas);
    res.json({ ok:true, resumen:r });
  } catch(e) {
    console.error('[resumenDia] ERROR:', e.message);
    res.status(500).json({ ok:false, msg:e.message });
  }
};

const estadoDia = async (req,res) => {
  try {
    const e = await CierresModel.estadoDia(getSid(req));
    const c = await CierresModel.estadoCierreDia(getSid(req));
    res.json({ ok:true, ...e, ...c });
  } catch(e) { res.status(500).json({ ok:false, msg:e.message }); }
};

const ultimaApertura = async (req,res) => {
  try {
    const estado   = await CierresModel.estadoCierreDia(getSid(req));
    const apertura = await CierresModel.ultimaApertura(getSid(req));

    // Caja disponible si:
    // 1. Hay apertura HOY y no está bloqueada por corte sin cerrar
    // 2. No importa si cerró sesión — la apertura persiste en BD por fecha
    const bloqueada = estado.caja_bloqueada;

    res.json({
      ok:      true,
      apertura: (!bloqueada && apertura) ? apertura : null,
      bloqueada,
      estado,
    });
  } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); }
};

const registrarApertura = async (req,res) => {
  try {
    const a = await CierresModel.registrarApertura({
      ...req.body, sucursal_id:getSid(req)
    });
    res.json({ ok:true, apertura:a });
  } catch(e) { res.status(500).json({ ok:false, msg:e.message }); }
};

const crearCierre = async (req,res) => {
  try {
    const { tipo_corte } = req.body;
    const estado = await CierresModel.estadoDia(getSid(req));

    // Validar tipo de corte permitido
    if(tipo_corte==='corte_x' && estado.tieneX)
      return res.status(400).json({ ok:false, msg:'Ya existe un Corte X hoy' });
    if(tipo_corte==='corte_y' && !estado.tieneX)
      return res.status(400).json({ ok:false, msg:'Primero debe existir un Corte X' });
    if(tipo_corte==='corte_y' && estado.tieneY)
      return res.status(400).json({ ok:false, msg:'Ya existe un Corte Y hoy' });
    if(tipo_corte==='cierre_dia' && estado.tieneCierreDia)
      return res.status(400).json({ ok:false, msg:'Ya existe un cierre de día' });

    const resumen = await CierresModel.resumenDia(
      getSid(req), req.body.fecha,
      req.body.hora_desde, req.body.hora_hasta
    );
    const cierre = await CierresModel.crearCierre({
      ...req.body, sucursal_id:getSid(req), usuario_id:getUid(req), resumen,
    });
    res.status(201).json({ ok:true, cierre });
  } catch(e) { res.status(400).json({ ok:false, msg:e.message }); }
};

const cierresPendientes = async (req,res) => {
  try {
    const p = await CierresModel.cierresPendientes(getSid(req));
    res.json({ ok:true, pendientes:p });
  } catch(e) { res.status(500).json({ ok:false, msg:e.message }); }
};

const listarCierres = async (req,res) => {
  try {
    const c = await CierresModel.listar(getSid(req), req.query);
    res.json({ ok:true, cierres:c });
  } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); }
};

const obtenerCierre = async (req,res) => {
  try {
    const c = await CierresModel.obtener(req.params.id);
    if(!c) return res.status(404).json({ ok:false, msg:'No encontrado' });
    res.json({ ok:true, cierre:c });
  } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); }
};

const listarEmpleados = async (req,res) => {
  try {
    const e = await CierresModel.empleados(getSid(req));
    res.json({ ok:true, empleados:e });
  } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); }
};

module.exports = { cierresPendientes,
  resumenDia, estadoDia, ultimaApertura, registrarApertura,
  crearCierre, listarCierres, obtenerCierre, listarEmpleados,
};