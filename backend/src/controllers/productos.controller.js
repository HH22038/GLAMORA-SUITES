// src/controllers/productos.controller.js
const ProductosModel = require('../models/productos.model');

const obtenerProductos = async (req, res) => {
  try {
    const tipo = req.query.tipo; // ejemplo: /api/productos?tipo=insumo
    const productos = await ProductosModel.obtenerProductos(tipo);

    res.json({ ok: true, productos });
  } catch (error) {
    console.log("Error obteniendo productos:", error);
    res.status(500).json({ ok: false, msg: "Error interno" });
  }
};

const crearProducto = async (req, res) => {
  try {
    const nuevoProducto = await ProductosModel.crearProducto(req.body);
    res.status(201).json({ ok: true, producto: nuevoProducto });
  } catch (error) {
    console.log("Error creando producto:", error);
    res.status(500).json({ ok: false, msg: "Error interno" });
  }
};

module.exports = {
  obtenerProductos,
  crearProducto
};
