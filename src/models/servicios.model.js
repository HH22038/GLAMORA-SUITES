// src/models/servicios.model.js
const db = require('../config/db');

class ServiciosModel {

  static async obtenerServicios(categoria_id) {
    let query = `
      SELECT s.id, s.nombre, s.precio, s.estado, s.categoria_id,
             c.nombre AS categoria
      FROM servicios s
      LEFT JOIN categorias_servicios c ON s.categoria_id = c.id
      ORDER BY s.id DESC`;

    const values = [];

    if (categoria_id) {
      query = `
        SELECT s.id, s.nombre, s.precio, s.estado, s.categoria_id,
               c.nombre AS categoria
        FROM servicios s
        LEFT JOIN categorias_servicios c ON s.categoria_id = c.id
        WHERE s.categoria_id = $1
        ORDER BY s.id DESC`;
      values.push(categoria_id);
    }

    const res = await db.query(query, values);
    return res.rows;
  }


  static async obtenerServicioPorId(id) {
    const res = await db.query(
      `SELECT s.id, s.nombre, s.precio, s.estado, s.categoria_id,
              c.nombre AS categoria
       FROM servicios s
       LEFT JOIN categorias_servicios c ON s.categoria_id = c.id
       WHERE s.id = $1`,
      [id]
    );
    return res.rows[0];
  }


  static async crearServicio({ nombre, precio, categoria_id }) {
    const res = await db.query(
      `INSERT INTO servicios (nombre, precio, categoria_id, estado)
       VALUES ($1, $2, $3, true)
       RETURNING *`,
      [nombre, precio, categoria_id]
    );
    return res.rows[0];
  }


  static async actualizarServicio(id, { nombre, precio, categoria_id, estado }) {
    const res = await db.query(
      `UPDATE servicios
       SET nombre = $1, precio = $2, categoria_id = $3, estado = COALESCE($4, estado)
       WHERE id = $5 RETURNING *`,
      [nombre, precio, categoria_id, estado, id]
    );
    return res.rows[0];
  }


  static async eliminarServicio(id) {
    await db.query(`DELETE FROM servicios WHERE id = $1`, [id]);
    return true;
  }
}

module.exports = ServiciosModel;

