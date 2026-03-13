// backend/src/controllers/solicitudes.controller.js
const { SolicitudesModel, NotificacionesModel } = require('../models/solicitudes.model');

const getSid = (req) => parseInt(req.usuario?.sucursal_id);

// ── SOLICITUDES ────────────────────────────────────────────

const crearSolicitud = async (req, res) => {
  try {
    // Este endpoint es PÚBLICO — no requiere token (cliente externo)
    const { sucursal_id, nombre_cliente, telefono_cliente, correo_cliente,
      servicio_id, nombre_servicio, fecha_solicitada, hora_solicitada,
      comentario, adelanto, tipo_pago_adelanto, cliente_id } = req.body;

    if (!sucursal_id || !nombre_cliente || !fecha_solicitada || !hora_solicitada) {
      return res.status(400).json({ ok: false, msg: 'Faltan campos requeridos' });
    }

    const sol = await SolicitudesModel.crear({
      sucursal_id, cliente_id, nombre_cliente, telefono_cliente,
      correo_cliente, servicio_id, nombre_servicio, fecha_solicitada,
      hora_solicitada, comentario, adelanto, tipo_pago_adelanto
    });
    res.json({ ok: true, solicitud: sol });
  } catch (e) {
    console.error('Error crear solicitud:', e);
    res.status(500).json({ ok: false, msg: 'Error al crear solicitud' });
  }
};

const listarSolicitudes = async (req, res) => {
  try {
    const sid   = getSid(req);
    const { estado, fecha } = req.query;
    const solis = await SolicitudesModel.listar(sid, { estado, fecha });
    const pendientes = await SolicitudesModel.contarPendientes(sid);
    res.json({ ok: true, solicitudes: solis, pendientes });
  } catch (e) {
    console.error('Error listar solicitudes:', e);
    res.status(500).json({ ok: false, msg: 'Error' });
  }
};

const aceptarSolicitud = async (req, res) => {
  try {
    const sid = getSid(req);
    const { empleado_id, duracion_minutos } = req.body;
    const result = await SolicitudesModel.aceptar(
      req.params.id, sid, { empleado_id, duracion_minutos }
    );
    res.json({ ok: true, ...result });
  } catch (e) {
    console.error('Error aceptar solicitud:', e);
    res.status(400).json({ ok: false, msg: e.message });
  }
};

const rechazarSolicitud = async (req, res) => {
  try {
    const sid    = getSid(req);
    const { motivo } = req.body;
    const sol    = await SolicitudesModel.rechazar(req.params.id, sid, motivo);
    res.json({ ok: true, solicitud: sol });
  } catch (e) {
    console.error('Error rechazar solicitud:', e);
    res.status(400).json({ ok: false, msg: e.message });
  }
};

const contarPendientes = async (req, res) => {
  try {
    const sid   = getSid(req);
    const count = await SolicitudesModel.contarPendientes(sid);
    res.json({ ok: true, pendientes: count });
  } catch (e) {
    res.status(500).json({ ok: false, msg: 'Error' });
  }
};

// ── NOTIFICACIONES ─────────────────────────────────────────

const listarNotificaciones = async (req, res) => {
  try {
    const sid  = getSid(req);
    const solo = req.query.noLeidas === 'true';
    const notifs   = await NotificacionesModel.listar(sid, solo);
    const conteo   = await NotificacionesModel.contarNoLeidas(sid);
    res.json({ ok: true, notificaciones: notifs, no_leidas: conteo });
  } catch (e) {
    res.status(500).json({ ok: false, msg: 'Error' });
  }
};

const marcarLeida = async (req, res) => {
  try {
    await NotificacionesModel.marcarLeida(req.params.id, getSid(req));
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false, msg: 'Error' });
  }
};

const marcarTodasLeidas = async (req, res) => {
  try {
    await NotificacionesModel.marcarTodasLeidas(getSid(req));
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false, msg: 'Error' });
  }
};

module.exports = {
  crearSolicitud, listarSolicitudes, aceptarSolicitud,
  rechazarSolicitud, contarPendientes,
  listarNotificaciones, marcarLeida, marcarTodasLeidas,
};