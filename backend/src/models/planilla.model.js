// backend/src/models/planilla.model.js
const db = require('../config/db');

// ── Tablas ISR El Salvador (MH 2026) ─────────────────────
// Tabla MENSUAL
function calcularRentaMensual(gravable) {
  const s = Number(gravable);
  if (s <= 472.00)  return 0;
  if (s <= 895.24)  return (s - 472.00) * 0.10;
  if (s <= 2038.10) return 42.32 + (s - 895.24) * 0.20;
  return 271.08 + (s - 2038.10) * 0.30;
}

// Tabla QUINCENAL (tramos MH El Salvador)
// Tramo 1: $0.00   - $275.00  → exento
// Tramo 2: $275.01 - $447.62  → cuota fija $8.83 + 10% sobre exceso de $275.01
// Tramo 3: $447.63 - $1019.05 → cuota fija $26.08 + 20% sobre exceso de $447.63
// Tramo 4: $1019.05 en adelante → cuota fija $140.54 + 30% sobre exceso de $1019.05
function calcularRentaQuincenal(gravable) {
  const s = Number(gravable);
  if (s <= 275.00)  return 0;
  if (s <= 447.62)  return 8.83  + (s - 275.01) * 0.10;
  if (s <= 1019.05) return 26.08 + (s - 447.63) * 0.20;
  return 140.54 + (s - 1019.05) * 0.30;
}

// ── Calcular deducciones según config del empleado ────────
// emp: { tipo_descuento, seguro, afp, porcentaje_renta }
// esQuincenal: true = usar tabla quincenal, false = tabla mensual
function calcularDeducciones(emp, totalIngresos, esQuincenal=false) {
  const s    = Number(totalIngresos);
  const tipo = emp.tipo_descuento || 'ninguno';
  let isss_emp=0, afp_emp=0, renta=0, isss_pat=0, afp_pat=0;

  if (tipo === 'planilla') {
    // ISSS: tope $30 mensual / $15 quincenal
    if (emp.seguro) {
      isss_emp = Math.min(s * 0.03, esQuincenal ? 15.00 : 30.00);
      isss_pat = Math.min(s * 0.075, esQuincenal ? 37.50 : 75.00);
    }
    // AFP: sin tope legal definido
    if (emp.afp) {
      afp_emp = s * 0.0725;
      afp_pat = s * 0.0775;
    }
    // Renta ISR automática según tabla correcta
    const gravable = s - isss_emp - afp_emp;
    renta = esQuincenal
      ? calcularRentaQuincenal(gravable)
      : calcularRentaMensual(gravable);

  } else if (tipo === 'renta') {
    // Servicios profesionales: retención fija % configurada
    const pct = Number(emp.porcentaje_renta || 10);
    renta = s * (pct / 100);
  }
  // ninguno → todo cero

  return {
    isss_empleado:     +isss_emp.toFixed(2),
    afp_empleado:      +afp_emp.toFixed(2),
    renta:             +renta.toFixed(2),
    isss_patronal:     +isss_pat.toFixed(2),
    afp_patronal:      +afp_pat.toFixed(2),
    total_deducciones: +(isss_emp + afp_emp + renta).toFixed(2),
    total_patronal:    +(isss_pat + afp_pat).toFixed(2),
  };
}

const PlanillaModel = {

  // ── EMPLEADOS CON TODOS SUS DATOS ────────────────────────
  async empleadosParaPlanilla(sucursal_id) {
    const r = await db.query(`
      SELECT
        e.id, e.nombre, e.cargo, e.correo, e.dui,
        e.sueldo_base, e.afp, e.seguro,
        e.tipo_descuento, e.porcentaje_renta,
        e.tipo_planilla, e.frecuencia_pago,
        e.comision_servicio, e.comision_producto,
        e.numero_isss, e.numero_afp,
        e.fecha_ingreso, e.fecha_registro
      FROM empleados e
      WHERE e.salon_id = $1 AND e.estado = true
      ORDER BY e.nombre`,
      [parseInt(sucursal_id)]);
    return r.rows;
  },

  // ── COMISIONES DEL PERÍODO ────────────────────────────────
  async comisionesEmpleado(empleado_id, fecha_inicio, fecha_fin) {
    const r = await db.query(`
      SELECT COALESCE(SUM(d.comision), 0) AS total_comision
      FROM detalle_venta d
      JOIN ventas v ON v.id = d.venta_id
      WHERE d.empleado_id = $1
        AND DATE(v.fecha) BETWEEN $2 AND $3
        AND v.estado = 'completada'`,
      [empleado_id, fecha_inicio, fecha_fin]);
    return Number(r.rows[0]?.total_comision || 0);
  },

  // ── CREAR PLANILLA ────────────────────────────────────────
  async crearPlanilla({ sucursal_id, periodo_inicio, periodo_fin,
    tipo_periodo, quincena, empleados_data, creado_por }) {
    const sid = parseInt(sucursal_id);

    const cab = await db.query(`
      INSERT INTO planillas
        (sucursal_id, periodo_inicio, periodo_fin, tipo_periodo, quincena, creado_por)
      VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [sid, periodo_inicio, periodo_fin, tipo_periodo, quincena||null, creado_por]);
    const planilla_id = cab.rows[0].id;

    let total_bruto=0, total_ded=0, total_neto=0, total_pat=0;

    for (const emp of empleados_data) {
      const total_ingresos = +(
        Number(emp.sueldo_base||0) +
        Number(emp.horas_extra||0)     * Number(emp.valor_hora_extra||0) +
        Number(emp.horas_nocturnas||0) * Number(emp.valor_hora_nocturna||0) +
        Number(emp.asuetos||0)         * Number(emp.valor_asueto||0) +
        Number(emp.comision||0) +
        Number(emp.otros_ingresos||0)
      ).toFixed(2);

      // Pasar config del empleado + si es quincenal para tabla ISR correcta
      const ded = calcularDeducciones({
        tipo_descuento:   emp.tipo_descuento,
        seguro:           emp.seguro,
        afp:              emp.afp,
        porcentaje_renta: emp.porcentaje_renta,
      }, total_ingresos, tipo_periodo === 'quincenal');

      const neto = +(+total_ingresos - ded.total_deducciones - Number(emp.otros_descuentos||0)).toFixed(2);

      await db.query(`
        INSERT INTO planilla_empleados (
          planilla_id, empleado_id, tipo_planilla,
          sueldo_base, horas_extra, valor_hora_extra,
          horas_nocturnas, valor_hora_nocturna,
          asuetos, valor_asueto, comision, otros_ingresos,
          total_ingresos,
          isss_empleado, afp_empleado, renta, otros_descuentos,
          total_deducciones,
          isss_patronal, afp_patronal, total_patronal,
          neto_pagar
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)`,
        [planilla_id, emp.empleado_id, emp.tipo_descuento||'ninguno',
         emp.sueldo_base||0, emp.horas_extra||0, emp.valor_hora_extra||0,
         emp.horas_nocturnas||0, emp.valor_hora_nocturna||0,
         emp.asuetos||0, emp.valor_asueto||0, emp.comision||0, emp.otros_ingresos||0,
         total_ingresos,
         ded.isss_empleado, ded.afp_empleado, ded.renta, emp.otros_descuentos||0,
         ded.total_deducciones,
         ded.isss_patronal, ded.afp_patronal, ded.total_patronal,
         neto]);

      total_bruto += +total_ingresos;
      total_ded   += ded.total_deducciones;
      total_neto  += neto;
      total_pat   += ded.total_patronal;
    }

    await db.query(`
      UPDATE planillas SET
        total_bruto=$1, total_deducciones=$2,
        total_neto=$3,  total_patronal=$4, estado='procesada'
      WHERE id=$5`,
      [total_bruto.toFixed(2), total_ded.toFixed(2),
       total_neto.toFixed(2),  total_pat.toFixed(2), planilla_id]);

    return this.obtenerPlanilla(planilla_id);
  },

  async listar(sucursal_id) {
    const r = await db.query(`
      SELECT p.*, u.nombre AS creado_por_nombre,
        COUNT(pe.id) AS total_empleados
      FROM planillas p
      LEFT JOIN usuarios u ON u.id = p.creado_por
      LEFT JOIN planilla_empleados pe ON pe.planilla_id = p.id
      WHERE p.sucursal_id = $1
      GROUP BY p.id, u.nombre
      ORDER BY p.fecha_registro DESC`,
      [parseInt(sucursal_id)]);
    return r.rows;
  },

  async obtenerPlanilla(id) {
    const [cab, det] = await Promise.all([
      db.query(`SELECT p.*, u.nombre AS creado_por_nombre
        FROM planillas p LEFT JOIN usuarios u ON u.id=p.creado_por
        WHERE p.id=$1`, [id]),
      db.query(`
        SELECT pe.*,
          e.nombre AS empleado_nombre, e.cargo, e.correo,
          e.numero_isss AS num_isss, e.numero_afp AS num_afp,
          e.tipo_descuento, e.seguro, e.afp AS tiene_afp,
          e.porcentaje_renta, e.dui, e.fecha_ingreso
        FROM planilla_empleados pe
        JOIN empleados e ON e.id = pe.empleado_id
        WHERE pe.planilla_id = $1
        ORDER BY e.nombre`, [id]),
    ]);
    return { ...cab.rows[0], empleados: det.rows };
  },

  async actualizarEstado(id, estado) {
    return (await db.query(`UPDATE planillas SET estado=$1 WHERE id=$2 RETURNING *`, [estado, id])).rows[0];
  },

  async eliminar(id) {
    await db.query(`DELETE FROM planilla_empleados WHERE planilla_id=$1`, [id]);
    await db.query(`DELETE FROM planillas WHERE id=$1`, [id]);
  },

  async marcarBoletaEnviada(planilla_empleado_id) {
    await db.query(`UPDATE planilla_empleados SET boleta_enviada=true WHERE id=$1`, [planilla_empleado_id]);
  },

  // ── CONSTANCIA LABORAL ────────────────────────────────────
  async datosConstancia(empleado_id, sucursal_id) {
    const r = await db.query(`
      SELECT e.*,
        s.nombre AS salon_nombre, s.direccion AS salon_direccion,
        s.telefono AS salon_telefono, s.correo_salon,
        cs.nombre_propietario, cs.nit AS salon_nit,
        EXTRACT(YEAR FROM AGE(NOW(), e.fecha_ingreso)) AS anios,
        EXTRACT(MONTH FROM AGE(NOW(), e.fecha_ingreso)) AS meses
      FROM empleados e
      JOIN sucursales s ON s.id = e.salon_id
      LEFT JOIN configuracion_sistema cs ON cs.sucursal_id = e.salon_id
      WHERE e.id=$1 AND e.salon_id=$2`,
      [empleado_id, parseInt(sucursal_id)]);
    return r.rows[0];
  },

  previsualizarCalculo(emp, ingresos, esQuincenal=false) {
    const total = Number(ingresos);
    const ded   = calcularDeducciones(emp, total, esQuincenal);
    return { total_ingresos:total, ...ded, neto_pagar:+(total-ded.total_deducciones).toFixed(2) };
  },

  calcularDeducciones,
};

module.exports = PlanillaModel;