// src/controllers/citas.controller.js
const CitasModel = require('../models/citas.model');
const db = require('../config/db');
const { enviarCorreoCita } = require('../services/email.service');

// ── CREAR ────────────────────────────────────────────────
const crearCita = async (req, res) => {
  try {
    const {
      cliente_id, servicio_id, empleado_id,
      fecha_cita, hora_cita, sucursal_id,
      comentario, adelanto, estado_pago, tipo_pago, duracion_minutos,
    } = req.body;

    // Validación mínima — empleado_id es opcional
    if (!cliente_id || !servicio_id || !fecha_cita || !hora_cita || !sucursal_id) {
      return res.status(400).json({ ok: false, msg: 'Faltan datos requeridos' });
    }

    // Verificar conflicto solo si se asignó empleado
    if (empleado_id) {
      const conflicto = await CitasModel.verificarConflicto({
        empleado_id, fecha_cita, hora_cita, sucursal_id,
      });
      if (conflicto) {
        return res.status(409).json({ ok: false, msg: 'El empleado ya tiene una cita a esa hora' });
      }
    }

    const nueva = await CitasModel.crearCita({
      cliente_id, servicio_id, empleado_id,
      fecha_cita, hora_cita, sucursal_id,
      comentario, adelanto, estado_pago, tipo_pago, duracion_minutos,
    });

    // Enviar correo de confirmación (no bloquea si falla)
    try {
      const [cliente, servicio, sucursal] = await Promise.all([
        db.query(`SELECT nombre, correo FROM clientes  WHERE id = $1`, [cliente_id]),
        db.query(`SELECT nombre          FROM servicios WHERE id = $1`, [servicio_id]),
        db.query(`SELECT nombre          FROM sucursales WHERE id = $1`, [sucursal_id]),
      ]);

      if (cliente.rows[0]?.correo) {
        await enviarCorreoCita({
          clienteCorreo: cliente.rows[0].correo,
          clienteNombre: cliente.rows[0].nombre,
          fecha:    fecha_cita,
          hora:     hora_cita,
          servicio: servicio.rows[0]?.nombre,
          sucursal: sucursal.rows[0]?.nombre,
        });
      }
    } catch (emailErr) {
      console.warn('Correo no enviado:', emailErr.message);
    }

    res.status(201).json({ ok: true, cita: nueva });
  } catch (error) {
    console.error('Error crear cita:', error);
    res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

// ── OBTENER TODAS (con filtros para calendario mensual) ──
const obtenerCitas = async (req, res) => {
  try {
    const { empleado_id, fecha_cita, sucursal_id, mes, anio } = req.query;

    const filters = {};
    if (empleado_id) filters.empleado_id = empleado_id;
    if (fecha_cita)  filters.fecha_cita  = fecha_cita;
    if (sucursal_id) filters.sucursal_id = sucursal_id;
    else             filters.sucursal_id = req.usuario.sucursal_id;
    if (mes)         filters.mes  = mes;
    if (anio)        filters.anio = anio;

    const citas = await CitasModel.obtenerCitas(filters);
    res.json({ ok: true, citas });
  } catch (error) {
    console.error('Error obtener citas:', error);
    res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

// ── CITAS DE UN DÍA específico ───────────────────────────
const obtenerCitasDia = async (req, res) => {
  try {
    const { fecha, sucursal_id } = req.query;
    const sid = parseInt(sucursal_id || req.usuario?.sucursal_id || 1);

    // Si no mandan fecha, calcular hoy en zona El Salvador via PostgreSQL
    let fechaUso = fecha;
    if (!fechaUso) {
      const db = require('../config/db');
      const r = await db.query(
        "SELECT TO_CHAR(NOW() AT TIME ZONE 'America/El_Salvador','YYYY-MM-DD') AS hoy"
      );
      fechaUso = r.rows[0].hoy;
    }

    const citas = await CitasModel.obtenerCitasDia({ fecha: fechaUso, sucursal_id: sid });
    res.json({ ok: true, citas, fecha: fechaUso });
  } catch (error) {
    console.error('Error obtener citas día:', error);
    res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

// ── OBTENER UNA ──────────────────────────────────────────
const obtenerCita = async (req, res) => {
  try {
    const cita = await CitasModel.obtenerCitaPorId(req.params.id);
    if (!cita) return res.status(404).json({ ok: false, msg: 'Cita no encontrada' });
    res.json({ ok: true, cita });
  } catch (error) {
    console.error('Error obtener cita:', error);
    res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

// ── ACTUALIZAR ───────────────────────────────────────────
const actualizarCita = async (req, res) => {
  try {
    // Verificar conflicto si cambian empleado/fecha/hora
    const { empleado_id, fecha_cita, hora_cita, sucursal_id } = req.body;
    if (empleado_id && fecha_cita && hora_cita) {
      const sid = sucursal_id || req.usuario.sucursal_id;
      const conflicto = await CitasModel.verificarConflicto({
        empleado_id, fecha_cita, hora_cita,
        sucursal_id: sid,
        excluir_id: req.params.id,
      });
      if (conflicto) {
        return res.status(409).json({ ok: false, msg: 'El empleado ya tiene una cita a esa hora' });
      }
    }

    const cita = await CitasModel.actualizarCita(req.params.id, req.body);
    res.json({ ok: true, cita });
  } catch (error) {
    console.error('Error actualizar cita:', error);
    res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

// ── CAMBIAR SOLO ESTADO / PAGO ───────────────────────────
const cambiarEstado = async (req, res) => {
  try {
    const { estado, estado_pago, tipo_pago } = req.body;
    const cita = await CitasModel.cambiarEstado(req.params.id, { estado, estado_pago, tipo_pago });
    res.json({ ok: true, cita });
  } catch (error) {
    console.error('Error cambiar estado:', error);
    res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

// ── CANCELAR ─────────────────────────────────────────────
const cancelarCita = async (req, res) => {
  try {
    const cita = await CitasModel.desactivarCita(req.params.id);
    res.json({ ok: true, cita });
  } catch (error) {
    console.error('Error cancelar cita:', error);
    res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

// ── SELECT DATA para llenar formulario ───────────────────
const obtenerSelectData = async (req, res) => {
  try {
    const sid = req.query.sucursal_id || req.usuario.sucursal_id;
    const data = await CitasModel.obtenerSelectData(sid);
    res.json({ ok: true, ...data });
  } catch (error) {
    console.error('Error select data:', error);
    res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

module.exports = {
  crearCita,
  obtenerCitas,
  obtenerCita,
  actualizarCita,
  cancelarCita,
  // Nuevos
  obtenerCitasDia,
  cambiarEstado,
  obtenerSelectData,
};