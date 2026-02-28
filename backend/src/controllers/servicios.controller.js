// src/controllers/servicios.controller.js
const ServiciosModel = require('../models/servicios.model');

const obtenerCategorias = async (req, res) => {
  try {
    const cats = await ServiciosModel.obtenerCategorias();
    res.json({ ok: true, categorias: cats });
  } catch (e) { console.error(e); res.status(500).json({ ok: false, msg: 'Error en el servidor' }); }
};

const crearCategoria = async (req, res) => {
  try {
    const { nombre, icono, color } = req.body;
    if (!nombre) return res.status(400).json({ ok: false, msg: 'Nombre requerido' });
    const cat = await ServiciosModel.crearCategoria({ nombre, icono, color });
    res.status(201).json({ ok: true, categoria: cat });
  } catch (e) { console.error(e); res.status(500).json({ ok: false, msg: 'Error en el servidor' }); }
};

const actualizarCategoria = async (req, res) => {
  try {
    const cat = await ServiciosModel.actualizarCategoria(req.params.id, req.body);
    res.json({ ok: true, categoria: cat });
  } catch (e) { console.error(e); res.status(500).json({ ok: false, msg: 'Error actualizando categoría' }); }
};

const eliminarCategoria = async (req, res) => {
  try {
    await ServiciosModel.eliminarCategoria(req.params.id);
    res.json({ ok: true, msg: 'Categoría eliminada' });
  } catch (e) {
    console.error(e);
    res.status(400).json({ ok: false, msg: e.message || 'Error eliminando categoría' });
  }
};

const obtenerServicios = async (req, res) => {
  try {
    const { categoria_id } = req.query;
    const servicios = await ServiciosModel.obtenerServicios(categoria_id);
    res.json({ ok: true, servicios });
  } catch (e) { console.error(e); res.status(500).json({ ok: false, msg: 'Error en el servidor' }); }
};

const obtenerServicio = async (req, res) => {
  try {
    const s = await ServiciosModel.obtenerServicioPorId(req.params.id);
    if (!s) return res.status(404).json({ ok: false, msg: 'Servicio no encontrado' });
    res.json({ ok: true, servicio: s });
  } catch (e) { console.error(e); res.status(500).json({ ok: false, msg: 'Error en el servidor' }); }
};

const crearServicio = async (req, res) => {
  try {
    const { nombre, precio, descripcion, duracion_minutos, comision_porcentaje, categoria_id } = req.body;
    if (!nombre || !precio) return res.status(400).json({ ok: false, msg: 'Nombre y precio son requeridos' });
    const s = await ServiciosModel.crearServicio({ nombre, precio, descripcion, duracion_minutos, comision_porcentaje, categoria_id });
    res.status(201).json({ ok: true, servicio: s });
  } catch (e) { console.error(e); res.status(500).json({ ok: false, msg: 'Error en el servidor' }); }
};

const actualizarServicio = async (req, res) => {
  try {
    const s = await ServiciosModel.actualizarServicio(req.params.id, req.body);
    res.json({ ok: true, servicio: s });
  } catch (e) { console.error(e); res.status(500).json({ ok: false, msg: 'Error actualizando servicio' }); }
};

const toggleEstado = async (req, res) => {
  try {
    const s = await ServiciosModel.toggleEstado(req.params.id);
    res.json({ ok: true, servicio: s });
  } catch (e) { console.error(e); res.status(500).json({ ok: false, msg: 'Error cambiando estado' }); }
};

const eliminarServicio = async (req, res) => {
  try {
    await ServiciosModel.eliminarServicio(req.params.id);
    res.json({ ok: true, msg: 'Servicio eliminado' });
  } catch (e) { console.error(e); res.status(500).json({ ok: false, msg: 'Error eliminando servicio' }); }
};

module.exports = {
  obtenerCategorias, crearCategoria, actualizarCategoria, eliminarCategoria,
  obtenerServicios, obtenerServicio, crearServicio, actualizarServicio, toggleEstado, eliminarServicio,
};