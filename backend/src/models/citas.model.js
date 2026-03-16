// src/models/citas.model.js
const db = require('../config/db');

class CitasModel {

  // ── CREAR — ahora incluye campos nuevos ──────────────────
  static async crearCita({
    cliente_id, servicio_id, empleado_id,
    fecha_cita, hora_cita, sucursal_id,
    comentario, adelanto, estado_pago, tipo_pago, duracion_minutos
  }) {
    const res = await db.query(
      `INSERT INTO citas (
        cliente_id, servicio_id, empleado_id,
        fecha_cita, hora_cita, sucursal_id,
        estado, comentario, adelanto,
        estado_pago, tipo_pago, duracion_minutos, fecha_registro
      ) VALUES ($1,$2,$3,$4,$5,$6,'confirmada',$7,$8,$9,$10,$11,NOW())
      RETURNING *`,
      [
        cliente_id, servicio_id, empleado_id || null,
        fecha_cita, hora_cita, sucursal_id,
        comentario || null,
        adelanto || 0,
        estado_pago || 'pendiente',
        tipo_pago || null,
        duracion_minutos || 60,
      ]
    );
    return res.rows[0];
  }

  // ── OBTENER — con JOINs para traer nombres ──────────────
  static async obtenerCitas(filters = {}) {
    let base = `
      SELECT
        c.*,
        cl.nombre   AS cliente_nombre,
        cl.telefono AS cliente_telefono,
        e.nombre    AS empleado_nombre,
        s.nombre    AS servicio_nombre,
        s.precio    AS servicio_precio,
        cat.nombre  AS categoria_nombre
      FROM citas c
      LEFT JOIN clientes             cl  ON cl.id  = c.cliente_id
      LEFT JOIN empleados            e   ON e.id   = c.empleado_id
      LEFT JOIN servicios            s   ON s.id   = c.servicio_id
      LEFT JOIN categorias_servicios cat ON cat.id = s.categoria_id
    `;
    const clauses = [];
    const values  = [];

    if (filters.empleado_id) { values.push(filters.empleado_id); clauses.push(`c.empleado_id = $${values.length}`); }
    if (filters.fecha_cita)  { values.push(filters.fecha_cita);  clauses.push(`c.fecha_cita  = $${values.length}`); }
    if (filters.sucursal_id) { values.push(filters.sucursal_id); clauses.push(`c.sucursal_id = $${values.length}`); }
    if (filters.mes)         { values.push(filters.mes);         clauses.push(`EXTRACT(MONTH FROM c.fecha_cita) = $${values.length}`); }
    if (filters.anio)        { values.push(filters.anio);        clauses.push(`EXTRACT(YEAR  FROM c.fecha_cita) = $${values.length}`); }

    if (clauses.length) base += ' WHERE ' + clauses.join(' AND ');
    base += ' ORDER BY c.fecha_cita ASC, c.hora_cita ASC';

    const res = await db.query(base, values);
    return res.rows;
  }

  // ── CITAS DE UN DÍA específico ───────────────────────────
  static async obtenerCitasDia({ fecha, sucursal_id }) {
    sucursal_id = parseInt(sucursal_id) || 1;
    const res = await db.query(`
      SELECT
        c.*,
        cl.nombre   AS cliente_nombre,
        cl.telefono AS cliente_telefono,
        e.nombre    AS empleado_nombre,
        s.nombre    AS servicio_nombre,
        s.precio    AS servicio_precio,
        cat.nombre  AS categoria_nombre
      FROM citas c
      LEFT JOIN clientes             cl  ON cl.id  = c.cliente_id
      LEFT JOIN empleados            e   ON e.id   = c.empleado_id
      LEFT JOIN servicios            s   ON s.id   = c.servicio_id
      LEFT JOIN categorias_servicios cat ON cat.id = s.categoria_id
      WHERE c.sucursal_id = $1
        AND c.fecha_cita  = $2
        AND c.estado NOT IN ('cancelada', 'completada', 'anulada')
      ORDER BY c.hora_cita ASC
    `, [sucursal_id, fecha]);
    return res.rows;
  }

  // ── OBTENER POR ID ───────────────────────────────────────
  static async obtenerCitaPorId(id) {
    const res = await db.query(`
      SELECT
        c.*,
        cl.nombre   AS cliente_nombre,
        cl.telefono AS cliente_telefono,
        e.nombre    AS empleado_nombre,
        s.nombre    AS servicio_nombre,
        s.precio    AS servicio_precio,
        cat.nombre  AS categoria_nombre
      FROM citas c
      LEFT JOIN clientes             cl  ON cl.id  = c.cliente_id
      LEFT JOIN empleados            e   ON e.id   = c.empleado_id
      LEFT JOIN servicios            s   ON s.id   = c.servicio_id
      LEFT JOIN categorias_servicios cat ON cat.id = s.categoria_id
      WHERE c.id = $1
    `, [id]);
    return res.rows[0];
  }

  // ── ACTUALIZAR — campos nuevos incluidos ─────────────────
  static async actualizarCita(id, fields = {}) {
    const sets   = [];
    const values = [];
    let idx = 1;

    // Campos permitidos para actualizar
    const permitidos = [
      'cliente_id','servicio_id','empleado_id',
      'fecha_cita','hora_cita','estado',
      'comentario','adelanto','estado_pago',
      'tipo_pago','duracion_minutos',
    ];

    for (const key of permitidos) {
      if (fields[key] !== undefined) {
        sets.push(`${key} = $${idx}`);
        values.push(fields[key]);
        idx++;
      }
    }

    if (!sets.length) return this.obtenerCitaPorId(id);

    values.push(id);
    const sql = `UPDATE citas SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`;
    const res = await db.query(sql, values);
    return res.rows[0];
  }

  // ── CAMBIAR SOLO ESTADO/PAGO ─────────────────────────────
  static async cambiarEstado(id, { estado, estado_pago, tipo_pago }) {
    const res = await db.query(`
      UPDATE citas SET
        estado      = COALESCE($1, estado),
        estado_pago = COALESCE($2, estado_pago),
        tipo_pago   = COALESCE($3, tipo_pago)
      WHERE id = $4
      RETURNING *
    `, [estado || null, estado_pago || null, tipo_pago || null, id]);
    return res.rows[0];
  }

  // ── CANCELAR (soft delete) ───────────────────────────────
  static async desactivarCita(id) {
    const res = await db.query(
      `UPDATE citas SET estado = 'cancelada' WHERE id = $1 RETURNING *`,
      [id]
    );
    return res.rows[0];
  }

  // ── VERIFICAR CONFLICTO de horario ───────────────────────
  static async verificarConflicto({ empleado_id, fecha_cita, hora_cita, sucursal_id, excluir_id }) {
    let sql = `
      SELECT id FROM citas
      WHERE empleado_id = $1
        AND fecha_cita  = $2
        AND hora_cita   = $3
        AND sucursal_id = $4
        AND estado NOT IN ('cancelada')
    `;
    const values = [empleado_id, fecha_cita, hora_cita, sucursal_id];

    if (excluir_id) {
      sql += ` AND id != $5`;
      values.push(excluir_id);
    }

    const res = await db.query(sql, values);
    return res.rows.length > 0;
  }

  // ── SELECT DATA para formulario ──────────────────────────
  static async obtenerSelectData(sucursal_id) {
    const [clientes, empleados, categorias, servicios] = await Promise.all([
      db.query(
        `SELECT id, nombre, telefono, correo
         FROM clientes
         WHERE (sucursal_id = $1 OR sucursal_id IS NULL)
           AND (estado = true OR estado IS NULL)
         ORDER BY nombre`, [sucursal_id]
      ),
      db.query(
        `SELECT id, nombre, cargo
         FROM empleados WHERE salon_id = $1 AND estado = true
         ORDER BY nombre`, [sucursal_id]
      ),
      db.query(
        `SELECT id, nombre, icono FROM categorias_servicios ORDER BY nombre`
      ),
      db.query(
        `SELECT id, nombre, precio, categoria_id
         FROM servicios WHERE estado = true
         ORDER BY nombre`
      ),
    ]);

    return {
      clientes:   clientes.rows,
      empleados:  empleados.rows,
      categorias: categorias.rows,
      servicios:  servicios.rows,
    };
  }
}

module.exports = CitasModel;