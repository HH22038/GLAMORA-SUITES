// src/models/subscriptions.model.js
const db = require('../config/db');

const SubscriptionsModel = {
  async crear({ usuario_id, sucursal_nombre, sucursal_telefono, sucursal_direccion, sucursal_correo, plan = 'basico', price = 40.00, provider = null, provider_session_id = null }) {
    const q = `
      INSERT INTO suscripciones 
      (usuario_id, sucursal_nombre, sucursal_telefono, sucursal_direccion, sucursal_correo, plan, price, provider, provider_session_id)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      RETURNING *;
    `;
    const values = [usuario_id, sucursal_nombre, sucursal_telefono, sucursal_direccion, sucursal_correo, plan, price, provider, provider_session_id];
    const res = await db.query(q, values);
    return res.rows[0];
  },

  async actualizarEstado(id, status, paid_at = null) {
    const q = `UPDATE suscripciones SET status = $1, paid_at = $2 WHERE id = $3 RETURNING *;`;
    const res = await db.query(q, [status, paid_at, id]);
    return res.rows[0];
  },

  async obtenerPorId(id) {
    const res = await db.query(`SELECT * FROM suscripciones WHERE id = $1`, [id]);
    return res.rows[0];
  },

  async obtenerPorSessionId(provider_session_id) {
    const res = await db.query(`SELECT * FROM suscripciones WHERE provider_session_id = $1`, [provider_session_id]);
    return res.rows[0];
  }
};

module.exports = SubscriptionsModel;