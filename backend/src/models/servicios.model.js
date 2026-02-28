// src/models/servicios.model.js
const db = require('../config/db');

class ServiciosModel {

  static async obtenerCategorias() {
    const r = await db.query(`
      SELECT c.*, COUNT(s.id) AS total_servicios
      FROM categorias_servicios c
      LEFT JOIN servicios s ON s.categoria_id = c.id AND s.estado = true
      GROUP BY c.id
      ORDER BY c.nombre
    `);
    return r.rows;
  }

  static async crearCategoria({ nombre, icono, color }) {
    const r = await db.query(
      `INSERT INTO categorias_servicios (nombre, icono, color, fecha_registro)
       VALUES ($1, $2, $3, NOW()) RETURNING *`,
      [nombre, icono || '⭐', color || '#8b5cf6']
    );
    return r.rows[0];
  }

  static async actualizarCategoria(id, { nombre, icono, color }) {
    const r = await db.query(
      `UPDATE categorias_servicios SET nombre=$1, icono=$2, color=$3 WHERE id=$4 RETURNING *`,
      [nombre, icono, color, id]
    );
    return r.rows[0];
  }

  static async eliminarCategoria(id) {
    // Verificar que no tenga servicios activos
    const check = await db.query(
      `SELECT COUNT(*) FROM servicios WHERE categoria_id=$1 AND estado=true`, [id]
    );
    if (parseInt(check.rows[0].count) > 0) {
      throw new Error('La categoría tiene servicios activos. Desactívalos primero.');
    }
    await db.query(`DELETE FROM categorias_servicios WHERE id=$1`, [id]);
  }

  static async obtenerServicios(categoria_id) {
    let sql = `
      SELECT s.*, c.nombre AS categoria_nombre, c.icono AS categoria_icono, c.color AS categoria_color
      FROM servicios s
      LEFT JOIN categorias_servicios c ON c.id = s.categoria_id
    `;
    const vals = [];
    if (categoria_id) { sql += ` WHERE s.categoria_id = $1`; vals.push(categoria_id); }
    sql += ` ORDER BY c.nombre, s.nombre`;
    const r = await db.query(sql, vals);
    return r.rows;
  }

  static async obtenerServicioPorId(id) {
    const r = await db.query(`
      SELECT s.*, c.nombre AS categoria_nombre, c.icono AS categoria_icono, c.color AS categoria_color
      FROM servicios s
      LEFT JOIN categorias_servicios c ON c.id = s.categoria_id
      WHERE s.id = $1
    `, [id]);
    return r.rows[0];
  }

  static async crearServicio({ nombre, precio, descripcion, duracion_minutos, comision_porcentaje, categoria_id }) {
    const r = await db.query(`
      INSERT INTO servicios (nombre, precio, descripcion, duracion_minutos, comision_porcentaje, categoria_id, estado)
      VALUES ($1,$2,$3,$4,$5,$6,true) RETURNING *`,
      [nombre, precio, descripcion||null, duracion_minutos||60, comision_porcentaje||0, categoria_id||null]
    );
    return r.rows[0];
  }

  static async actualizarServicio(id, fields) {
    const permitidos = ['nombre','precio','descripcion','duracion_minutos','comision_porcentaje','categoria_id','estado'];
    const sets = [], vals = [];
    let idx = 1;
    for (const k of permitidos) {
      if (fields[k] !== undefined) { sets.push(`${k}=$${idx}`); vals.push(fields[k]); idx++; }
    }
    if (!sets.length) return this.obtenerServicioPorId(id);
    vals.push(id);
    const r = await db.query(`UPDATE servicios SET ${sets.join(',')} WHERE id=$${idx} RETURNING *`, vals);
    return r.rows[0];
  }

  static async toggleEstado(id) {
    const r = await db.query(
      `UPDATE servicios SET estado = NOT estado WHERE id=$1 RETURNING *`, [id]
    );
    return r.rows[0];
  }

  static async eliminarServicio(id) {
    await db.query(`DELETE FROM servicios WHERE id=$1`, [id]);
  }
}

module.exports = ServiciosModel;