// src/controllers/citas.controller.js
const CitasModel = require('../models/citas.model');
const db = require('../config/db');                // ✅ <-- agregado para consultas extra
const { enviarCorreoCita } = require('../services/email.service'); // ✅ <-- agregado

// Helper: obtener datos completos de una cita para el correo
async function getDatosCita(cita_id) {
  const r = await db.query(`
    SELECT c.*, cl.nombre AS cliente_nombre, cl.correo AS cliente_correo,
      s.nombre AS servicio_nombre, su.nombre AS sucursal_nombre, c.sucursal_id
    FROM citas c
    LEFT JOIN clientes cl ON cl.id = c.cliente_id
    LEFT JOIN servicios s  ON s.id  = c.servicio_id
    LEFT JOIN sucursales su ON su.id = c.sucursal_id
    WHERE c.id = $1`, [cita_id]);
  return r.rows[0];
}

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

    // ✅ Enviar correo de confirmación (solo si tiene correo)
    if (cliente.rows[0]?.correo) {
      try {
        await enviarCorreoCita({
          clienteCorreo: cliente.rows[0].correo,
          clienteNombre: cliente.rows[0].nombre,
          fecha:         fecha_cita,
          hora:          hora_cita,
          servicio:      servicio.rows[0]?.nombre || 'Servicio',
          sucursal:      sucursal.rows[0]?.nombre || 'Salón',
          sucursal_id:   sucursal_id, // para usar SMTP del salón
        });
      } catch(emailError) {
        // No fallar la cita si el correo falla
        console.warn('No se pudo enviar correo de cita:', emailError.message);
      }
    }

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
    // Enviar correo si cambió fecha u hora
    if (req.body.fecha_cita || req.body.hora_cita) {
      try {
        const datos = await getDatosCita(req.params.id);
        if (datos?.cliente_correo) {
          const { enviarCorreoCita } = require('../services/email.service');
          await enviarCorreoCita({
            clienteCorreo: datos.cliente_correo,
            clienteNombre: datos.cliente_nombre,
            fecha:         datos.fecha_cita,
            hora:          datos.hora_cita,
            servicio:      datos.servicio_nombre,
            sucursal:      datos.sucursal_nombre,
            sucursal_id:   datos.sucursal_id,
          });
        }
      } catch(e){ console.warn('Correo reagenda:', e.message); }
    }
    res.json({ ok:true, cita });
  } catch (error) {
    console.error('Error actualizar cita:', error);
    res.status(500).json({ ok:false, msg:'Error en el servidor' });
  }
};

const cancelarCita = async (req,res) => {
  try {
    // Obtener datos antes de cancelar para el correo
    const datos = await getDatosCita(req.params.id);
    const cita = await CitasModel.desactivarCita(req.params.id);
    // Enviar correo de cancelación
    if (datos?.cliente_correo) {
      try {
        const { enviarCorreo } = require('../services/email.service');
        const html = `
          <div style="font-family:Arial,sans-serif;max-width:520px;margin:30px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.08);">
            <div style="background:#1a1a2e;padding:24px 32px;">
              <div style="font-size:20px;font-weight:800;color:#fff;">${datos.sucursal_nombre||'Glamora Suites'}</div>
              <div style="margin-top:8px;display:inline-block;background:rgba(239,68,68,0.2);border:1px solid rgba(239,68,68,0.5);border-radius:20px;padding:4px 14px;">
                <span style="color:#ef4444;font-size:12px;font-weight:700;">CITA CANCELADA</span>
              </div>
            </div>
            <div style="padding:24px 32px;">
              <p style="font-size:14px;color:#333;">Hola <strong>${datos.cliente_nombre}</strong>, tu cita ha sido cancelada.</p>
              <div style="background:#f8f9fa;border-radius:10px;padding:16px;border-left:4px solid #ef4444;">
                <p style="margin:0 0 8px;font-size:13px;color:#333;"><b>Servicio:</b> ${datos.servicio_nombre}</p>
                <p style="margin:0 0 8px;font-size:13px;color:#333;"><b>Fecha:</b> ${datos.fecha_cita}</p>
                <p style="margin:0;font-size:13px;color:#333;"><b>Hora:</b> ${datos.hora_cita}</p>
              </div>
              <p style="font-size:13px;color:#666;margin-top:16px;">Para reagendar comunicate con nosotros.</p>
            </div>
          </div>`;
        if (enviarCorreo) {
          await enviarCorreo({
            to: datos.cliente_correo,
            subject: `Cita cancelada - ${datos.servicio_nombre}`,
            html,
          });
        }
      } catch(e){ console.warn('Correo cancelacion:', e.message); }
    }
    res.json({ ok:true, cita });
  } catch (error) {
    console.error('Error cancelar cita:', error);
    res.status(500).json({ ok:false, msg:'Error en el servidor' });
  }
};


const obtenerCitasDia = async (req, res) => {
  try {
    const { sucursal_id } = req.query;
    // Si no viene fecha usar hoy en zona El Salvador (UTC-6)
    let fecha = req.query.fecha;
    if (!fecha) {
      const now = new Date(Date.now() - 6*60*60*1000);
      fecha = now.toISOString().split('T')[0];
    }
    const sid = sucursal_id || req.usuario.sucursal_id;
    const citas = await CitasModel.obtenerCitasDia({ fecha, sucursal_id: sid });
    res.json({ ok: true, citas });
  } catch (error) {
    console.error('Error obtener citas día:', error);
    res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

// ── OBTENER UNA ──────────────────────────────────────────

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

const cambiarEstado = async (req, res) => {
  try {
    const { estado, estado_pago } = req.body;
    const sets = [], vals = [];
    if (estado)      { vals.push(estado);      sets.push(`estado=$${vals.length}`); }
    if (estado_pago) { vals.push(estado_pago); sets.push(`estado_pago=$${vals.length}`); }
    if (!sets.length) return res.status(400).json({ ok:false, msg:'Sin campos' });
    vals.push(req.params.id);
    const r = await db.query(`UPDATE citas SET ${sets.join(',')} WHERE id=$${vals.length} RETURNING *`, vals);
    res.json({ ok:true, cita: r.rows[0] });
  } catch(e) { res.status(500).json({ ok:false, msg:e.message }); }
};

module.exports = { crearCita, obtenerCitas, obtenerCita, actualizarCita, cancelarCita, obtenerCitasDia, obtenerSelectData, cambiarEstado };