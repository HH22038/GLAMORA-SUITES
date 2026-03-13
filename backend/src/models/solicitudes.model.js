// backend/src/models/solicitudes.model.js
const db = require('../config/db');

const SolicitudesModel = {

  // ── Crear solicitud externa ─────────────────────────────
  async crear({ sucursal_id, cliente_id, nombre_cliente, telefono_cliente,
    correo_cliente, servicio_id, nombre_servicio, fecha_solicitada,
    hora_solicitada, comentario, adelanto, tipo_pago_adelanto }) {

    const r = await db.query(`
      INSERT INTO solicitudes_cita (
        sucursal_id, cliente_id, nombre_cliente, telefono_cliente,
        correo_cliente, servicio_id, nombre_servicio, fecha_solicitada,
        hora_solicitada, comentario, adelanto, tipo_pago_adelanto
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      RETURNING *`,
      [ sucursal_id, cliente_id||null, nombre_cliente, telefono_cliente||null,
        correo_cliente||null, servicio_id||null, nombre_servicio||null,
        fecha_solicitada, hora_solicitada, comentario||null,
        adelanto||0, tipo_pago_adelanto||null ]
    );

    // Crear notificación para el salón
    await db.query(`
      INSERT INTO notificaciones (sucursal_id, tipo, titulo, mensaje, referencia_id, referencia_tipo)
      VALUES ($1,'nueva_solicitud','📅 Nueva solicitud de cita',
        $2, $3, 'solicitud')`,
      [ sucursal_id,
        `${nombre_cliente} solicita cita para el ${fecha_solicitada} a las ${hora_solicitada}`,
        r.rows[0].id ]
    );

    return r.rows[0];
  },

  // ── Listar solicitudes del salón ───────────────────────
  async listar(sucursal_id, { estado, fecha } = {}) {
    let q = `
      SELECT s.*,
        sv.nombre AS servicio_nombre_cat,
        cl.nombre AS cliente_nombre_reg
      FROM solicitudes_cita s
      LEFT JOIN servicios sv ON sv.id = s.servicio_id
      LEFT JOIN clientes  cl ON cl.id = s.cliente_id
      WHERE s.sucursal_id = $1`;
    const vals = [parseInt(sucursal_id)];
    if (estado) { vals.push(estado); q += ` AND s.estado=$${vals.length}`; }
    if (fecha)  { vals.push(fecha);  q += ` AND s.fecha_solicitada=$${vals.length}`; }
    q += ` ORDER BY s.fecha_creacion DESC LIMIT 100`;
    const r = await db.query(q, vals);
    return r.rows;
  },

  // ── Aceptar: crea cita real ────────────────────────────
  async aceptar(id, sucursal_id, { empleado_id, duracion_minutos } = {}) {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const sol = await client.query(
        `SELECT * FROM solicitudes_cita WHERE id=$1 AND sucursal_id=$2 AND estado='pendiente'`,
        [id, sucursal_id]
      );
      if (!sol.rows[0]) throw new Error('Solicitud no encontrada o ya procesada');
      const s = sol.rows[0];

      // Crear cita real
      const cita = await client.query(`
        INSERT INTO citas (
          sucursal_id, cliente_id, servicio_id, empleado_id,
          fecha_cita, hora_cita, estado, comentario,
          adelanto, estado_pago, tipo_pago, duracion_minutos,
          origen, solicitud_id, fecha_registro
        ) VALUES ($1,$2,$3,$4,$5,$6,'confirmada',$7,$8,$9,$10,$11,'externo',$12,NOW())
        RETURNING *`,
        [ sucursal_id, s.cliente_id, s.servicio_id, empleado_id||null,
          s.fecha_solicitada, s.hora_solicitada, s.comentario,
          s.adelanto, s.adelanto>0?'adelanto':'pendiente',
          s.tipo_pago_adelanto, duracion_minutos||60, id ]
      );

      // Marcar solicitud como aceptada
      await client.query(
        `UPDATE solicitudes_cita SET estado='aceptada', cita_id=$1,
         leida=true, fecha_respuesta=NOW() WHERE id=$2`,
        [cita.rows[0].id, id]
      );

      // Notificación al salón
      await client.query(`
        INSERT INTO notificaciones (sucursal_id, tipo, titulo, mensaje, referencia_id, referencia_tipo)
        VALUES ($1,'cita_aceptada','✅ Cita confirmada',
          $2, $3, 'cita')`,
        [ sucursal_id,
          `Cita de ${s.nombre_cliente} confirmada para ${s.fecha_solicitada}`,
          cita.rows[0].id ]
      );

      await client.query('COMMIT');
      return { solicitud: s, cita: cita.rows[0] };
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  },

  // ── Rechazar solicitud ─────────────────────────────────
  async rechazar(id, sucursal_id, motivo) {
    const r = await db.query(`
      UPDATE solicitudes_cita
      SET estado='rechazada', motivo_rechazo=$1, leida=true, fecha_respuesta=NOW()
      WHERE id=$2 AND sucursal_id=$3 AND estado='pendiente'
      RETURNING *`,
      [motivo||'Sin disponibilidad', id, sucursal_id]
    );
    if (!r.rows[0]) throw new Error('Solicitud no encontrada');
    return r.rows[0];
  },

  // ── Contar pendientes (para campana) ───────────────────
  async contarPendientes(sucursal_id) {
    const r = await db.query(
      `SELECT COUNT(*) FROM solicitudes_cita WHERE sucursal_id=$1 AND estado='pendiente'`,
      [parseInt(sucursal_id)]
    );
    return parseInt(r.rows[0].count);
  },
};

// ── Notificaciones ─────────────────────────────────────────
const NotificacionesModel = {

  async listar(sucursal_id, soloNoLeidas = false) {
    let q = `SELECT * FROM notificaciones WHERE sucursal_id=$1`;
    if (soloNoLeidas) q += ` AND leida=false`;
    q += ` ORDER BY fecha DESC LIMIT 50`;
    const r = await db.query(q, [parseInt(sucursal_id)]);
    return r.rows;
  },

  async contarNoLeidas(sucursal_id) {
    const r = await db.query(
      `SELECT COUNT(*) FROM notificaciones WHERE sucursal_id=$1 AND leida=false`,
      [parseInt(sucursal_id)]
    );
    return parseInt(r.rows[0].count);
  },

  async marcarLeida(id, sucursal_id) {
    await db.query(
      `UPDATE notificaciones SET leida=true WHERE id=$1 AND sucursal_id=$2`,
      [id, sucursal_id]
    );
  },

  async marcarTodasLeidas(sucursal_id) {
    await db.query(
      `UPDATE notificaciones SET leida=true WHERE sucursal_id=$1`,
      [parseInt(sucursal_id)]
    );
  },
};

module.exports = { SolicitudesModel, NotificacionesModel };