// src/controllers/servicios.controller.js
const ServiciosModel = require('../models/servicios.model');

// Obtener servicios (opcional por categoria_id)
const obtenerServicios = async (req, res) => {
  try {
    const { categoria_id } = req.query;
    const servicios = await ServiciosModel.obtenerServicios(categoria_id);
    res.json({ ok: true, servicios });
  } catch (error) {
    console.error('Error obtener servicios:', error);
    res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

const obtenerServicio = async (req, res) => {
  try {
    const { id } = req.params;
    const servicio = await ServiciosModel.obtenerServicioPorId(id);
    if (!servicio) return res.status(404).json({ ok: false, msg: 'Servicio no encontrado' });
    res.json({ ok: true, servicio });
  } catch (error) {
    console.error('Error obtener servicio:', error);
    res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

const crearServicio = async (req, res) => {
  try {
    const { nombre, precio, duracion, categoria_id } = req.body;
    if (!nombre || !precio) return res.status(400).json({ ok: false, msg: 'Nombre y precio son requeridos' });

    const nuevo = await ServiciosModel.crearServicio({ nombre, precio, duracion, categoria_id });
    res.status(201).json({ ok: true, servicio: nuevo });
  } catch (error) {
    console.error('Error crear servicio:', error);
    res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

const actualizarServicio = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, precio, duracion, categoria_id, estado } = req.body;

    const actualizado = await ServiciosModel.actualizarServicio(id, { nombre, precio, duracion, categoria_id, estado });
    res.json({ ok: true, servicio: actualizado });
  } catch (error) {
    console.error('Error actualizar servicio:', error);
    res.status(500).json({ ok: false, msg: 'Error actualizando servicio' });
  }
};

const eliminarServicio = async (req, res) => {
  try {
    const { id } = req.params;
    await ServiciosModel.eliminarServicio(id);
    res.json({ ok: true, msg: 'Servicio eliminado' });
  } catch (error) {
    console.error('Error eliminar servicio:', error);
    res.status(500).json({ ok: false, msg: 'Error eliminando servicio' });
  }
};

module.exports = {
  obtenerServicios,
  obtenerServicio,
  crearServicio,
  actualizarServicio,
  eliminarServicio
};
