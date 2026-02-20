// src/models/productos.model.js
const db = require('../config/db');

class ProductosModel {
  static async obtenerProductos(tipo) {
    let query = `SELECT * FROM productos WHERE estado = TRUE`;
    let values = [];

    if (tipo) {
      query += ` AND tipo = $1`;
      values.push(tipo);
    }

    const result = await db.query(query, values);
    return result.rows;
  }

  static async crearProducto(data) {
    const { nombre, categoria, precio_compra, precio_venta, stock, tipo } = data;

    const result = await db.query(
      `INSERT INTO productos (nombre, categoria, precio_compra, precio_venta, stock, tipo)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [nombre, categoria, precio_compra, precio_venta, stock, tipo]
    );

    return result.rows[0];
  }
}

module.exports = ProductosModel;
