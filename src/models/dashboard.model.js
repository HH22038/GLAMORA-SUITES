// ✅ src/models/dashboard.model.js

const db = require("../config/db");

const DashboardModel = {

  // 📌 Resumen del día
  async ventasDelDia(sucursal_id = null) {
    const query = `
      SELECT 
        COUNT(*) AS total_ventas,
        SUM(total) AS monto_total
      FROM ventas
      WHERE DATE(fecha) = CURRENT_DATE
      ${sucursal_id ? "AND sucursal_id = $1" : ""}
    `;

    const values = sucursal_id ? [sucursal_id] : [];
    const result = await db.query(query, values);
    return result.rows[0];
  },

  // 📌 Resumen del mes agrupado por método de pago
  async ventasPorMetodoPago(sucursal_id = null) {
    const query = `
      SELECT metodo_pago, SUM(total) AS total
      FROM ventas
      WHERE DATE_PART('month', fecha) = DATE_PART('month', CURRENT_DATE)
      AND DATE_PART('year', fecha) = DATE_PART('year', CURRENT_DATE)
      ${sucursal_id ? "AND sucursal_id = $1" : ""}
      GROUP BY metodo_pago
      ORDER BY total DESC;
    `;

    const values = sucursal_id ? [sucursal_id] : [];
    const result = await db.query(query, values);
    return result.rows;
  },

  // 📌 Histórico por año para gráficos (para comparar meses)
  async ventasPorMes(year, sucursal_id = null) {
    const query = `
      SELECT 
        DATE_PART('month', fecha) AS mes,
        SUM(total) AS total_mes
      FROM ventas
      WHERE DATE_PART('year', fecha) = $1
      ${sucursal_id ? "AND sucursal_id = $2" : ""}
      GROUP BY mes
      ORDER BY mes;
    `;

    const values = sucursal_id ? [year, sucursal_id] : [year];
    const result = await db.query(query, values);
    return result.rows;
  }

};

module.exports = DashboardModel;
