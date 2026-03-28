// backend/src/controllers/planilla.controller.js
const PlanillaModel = require('../models/planilla.model');
const emailService  = require('../services/email.service');
const ConfigModel   = require('../models/configuracion.model');

const getSid = (req) => parseInt(req.usuario?.sucursal_id);
const getUid = (req) => req.usuario?.id;

const listarPlanillas   = async (req,res) => { try { res.json({ ok:true, planillas: await PlanillaModel.listar(getSid(req)) }); } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); } };
const obtenerPlanilla   = async (req,res) => { try { const p=await PlanillaModel.obtenerPlanilla(req.params.id); if(!p) return res.status(404).json({ ok:false, msg:'No encontrada' }); res.json({ ok:true, planilla:p }); } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); } };
const empleadosPlanilla = async (req,res) => { try { res.json({ ok:true, empleados: await PlanillaModel.empleadosParaPlanilla(getSid(req)) }); } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); } };

const comisionesEmpleado = async (req,res) => {
  try {
    const { empleado_id, fecha_inicio, fecha_fin } = req.query;
    const total = await PlanillaModel.comisionesEmpleado(empleado_id, fecha_inicio, fecha_fin);
    res.json({ ok:true, total_comision: total });
  } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); }
};

const crearPlanilla = async (req,res) => {
  try {
    const planilla = await PlanillaModel.crearPlanilla({
      ...req.body, sucursal_id:getSid(req), creado_por:getUid(req)
    });
    res.status(201).json({ ok:true, planilla });
  } catch(e) { res.status(400).json({ ok:false, msg:e.message }); }
};

const constanciaLaboral = async (req,res) => {
  try {
    const datos = await PlanillaModel.datosConstancia(req.params.empleado_id, getSid(req));
    if(!datos) return res.status(404).json({ ok:false, msg:'Empleado no encontrado' });
    res.json({ ok:true, datos });
  } catch(e) { res.status(500).json({ ok:false, msg:e.message }); }
};

const eliminarPlanilla = async (req,res) => {
  try {
    await PlanillaModel.eliminar(req.params.id);
    res.json({ ok:true, msg:'Planilla eliminada' });
  } catch(e) { res.status(400).json({ ok:false, msg:e.message }); }
};

const actualizarEstado = async (req,res) => {
  try {
    const p = await PlanillaModel.actualizarEstado(req.params.id, req.body.estado);
    res.json({ ok:true, planilla:p });
  } catch(e) { res.status(400).json({ ok:false, msg:e.message }); }
};

const previsualizar = async (req,res) => {
  try {
    const { tipo, ingresos } = req.body;
    res.json({ ok:true, calculo: PlanillaModel.previsualizarCalculo(tipo, ingresos) });
  } catch(e) { res.status(400).json({ ok:false, msg:e.message }); }
};

const enviarBoleta = async (req,res) => {
  try {
    const { planilla_id, empleado_planilla_id } = req.body;
    const planilla = await PlanillaModel.obtenerPlanilla(planilla_id);
    if (!planilla) return res.status(404).json({ ok:false, msg:'Planilla no encontrada' });
    const emp = planilla.empleados.find(e => e.id === parseInt(empleado_planilla_id));
    if (!emp) return res.status(404).json({ ok:false, msg:'Empleado no encontrado' });
    const cfg = await ConfigModel.obtener(getSid(req));
    await emailService.enviarBoleta({
      emp, planilla,
      salonNombre:    cfg?.nombre_salon || process.env.SALON_NOMBRE || 'Glamora Suites',
      salonDireccion: cfg?.direccion    || '',
    });
    await PlanillaModel.marcarBoletaEnviada(empleado_planilla_id);
    res.json({ ok:true, msg:`Boleta enviada a ${emp.correo}` });
  } catch(e) { res.status(400).json({ ok:false, msg: e.message }); }
};

const enviarTodasBoletas = async (req,res) => {
  try {
    const planilla = await PlanillaModel.obtenerPlanilla(req.params.id);
    if (!planilla) return res.status(404).json({ ok:false, msg:'Planilla no encontrada' });
    const cfg = await ConfigModel.obtener(getSid(req));
    const resultados = await emailService.enviarTodasLasBoletas({
      planilla,
      salonNombre:    cfg?.nombre_salon || process.env.SALON_NOMBRE || 'Glamora Suites',
      salonDireccion: cfg?.direccion    || '',
    });
    const enviados = resultados.filter(r=>r.ok).length;
    const fallidos = resultados.filter(r=>!r.ok);
    res.json({ ok:true, enviados, fallidos, resultados });
  } catch(e) { res.status(400).json({ ok:false, msg: e.message }); }
};

module.exports = { eliminarPlanilla, constanciaLaboral,
  listarPlanillas, obtenerPlanilla, empleadosPlanilla,
  comisionesEmpleado, crearPlanilla, actualizarEstado,
  previsualizar, enviarBoleta, enviarTodasBoletas,
};