// src/controllers/cierres.controller.js

const CierresModel = require("../models/cierres.model");
const { generarPDFCierre, enviarCorreoCierre } = require("../services/cierre.service");
const db = require("../config/db");

// ✅ CREAR CIERRE
async function crearCierre(req, res) {
  try {
    const usuario_id = req.usuario?.id || req.body.usuario_id;

    // ✅ Extraemos sólo los campos que se guardan en DB (sin total)
    const {
      sucursal_id,
      metodo_efectivo,
      metodo_tarjeta,
      metodo_transferencia,
      bitcoin,
      canje,
      otros,
      comentario,
      nombre_responsable
    } = req.body;

    const cierre = await CierresModel.crear({
      usuario_id,
      sucursal_id,
      metodo_efectivo,
      metodo_tarjeta,
      metodo_transferencia,
      bitcoin,
      canje,
      otros,
      comentario,
      nombre_responsable
    });

    // ✅ Generar el PDF del cierre
    const pdfBuf = await generarPDFCierre(cierre);
    const base64 = pdfBuf.toString("base64");

    await db.query(
      `UPDATE cierres_dia SET pdf_cierre = $1 WHERE id = $2`,
      [base64, cierre.id]
    );

    // ✅ Enviar correo si aplica
    await enviarCorreoCierre(cierre, base64);

    res.json({
      ok: true,
      msg: "Cierre generado correctamente",
      cierre
    });

  } catch (error) {
    console.error("❌ ERROR crearCierre:", error);
    res.status(500).json({ ok: false, msg: "Error en el servidor" });
  }
}

// ✅ LISTAR CIERRES
async function listarCierres(req, res) {
  try {
    const cierres = await CierresModel.listar();
    res.json({ ok: true, cierres });

  } catch (error) {
    console.error("❌ ERROR listarCierres:", error);
    res.status(500).json({ ok: false, msg: "Error en el servidor" });
  }
}

module.exports = {
  crearCierre,
  listar: listarCierres
};
