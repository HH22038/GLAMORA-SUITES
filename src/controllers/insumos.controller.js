const InsumosModel = require("../models/insumos.model");

exports.crear = async (req, res) => {
  try {
    const data = await InsumosModel.crear(req.body);
    res.json({ ok: true, insumo: data });

  } catch (error) {
    res.status(500).json({ ok: false, msg: "Error en servidor", error });
  }
};

exports.listar = async (req, res) => {
  try {
    const data = await InsumosModel.listar();
    res.json({ ok: true, insumos: data });

  } catch (error) {
    res.status(500).json({ ok: false, msg: "Error en servidor", error });
  }
};

exports.actualizarCantidad = async (req, res) => {
  try {
    const data = await InsumosModel.actualizarCantidad(req.params.id, req.body.cantidad_actual);
    res.json({ ok: true, insumo: data });

  } catch (error) {
    res.status(500).json({ ok: false, msg: "Error en servidor", error });
  }
};
