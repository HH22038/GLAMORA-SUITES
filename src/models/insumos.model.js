const db = require("../config/db");

const InsumosModel = {

  async crear({ nombre, descripcion, categoria, cantidad_inicial, unidad_medida, sucursal_id }) {
    const result = await db.query(
      `INSERT INTO insumos (nombre, descripcion, categoria, cantidad_inicial, cantidad_actual, unidad_medida, sucursal_id)
       VALUES ($1,$2,$3,$4,$4,$5,$6) RETURNING *`,
      [nombre, descripcion, categoria, cantidad_inicial, unidad_medida, sucursal_id]
    );

    return result.rows[0];
  },

  async listar() {
    const result = await db.query(`SELECT * FROM insumos ORDER BY id DESC`);
    return result.rows;
  },

  async actualizarCantidad(id, cantidad_actual) {
    const result = await db.query(
      `UPDATE insumos SET cantidad_actual = $1 WHERE id = $2 RETURNING *`,
      [cantidad_actual, id]
    );
    return result.rows[0];
  }

};

module.exports = InsumosModel;
