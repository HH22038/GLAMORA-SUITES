// backend/src/models/inventario.model.js
const db = require('../config/db');

const InventarioModel = {

  // ══════════════════════════════════════════════════════
  // INSUMOS
  // ══════════════════════════════════════════════════════

  async listarInsumos(sucursal_id, { buscar, categoria } = {}) {
    let q = `
      SELECT i.*,
        CASE WHEN i.stock <= i.stock_minimo THEN true ELSE false END AS stock_bajo
      FROM insumos_salon i
      WHERE i.sucursal_id = $1`;
    const vals = [parseInt(sucursal_id)];
    if (categoria) { vals.push(categoria); q += ` AND i.categoria = $${vals.length}`; }
    if (buscar)    { vals.push(`%${buscar}%`); q += ` AND i.nombre ILIKE $${vals.length}`; }
    q += ` ORDER BY i.categoria, i.nombre`;
    return (await db.query(q, vals)).rows;
  },

  async crearInsumo({ nombre, descripcion, categoria, unidad_medida, precio_compra,
    stock, stock_minimo, proveedor, sucursal_id, usuario_id }) {
    const sid = parseInt(sucursal_id);
    const r = await db.query(`
      INSERT INTO insumos_salon
        (nombre, descripcion, categoria, unidad_medida, precio_compra,
         stock, stock_minimo, proveedor, sucursal_id)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [nombre, descripcion||null, categoria||'General',
       unidad_medida||'unidad', precio_compra||0,
       stock||0, stock_minimo||0, proveedor||null, sid]);

    if ((stock||0) > 0) {
      await db.query(`
        INSERT INTO movimientos_insumos
          (insumo_id,tipo,cantidad,stock_antes,stock_despues,motivo,usuario_id,sucursal_id)
        VALUES ($1,'entrada',$2,0,$3,'Ingreso inicial',$4,$5)`,
        [r.rows[0].id, stock, stock, usuario_id||null, sid]);
    }
    return r.rows[0];
  },

  async actualizarInsumo(id, datos) {
    const campos = ['nombre','descripcion','categoria','unidad_medida',
      'precio_compra','stock_minimo','proveedor','estado'];
    const sets = [], vals = [];
    for (const k of campos) {
      if (datos[k] !== undefined) { vals.push(datos[k]); sets.push(`${k}=$${vals.length}`); }
    }
    if (!sets.length) throw new Error('Sin campos');
    vals.push(id);
    return (await db.query(
      `UPDATE insumos_salon SET ${sets.join(',')} WHERE id=$${vals.length} RETURNING *`, vals
    )).rows[0];
  },

  async ajustarStockInsumo(id, cantidad, tipo, motivo, usuario_id, sucursal_id) {
    const r = await db.query(`SELECT stock FROM insumos_salon WHERE id=$1`, [id]);
    const antes = Number(r.rows[0]?.stock||0);
    const despues = tipo==='entrada'
      ? antes + Number(cantidad)
      : Math.max(0, antes - Number(cantidad));
    await db.query(`UPDATE insumos_salon SET stock=$1 WHERE id=$2`, [despues, id]);
    await db.query(`
      INSERT INTO movimientos_insumos
        (insumo_id,tipo,cantidad,stock_antes,stock_despues,motivo,usuario_id,sucursal_id)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [id, tipo, cantidad, antes, despues, motivo||null, usuario_id||null, parseInt(sucursal_id)]);
    return despues;
  },

  async movimientosInsumo(insumo_id, sucursal_id) {
    return (await db.query(`
      SELECT m.*, u.nombre AS usuario_nombre
      FROM movimientos_insumos m
      LEFT JOIN usuarios u ON u.id = m.usuario_id
      WHERE m.insumo_id=$1 AND m.sucursal_id=$2
      ORDER BY m.fecha DESC LIMIT 100`,
      [insumo_id, parseInt(sucursal_id)])).rows;
  },

  // ── VINCULACIÓN INSUMOS-SERVICIOS ─────────────────────
  async insumosDeServicio(servicio_id) {
    return (await db.query(`
      SELECT ips.*, i.nombre AS insumo_nombre, i.unidad_medida, i.stock
      FROM insumos_por_servicio ips
      JOIN insumos_salon i ON i.id = ips.insumo_id
      WHERE ips.servicio_id = $1`, [servicio_id])).rows;
  },

  async serviciosConInsumos(sucursal_id) {
    return (await db.query(`
      SELECT s.id, s.nombre AS servicio_nombre,
        cs.nombre AS categoria_nombre, cs.icono,
        json_agg(json_build_object(
          'id', ips.id,
          'insumo_id', i.id,
          'insumo_nombre', i.nombre,
          'cantidad', ips.cantidad,
          'unidad', i.unidad_medida
        )) FILTER (WHERE i.id IS NOT NULL) AS insumos
      FROM servicios s
      LEFT JOIN categorias_servicios cs ON cs.id = s.categoria_id
      LEFT JOIN insumos_por_servicio ips ON ips.servicio_id = s.id
      LEFT JOIN insumos_salon i ON i.id = ips.insumo_id
      WHERE s.estado = true
      GROUP BY s.id, s.nombre, cs.nombre, cs.icono
      ORDER BY cs.nombre, s.nombre`,
      [])).rows;
  },

  async vincularInsumoServicio({ servicio_id, insumo_id, cantidad, sucursal_id }) {
    const r = await db.query(`
      INSERT INTO insumos_por_servicio (servicio_id, insumo_id, cantidad, sucursal_id)
      VALUES ($1,$2,$3,$4)
      ON CONFLICT (servicio_id, insumo_id)
      DO UPDATE SET cantidad=$3
      RETURNING *`,
      [servicio_id, insumo_id, cantidad, parseInt(sucursal_id)]);
    return r.rows[0];
  },

  async desvincularInsumoServicio(id) {
    await db.query(`DELETE FROM insumos_por_servicio WHERE id=$1`, [id]);
  },

  // Descontar insumos al cobrar (si config activa)
  async descontarInsumosPorVenta(items_servicios, sucursal_id, usuario_id, venta_id) {
    const sid = parseInt(sucursal_id);
    for (const item of items_servicios) {
      const insumos = await this.insumosDeServicio(item.item_id);
      for (const ins of insumos) {
        const cant = Number(ins.cantidad) * (item.cantidad||1);
        await this.ajustarStockInsumo(
          ins.insumo_id, cant, 'salida',
          `Servicio: ${item.nombre}`, usuario_id, sid
        );
        // Registrar venta_id
        await db.query(
          `UPDATE movimientos_insumos SET venta_id=$1 WHERE insumo_id=$2 AND venta_id IS NULL ORDER BY fecha DESC LIMIT 1`,
          [venta_id, ins.insumo_id]
        );
      }
    }
  },

  // ══════════════════════════════════════════════════════
  // HERRAMIENTAS
  // ══════════════════════════════════════════════════════

  async listarHerramientas(sucursal_id, { estado, categoria } = {}) {
    let q = `SELECT * FROM herramientas WHERE sucursal_id=$1`;
    const vals = [parseInt(sucursal_id)];
    if (estado)    { vals.push(estado);    q += ` AND estado=$${vals.length}`; }
    if (categoria) { vals.push(categoria); q += ` AND categoria=$${vals.length}`; }
    q += ` ORDER BY categoria, nombre`;
    return (await db.query(q, vals)).rows;
  },

  async crearHerramienta({ nombre, descripcion, categoria, marca, modelo,
    costo, fecha_compra, sucursal_id }) {
    const r = await db.query(`
      INSERT INTO herramientas
        (nombre,descripcion,categoria,marca,modelo,costo,fecha_compra,sucursal_id)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [nombre, descripcion||null, categoria||'General', marca||null,
       modelo||null, costo||0, fecha_compra||null, parseInt(sucursal_id)]);
    return r.rows[0];
  },

  async actualizarHerramienta(id, datos) {
    const campos = ['nombre','descripcion','categoria','marca','modelo','costo',
      'fecha_compra','estado','comentario_estado',
      'fecha_ult_mantenimiento','fecha_prox_mantenimiento'];
    const sets = [], vals = [];
    for (const k of campos) {
      if (datos[k] !== undefined) { vals.push(datos[k]); sets.push(`${k}=$${vals.length}`); }
    }
    if (!sets.length) throw new Error('Sin campos');
    vals.push(id);
    return (await db.query(
      `UPDATE herramientas SET ${sets.join(',')} WHERE id=$${vals.length} RETURNING *`, vals
    )).rows[0];
  },

  async statsInventario(sucursal_id) {
    const sid = parseInt(sucursal_id);
    const [insumos, herramientas] = await Promise.all([
      db.query(`SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE stock<=stock_minimo) AS stock_bajo,
        COALESCE(SUM(precio_compra*stock),0) AS valor
        FROM insumos_salon WHERE sucursal_id=$1 AND estado=true`, [sid]),
      db.query(`SELECT COUNT(*) AS total,
        COUNT(*) FILTER (WHERE estado='activo') AS activas,
        COUNT(*) FILTER (WHERE estado='dañado') AS dañadas,
        COALESCE(SUM(costo),0) AS valor_total
        FROM herramientas WHERE sucursal_id=$1`, [sid]),
    ]);
    return { insumos: insumos.rows[0], herramientas: herramientas.rows[0] };
  },
};

module.exports = InventarioModel;