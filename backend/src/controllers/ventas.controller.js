// src/controllers/ventas.controller.js
const VentasModel = require('../models/ventas.model');
const db = require('../config/db');
const { generarPDFVenta, enviarFacturaPorCorreo } = require('../services/invoice.service');

const crearVenta = async (req, res) => {
  try {
    const usuario_id = req.usuario?.id || req.body.usuario_id;

    const { cliente_id, tipo_factura = "normal", metodo_pago = "efectivo", items } = req.body;

    if (!usuario_id || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ ok: false, msg: "Faltan datos requeridos" });
    }

    // ✅ Crear la venta en BD (el modelo calcula el total e inserta detalle)
    const ventaCreada = await VentasModel.crearVenta({
      usuario_id,
      cliente_id: cliente_id || null,
      tipo_factura,
      metodo_pago,
      items
    });

    // ✅ Obtener la venta completa para el PDF (con detalle incluido)
    const ventaCompleta = await VentasModel.obtenerVentaPorId(ventaCreada.venta.id);

    // ✅ Si hubo cliente, recuperamos su correo
    let cliente = null;
    if (cliente_id) {
      const clienteRes = await db.query(
        `SELECT id, nombre, correo FROM clientes WHERE id = $1`,
        [cliente_id]
      );
      cliente = clienteRes.rows[0];
    }

    // ✅ Generar PDF y guardar el base64 en BD (sin bloquear la respuesta)
    generarPDFVenta(ventaCompleta, cliente || {})
      .then(async (pdfBuf) => {
        const pdfBase64 = pdfBuf.toString("base64");

        await db.query(
          `UPDATE ventas SET recibo_pdf = $1 WHERE id = $2`,
          [pdfBase64, ventaCompleta.venta.id]
        );

        if (cliente && cliente.correo) {
          await enviarFacturaPorCorreo({
            clienteCorreo: cliente.correo,
            clienteNombre: cliente.nombre,
            venta: ventaCompleta.venta
          });
        }
      })
      .catch(err => {
        console.error("⚠️ Error generando/enviando PDF:", err);
      });

    return res.status(201).json({
      ok: true,
      msg: "Venta creada correctamente",
      venta: ventaCreada.venta,
    });

  } catch (error) {
    console.error("Error crear venta:", error);
    return res.status(500).json({ ok: false, msg: "Error en el servidor" });
  }
};

const listarVentas = async (req, res) => {
  try {
    const ventas = await VentasModel.obtenerVentas();
    res.json({ ok: true, ventas });
  } catch (error) {
    console.error("Error listar ventas:", error);
    res.status(500).json({ ok: false, msg: "Error en el servidor" });
  }
};

const obtenerVenta = async (req, res) => {
  try {
    const venta = await VentasModel.obtenerVentaPorId(req.params.id);
    if (!venta) return res.status(404).json({ ok: false, msg: "Venta no encontrada" });

    res.json({ ok: true, venta });
  } catch (error) {
    console.error("Error obtener venta:", error);
    res.status(500).json({ ok: false, msg: "Error en el servidor" });
  }
};

module.exports = { crearVenta, listarVentas, obtenerVenta };
