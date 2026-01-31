const db = require("../config/db");

const ConfiguracionModel = {

  async crear({ nombre_salon, telefono, direccion, correo_salon, logo_url, fidelidad_activa }) {
    const query = `
      INSERT INTO configuracion_sistema
      (nombre_salon, telefono, direccion, correo_salon, logo_url, fidelidad_activa)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *;
    `;

    const values = [
      nombre_salon,
      telefono,
      direccion,
      correo_salon,
      logo_url,
      fidelidad_activa
    ];

    const result = await db.query(query, values);
    return result.rows[0];
  },

  async actualizar(id, datos) {
    const { nombre_salon, telefono, direccion, correo_salon, logo_url, fidelidad_activa } = datos;

    const query = `
      UPDATE configuracion_sistema
      SET nombre_salon = $1,
          telefono = $2,
          direccion = $3,
          correo_salon = $4,
          logo_url = $5,
          fidelidad_activa = $6
      WHERE id = $7
      RETURNING *;
    `;

    const values = [
      nombre_salon,
      telefono,
      direccion,
      correo_salon,
      logo_url,
      fidelidad_activa,
      id
    ];

    const result = await db.query(query, values);
    return result.rows[0];
  },

  async obtener() {
    const result = await db.query(`SELECT * FROM configuracion_sistema LIMIT 1`);
    return result.rows[0];
  }
};

module.exports = ConfiguracionModel;
