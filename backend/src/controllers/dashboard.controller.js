// ✅ src/controllers/dashboard.controller.js

const DashboardModel = require("../models/dashboard.model");

const resumenDashboard = async (req, res) => {
  try {
    const sucursal_id = req.query.sucursal_id || null;

    const ventasHoy = await DashboardModel.ventasDelDia(sucursal_id);
    const metodosPago = await DashboardModel.ventasPorMetodoPago(sucursal_id);

    res.json({
      ok: true,
      resumen: {
        ventasHoy,
        metodosPago
      }
    });

  } catch (error) {
    console.error("❌ Error en dashboard.resumen:", error);
    res.status(500).json({ ok: false, msg: "Error en el servidor" });
  }
};

const ventasHistoricas = async (req, res) => {
  try {
    const year = req.query.year || new Date().getFullYear();
    const sucursal_id = req.query.sucursal_id || null;

    const historico = await DashboardModel.ventasPorMes(year, sucursal_id);

    res.json({
      ok: true,
      historico
    });

  } catch (error) {
    console.error("❌ Error en dashboard.historico:", error);
    res.status(500).json({ ok: false, msg: "Error en el servidor" });
  }
};

module.exports = { resumenDashboard, ventasHistoricas };
