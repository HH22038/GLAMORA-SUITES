// backend/src/controllers/inventario.controller.js
const InventarioModel = require('../models/inventario.model');
const getSid = (req) => parseInt(req.usuario?.sucursal_id);
const getUid = (req) => req.usuario?.id;

// ── INSUMOS ───────────────────────────────────────────────
const listarInsumos       = async (req,res) => { try { res.json({ ok:true, insumos: await InventarioModel.listarInsumos(getSid(req), req.query) }); } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); } };
const crearInsumo         = async (req,res) => { try { res.status(201).json({ ok:true, insumo: await InventarioModel.crearInsumo({...req.body,sucursal_id:getSid(req),usuario_id:getUid(req)}) }); } catch(e) { res.status(500).json({ ok:false, msg:e.message }); } };
const actualizarInsumo    = async (req,res) => { try { res.json({ ok:true, insumo: await InventarioModel.actualizarInsumo(req.params.id, req.body) }); } catch(e) { res.status(400).json({ ok:false, msg:e.message }); } };
const ajustarStock        = async (req,res) => { try { const {cantidad,tipo,motivo}=req.body; const stock=await InventarioModel.ajustarStockInsumo(req.params.id,cantidad,tipo,motivo,getUid(req),getSid(req)); res.json({ ok:true, stock }); } catch(e) { res.status(400).json({ ok:false, msg:e.message }); } };
const movimientosInsumo   = async (req,res) => { try { res.json({ ok:true, movimientos: await InventarioModel.movimientosInsumo(req.params.id,getSid(req)) }); } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); } };

// ── VINCULACIÓN INSUMOS-SERVICIOS ─────────────────────────
const serviciosConInsumos = async (req,res) => { try { res.json({ ok:true, servicios: await InventarioModel.serviciosConInsumos(getSid(req)) }); } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); } };
const vincularInsumo      = async (req,res) => { try { res.json({ ok:true, vinculo: await InventarioModel.vincularInsumoServicio({...req.body,sucursal_id:getSid(req)}) }); } catch(e) { res.status(400).json({ ok:false, msg:e.message }); } };
const desvincularInsumo   = async (req,res) => { try { await InventarioModel.desvincularInsumoServicio(req.params.id); res.json({ ok:true }); } catch(e) { res.status(400).json({ ok:false, msg:e.message }); } };

// ── HERRAMIENTAS ──────────────────────────────────────────
const listarHerramientas  = async (req,res) => { try { res.json({ ok:true, herramientas: await InventarioModel.listarHerramientas(getSid(req), req.query) }); } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); } };
const crearHerramienta    = async (req,res) => { try { res.status(201).json({ ok:true, herramienta: await InventarioModel.crearHerramienta({...req.body,sucursal_id:getSid(req)}) }); } catch(e) { res.status(500).json({ ok:false, msg:e.message }); } };
const actualizarHerramienta = async (req,res) => { try { res.json({ ok:true, herramienta: await InventarioModel.actualizarHerramienta(req.params.id, req.body) }); } catch(e) { res.status(400).json({ ok:false, msg:e.message }); } };

// ── STATS ─────────────────────────────────────────────────
const stats               = async (req,res) => { try { res.json({ ok:true, stats: await InventarioModel.statsInventario(getSid(req)) }); } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); } };

module.exports = {
  listarInsumos, crearInsumo, actualizarInsumo, ajustarStock, movimientosInsumo,
  serviciosConInsumos, vincularInsumo, desvincularInsumo,
  listarHerramientas, crearHerramienta, actualizarHerramienta, stats,
};