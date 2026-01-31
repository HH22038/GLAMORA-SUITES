// src/models/citas.model.js
const db = require('../config/db');

class CitasModel {

  static async crearCita({ cliente_id, servicio_id, empleado_id, fecha_cita, hora_cita, sucursal_id }) {
    const res = await db.query(
      `INSERT INTO citas (cliente_id, servicio_id, empleado_id, fecha_cita, hora_cita, sucursal_id)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [cliente_id, servicio_id, empleado_id, fecha_cita, hora_cita, sucursal_id]
    );
    return res.rows[0];
  }

  static async obtenerCitas(filters = {}) {
    // filters: { empleado_id, fecha_cita, sucursal_id }
    let base = `SELECT * FROM citas`;
    const clauses = [];
    const values = [];

    if (filters.empleado_id) { values.push(filters.empleado_id); clauses.push(`empleado_id = $${values.length}`); }
    if (filters.fecha_cita)   { values.push(filters.fecha_cita);   clauses.push(`fecha_cita = $${values.length}`); }
    if (filters.sucursal_id)  { values.push(filters.sucursal_id);  clauses.push(`sucursal_id = $${values.length}`); }

    if (clauses.length) base += ' WHERE ' + clauses.join(' AND ');

    base += ' ORDER BY fecha_cita ASC, hora_cita ASC';
    const res = await db.query(base, values);
    return res.rows;
  }

  static async obtenerCitaPorId(id) {
    const res = await db.query(`SELECT * FROM citas WHERE id = $1`, [id]);
    return res.rows[0];
  }

  static async actualizarCita(id, fields = {}) {
    const sets = [];
    const values = [];
    let idx = 1;

    for (const key of Object.keys(fields)) {
      sets.push(`${key} = $${idx}`);
      values.push(fields[key]);
      idx++;
    }

    if (!sets.length) return this.obtenerCitaPorId(id);

    values.push(id);
    const sql = `UPDATE citas SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`;
    const res = await db.query(sql, values);
    return res.rows[0];
  }

  static async desactivarCita(id) {
    const res = await db.query(`UPDATE citas SET estado='cancelado' WHERE id=$1 RETURNING *`, [id]);
    return res.rows[0];
  }

}

module.exports = CitasModel;
