const ConfiguracionModel = require("../models/configuracion.model");

// ✅ Crear configuración
async function crearConfiguracion(req, res) {
  try {
    const config = await ConfiguracionModel.crear(req.body);
    res.json({ ok: true, configuracion: config });
  } catch (error) {
    console.error("Error crear configuración:", error);
    res.status(500).json({ ok: false, msg: "Error en el servidor" });
  }
}

// ✅ Actualizar configuración
async function actualizarConfiguracion(req, res) {
  try {
    const { id } = req.params;
    const config = await ConfiguracionModel.actualizar(id, req.body);
    res.json({ ok: true, configuracion: config });
  } catch (error) {
    console.error("Error actualizar configuración:", error);
    res.status(500).json({ ok: false, msg: "Error en el servidor" });
  }
}

// ✅ Obtener configuración
async function obtenerConfiguracion(req, res) {
  try {
    const config = await ConfiguracionModel.obtener();
    res.json({ ok: true, configuracion: config });
  } catch (error) {
    console.error("Error obtener configuración:", error);
    res.status(500).json({ ok: false, msg: "Error en el servidor" });
  }
}

module.exports = { crearConfiguracion, actualizarConfiguracion, obtenerConfiguracion };
