// backend/src/models/clientes.model.js
const db = require('../config/db');

class ClientesModel {

  // ── CRUD base ──────────────────────────────────────────
  static async crearCliente({ nombre, dui, telefono, correo, fecha_nacimiento, notas, sucursal_id }) {
    const r = await db.query(`
      INSERT INTO clientes
        (nombre, dui, telefono, correo, fecha_nacimiento, notas, sucursal_id,
         estado, tipo_cliente, puntos_fidelidad, servicios_acumulados,
         membresia_activa, descuento_porcentaje, fecha_registro)
      VALUES ($1,$2,$3,$4,$5,$6,$7,true,'normal',0,0,false,0,NOW())
      RETURNING *`,
      [nombre, dui||null, telefono||null, correo||null,
       fecha_nacimiento||null, notas||null, sucursal_id]
    );
    return r.rows[0];
  }

  static async obtenerClientesPorSucursal(sucursal_id, { buscar, tipo_cliente, estado } = {}) {
    let sql = `
      SELECT c.*,
        a.nombre AS alianza_nombre,
        (SELECT COUNT(*) FROM citas ci
         WHERE ci.cliente_id = c.id AND ci.estado != 'cancelada') AS total_citas,
        (SELECT MAX(ci.fecha_cita) FROM citas ci
         WHERE ci.cliente_id = c.id AND ci.estado = 'completada') AS ultima_visita
      FROM clientes c
      LEFT JOIN alianzas a ON a.id = c.alianza_id
      WHERE c.sucursal_id = $1
    `;
    const vals = [sucursal_id];
    let idx = 2;

    if (buscar) {
      sql += ` AND (c.nombre ILIKE $${idx} OR c.telefono ILIKE $${idx}
                OR c.dui ILIKE $${idx} OR c.correo ILIKE $${idx})`;
      vals.push(`%${buscar}%`); idx++;
    }
    if (tipo_cliente) {
      sql += ` AND c.tipo_cliente = $${idx}`;
      vals.push(tipo_cliente); idx++;
    }
    if (estado !== undefined) {
      sql += ` AND c.estado = $${idx}`;
      vals.push(estado); idx++;
    }
    sql += ` ORDER BY c.fecha_registro DESC`;
    const r = await db.query(sql, vals);
    return r.rows;
  }

  static async obtenerClientePorId(id, sucursal_id) {
    const r = await db.query(`
      SELECT c.*,
        a.nombre AS alianza_nombre,
        a.descuento_porcentaje AS alianza_descuento,
        (SELECT COUNT(*) FROM citas ci
         WHERE ci.cliente_id = c.id AND ci.estado != 'cancelada') AS total_citas,
        (SELECT MAX(ci.fecha_cita) FROM citas ci
         WHERE ci.cliente_id = c.id AND ci.estado = 'completada') AS ultima_visita
      FROM clientes c
      LEFT JOIN alianzas a ON a.id = c.alianza_id
      WHERE c.id = $1 AND c.sucursal_id = $2`,
      [id, sucursal_id]
    );
    return r.rows[0];
  }

  static async actualizarCliente(id, sucursal_id, fields) {
    const permitidos = ['nombre','dui','telefono','correo','fecha_nacimiento',
                        'notas','tipo_cliente','alianza_id','descuento_porcentaje','estado'];
    const sets = [], vals = [];
    let idx = 1;
    for (const k of permitidos) {
      if (fields[k] !== undefined) {
        sets.push(`${k}=$${idx}`);
        vals.push(fields[k]);
        idx++;
      }
    }
    if (!sets.length) return this.obtenerClientePorId(id, sucursal_id);
    vals.push(id, sucursal_id);
    const r = await db.query(
      `UPDATE clientes SET ${sets.join(',')}
       WHERE id=$${idx} AND sucursal_id=$${idx+1} RETURNING *`, vals
    );
    return r.rows[0];
  }

  static async toggleEstado(id, sucursal_id) {
    const r = await db.query(
      `UPDATE clientes SET estado = NOT estado
       WHERE id=$1 AND sucursal_id=$2 RETURNING *`,
      [id, sucursal_id]
    );
    return r.rows[0];
  }

  static async eliminarCliente(id, sucursal_id) {
    await db.query(
      `DELETE FROM clientes WHERE id=$1 AND sucursal_id=$2`,
      [id, sucursal_id]
    );
  }

  // ── Fidelización ───────────────────────────────────────
  static async activarMembresia(id, sucursal_id, { meses = 1 } = {}) {
    const inicio = new Date();
    const vence  = new Date();
    vence.setMonth(vence.getMonth() + Number(meses));
    const r = await db.query(`
      UPDATE clientes
      SET membresia_activa=true, membresia_inicio=$3,
          membresia_vence=$4, tipo_cliente='membresia'
      WHERE id=$1 AND sucursal_id=$2 RETURNING *`,
      [id, sucursal_id, inicio, vence]
    );
    return r.rows[0];
  }

  static async desactivarMembresia(id, sucursal_id) {
    const r = await db.query(`
      UPDATE clientes
      SET membresia_activa=false, membresia_vence=NULL, tipo_cliente='normal'
      WHERE id=$1 AND sucursal_id=$2 RETURNING *`,
      [id, sucursal_id]
    );
    return r.rows[0];
  }

  static async sumarServicio(id, sucursal_id) {
    const r = await db.query(`
      UPDATE clientes
      SET servicios_acumulados = servicios_acumulados + 1
      WHERE id=$1 AND sucursal_id=$2 RETURNING *`,
      [id, sucursal_id]
    );
    return r.rows[0];
  }

  static async resetearServicios(id, sucursal_id) {
    const r = await db.query(`
      UPDATE clientes SET servicios_acumulados = 0
      WHERE id=$1 AND sucursal_id=$2 RETURNING *`,
      [id, sucursal_id]
    );
    return r.rows[0];
  }

  static async asignarAlianza(id, sucursal_id, alianza_id, descuento_porcentaje) {
    const r = await db.query(`
      UPDATE clientes
      SET alianza_id=$3, descuento_porcentaje=$4, tipo_cliente='empresa'
      WHERE id=$1 AND sucursal_id=$2 RETURNING *`,
      [id, sucursal_id, alianza_id, descuento_porcentaje]
    );
    return r.rows[0];
  }

  // ── Stats tarjetitas ───────────────────────────────────
  static async obtenerStats(sucursal_id) {
    const r = await db.query(`
      SELECT
        COUNT(*) FILTER (WHERE estado = true)  AS total_activos,
        COUNT(*) FILTER (WHERE tipo_cliente = 'membresia'
                           AND membresia_activa = true)   AS total_membresia,
        COUNT(*) FILTER (WHERE tipo_cliente = 'empresa')  AS total_empresa,
        COUNT(*) FILTER (WHERE tipo_cliente = 'frecuente') AS total_frecuente,
        COUNT(*) FILTER (WHERE fecha_registro >= NOW() - INTERVAL '30 days') AS nuevos_mes
      FROM clientes WHERE sucursal_id = $1`,
      [sucursal_id]
    );
    return r.rows[0];
  }

  // ── Alianzas ───────────────────────────────────────────
  static async obtenerAlianzas(sucursal_id) {
    const r = await db.query(
      `SELECT a.*,
         COUNT(c.id) AS total_clientes
       FROM alianzas a
       LEFT JOIN clientes c ON c.alianza_id = a.id
       WHERE a.sucursal_id = $1
       GROUP BY a.id
       ORDER BY a.nombre`,
      [sucursal_id]
    );
    return r.rows;
  }

  static async crearAlianza({ nombre, contacto, telefono, correo, descuento_porcentaje, sucursal_id }) {
    const r = await db.query(`
      INSERT INTO alianzas
        (nombre, contacto, telefono, correo, descuento_porcentaje, sucursal_id, estado, fecha_registro)
      VALUES ($1,$2,$3,$4,$5,$6,true,NOW()) RETURNING *`,
      [nombre, contacto||null, telefono||null,
       correo||null, descuento_porcentaje||0, sucursal_id]
    );
    return r.rows[0];
  }

  static async actualizarAlianza(id, fields) {
    const permitidos = ['nombre','contacto','telefono','correo','descuento_porcentaje','estado'];
    const sets = [], vals = [];
    let idx = 1;
    for (const k of permitidos) {
      if (fields[k] !== undefined) {
        sets.push(`${k}=$${idx}`);
        vals.push(fields[k]);
        idx++;
      }
    }
    if (!sets.length) return;
    vals.push(id);
    const r = await db.query(
      `UPDATE alianzas SET ${sets.join(',')} WHERE id=$${idx} RETURNING *`, vals
    );
    return r.rows[0];
  }

  static async eliminarAlianza(id) {
    await db.query(
      `UPDATE clientes
       SET alianza_id=NULL, tipo_cliente='normal', descuento_porcentaje=0
       WHERE alianza_id=$1`,
      [id]
    );
    await db.query(`DELETE FROM alianzas WHERE id=$1`, [id]);
  }
}

module.exports = ClientesModel;