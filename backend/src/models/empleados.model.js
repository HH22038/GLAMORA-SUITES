// backend/src/models/empleados.model.js
const db = require('../config/db');

class EmpleadosModel {

  // ── Stats tarjetitas ───────────────────────────────────
  static async obtenerStats(salon_id) {
    const r = await db.query(`
      SELECT
        COUNT(*) FILTER (WHERE estado = true)                        AS total_activos,
        COUNT(*) FILTER (WHERE estado = false)                       AS total_inactivos,
        COUNT(*) FILTER (WHERE estado = true AND tipo_descuento = 'planilla') AS con_planilla,
        COUNT(*) FILTER (WHERE estado = true AND tipo_descuento = 'renta')    AS servicios_prof
      FROM empleados WHERE salon_id = $1`, [salon_id]);
    return r.rows[0];
  }

  // ── Categorías de cargos ───────────────────────────────
  static async obtenerCategorias() {
    const r = await db.query(
      `SELECT * FROM categorias_empleados WHERE activo = true ORDER BY nombre`
    );
    return r.rows;
  }

  static async crearCategoria(nombre) {
    const r = await db.query(
      `INSERT INTO categorias_empleados (nombre) VALUES ($1) RETURNING *`, [nombre]
    );
    return r.rows[0];
  }

  static async eliminarCategoria(id) {
    await db.query(
      `UPDATE categorias_empleados SET activo = false WHERE id = $1`, [id]
    );
  }

  // ── CRUD empleados ─────────────────────────────────────
  static async obtenerEmpleados(salon_id, { buscar, cargo, estado } = {}) {
    let sql = `
      SELECT e.*,
        (SELECT COUNT(*) FROM citas c
         WHERE c.empleado_id = e.id AND c.estado != 'cancelada') AS total_citas
      FROM empleados e
      WHERE e.salon_id = $1
    `;
    const vals = [salon_id];
    let idx = 2;

    if (buscar) {
      sql += ` AND (e.nombre ILIKE $${idx} OR e.dui ILIKE $${idx}
                OR e.correo ILIKE $${idx} OR e.codigo_empleado ILIKE $${idx})`;
      vals.push(`%${buscar}%`); idx++;
    }
    if (cargo)  { sql += ` AND e.cargo = $${idx}`;   vals.push(cargo);  idx++; }
    if (estado !== undefined) {
      sql += ` AND e.estado = $${idx}`; vals.push(estado); idx++;
    }
    sql += ` ORDER BY e.nombre ASC`;
    const r = await db.query(sql, vals);
    return r.rows;
  }

  static async obtenerEmpleadoPorId(id, salon_id) {
    const r = await db.query(`
      SELECT e.*,
        (SELECT COUNT(*) FROM citas c
         WHERE c.empleado_id = e.id AND c.estado != 'cancelada') AS total_citas,
        (SELECT MAX(c.fecha_cita) FROM citas c
         WHERE c.empleado_id = e.id AND c.estado = 'completada') AS ultima_cita
      FROM empleados e
      WHERE e.id = $1 AND e.salon_id = $2`, [id, salon_id]);
    return r.rows[0];
  }

  static async crearEmpleado({
    nombre, telefono, correo, dui, cargo, direccion, contacto_adicional,
    sueldo_base, comision_servicio, comision_producto,
    seguro, afp, numero_isss, numero_afp,
    tipo_descuento, porcentaje_renta, salon_id
  }) {
    const r = await db.query(`
      INSERT INTO empleados (
        nombre, telefono, correo, dui, cargo, direccion, contacto_adicional,
        sueldo_base, comision_servicio, comision_producto,
        seguro, afp, numero_isss, numero_afp,
        tipo_descuento, porcentaje_renta, salon_id, estado, fecha_registro
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,true,NOW())
      RETURNING *`,
      [nombre, telefono||null, correo||null, dui||null, cargo,
       direccion||null, contacto_adicional||null,
       sueldo_base||0, comision_servicio||0, comision_producto||0,
       seguro||false, afp||false, numero_isss||null, numero_afp||null,
       tipo_descuento||'ninguno', porcentaje_renta||10, salon_id]
    );
    return r.rows[0];
  }

  static async actualizarEmpleado(id, salon_id, fields) {
    const permitidos = [
      'nombre','telefono','correo','dui','cargo','direccion','contacto_adicional',
      'sueldo_base','comision_servicio','comision_producto',
      'seguro','afp','numero_isss','numero_afp',
      'tipo_descuento','porcentaje_renta','estado'
    ];
    const sets = [], vals = [];
    let idx = 1;
    for (const k of permitidos) {
      if (fields[k] !== undefined) {
        sets.push(`${k}=$${idx}`); vals.push(fields[k]); idx++;
      }
    }
    if (!sets.length) return this.obtenerEmpleadoPorId(id, salon_id);
    vals.push(id, salon_id);
    const r = await db.query(
      `UPDATE empleados SET ${sets.join(',')}
       WHERE id=$${idx} AND salon_id=$${idx+1} RETURNING *`, vals
    );
    return r.rows[0];
  }

  static async toggleEstado(id, salon_id) {
    const r = await db.query(
      `UPDATE empleados SET estado = NOT estado
       WHERE id=$1 AND salon_id=$2 RETURNING *`, [id, salon_id]
    );
    return r.rows[0];
  }

  static async desactivarEmpleado(id, salon_id) {
    await db.query(
      `UPDATE empleados SET estado = false WHERE id=$1 AND salon_id=$2`,
      [id, salon_id]
    );
  }

  // ── Cálculo de descuentos ──────────────────────────────
  static calcularDescuentos(empleado) {
    const sueldo = Number(empleado.sueldo_base) || 0;
    let isss = 0, afp = 0, renta = 0, total_descuentos = 0, neto = sueldo;

    if (empleado.tipo_descuento === 'planilla') {
      if (empleado.seguro) isss = sueldo * 0.03;
      if (empleado.afp)    afp  = sueldo * 0.0725;
      total_descuentos = isss + afp;
    } else if (empleado.tipo_descuento === 'renta') {
      renta = sueldo * (Number(empleado.porcentaje_renta) / 100);
      total_descuentos = renta;
    }

    neto = sueldo - total_descuentos;
    return {
      sueldo_bruto: sueldo.toFixed(2),
      descuento_isss: isss.toFixed(2),
      descuento_afp: afp.toFixed(2),
      descuento_renta: renta.toFixed(2),
      total_descuentos: total_descuentos.toFixed(2),
      sueldo_neto: neto.toFixed(2),
    };
  }
}

module.exports = EmpleadosModel;