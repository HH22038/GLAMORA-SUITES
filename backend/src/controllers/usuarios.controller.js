// src/controllers/usuarios.controller.js
const db = require('../config/db');

const getUsuarios = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, nombre, usuario, rol, salon_id, fecha_registro 
       FROM usuarios
       ORDER BY id ASC`
    );

    res.json({
      ok: true,
      usuarios: result.rows
    });
  } catch (error) {
    console.error('❌ Error al obtener usuarios:', error);
    res.status(500).json({
      ok: false,
      mensaje: 'Error en la consulta'
    });
  }
};

module.exports = { getUsuarios };
