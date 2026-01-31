// src/models/clientes.model.js
const db = require('../config/db');

class ClientesModel {
  static async crearCliente({ nombre, dui = null, telefono = null, correo = null }) {
    const res = await db.query(
      `INSERT INTO clientes (nombre, dui, telefono, correo)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [nombre, dui, telefono, correo]
    );
    return res.rows[0];
  }

  static async obtenerClientes() {
    const res = await db.query(`SELECT * FROM clientes ORDER BY id DESC`);
    return res.rows;
  }

  static async obtenerClientePorId(id) {
    const res = await db.query(`SELECT * FROM clientes WHERE id = $1`, [id]);
    return res.rows[0];
  }
}

module.exports = ClientesModel;
