// ✅ src/models/ventas.model.js (versión correcta con CommonJS)

const db = require("../config/db");

const VentasModel = {

  async crearVenta({ usuario_id, cliente_id, sucursal_id, tipo_factura, metodo_pago, items }) {
    const client = await db.connect();

    try {
      await client.query("BEGIN");

      // Calcular total de la venta
      const total = items.reduce((sum, item) => sum + (item.cantidad * item.precio), 0);

      // ✅ Insertar solo columnas existente (numero_factura lo genera la BD)
      const ventaQuery = `
        INSERT INTO ventas (usuario_id, cliente_id, tipo_factura, metodo_pago, total, sucursal_id)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, numero_factura, total, fecha, tipo_factura, metodo_pago;
      `;

      const ventaValues = [usuario_id, cliente_id, tipo_factura, metodo_pago, total, sucursal_id];
      const resultVenta = await client.query(ventaQuery, ventaValues);
      const ventaId = resultVenta.rows[0].id;

      // ✅ Insertar DETALLE (tabla correcta detalle_venta SIN S)
      const detalleQuery = `
        INSERT INTO detalle_venta (venta_id, tipo_item, item_id, cantidad, precio, sucursal_id)
        VALUES ($1, $2, $3, $4, $5, $6);
      `;

      for (const item of items) {
        await client.query(detalleQuery, [
          ventaId,
          item.tipo_item,
          item.item_id,
          item.cantidad,
          item.precio,
          sucursal_id
        ]);
      }

      await client.query("COMMIT");

      return {
        ok: true,
        msg: "Venta creada correctamente",
        venta: resultVenta.rows[0],
      };

    } catch (error) {
      await client.query("ROLLBACK");
      console.log("❌ ERROR MODEL crearVenta:", error);
      throw error;
    } finally {
      client.release();
    }
  },


  // ✅ LISTAR TODAS LAS VENTAS
  async obtenerVentas() {
    const query = `
      SELECT v.id, v.numero_factura, v.total, v.fecha, v.tipo_factura, v.metodo_pago,
             u.usuario, c.nombre AS cliente
      FROM ventas v
      LEFT JOIN usuarios u ON v.usuario_id = u.id
      LEFT JOIN clientes c ON v.cliente_id = c.id
      ORDER BY v.id DESC;
    `;

    const result = await db.query(query);
    return result.rows;
  },

  // ✅ OBTENER VENTA POR ID + DETALLE (tabla detalle_venta SIN S)
  async obtenerVentaPorId(id) {
    const venta = await db.query(`SELECT * FROM ventas WHERE id = $1`, [id]);
    const detalle = await db.query(`SELECT * FROM detalle_venta WHERE venta_id = $1`, [id]);

    return {
      venta: venta.rows[0],
      detalle: detalle.rows
    };
  }

};

module.exports = VentasModel;
