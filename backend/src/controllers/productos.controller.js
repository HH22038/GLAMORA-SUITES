// backend/src/controllers/productos.controller.js
const ProductosModel = require('../models/productos.model');

const getSid = (req) => parseInt(req.usuario?.sucursal_id);
const getUid = (req) => req.usuario?.id;

const listarCategorias   = async (req,res) => { try { res.json({ ok:true, categorias: await ProductosModel.listarCategorias(getSid(req)) }); } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); } };
const crearCategoria     = async (req,res) => { try { res.json({ ok:true, categoria: await ProductosModel.crearCategoria({...req.body, sucursal_id:getSid(req)}) }); } catch(e) { res.status(500).json({ ok:false, msg:e.message }); } };
const editarCategoria    = async (req,res) => { try { res.json({ ok:true, categoria: await ProductosModel.editarCategoria(req.params.id, req.body, getSid(req)) }); } catch(e) { res.status(500).json({ ok:false, msg:e.message }); } };
const toggleCategoria    = async (req,res) => { try { res.json({ ok:true, categoria: await ProductosModel.toggleCategoria(req.params.id, getSid(req)) }); } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); } };
const listarProductos    = async (req,res) => { try { const {categoria_id,buscar,todos} = req.query; res.json({ ok:true, productos: await ProductosModel.listar(getSid(req), {categoria_id,buscar,soloActivos:todos!=='true'}) }); } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); } };
const obtenerProducto    = async (req,res) => { try { const p=await ProductosModel.obtenerPorId(req.params.id); if(!p) return res.status(404).json({ ok:false, msg:'No encontrado' }); res.json({ ok:true, producto:p }); } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); } };
const crearProducto      = async (req,res) => { try { res.status(201).json({ ok:true, producto: await ProductosModel.crear({...req.body, sucursal_id:getSid(req), usuario_id:getUid(req)}) }); } catch(e) { res.status(500).json({ ok:false, msg:e.message }); } };
const actualizarProducto = async (req,res) => { try { res.json({ ok:true, producto: await ProductosModel.actualizar(req.params.id, req.body, getUid(req), getSid(req)) }); } catch(e) { res.status(400).json({ ok:false, msg:e.message }); } };
const ajustarStock       = async (req,res) => { try { const {cantidad,tipo,motivo} = req.body; if(!cantidad||!tipo) return res.status(400).json({ ok:false, msg:'Faltan datos' }); const stock = await ProductosModel.ajustarStock(req.params.id, cantidad, tipo, motivo, getUid(req), getSid(req)); res.json({ ok:true, stock }); } catch(e) { res.status(400).json({ ok:false, msg:e.message }); } };
const movimientos        = async (req,res) => { try { const movs = req.params.id ? await ProductosModel.movimientos(req.params.id, getSid(req)) : await ProductosModel.movimientosGeneral(getSid(req), req.query.fecha); res.json({ ok:true, movimientos:movs }); } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); } };
const alertas            = async (req,res) => { try { res.json({ ok:true, alertas: await ProductosModel.alertas(getSid(req)) }); } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); } };
const stats              = async (req,res) => { try { res.json({ ok:true, stats: await ProductosModel.stats(getSid(req)) }); } catch(e) { res.status(500).json({ ok:false, msg:'Error' }); } };

module.exports = { listarCategorias,crearCategoria,editarCategoria,toggleCategoria,listarProductos,obtenerProducto,crearProducto,actualizarProducto,ajustarStock,movimientos,alertas,stats };