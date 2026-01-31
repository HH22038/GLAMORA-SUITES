// src/controllers/citas.controller.js
const CitasModel = require('../models/citas.model');
const db = require('../config/db');                // ✅ <-- agregado para consultas extra
const { enviarCorreoCita } = require('../services/email.service'); // ✅ <-- agregado

const crearCita = async (req,res) => {
  try {
    const { cliente_id, servicio_id, empleado_id, fecha_cita, hora_cita, sucursal_id } = req.body;

    if (!cliente_id || !servicio_id || !empleado_id || !fecha_cita || !hora_cita || !sucursal_id) {
      return res.status(400).json({ ok:false, msg: 'Faltan datos requeridos' });
    }

    const nueva = await CitasModel.crearCita({
      cliente_id, servicio_id, empleado_id, fecha_cita, hora_cita, sucursal_id
    });

    // ✅ Obtener datos extra para enviar correo
    const cliente = await db.query("SELECT nombre, correo FROM clientes WHERE id = $1", [cliente_id]);
    const servicio = await db.query("SELECT nombre FROM servicios WHERE id = $1", [servicio_id]);
    const sucursal = await db.query("SELECT nombre FROM sucursales WHERE id = $1", [sucursal_id]);

    // ✅ Enviar correo de confirmación
    await enviarCorreoCita({
      clienteCorreo: cliente.rows[0].correo,
      clienteNombre: cliente.rows[0].nombre,
      fecha: fecha_cita,
      hora: hora_cita,
      servicio: servicio.rows[0].nombre,
      sucursal: sucursal.rows[0].nombre
    });

    res.status(201).json({ ok:true, cita: nueva });
  } catch (error) {
    console.error('Error crear cita:', error);
    res.status(500).json({ ok:false, msg:'Error en el servidor' });
  }
};

const obtenerCitas = async (req,res) => {
  try {
    const filters = {};

    if (req.query.empleado_id) filters.empleado_id = req.query.empleado_id;
    if (req.query.fecha_cita) filters.fecha_cita = req.query.fecha_cita;
    if (req.query.sucursal_id) filters.sucursal_id = req.query.sucursal_id;

    const citas = await CitasModel.obtenerCitas(filters);
    res.json({ ok:true, citas });

  } catch (error) {
    console.error('Error obtener citas:', error);
    res.status(500).json({ ok:false, msg:'Error en el servidor' });
  }
};

const obtenerCita = async (req,res) => {
  try {
    const cita = await CitasModel.obtenerCitaPorId(req.params.id);
    if (!cita) return res.status(404).json({ ok:false, msg:'Cita no encontrada' });
    res.json({ ok:true, cita });
  } catch (error) {
    console.error('Error obtener cita:', error);
    res.status(500).json({ ok:false, msg:'Error en el servidor' });
  }
};

const actualizarCita = async (req,res) => {
  try {
    const cita = await CitasModel.actualizarCita(req.params.id, req.body);
    res.json({ ok:true, cita });
  } catch (error) {
    console.error('Error actualizar cita:', error);
    res.status(500).json({ ok:false, msg:'Error en el servidor' });
  }
};

const cancelarCita = async (req,res) => {
  try {
    const cita = await CitasModel.desactivarCita(req.params.id);
    res.json({ ok:true, cita });
  } catch (error) {
    console.error('Error cancelar cita:', error);
    res.status(500).json({ ok:false, msg:'Error en el servidor' });
  }
};

module.exports = { crearCita, obtenerCitas, obtenerCita, actualizarCita, cancelarCita };
