const db = require('../config/db');

class ClientesModel {

  static async crearCliente({ nombre, dui = null, telefono = null, correo = null, sucursal_id }) {
    const res = await db.query(
      `INSERT INTO clientes (nombre, dui, telefono, correo, sucursal_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [nombre, dui, telefono, correo, sucursal_id]
    );

    return res.rows[0];
  }

  static async obtenerClientesPorSucursal(sucursal_id) {
    const res = await db.query(
      `SELECT * FROM clientes
       WHERE sucursal_id = $1
       ORDER BY id DESC`,
      [sucursal_id]
    );

    return res.rows;
  }

  static async obtenerClientePorId(id, sucursal_id) {
    const res = await db.query(
      `SELECT * FROM clientes
       WHERE id = $1 AND sucursal_id = $2`,
      [id, sucursal_id]
    );

    return res.rows[0];
  }

}

module.exports = ClientesModel;
