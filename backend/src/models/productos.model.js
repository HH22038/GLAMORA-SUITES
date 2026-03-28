// backend/src/models/productos.model.js
const db = require('../config/db');

const ProductosModel = {

  // ── CATEGORÍAS ────────────────────────────────────────
  async listarCategorias(sucursal_id) {
    const r = await db.query(`
      SELECT cp.*,
        COUNT(p.id) FILTER (WHERE p.estado=true AND p.tipo='venta') AS total_productos
      FROM categorias_productos cp
      LEFT JOIN productos p ON p.categoria_id = cp.id AND p.sucursal_id = $1
      WHERE (cp.sucursal_id = $1 OR cp.sucursal_id IS NULL)
      GROUP BY cp.id ORDER BY cp.nombre`,
      [parseInt(sucursal_id)]);
    return r.rows;
  },

  async crearCategoria({ nombre, icono, sucursal_id }) {
    const r = await db.query(
      `INSERT INTO categorias_productos (nombre, icono, sucursal_id)
       VALUES ($1,$2,$3) RETURNING *`,
      [nombre, icono||'📦', parseInt(sucursal_id)]);
    return r.rows[0];
  },

  async editarCategoria(id, { nombre, icono }, sucursal_id) {
    const r = await db.query(
      `UPDATE categorias_productos SET nombre=$1, icono=$2
       WHERE id=$3 AND (sucursal_id=$4 OR sucursal_id IS NULL) RETURNING *`,
      [nombre, icono||'📦', id, parseInt(sucursal_id)]);
    return r.rows[0];
  },

  async toggleCategoria(id, sucursal_id) {
    const r = await db.query(
      `UPDATE categorias_productos SET estado = NOT estado
       WHERE id=$1 AND (sucursal_id=$2 OR sucursal_id IS NULL) RETURNING *`,
      [id, parseInt(sucursal_id)]);
    return r.rows[0];
  },

  // ── PRODUCTOS ─────────────────────────────────────────
  async listar(sucursal_id, { categoria_id, buscar, soloActivos=true } = {}) {
    let q = `
      SELECT p.*,
        cp.nombre AS categoria_nombre, cp.icono AS categoria_icono,
        CASE WHEN p.precio_compra > 0
          THEN ROUND(((p.precio_venta - p.precio_compra) / p.precio_compra)*100, 2)
          ELSE 0 END AS margen_pct,
        (p.precio_venta - p.precio_compra) AS ganancia_unitaria,
        CASE WHEN p.fecha_vencimiento IS NOT NULL
          THEN (p.fecha_vencimiento - CURRENT_DATE)
          ELSE NULL END AS dias_para_vencer
      FROM productos p
      LEFT JOIN categorias_productos cp ON cp.id = p.categoria_id
      WHERE p.sucursal_id = $1 AND p.tipo = 'venta'`;
    const vals = [parseInt(sucursal_id)];
    if (soloActivos)  { q += ` AND p.estado = true`; }
    if (categoria_id) { vals.push(categoria_id); q += ` AND p.categoria_id = $${vals.length}`; }
    if (buscar)       { vals.push(`%${buscar}%`); q += ` AND p.nombre ILIKE $${vals.length}`; }
    q += ` ORDER BY cp.nombre, p.nombre`;
    return (await db.query(q, vals)).rows;
  },

  async obtenerPorId(id) {
    const r = await db.query(`
      SELECT p.*, cp.nombre AS categoria_nombre, cp.icono AS categoria_icono,
        CASE WHEN p.fecha_vencimiento IS NOT NULL
          THEN (p.fecha_vencimiento - CURRENT_DATE) ELSE NULL END AS dias_para_vencer
      FROM productos p
      LEFT JOIN categorias_productos cp ON cp.id = p.categoria_id
      WHERE p.id = $1`, [id]);
    return r.rows[0];
  },

  async crear({ nombre, descripcion, categoria_id, precio_compra, precio_venta,
    stock, stock_minimo, proveedor, fecha_vencimiento, sucursal_id, usuario_id }) {
    const sid = parseInt(sucursal_id);
    const r = await db.query(`
      INSERT INTO productos
        (nombre, descripcion, categoria_id, precio_compra, precio_venta,
         stock, stock_minimo, proveedor, fecha_vencimiento, sucursal_id, tipo, estado)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'venta',true) RETURNING *`,
      [nombre, descripcion||null, categoria_id||null,
       precio_compra||0, precio_venta||0, stock||0, stock_minimo||0,
       proveedor||null, fecha_vencimiento||null, sid]);

    // Registrar entrada inicial si hay stock
    if ((stock||0) > 0) {
      await this._movimiento(r.rows[0].id, 'entrada', stock, 0, stock,
        'Ingreso inicial', usuario_id, sid, null);
    }
    return r.rows[0];
  },

  async actualizar(id, datos, usuario_id, sucursal_id) {
    const campos = ['nombre','descripcion','categoria_id','precio_compra',
      'precio_venta','stock_minimo','proveedor','fecha_vencimiento','estado'];
    const sets = [], vals = [];
    for (const k of campos) {
      if (datos[k] !== undefined) { vals.push(datos[k]); sets.push(`${k}=$${vals.length}`); }
    }
    if (!sets.length) return this.obtenerPorId(id);
    vals.push(id);
    return (await db.query(
      `UPDATE productos SET ${sets.join(',')} WHERE id=$${vals.length} RETURNING *`, vals
    )).rows[0];
  },

  async ajustarStock(id, cantidad, tipo, motivo, usuario_id, sucursal_id, venta_id=null) {
    const prod = await this.obtenerPorId(id);
    if (!prod) throw new Error('Producto no encontrado');
    const antes   = prod.stock;
    const despues = tipo==='entrada'
      ? antes + parseInt(cantidad)
      : Math.max(0, antes - parseInt(cantidad));

    await db.query(`UPDATE productos SET stock=$1 WHERE id=$2`, [despues, id]);

    // Si es salida por venta registrar fecha_salida
    if (tipo === 'salida' && venta_id) {
      await db.query(`UPDATE productos SET fecha_salida=NOW() WHERE id=$1`, [id]);
    }

    await this._movimiento(id, tipo, cantidad, antes, despues,
      motivo||null, usuario_id, sucursal_id, venta_id);
    return despues;
  },

  async _movimiento(producto_id, tipo, cantidad, stock_antes, stock_despues,
    motivo, usuario_id, sucursal_id, venta_id) {
    await db.query(`
      INSERT INTO movimientos_inventario
        (producto_id, tipo, cantidad, stock_antes, stock_despues,
         motivo, usuario_id, sucursal_id, venta_id)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [producto_id, tipo, cantidad, stock_antes, stock_despues,
       motivo, usuario_id||null, sucursal_id, venta_id||null]);
  },

  async movimientos(producto_id, sucursal_id) {
    const r = await db.query(`
      SELECT m.*, u.nombre AS usuario_nombre
      FROM movimientos_inventario m
      LEFT JOIN usuarios u ON u.id = m.usuario_id
      WHERE m.producto_id=$1 AND m.sucursal_id=$2
      ORDER BY m.fecha DESC LIMIT 100`,
      [producto_id, sucursal_id]);
    return r.rows;
  },

  async movimientosGeneral(sucursal_id, fecha) {
    let q = `
      SELECT m.*, p.nombre AS producto_nombre, u.nombre AS usuario_nombre
      FROM movimientos_inventario m
      LEFT JOIN productos p ON p.id = m.producto_id
      LEFT JOIN usuarios  u ON u.id = m.usuario_id
      WHERE m.sucursal_id = $1`;
    const vals = [parseInt(sucursal_id)];
    if (fecha) { vals.push(fecha); q += ` AND DATE(m.fecha) = $${vals.length}`; }
    q += ` ORDER BY m.fecha DESC LIMIT 200`;
    return (await db.query(q, vals)).rows;
  },

  async alertas(sucursal_id) {
    const r = await db.query(`
      SELECT p.*, cp.nombre AS categoria_nombre,
        (p.fecha_vencimiento - CURRENT_DATE) AS dias_para_vencer
      FROM productos p
      LEFT JOIN categorias_productos cp ON cp.id = p.categoria_id
      WHERE p.sucursal_id=$1 AND p.estado=true AND p.tipo='venta'
        AND (
          p.stock <= p.stock_minimo
          OR (p.fecha_vencimiento IS NOT NULL AND p.fecha_vencimiento <= CURRENT_DATE + 30)
        )
      ORDER BY dias_para_vencer ASC NULLS LAST, (p.stock_minimo - p.stock) DESC`,
      [parseInt(sucursal_id)]);
    return r.rows;
  },

  async stats(sucursal_id) {
    const r = await db.query(`
      SELECT
        COUNT(*)                                                    AS total,
        COUNT(*) FILTER (WHERE estado=true)                         AS activos,
        COUNT(*) FILTER (WHERE stock <= stock_minimo AND estado=true) AS stock_bajo,
        COUNT(*) FILTER (WHERE fecha_vencimiento <= CURRENT_DATE + 30
                         AND fecha_vencimiento IS NOT NULL AND estado=true) AS por_vencer,
        COALESCE(SUM(precio_venta * stock),0)                       AS valor_inventario,
        COALESCE(SUM((precio_venta - precio_compra) * stock),0)     AS ganancia_potencial
      FROM productos WHERE sucursal_id=$1 AND tipo='venta'`,
      [parseInt(sucursal_id)]);
    return r.rows[0];
  },
};

module.exports = ProductosModel;