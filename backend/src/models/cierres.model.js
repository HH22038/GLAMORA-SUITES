// ✅ src/models/cierres.model.js
const db = require("../config/db");

const CierresModel = {

  async crear({
    usuario_id, sucursal_id,
    metodo_efectivo, metodo_tarjeta, metodo_transferencia,
    bitcoin, canje, otros,
    comentario, nombre_responsable
  }) {

    const query = `
      INSERT INTO cierres_dia (
        usuario_id, sucursal_id,
        efectivo, tarjeta, transferencia, bitcoin, canje, otros,
        comentario, nombre_responsable
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      RETURNING *;
    `;

    const values = [
      usuario_id,
      sucursal_id,
      metodo_efectivo || 0,
      metodo_tarjeta || 0,
      metodo_transferencia || 0,
      bitcoin || 0,
      canje || 0,
      otros || 0,
      comentario || null,
      nombre_responsable || null
    ];

    const result = await db.query(query, values);
    return result.rows[0];
  },

  async listar() {
    const result = await db.query(`
      SELECT *
      FROM cierres_dia
      ORDER BY creado_en DESC;
    `);
    return result.rows;
  }

};

module.exports = CierresModel;
