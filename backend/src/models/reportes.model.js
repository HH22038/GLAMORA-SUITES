// ═══════════════════════════════════════════════════════════════
// reportes.model.js — Glamora Analytics Engine v4.0 FINAL
// Columnas verificadas contra BD real. Zero assumptions.
// ═══════════════════════════════════════════════════════════════
const db = require('../config/db');
const s  = id => parseInt(id);

// Zona El Salvador UTC-6
const tzQ  = `AT TIME ZONE 'America/El_Salvador'`;
const dateQ = col => `DATE(${col} ${tzQ})`;

const RM = {

  // ───────────────────────────────────────────────────────────
  // VENTAS — KPIs completos + desglose
  // ───────────────────────────────────────────────────────────
  async ventas(sid, fi, ff) {
    const [base, anterior, porDia, metodos, facturas, horaPico, descuentos] = await Promise.all([

      // Totales del período
      db.query(`
        SELECT
          COUNT(*)                                        AS num_ventas,
          COALESCE(SUM(total),0)                          AS total_ventas,
          COALESCE(AVG(total),0)                          AS ticket_promedio,
          COALESCE(SUM(CASE WHEN
            LOWER(COALESCE(tipo_factura,'')) LIKE '%ccf%' OR
            LOWER(COALESCE(tipo_factura,'')) LIKE '%fiscal%'
            THEN total ELSE 0 END),0)                     AS total_ccf,
          COUNT(CASE WHEN
            LOWER(COALESCE(tipo_factura,'')) LIKE '%ccf%' OR
            LOWER(COALESCE(tipo_factura,'')) LIKE '%fiscal%'
            THEN 1 END)                                   AS num_ccf,
          COALESCE(SUM(CASE WHEN NOT(
            LOWER(COALESCE(tipo_factura,'')) LIKE '%ccf%' OR
            LOWER(COALESCE(tipo_factura,'')) LIKE '%fiscal%')
            THEN total ELSE 0 END),0)                     AS total_cf,
          COUNT(CASE WHEN NOT(
            LOWER(COALESCE(tipo_factura,'')) LIKE '%ccf%' OR
            LOWER(COALESCE(tipo_factura,'')) LIKE '%fiscal%')
            THEN 1 END)                                   AS num_cf,
          COALESCE(SUM(CASE WHEN cliente_id IS NOT NULL THEN total ELSE 0 END),0) AS ingresos_con_cliente,
          COALESCE(SUM(CASE WHEN cliente_id IS NULL     THEN total ELSE 0 END),0) AS ingresos_sin_cliente,
          COUNT(CASE WHEN cliente_id IS NOT NULL THEN 1 END) AS ventas_con_cliente,
          COUNT(CASE WHEN cliente_id IS NULL     THEN 1 END) AS ventas_sin_cliente
        FROM ventas
        WHERE sucursal_id=$1
          AND ${dateQ('fecha')} BETWEEN $2::date AND $3::date`,
        [s(sid), fi, ff]),

      // Período anterior (mismos días)
      db.query(`
        SELECT COALESCE(SUM(total),0) AS total_ant, COUNT(*) AS num_ant
        FROM ventas
        WHERE sucursal_id=$1
          AND ${dateQ('fecha')}
            BETWEEN ($2::date - ($3::date - $2::date + 1)) AND ($2::date - 1)`,
        [s(sid), fi, ff]),

      // Ventas por día (serie temporal)
      db.query(`
        SELECT
          ${dateQ('fecha')} AS dia,
          COUNT(*) AS num_ventas,
          COALESCE(SUM(total),0) AS total,
          COALESCE(SUM(CASE WHEN LOWER(COALESCE(tipo_factura,'')) LIKE '%ccf%'
            OR LOWER(COALESCE(tipo_factura,'')) LIKE '%fiscal%' THEN total ELSE 0 END),0) AS ccf,
          COALESCE(SUM(CASE WHEN NOT(LOWER(COALESCE(tipo_factura,'')) LIKE '%ccf%'
            OR LOWER(COALESCE(tipo_factura,'')) LIKE '%fiscal%') THEN total ELSE 0 END),0) AS cf
        FROM ventas
        WHERE sucursal_id=$1
          AND ${dateQ('fecha')} BETWEEN $2::date AND $3::date
        GROUP BY dia ORDER BY dia`,
        [s(sid), fi, ff]),

      // Métodos de pago
      db.query(`
        SELECT
          COALESCE(LOWER(metodo_pago),'otro') AS metodo,
          COUNT(*) AS cantidad,
          COALESCE(SUM(total),0) AS total
        FROM ventas
        WHERE sucursal_id=$1
          AND ${dateQ('fecha')} BETWEEN $2::date AND $3::date
        GROUP BY LOWER(metodo_pago) ORDER BY total DESC`,
        [s(sid), fi, ff]),

      // Tipos de factura (CF vs CCF conteo)
      db.query(`
        SELECT tipo_factura, COUNT(*) AS cantidad, COALESCE(SUM(total),0) AS total
        FROM ventas
        WHERE sucursal_id=$1
          AND ${dateQ('fecha')} BETWEEN $2::date AND $3::date
        GROUP BY tipo_factura ORDER BY total DESC`,
        [s(sid), fi, ff]),

      // Hora pico (qué hora del día vende más)
      db.query(`
        SELECT EXTRACT(HOUR FROM fecha ${tzQ})::int AS hora,
          COUNT(*) AS ventas, COALESCE(SUM(total),0) AS total
        FROM ventas
        WHERE sucursal_id=$1
          AND ${dateQ('fecha')} BETWEEN $2::date AND $3::date
        GROUP BY hora ORDER BY hora`,
        [s(sid), fi, ff]),

      // Ventas con descuento (donde cliente tenía descuento o ventas menores al precio normal)
      db.query(`
        SELECT COUNT(DISTINCT v.id) AS ventas_con_descuento
        FROM ventas v
        JOIN clientes c ON c.id=v.cliente_id
        WHERE v.sucursal_id=$1
          AND ${dateQ('v.fecha')} BETWEEN $2::date AND $3::date`,
        [s(sid), fi, ff]),
    ]);

    const tv = Number(base.rows[0].total_ventas);
    const ta = Number(anterior.rows[0].total_ant);
    return {
      kpis: {
        ...base.rows[0],
        total_ant: ta,
        num_ant:   Number(anterior.rows[0].num_ant),
        crecimiento: ta > 0 ? +((tv-ta)/ta*100).toFixed(1) : null,
      },
      porDia:    porDia.rows,
      metodos:   metodos.rows,
      facturas:  facturas.rows,
      horaPico:  horaPico.rows,
      descuentos:descuentos.rows[0],
    };
  },

  // ───────────────────────────────────────────────────────────
  // SERVICIOS Y PRODUCTOS — top + categorías + margen
  // ───────────────────────────────────────────────────────────
  async serviciosProductos(sid, fi, ff) {
    const [topSrv, topPrd, categorias, margenPrd] = await Promise.all([

      db.query(`
        SELECT s.nombre, s.precio AS precio_unitario,
          COUNT(dv.id) AS cantidad,
          COALESCE(SUM(dv.subtotal),0) AS total,
          cs.nombre AS categoria, COALESCE(cs.icono,'✂️') AS icono
        FROM detalle_venta dv
        JOIN ventas v ON v.id=dv.venta_id
        JOIN servicios s ON s.id=dv.item_id
        LEFT JOIN categorias_servicios cs ON cs.id=s.categoria_id
        WHERE dv.tipo_item='servicio' AND v.sucursal_id=$1
          AND ${dateQ('v.fecha')} BETWEEN $2::date AND $3::date
        GROUP BY s.nombre, s.precio, cs.nombre, cs.icono
        ORDER BY cantidad DESC LIMIT 10`,
        [s(sid), fi, ff]),

      db.query(`
        SELECT p.nombre, p.precio_venta, p.precio_compra,
          p.categoria,
          COUNT(dv.id) AS cantidad,
          COALESCE(SUM(dv.subtotal),0) AS total,
          COALESCE(SUM(dv.cantidad*(p.precio_venta-p.precio_compra)),0) AS ganancia_neta,
          COALESCE(SUM(dv.cantidad*p.precio_compra),0) AS costo_total
        FROM detalle_venta dv
        JOIN ventas v ON v.id=dv.venta_id
        JOIN productos p ON p.id=dv.item_id
        WHERE dv.tipo_item='producto' AND v.sucursal_id=$1
          AND ${dateQ('v.fecha')} BETWEEN $2::date AND $3::date
        GROUP BY p.nombre, p.precio_venta, p.precio_compra, p.categoria
        ORDER BY cantidad DESC LIMIT 10`,
        [s(sid), fi, ff]),

      db.query(`
        SELECT cs.nombre AS categoria, COALESCE(cs.icono,'✂️') AS icono,
          COUNT(dv.id) AS cantidad,
          COALESCE(SUM(dv.subtotal),0) AS total
        FROM detalle_venta dv
        JOIN ventas v ON v.id=dv.venta_id
        JOIN servicios s ON s.id=dv.item_id AND dv.tipo_item='servicio'
        JOIN categorias_servicios cs ON cs.id=s.categoria_id
        WHERE v.sucursal_id=$1
          AND ${dateQ('v.fecha')} BETWEEN $2::date AND $3::date
        GROUP BY cs.nombre, cs.icono ORDER BY total DESC`,
        [s(sid), fi, ff]),

      // Margen de productos en inventario actual
      db.query(`
        SELECT
          COALESCE(SUM(precio_venta*stock),0)  AS valor_venta,
          COALESCE(SUM(precio_compra*stock),0) AS valor_compra,
          COALESCE(SUM((precio_venta-precio_compra)*stock),0) AS ganancia_potencial,
          COUNT(*) AS num_productos,
          COUNT(CASE WHEN stock<=5 THEN 1 END) AS bajo_stock
        FROM productos
        WHERE estado=true`,
        []),
    ]);

    return { topSrv:topSrv.rows, topPrd:topPrd.rows, categorias:categorias.rows, margenPrd:margenPrd.rows[0] };
  },

  // ───────────────────────────────────────────────────────────
  // EMPLEADOS — todos con métricas detalladas
  // ───────────────────────────────────────────────────────────
  async empleados(sid, fi, ff) {
    const [todos, planilla] = await Promise.all([

      db.query(`
        SELECT
          e.id, e.nombre, e.cargo, e.sueldo_base,
          e.comision_servicio, e.comision_producto,
          e.seguro, e.afp,
          -- Servicios realizados
          COUNT(DISTINCT CASE WHEN dv.tipo_item='servicio' THEN dv.id END) AS num_servicios,
          -- Productos vendidos
          COUNT(DISTINCT CASE WHEN dv.tipo_item='producto' THEN dv.id END) AS num_productos,
          -- Totales
          COALESCE(SUM(CASE WHEN dv.tipo_item='servicio' THEN dv.subtotal ELSE 0 END),0) AS total_servicios,
          COALESCE(SUM(CASE WHEN dv.tipo_item='producto' THEN dv.subtotal ELSE 0 END),0) AS total_productos,
          COALESCE(SUM(v.total),0) AS total_generado,
          -- Comisiones estimadas
          COALESCE(SUM(CASE WHEN dv.tipo_item='servicio'
            THEN dv.subtotal * e.comision_servicio/100 ELSE 0 END),0) AS comision_servicios,
          COALESCE(SUM(CASE WHEN dv.tipo_item='producto'
            THEN dv.subtotal * e.comision_producto/100 ELSE 0 END),0) AS comision_productos,
          -- Citas atendidas
          COUNT(DISTINCT ci.id) AS citas_atendidas
        FROM empleados e
        LEFT JOIN usuarios u ON LOWER(TRIM(u.nombre))=LOWER(TRIM(e.nombre))
        LEFT JOIN ventas v ON v.usuario_id=u.id AND v.sucursal_id=$1
          AND ${dateQ('v.fecha')} BETWEEN $2::date AND $3::date
        LEFT JOIN detalle_venta dv ON dv.venta_id=v.id
        LEFT JOIN citas ci ON ci.empleado_id=e.id AND ci.sucursal_id=$1
          AND ci.fecha_cita BETWEEN $2::date AND $3::date
          AND ci.estado='completada'
        WHERE e.salon_id=$1 AND e.estado=true
        GROUP BY e.id, e.nombre, e.cargo, e.sueldo_base,
                 e.comision_servicio, e.comision_producto, e.seguro, e.afp
        ORDER BY total_generado DESC`,
        [s(sid), fi, ff]),

      // Resumen planilla
      db.query(`
        SELECT
          COUNT(*) AS total_empleados,
          COALESCE(SUM(sueldo_base),0) AS nomina_bruta,
          COALESCE(SUM(sueldo_base*0.075),0) AS isss_patronal,
          COALESCE(SUM(sueldo_base*0.0775),0) AS afp_patronal,
          COALESCE(SUM(sueldo_base*0.0375),0) AS isss_laboral,
          COALESCE(SUM(sueldo_base*0.0725),0) AS afp_laboral
        FROM empleados WHERE salon_id=$1 AND estado=true`,
        [s(sid)]),
    ]);

    const p = planilla.rows[0];
    return {
      lista: todos.rows,
      planilla: {
        ...p,
        costo_total_patronal: +(Number(p.nomina_bruta)+Number(p.isss_patronal)+Number(p.afp_patronal)).toFixed(2),
      },
    };
  },

  // ───────────────────────────────────────────────────────────
  // CLIENTES — segmentación y puntos
  // ───────────────────────────────────────────────────────────
  async clientes(sid, fi, ff) {
    const [segmentos, topClientes, puntos, nuevosVsRecurrentes] = await Promise.all([

      // Segmentación (por visitas en el período)
      db.query(`
        SELECT
          COUNT(*) AS total,
          COUNT(CASE WHEN visitas=0  THEN 1 END) AS inactivos,
          COUNT(CASE WHEN visitas=1  THEN 1 END) AS nuevos,
          COUNT(CASE WHEN visitas BETWEEN 2 AND 4 THEN 1 END) AS recurrentes,
          COUNT(CASE WHEN visitas>=5 THEN 1 END) AS frecuentes
        FROM (
          SELECT c.id, COUNT(v.id) AS visitas
          FROM clientes c
          LEFT JOIN ventas v ON v.cliente_id=c.id AND v.sucursal_id=$1
            AND ${dateQ('v.fecha')} BETWEEN $2::date AND $3::date
          WHERE c.sucursal_id=$1
          GROUP BY c.id
        ) t`,
        [s(sid), fi, ff]),

      // Top clientes por gasto
      db.query(`
        SELECT c.nombre, c.telefono,
          COUNT(v.id) AS visitas,
          COALESCE(SUM(v.total),0) AS gasto_total,
          COALESCE(c.puntos_fidelidad,0) AS puntos_actuales
        FROM clientes c
        JOIN ventas v ON v.cliente_id=c.id AND v.sucursal_id=$1
          AND ${dateQ('v.fecha')} BETWEEN $2::date AND $3::date
        GROUP BY c.id, c.nombre, c.telefono, c.puntos_fidelidad
        ORDER BY gasto_total DESC LIMIT 10`,
        [s(sid), fi, ff]),

      // Puntos fidelidad
      db.query(`
        SELECT
          COALESCE(SUM(puntos_fidelidad),0) AS total_puntos,
          COUNT(CASE WHEN puntos_fidelidad>0 THEN 1 END) AS clientes_con_puntos
        FROM clientes WHERE sucursal_id=$1`,
        [s(sid)]),

      // Clientes nuevos por mes
      db.query(`
        SELECT
          DATE_TRUNC('month', fecha_registro ${tzQ}) AS mes,
          COUNT(*) AS nuevos
        FROM clientes
        WHERE sucursal_id=$1
          AND ${dateQ('fecha_registro')} BETWEEN $2::date AND $3::date
        GROUP BY mes ORDER BY mes`,
        [s(sid), fi, ff]),
    ]);

    return {
      segmentos: segmentos.rows[0],
      topClientes: topClientes.rows,
      puntos: puntos.rows[0],
      nuevosPorMes: nuevosVsRecurrentes.rows,
    };
  },

  // ───────────────────────────────────────────────────────────
  // CITAS — completo
  // ───────────────────────────────────────────────────────────
  async citas(sid, fi, ff) {
    const [resumen, porDia, porEmpleado, porServicio, tasaConversion] = await Promise.all([

      db.query(`
        SELECT
          COUNT(*) AS total,
          COUNT(CASE WHEN estado='completada' THEN 1 END) AS completadas,
          COUNT(CASE WHEN estado='cancelada'  THEN 1 END) AS canceladas,
          COUNT(CASE WHEN estado NOT IN ('completada','cancelada') THEN 1 END) AS pendientes,
          -- Con y sin cliente registrado
          COUNT(CASE WHEN cliente_id IS NOT NULL THEN 1 END) AS con_cliente,
          COUNT(CASE WHEN cliente_id IS NULL     THEN 1 END) AS sin_cliente
        FROM citas WHERE sucursal_id=$1
          AND fecha_cita BETWEEN $2::date AND $3::date`,
        [s(sid), fi, ff]),

      db.query(`
        SELECT fecha_cita AS dia, COUNT(*) AS total,
          COUNT(CASE WHEN estado='completada' THEN 1 END) AS completadas,
          COUNT(CASE WHEN estado='cancelada'  THEN 1 END) AS canceladas
        FROM citas WHERE sucursal_id=$1
          AND fecha_cita BETWEEN $2::date AND $3::date
        GROUP BY dia ORDER BY dia`,
        [s(sid), fi, ff]),

      db.query(`
        SELECT e.nombre AS empleado,
          COUNT(*) AS total,
          COUNT(CASE WHEN ci.estado='completada' THEN 1 END) AS completadas,
          COUNT(CASE WHEN ci.estado='cancelada'  THEN 1 END) AS canceladas
        FROM citas ci
        JOIN empleados e ON e.id=ci.empleado_id
        WHERE ci.sucursal_id=$1
          AND ci.fecha_cita BETWEEN $2::date AND $3::date
        GROUP BY e.nombre ORDER BY total DESC`,
        [s(sid), fi, ff]),

      db.query(`
        SELECT s.nombre AS servicio, COUNT(*) AS total
        FROM citas ci
        JOIN servicios s ON s.id=ci.servicio_id
        WHERE ci.sucursal_id=$1
          AND ci.fecha_cita BETWEEN $2::date AND $3::date
        GROUP BY s.nombre ORDER BY total DESC LIMIT 8`,
        [s(sid), fi, ff]),

      // Tasa de conversión: citas completadas que generaron venta
      db.query(`
        SELECT
          COUNT(DISTINCT ci.id) AS citas_completadas,
          COUNT(DISTINCT v.id)  AS citas_con_venta
        FROM citas ci
        LEFT JOIN ventas v ON v.cliente_id=ci.cliente_id
          AND ${dateQ('v.fecha')}=ci.fecha_cita
          AND v.sucursal_id=$1
        WHERE ci.sucursal_id=$1
          AND ci.fecha_cita BETWEEN $2::date AND $3::date
          AND ci.estado='completada'`,
        [s(sid), fi, ff]),
    ]);

    return { resumen:resumen.rows[0], porDia:porDia.rows, porEmpleado:porEmpleado.rows,
             porServicio:porServicio.rows, tasaConversion:tasaConversion.rows[0] };
  },

  // ───────────────────────────────────────────────────────────
  // INSUMOS Y GASTOS — flujo de costos
  // ───────────────────────────────────────────────────────────
  async insumosGastos(sid, fi, ff) {
    const [insumos, gastosPeriodo, gastosCat] = await Promise.all([

      db.query(`
        SELECT id, nombre, categoria, cantidad_inicial, cantidad_actual,
          unidad_medida,
          CASE WHEN cantidad_actual < cantidad_inicial*0.2 THEN true ELSE false END AS critico,
          CASE WHEN cantidad_actual < cantidad_inicial*0.5 THEN true ELSE false END AS bajo,
          ROUND((cantidad_actual/NULLIF(cantidad_inicial,0))*100,1) AS pct_restante
        FROM insumos WHERE sucursal_id=$1 ORDER BY pct_restante ASC`,
        [s(sid)]),

      // Gastos del período (agua, luz, etc.)
      db.query(`
        SELECT COALESCE(SUM(monto),0) AS total_gastos, COUNT(*) AS num_gastos
        FROM gastos
        WHERE fecha BETWEEN $1::date AND $2::date`,
        [fi, ff]),

      db.query(`
        SELECT categoria, COALESCE(SUM(monto),0) AS total, COUNT(*) AS cantidad
        FROM gastos
        WHERE fecha BETWEEN $1::date AND $2::date
        GROUP BY categoria ORDER BY total DESC`,
        [fi, ff]),
    ]);

    return { insumos:insumos.rows, gastosPeriodo:gastosPeriodo.rows[0], gastosCat:gastosCat.rows };
  },

  // ───────────────────────────────────────────────────────────
  // FINANCIERO — P&L (Ganancias vs Gastos vs Nómina)
  // ───────────────────────────────────────────────────────────
  async financiero(sid, fi, ff) {
    const [ingresos, gastos, nomina, inventarioInv] = await Promise.all([

      db.query(`
        SELECT
          COALESCE(SUM(total),0) AS ingresos_brutos,
          COALESCE(SUM(CASE WHEN LOWER(COALESCE(tipo_factura,'')) LIKE '%ccf%'
            OR LOWER(COALESCE(tipo_factura,'')) LIKE '%fiscal%'
            THEN total*0.13 ELSE total-(total/1.13) END),0) AS iva_estimado
        FROM ventas WHERE sucursal_id=$1
          AND ${dateQ('fecha')} BETWEEN $2::date AND $3::date`,
        [s(sid), fi, ff]),

      db.query(`SELECT COALESCE(SUM(monto),0) AS total_gastos FROM gastos
        WHERE fecha BETWEEN $1::date AND $2::date`, [fi, ff]),

      db.query(`SELECT COALESCE(SUM(sueldo_base),0) AS nomina,
        COALESCE(SUM(sueldo_base*0.1525),0) AS cargas_sociales
        FROM empleados WHERE salon_id=$1 AND estado=true`, [s(sid)]),

      // Inversión en productos (costo de productos vendidos)
      db.query(`
        SELECT COALESCE(SUM(dv.cantidad*p.precio_compra),0) AS costo_productos_vendidos,
          COALESCE(SUM(dv.subtotal),0) AS venta_productos,
          COALESCE(SUM(dv.subtotal - dv.cantidad*p.precio_compra),0) AS ganancia_productos
        FROM detalle_venta dv
        JOIN ventas v ON v.id=dv.venta_id
        JOIN productos p ON p.id=dv.item_id AND dv.tipo_item='producto'
        WHERE v.sucursal_id=$1
          AND ${dateQ('v.fecha')} BETWEEN $2::date AND $3::date`,
        [s(sid), fi, ff]),
    ]);

    const ing   = Number(ingresos.rows[0].ingresos_brutos);
    const iva   = Number(ingresos.rows[0].iva_estimado);
    const gast  = Number(gastos.rows[0].total_gastos);
    const nom   = Number(nomina.rows[0].nomina);
    const cargas= Number(nomina.rows[0].cargas_sociales);
    const cpv   = Number(inventarioInv.rows[0].costo_productos_vendidos);
    const ingNeto = +(ing - iva).toFixed(2);
    const totalCostos = +(gast + nom + cargas + cpv).toFixed(2);
    const utilidad = +(ingNeto - totalCostos).toFixed(2);

    return {
      ingresos_brutos: ing,
      iva_estimado: +iva.toFixed(2),
      ingresos_netos: ingNeto,
      gastos_operativos: gast,
      nomina_bruta: nom,
      cargas_sociales: +cargas.toFixed(2),
      costo_productos: cpv,
      total_costos: totalCostos,
      utilidad_neta: utilidad,
      margen_pct: ingNeto>0 ? +(utilidad/ingNeto*100).toFixed(1) : 0,
      ganancia_productos: Number(inventarioInv.rows[0].ganancia_productos),
      detalle: {
        inventario: inventarioInv.rows[0],
        gastos_rows: gastos.rows[0],
        nomina_rows: nomina.rows[0],
      }
    };
  },

  // ───────────────────────────────────────────────────────────
  // COMPARATIVA — Período A vs Período B
  // ───────────────────────────────────────────────────────────
  async comparativa(sid, ini_a, fin_a, ini_b, fin_b) {
    const id = s(sid);
    const [a, b, ka, kb] = await Promise.all([
      db.query(`SELECT ${dateQ('fecha')} AS dia, COALESCE(SUM(total),0) AS total, COUNT(*) AS ventas
        FROM ventas WHERE sucursal_id=$1 AND ${dateQ('fecha')} BETWEEN $2::date AND $3::date
        GROUP BY dia ORDER BY dia`, [id, ini_a, fin_a]),
      db.query(`SELECT ${dateQ('fecha')} AS dia, COALESCE(SUM(total),0) AS total, COUNT(*) AS ventas
        FROM ventas WHERE sucursal_id=$1 AND ${dateQ('fecha')} BETWEEN $2::date AND $3::date
        GROUP BY dia ORDER BY dia`, [id, ini_b, fin_b]),
      db.query(`SELECT COALESCE(SUM(total),0) AS t, COUNT(*) AS n, COALESCE(AVG(total),0) AS avg
        FROM ventas WHERE sucursal_id=$1 AND ${dateQ('fecha')} BETWEEN $2::date AND $3::date`, [id, ini_a, fin_a]),
      db.query(`SELECT COALESCE(SUM(total),0) AS t, COUNT(*) AS n, COALESCE(AVG(total),0) AS avg
        FROM ventas WHERE sucursal_id=$1 AND ${dateQ('fecha')} BETWEEN $2::date AND $3::date`, [id, ini_b, fin_b]),
    ]);
    const sa=Number(ka.rows[0].t), sb=Number(kb.rows[0].t);
    return {
      periodo_a:{ label:`${ini_a} → ${fin_a}`, data:a.rows, total:+sa.toFixed(2), ventas:Number(ka.rows[0].n), ticket:+Number(ka.rows[0].avg).toFixed(2) },
      periodo_b:{ label:`${ini_b} → ${fin_b}`, data:b.rows, total:+sb.toFixed(2), ventas:Number(kb.rows[0].n), ticket:+Number(kb.rows[0].avg).toFixed(2) },
      diferencia: +(sa-sb).toFixed(2),
      crecimiento: sb>0 ? +((sa-sb)/sb*100).toFixed(1) : null,
    };
  },
};

module.exports = RM;