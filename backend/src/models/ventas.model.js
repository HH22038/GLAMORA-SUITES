// backend/src/models/ventas.model.js
const db = require('../config/db');

const VentasModel = {

  // ── SELECT DATA para el POS ────────────────────────────
  async obtenerSelectData(sucursal_id) {
    const sid = parseInt(sucursal_id);
    const [clientes, empleados, categorias, servicios, productos, config] = await Promise.all([
      db.query(`SELECT id, nombre, telefono, correo, tipo_cliente,
                  puntos_fidelidad, descuento_porcentaje, membresia_activa
                FROM clientes WHERE sucursal_id=$1 AND (estado=true OR estado IS NULL)
                ORDER BY nombre`, [sid]),
      db.query(`SELECT id, nombre, cargo, comision_servicio, comision_producto
                FROM empleados WHERE salon_id=$1 AND estado=true ORDER BY nombre`, [sid]),
      db.query(`SELECT id, nombre, icono FROM categorias_servicios ORDER BY nombre`),
      db.query(`SELECT id, nombre, precio, categoria_id, duracion_minutos
                FROM servicios WHERE estado=true ORDER BY nombre`),
      db.query(`SELECT p.id, p.nombre, p.precio_venta AS precio, p.stock,
                  p.categoria_id, cp.nombre AS categoria_nombre, cp.icono AS categoria_icono
                FROM productos p
                LEFT JOIN categorias_productos cp ON cp.id = p.categoria_id
                WHERE p.sucursal_id=$1 AND p.estado=true AND p.stock>0 AND p.tipo='venta'
                ORDER BY cp.nombre, p.nombre`, [sid]),
      db.query(`SELECT clave, valor FROM configuracion WHERE sucursal_id=$1`, [sid])
        .catch(() => ({ rows: [] })),
    ]);
    const cfg = {};
    for (const r of config.rows) cfg[r.clave] = r.valor;
    return {
      clientes:   clientes.rows,
      empleados:  empleados.rows,
      categorias: categorias.rows,
      servicios:  servicios.rows,
      productos:  productos.rows,
      config:     cfg,
    };
  },

  // ── Cargar cita para el POS ────────────────────────────
  async obtenerCitaParaPOS(cita_id, sucursal_id) {
    const r = await db.query(`
      SELECT c.*, cl.nombre AS cliente_nombre, cl.correo AS cliente_correo,
        cl.telefono AS cliente_telefono, cl.puntos_fidelidad,
        cl.descuento_porcentaje, cl.tipo_cliente,
        s.nombre AS servicio_nombre, s.precio AS servicio_precio,
        e.nombre AS empleado_nombre, e.comision_servicio
      FROM citas c
      LEFT JOIN clientes cl ON cl.id = c.cliente_id
      LEFT JOIN servicios s  ON s.id  = c.servicio_id
      LEFT JOIN empleados e  ON e.id  = c.empleado_id
      WHERE c.id=$1 AND c.sucursal_id=$2 AND c.estado NOT IN ('cancelada','completada','anulada')
    `, [cita_id, sucursal_id]);
    return r.rows[0];
  },

  // ── Citas pendientes del día ───────────────────────────
  async obtenerCitasDia(sucursal_id) {
    // Usar fecha del servidor en zona SV (UTC-6) via PostgreSQL para evitar desfase
    const r = await db.query(`
      SELECT
        c.id, c.hora_cita, c.estado,
        c.adelanto, c.estado_pago, c.tipo_pago,
        cl.nombre   AS cliente_nombre,
        cl.id       AS cliente_id,
        cl.telefono AS cliente_telefono,
        s.nombre    AS servicio_nombre,
        s.precio    AS servicio_precio,
        e.nombre    AS empleado_nombre,
        e.id        AS empleado_id
      FROM citas c
      LEFT JOIN clientes  cl  ON cl.id = c.cliente_id
      LEFT JOIN servicios s   ON s.id  = c.servicio_id
      LEFT JOIN empleados e   ON e.id  = c.empleado_id
      WHERE c.sucursal_id = $1
        AND c.fecha_cita  = (NOW() AT TIME ZONE 'America/El_Salvador')::date
        AND c.estado NOT IN ('cancelada','completada','anulada')
      ORDER BY c.hora_cita ASC
    `, [parseInt(sucursal_id)]);
    return r.rows;
  },

  // ── CREAR VENTA completa ───────────────────────────────
  async crearVenta({
    usuario_id, cliente_id, sucursal_id, tipo_factura,
    items, pagos, descuento_global, puntos_usados,
    puntos_ganados, notas, cita_id
  }) {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const subtotal = items.reduce((s, i) => s + (i.cantidad * i.precio - (i.descuento||0)), 0);
      const desc     = parseFloat(descuento_global)||0;
      const iva      = tipo_factura === 'ccf' ? (subtotal - desc) * 0.13 : 0;
      const total    = subtotal - desc + iva - (puntos_usados||0);

      // Insertar venta
      const vRes = await client.query(`
        INSERT INTO ventas (
          usuario_id, cliente_id, sucursal_id, tipo_factura, metodo_pago,
          subtotal, descuento, impuesto, total,
          puntos_usados, puntos_ganados, notas, cita_id,
          estado, cobrado_por, fecha
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'completada',$1,NOW())
        RETURNING *`,
        [usuario_id, cliente_id||null, sucursal_id, tipo_factura,
         pagos[0]?.metodo||'efectivo',
         subtotal.toFixed(2), desc.toFixed(2), iva.toFixed(2), total.toFixed(2),
         puntos_usados||0, puntos_ganados||0, notas||null, cita_id||null]
      );
      const venta = vRes.rows[0];

      // Insertar pagos múltiples
      for (const p of pagos) {
        await client.query(
          `INSERT INTO venta_pagos (venta_id, metodo, monto, referencia)
           VALUES ($1,$2,$3,$4)`,
          [venta.id, p.metodo, p.monto, p.referencia||null]
        );
      }

      // Insertar detalle + comisiones
      for (const item of items) {
        const precioFinal = item.precio - (item.descuento||0);
        const dRes = await client.query(`
          INSERT INTO detalle_venta
            (venta_id, tipo_item, item_id, nombre, cantidad, precio,
             descuento, empleado_id, comision, sucursal_id)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
          [venta.id, item.tipo_item, item.item_id, item.nombre,
           item.cantidad, item.precio, item.descuento||0,
           item.empleado_id||null,
           item.comision||0, sucursal_id]
        );

        // Registrar comisión si tiene empleado
        if (item.empleado_id && item.comision > 0) {
          await client.query(`
            INSERT INTO comisiones_empleado
              (empleado_id, venta_id, detalle_id, monto, tipo, sucursal_id)
            VALUES ($1,$2,$3,$4,$5,$6)`,
            [item.empleado_id, venta.id, dRes.rows[0].id,
             (precioFinal * item.comision / 100).toFixed(2),
             item.tipo_item, sucursal_id]
          );
        }

        // Descontar stock si es producto
        if (item.tipo_item === 'producto') {
          await client.query(
            `UPDATE productos SET stock = stock - $1 WHERE id = $2`,
            [item.cantidad, item.item_id]
          );
        }
      }

      // Actualizar puntos del cliente
      if (cliente_id) {
        if (puntos_usados > 0) {
          await client.query(
            `UPDATE clientes SET puntos_fidelidad = GREATEST(0, puntos_fidelidad - $1) WHERE id=$2`,
            [puntos_usados, cliente_id]
          );
        }
        if (puntos_ganados > 0) {
          await client.query(
            `UPDATE clientes SET puntos_fidelidad = puntos_fidelidad + $1,
               servicios_acumulados = servicios_acumulados + $2 WHERE id=$3`,
            [puntos_ganados, items.filter(i=>i.tipo_item==='servicio').length, cliente_id]
          );
          await client.query(`
            INSERT INTO fidelidad (cliente_id, puntos, tipo, sucursal_id)
            VALUES ($1,$2,'puntos',$3)`,
            [cliente_id, puntos_ganados, sucursal_id]
          );
        }
      }

      // Marcar cita como facturada
      if (cita_id) {
        await client.query(
          `UPDATE citas SET estado='completada', estado_pago='pagado' WHERE id=$1`, [cita_id]
        );
      }

      await client.query('COMMIT');
      return venta;
    } catch(e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  },

  // ── Listar ventas del día ──────────────────────────────
  async listarVentas(sucursal_id, { fecha, limite=50 } = {}) {
    const f = fecha || new Date().toISOString().split('T')[0];
    const r = await db.query(`
      SELECT v.*,
        cl.nombre AS cliente_nombre,
        u.nombre  AS cajero_nombre,
        (SELECT json_agg(json_build_object(
          'metodo',p.metodo,'monto',p.monto)) FROM venta_pagos p WHERE p.venta_id=v.id
        ) AS pagos,
        (SELECT COUNT(*) FROM detalle_venta d WHERE d.venta_id=v.id) AS num_items
      FROM ventas v
      LEFT JOIN clientes cl ON cl.id=v.cliente_id
      LEFT JOIN usuarios u  ON u.id=v.cobrado_por
      WHERE v.sucursal_id=$1 AND DATE(v.fecha)=$2
      ORDER BY v.fecha DESC LIMIT $3`,
      [sucursal_id, f, limite]
    );
    return r.rows;
  },

  // ── Obtener venta por ID con detalle ───────────────────
  async obtenerVentaPorId(id) {
    const [venta, detalle, pagos] = await Promise.all([
      db.query(`
        SELECT v.*, cl.nombre AS cliente_nombre, cl.correo AS cliente_correo,
          u.nombre AS cajero_nombre
        FROM ventas v
        LEFT JOIN clientes cl ON cl.id=v.cliente_id
        LEFT JOIN usuarios u  ON u.id=v.cobrado_por
        WHERE v.id=$1`, [id]),
      db.query(`
        SELECT d.*, e.nombre AS empleado_nombre
        FROM detalle_venta d
        LEFT JOIN empleados e ON e.id=d.empleado_id
        WHERE d.venta_id=$1`, [id]),
      db.query(`SELECT * FROM venta_pagos WHERE venta_id=$1`, [id]),
    ]);
    return { venta: venta.rows[0], detalle: detalle.rows, pagos: pagos.rows };
  },

  // ── Stats del día ──────────────────────────────────────
  async obtenerStatsDia(sucursal_id) {
    const hoy = new Date().toISOString().split('T')[0];
    const r = await db.query(`
      SELECT
        COUNT(*)                                      AS total_ventas,
        COALESCE(SUM(total),0)                        AS total_dia,
        COUNT(*) FILTER (WHERE tipo_factura='ccf')    AS ccf,
        COUNT(*) FILTER (WHERE tipo_factura='consumidor_final') AS cf
      FROM ventas WHERE sucursal_id=$1 AND DATE(fecha)=$2`,
      [sucursal_id, hoy]
    );
    return r.rows[0];
  },
  // ── Anular venta ─────────────────────────────────────
  async anularVenta(id, sucursal_id, motivo, usuario_id) {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const v = await client.query(
        `SELECT * FROM ventas WHERE id=$1 AND sucursal_id=$2 AND estado!='anulada'`,
        [id, sucursal_id]
      );
      if(!v.rows[0]) throw new Error('Venta no encontrada o ya anulada');

      await client.query(`UPDATE ventas SET estado='anulada' WHERE id=$1`, [id]);

      await client.query(`
        INSERT INTO anulaciones_venta
          (venta_id, motivo, usuario_id, sucursal_id, numero_factura_ref)
        VALUES ($1,$2,$3,$4,$5)`,
        [id, motivo, usuario_id, sucursal_id, v.rows[0].numero_factura]
      );

      const detalle = await client.query(
        `SELECT * FROM detalle_venta WHERE venta_id=$1 AND tipo_item='producto'`, [id]
      );
      for(const d of detalle.rows) {
        await client.query(
          `UPDATE productos SET stock=stock+$1 WHERE id=$2`, [d.cantidad, d.item_id]
        );
      }

      if(v.rows[0].puntos_ganados > 0 && v.rows[0].cliente_id) {
        await client.query(
          `UPDATE clientes SET puntos_fidelidad=GREATEST(0,puntos_fidelidad-$1) WHERE id=$2`,
          [v.rows[0].puntos_ganados, v.rows[0].cliente_id]
        );
      }

      await client.query('COMMIT');
      return { ok: true };
    } catch(e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  },

  // ── Listar anulaciones ───────────────────────────────
  async listarAnulaciones(sucursal_id, fecha) {
    let q = `
      SELECT a.id, a.numero_factura_ref, a.motivo, a.fecha,
        u.nombre AS usuario_nombre, v.total AS venta_total
      FROM anulaciones_venta a
      LEFT JOIN usuarios u ON u.id = a.usuario_id
      LEFT JOIN ventas v   ON v.id = a.venta_id
      WHERE a.sucursal_id=$1`;
    const vals = [sucursal_id];
    if(fecha){ vals.push(fecha); q += ` AND DATE(a.fecha)=$2`; }
    q += ` ORDER BY a.fecha DESC LIMIT 100`;
    const r = await db.query(q, vals);
    return r.rows;
  },

  // ── Categorías del día ────────────────────────────────
  async categoriasDia(sucursal_id, fecha) {
    const f = fecha || new Date().toISOString().split('T')[0];
    const r = await db.query(`
      SELECT
        COALESCE(cs.nombre, 'Sin categoría') AS categoria,
        COALESCE(s.nombre, dv.nombre)         AS servicio_nombre,
        COUNT(dv.id)                          AS total_servicios,
        COALESCE(SUM(dv.precio * dv.cantidad - dv.descuento), 0) AS total_monto,
        json_agg(json_build_object('nombre', e.nombre))
          FILTER (WHERE e.nombre IS NOT NULL) AS empleados_raw
      FROM detalle_venta dv
      JOIN ventas v ON v.id = dv.venta_id
      LEFT JOIN servicios s ON s.id = dv.item_id AND dv.tipo_item='servicio'
      LEFT JOIN categorias_servicios cs ON cs.id = s.categoria_id
      LEFT JOIN empleados e ON e.id = dv.empleado_id
      WHERE v.sucursal_id=$1 AND DATE(v.fecha)=$2 AND v.estado!='anulada'
        AND dv.tipo_item='servicio'
      GROUP BY cs.nombre, s.nombre, dv.nombre
      ORDER BY total_monto DESC`,
      [sucursal_id, f]
    );

    return r.rows.map(row => {
      const empMap = {};
      (row.empleados_raw || []).forEach(e => {
        if(e && e.nombre) empMap[e.nombre] = (empMap[e.nombre] || 0) + 1;
      });
      return {
        categoria:       row.categoria,
        servicio_nombre: row.servicio_nombre,
        total_servicios: parseInt(row.total_servicios),
        total_monto:     parseFloat(row.total_monto),
        empleados:       Object.entries(empMap).map(([nombre, cantidad]) => ({ nombre, cantidad })),
      };
    });
  },

};

module.exports = VentasModel;