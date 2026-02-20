const db = require('../config/db');

class EmpleadosModel {
  static async obtenerEmpleados() {
    const res = await db.query(`
      SELECT id, nombre, telefono, correo, dui, cargo,
             sueldo_base, comision_servicio, comision_producto,
             seguro, afp, salon_id, estado, fecha_registro
      FROM empleados
      ORDER BY id DESC
    `);
    return res.rows;
  }

  static async obtenerEmpleadoPorId(id) {
    const res = await db.query(
      `SELECT id, nombre, telefono, correo, dui, cargo,
              sueldo_base, comision_servicio, comision_producto,
              seguro, afp, salon_id, estado, fecha_registro
       FROM empleados WHERE id = $1`,
      [id]
    );
    return res.rows[0];
  }

  static async crearEmpleado({ nombre, telefono, correo, dui, cargo, sueldo_base, comision_servicio, comision_producto, seguro, afp, salon_id }) {
    const res = await db.query(
      `INSERT INTO empleados (nombre, telefono, correo, dui, cargo, sueldo_base, comision_servicio, comision_producto, seguro, afp, salon_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [nombre, telefono, correo, dui, cargo, sueldo_base, comision_servicio, comision_producto, seguro, afp, salon_id]
    );
    return res.rows[0];
  }

  static async actualizarEmpleado(id, { nombre, telefono, correo, dui, cargo, sueldo_base, comision_servicio, comision_producto, seguro, afp, salon_id, estado }) {
    const res = await db.query(
      `UPDATE empleados
       SET nombre=$1, telefono=$2, correo=$3, dui=$4,
           cargo=$5, sueldo_base=$6, comision_servicio=$7, comision_producto=$8,
           seguro=$9, afp=$10, salon_id=$11, estado=COALESCE($12, estado)
       WHERE id=$13 RETURNING *`,
      [nombre, telefono, correo, dui, cargo, sueldo_base, comision_servicio, comision_producto, seguro, afp, salon_id, estado, id]
    );
    return res.rows[0];
  }

  // Desactivamos el empleado en vez de borrarlo
  static async desactivarEmpleado(id) {
    await db.query(`UPDATE empleados SET estado = false WHERE id = $1`, [id]);
    return true;
  }
}

module.exports = EmpleadosModel;
