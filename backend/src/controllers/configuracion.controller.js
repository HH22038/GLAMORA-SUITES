// backend/src/controllers/configuracion.controller.js
const ConfigModel = require('../models/configuracion.model');

const getSid = (req) => parseInt(req.usuario?.sucursal_id);

const obtenerConfig = async (req, res) => {
  try {
    const config = await ConfigModel.obtener(getSid(req));
    res.json({ ok: true, config: config || {} });
  } catch(e) {
    console.error('Error obtener config:', e);
    res.status(500).json({ ok: false, msg: 'Error' });
  }
};

const guardarConfig = async (req, res) => {
  try {
    const config = await ConfigModel.guardar(getSid(req), req.body);
    res.json({ ok: true, config, msg: 'Configuración guardada' });
  } catch(e) {
    console.error('Error guardar config:', e);
    res.status(500).json({ ok: false, msg: e.message || 'Error' });
  }
};

module.exports = { obtenerConfig, guardarConfig };

// ──────────────────────────────────────────────────────────
// backend/src/routes/configuracion.routes.js
// ──────────────────────────────────────────────────────────
// Agregar en app.js:
// app.use('/api/configuracion', require('./routes/configuracion.routes'));