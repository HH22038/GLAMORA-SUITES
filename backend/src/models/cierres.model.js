// backend/src/models/cierres.model.js
const db = require('../config/db');

const hoysv = () => {
  const d = new Date(Date.now() - 6*60*60*1000);
  return d.toISOString().split('T')[0];
};

const CierresModel = {

  // ── APERTURA ──────────────────────────────────────────────
  async ultimaApertura(sucursal_id) {
    const sid = parseInt(sucursal_id);
    const hoy = hoysv();
    const r = await db.query(`
      SELECT a.*, e.nombre AS empleado_nombre
      FROM aperturas_caja a
      LEFT JOIN empleados e ON e.id = a.empleado_id
      WHERE a.sucursal_id=$1
        AND a.fecha = $2::date
      ORDER BY a.creado_en DESC LIMIT 1`,
      [sid, hoy]);
    return r.rows[0] || null;
  },

  async registrarApertura({ sucursal_id, empleado_id, fondo, notas, tipo_apertura }) {
    const r = await db.query(`
      INSERT INTO aperturas_caja (sucursal_id, empleado_id, fondo, notas, tipo_apertura)
      VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [parseInt(sucursal_id), empleado_id||null, Number(fondo)||0, notas||null, tipo_apertura||'turno']);
    return r.rows[0];
  },

  // ── ESTADO DEL DÍA ─────────────────────────────────────
  // Detecta cuántos cortes hay hoy y qué tipo de cierre corresponde
  async estadoDia(sucursal_id) {
    const sid = parseInt(sucursal_id);
    const f   = hoysv();
    const r = await db.query(`
      SELECT tipo_corte, id, hora_cierre, nombre_responsable
      FROM cierres_dia
      WHERE sucursal_id=$1 AND fecha=$2 AND tipo_corte IN ('corte_x','corte_y')
      ORDER BY creado_en ASC`,
      [sid, f]);

    const cortes = r.rows;
    const tieneX = cortes.some(c=>c.tipo_corte==='corte_x');
    const tieneY = cortes.some(c=>c.tipo_corte==='corte_y');
    const tieneCierreDia = (await db.query(
      `SELECT id FROM cierres_dia WHERE sucursal_id=$1 AND fecha=$2 AND tipo_corte='cierre_dia'`,
      [sid, f])).rows.length > 0;

    // Qué tipo de cierre puede hacer ahora
    let proximoCorte = 'cierre_dia'; // un turno, cierre directo
    if(tieneX && !tieneY) proximoCorte = 'corte_y';
    if(tieneX && tieneY)  proximoCorte = 'cierre_dia'; // automático al cerrar Y

    return { cortes, tieneX, tieneY, tieneCierreDia, proximoCorte };
  },

  // ── RESUMEN DEL DÍA ────────────────────────────────────
  // Si se pasan hora_desde/hora_hasta filtra por turno
  async resumenDia(sucursal_id, fecha, hora_desde, hora_hasta) {
    const sid = parseInt(sucursal_id);
    const f   = fecha || hoysv();

    // Filtro de hora opcional para cortes X/Y
    let filtroHora = '';
    const vals = [sid, f];
    if(hora_desde && hora_hasta) {
      filtroHora = ` AND (fecha AT TIME ZONE 'America/El_Salvador')::time BETWEEN $3::time AND $4::time`;
      vals.push(hora_desde, hora_hasta);
    }

    const [totales, metodos, servicios, productos] = await Promise.all([

      // Totales del día con desglose fiscal
      // CF: IVA incluido en el total → neto = total / 1.13, iva = total - neto
      // CCF: IVA aparte → neto = total, iva = total * 0.13
      db.query(`
        SELECT
          COUNT(*)                                                    AS num_ventas,
          COALESCE(SUM(total),0)                                      AS total_cobrado,
          -- CF: total incluye IVA → neto = total/1.13
          COALESCE(SUM(CASE WHEN LOWER(tipo_factura) IN ('cf','consumidor_final','consumidor final')
            THEN ROUND(total/1.13,2) ELSE 0 END),0)                  AS neto_cf,
          COALESCE(SUM(CASE WHEN LOWER(tipo_factura) IN ('cf','consumidor_final','consumidor final')
            THEN total ELSE 0 END),0)                                 AS total_cf,
          -- CCF: total es sin IVA → iva = total*0.13
          COALESCE(SUM(CASE WHEN LOWER(tipo_factura) IN ('ccf','credito_fiscal','credito fiscal')
            THEN total ELSE 0 END),0)                                 AS neto_ccf,
          COALESCE(SUM(CASE WHEN LOWER(tipo_factura) IN ('ccf','credito_fiscal','credito fiscal')
            THEN ROUND(total*0.13,2) ELSE 0 END),0)                  AS iva_ccf,
          -- Métodos de pago
          COALESCE(SUM(CASE WHEN LOWER(COALESCE(metodo_pago,'')) LIKE '%efectivo%'  THEN total ELSE 0 END),0) AS efectivo,
          COALESCE(SUM(CASE WHEN LOWER(COALESCE(metodo_pago,'')) LIKE '%tarjeta%'   THEN total ELSE 0 END),0) AS tarjeta,
          COALESCE(SUM(CASE WHEN LOWER(COALESCE(metodo_pago,'')) LIKE '%transfer%'  THEN total ELSE 0 END),0) AS transferencia
        FROM ventas
        WHERE sucursal_id=$1
          AND DATE(fecha AT TIME ZONE 'America/El_Salvador')=$2${filtroHora}`,
        vals),

      // Desglose por método (para referencia)
      db.query(`
        SELECT COALESCE(metodo_pago,'otro') AS metodo,
          COUNT(*) AS cantidad, COALESCE(SUM(total),0) AS total
        FROM ventas
        WHERE sucursal_id=$1
          AND DATE(fecha AT TIME ZONE 'America/El_Salvador')=$2${filtroHora}
        GROUP BY metodo_pago`,
        vals),

      // Servicios — usar filtroHora ya construido
      db.query(
        `SELECT COUNT(dv.id) AS num_servicios,
          COALESCE(SUM(dv.subtotal),0) AS total_servicios
        FROM detalle_venta dv
        JOIN ventas v ON v.id = dv.venta_id
        WHERE dv.tipo_item = 'servicio'
          AND v.sucursal_id = $1
          AND DATE(v.fecha AT TIME ZONE 'America/El_Salvador') = $2` +
        (hora_desde && hora_hasta
          ? ` AND (v.fecha AT TIME ZONE 'America/El_Salvador')::time BETWEEN $3::time AND $4::time`
          : ''),
        vals),

      // Productos
      db.query(
        `SELECT COUNT(dv.id) AS num_productos,
          COALESCE(SUM(dv.subtotal),0) AS total_productos
        FROM detalle_venta dv
        JOIN ventas v ON v.id = dv.venta_id
        WHERE dv.tipo_item = 'producto'
          AND v.sucursal_id = $1
          AND DATE(v.fecha AT TIME ZONE 'America/El_Salvador') = $2` +
        (hora_desde && hora_hasta
          ? ` AND (v.fecha AT TIME ZONE 'America/El_Salvador')::time BETWEEN $3::time AND $4::time`
          : ''),
        vals),
    ]);

    const t = totales.rows[0];

    // CF: el total EN BD ya incluye IVA → neto = total/1.13
    const total_cf = Number(t.total_cf||0);
    const neto_cf  = +(total_cf / 1.13).toFixed(2);
    const iva_cf   = +(total_cf - neto_cf).toFixed(2);

    // CCF: el total EN BD es la BASE sin IVA → iva = base * 0.13
    // El sistema guarda la base, el IVA se cobra extra al cliente
    const neto_ccf          = Number(t.neto_ccf||0);
    const iva_ccf           = +(neto_ccf * 0.13).toFixed(2);
    const total_ccf_facturado = +(neto_ccf + iva_ccf).toFixed(2); // lo que pagó el cliente

    const total_iva    = +(iva_cf + iva_ccf).toFixed(2);
    const ventas_netas = +(neto_cf + neto_ccf).toFixed(2); // excl. IVA — lo del negocio
    const total_cobrado = Number(t.total_cobrado||0);       // lo registrado en BD
    // Total real recibido (CF ya tiene IVA incluido, CCF cobró IVA aparte)
    const total_real_cobrado = +(total_cf + total_ccf_facturado).toFixed(2);

    return {
      fecha: f, hora_desde, hora_hasta,
      num_ventas:            Number(t.num_ventas),
      total_ventas:          total_cobrado,    // total físico cobrado
      ventas_netas,                            // sin IVA (lo del negocio)
      total_iva,                               // IVA a declarar Hacienda
      // Desglose fiscal
      total_cf, neto_cf, iva_cf,
      total_ccf: total_ccf_facturado, neto_ccf, iva_ccf,
      // Métodos de pago
      efectivo_sistema:      Number(t.efectivo),
      tarjeta_sistema:       Number(t.tarjeta),
      transferencia_sistema: Number(t.transferencia),
      // Descuentos/puntos — 0 hasta migrar columnas
      total_descuentos:0, num_descuentos:0, descuentos_autorizados:0,
      puntos_canjeados:0, puntos_ganados:0,
      num_servicios:  Number(servicios.rows[0].num_servicios),
      total_servicios:Number(servicios.rows[0].total_servicios),
      num_productos:  Number(productos.rows[0].num_productos),
      total_productos:Number(productos.rows[0].total_productos),
    };
  },

  // ── CREAR CORTE / CIERRE ───────────────────────────────
  async crearCierre({
    sucursal_id, empleado_id, nombre_responsable,
    fondo_apertura, efectivo_declarado, tarjeta_declarada, transferencia_declarada,
    comentario, fecha, tipo_corte, hora_desde, hora_hasta, resumen
  }) {
    const sid = parseInt(sucursal_id);
    const f   = fecha || hoysv();
    const tipo = tipo_corte || 'cierre_dia';

    const total_dec = Number(efectivo_declarado||0)+Number(tarjeta_declarada||0)+Number(transferencia_declarada||0);
    const dif_ef    = Number(efectivo_declarado||0)      - Number(resumen.efectivo_sistema||0);
    const dif_ta    = Number(tarjeta_declarada||0)       - Number(resumen.tarjeta_sistema||0);
    const dif_tr    = Number(transferencia_declarada||0) - Number(resumen.transferencia_sistema||0);
    const dif_tot   = total_dec - Number(resumen.total_ventas||0);

    // NOTA: 'total' es columna GENERADA en la BD — no se inserta
    const params = [
      f,                                    // $1  fecha
      sid,                                  // $2  sucursal_id
      empleado_id||null,                    // $3  empleado_id
      nombre_responsable||'',              // $4  nombre_responsable
      fondo_apertura||0,                   // $5  fondo_apertura
      efectivo_declarado||0,               // $6  efectivo
      tarjeta_declarada||0,                // $7  tarjeta
      transferencia_declarada||0,          // $8  transferencia
      resumen.efectivo_sistema||0,         // $9  total_efectivo_sistema
      resumen.tarjeta_sistema||0,          // $10 total_tarjeta_sistema
      resumen.transferencia_sistema||0,    // $11 total_transf_sistema
      resumen.total_ventas||0,             // $12 total_ventas
      resumen.ventas_netas||0,             // $13 ventas_netas
      resumen.total_iva||0,                // $14 total_iva
      resumen.total_cf||0,                 // $15 total_cf
      resumen.neto_cf||0,                  // $16 neto_cf
      resumen.iva_cf||0,                   // $17 iva_cf
      resumen.total_ccf||0,                // $18 total_ccf
      resumen.neto_ccf||0,                 // $19 neto_ccf
      resumen.iva_ccf||0,                  // $20 iva_ccf
      resumen.total_servicios||0,          // $21 total_servicios
      resumen.total_productos||0,          // $22 total_productos
      resumen.num_ventas||0,               // $23 num_ventas
      resumen.num_servicios||0,            // $24 num_servicios
      resumen.num_productos||0,            // $25 num_productos
      resumen.total_descuentos||0,         // $26 total_descuentos
      resumen.descuentos_autorizados||0,   // $27 descuentos_autorizados
      resumen.puntos_canjeados||0,         // $28 puntos_canjeados
      dif_ef,                              // $29 diferencia_efectivo
      dif_ta,                              // $30 diferencia_tarjeta
      dif_tr,                              // $31 diferencia_transf
      dif_tot,                             // $32 diferencia_total
      comentario||null,                    // $33 comentario
      hora_desde||null,                    // $34 hora_apertura_turno
      hora_hasta||null,                    // $35 hora_cierre_turno
      tipo,                                // $36 tipo_corte
    ];

    const r = await db.query(`
      INSERT INTO cierres_dia (
        fecha, sucursal_id, empleado_id, nombre_responsable,
        bitcoin, canje, otros,
        fondo_apertura,
        efectivo, tarjeta, transferencia,
        total_efectivo_sistema, total_tarjeta_sistema, total_transf_sistema,
        total_ventas, ventas_netas, total_iva,
        total_cf, neto_cf, iva_cf,
        total_ccf, neto_ccf, iva_ccf,
        total_servicios, total_productos,
        num_ventas, num_servicios, num_productos,
        total_descuentos, descuentos_autorizados, puntos_canjeados,
        diferencia_efectivo, diferencia_tarjeta, diferencia_transf, diferencia_total,
        comentario, hora_cierre, hora_apertura_turno, hora_cierre_turno,
        tipo_corte, estado
      ) VALUES (
        $1,$2,$3,$4,
        0,0,0,
        $5,
        $6,$7,$8,
        $9,$10,$11,
        $12,$13,$14,
        $15,$16,$17,
        $18,$19,$20,
        $21,$22,
        $23,$24,$25,
        $26,$27,$28,
        $29,$30,$31,$32,
        $33,
        (CURRENT_TIME AT TIME ZONE 'America/El_Salvador')::time,
        $34,$35,
        $36,'cerrado'
      ) RETURNING *`,
      params);
    const cierre = r.rows[0];

    // Si ya hay corte X + corte Y → generar cierre de día automático
    if(tipo === 'corte_y') {
      await this._generarCierreDiaAuto(sid, f);
    }

    return cierre;
  },

  // Genera el cierre de día consolidado cuando hay X+Y
  async _generarCierreDiaAuto(sucursal_id, fecha) {
    const cortes = await db.query(`
      SELECT * FROM cierres_dia
      WHERE sucursal_id=$1 AND fecha=$2 AND tipo_corte IN ('corte_x','corte_y')
      ORDER BY creado_en ASC`,
      [sucursal_id, fecha]);

    if(cortes.rows.length < 2) return;

    // Sumar todos los cortes
    const sum = (col) => cortes.rows.reduce((a,r)=>a+Number(r[col]||0),0);

    await db.query(`
      INSERT INTO cierres_dia (
        fecha, sucursal_id, nombre_responsable,
        efectivo, tarjeta, transferencia,
        total_efectivo_sistema, total_tarjeta_sistema, total_transf_sistema,
        total, total_ventas, total_servicios, total_productos,
        num_ventas, num_servicios, num_productos,
        total_descuentos, diferencia_total,
        tipo_corte, estado, comentario
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,'cierre_dia','cerrado',$19)`,
      [fecha, sucursal_id, 'Cierre automático del día',
       sum('efectivo'), sum('tarjeta'), sum('transferencia'),
       sum('total_efectivo_sistema'), sum('total_tarjeta_sistema'), sum('total_transf_sistema'),
       sum('total'), sum('total_ventas'), sum('total_servicios'), sum('total_productos'),
       sum('num_ventas'), sum('num_servicios'), sum('num_productos'),
       sum('total_descuentos'), sum('diferencia_total'),
       'Generado automáticamente al completar Corte X + Corte Y']);
  },

  async listar(sucursal_id, { fechaIni, fechaFin, empleado_id } = {}) {
    let q = `
      SELECT c.*, e.nombre AS empleado_nombre
      FROM cierres_dia c LEFT JOIN empleados e ON e.id=c.empleado_id
      WHERE c.sucursal_id=$1`;
    const v = [parseInt(sucursal_id)];
    if(fechaIni)    { v.push(fechaIni);    q+=` AND c.fecha>=$${v.length}`; }
    if(fechaFin)    { v.push(fechaFin);    q+=` AND c.fecha<=$${v.length}`; }
    if(empleado_id) { v.push(empleado_id); q+=` AND c.empleado_id=$${v.length}`; }
    q += ` ORDER BY c.fecha DESC, c.creado_en DESC`;
    return (await db.query(q,v)).rows;
  },

  async obtener(id) {
    const r = await db.query(`
      SELECT c.*, e.nombre AS empleado_nombre,
        s.nombre AS salon_nombre, s.direccion AS salon_direccion, s.telefono AS salon_telefono
      FROM cierres_dia c
      LEFT JOIN empleados e  ON e.id=c.empleado_id
      LEFT JOIN sucursales s ON s.id=c.sucursal_id
      WHERE c.id=$1`, [id]);
    return r.rows[0];
  },

  // Estado completo del día actual
  async estadoCierreDia(sucursal_id) {
    const sid  = parseInt(sucursal_id);
    const hoy  = hoysv();

    // Cierres de HOY
    const rHoy = await db.query(`
      SELECT tipo_corte FROM cierres_dia
      WHERE sucursal_id=$1 AND fecha=$2`,
      [sid, hoy]);
    const tipos = {};
    rHoy.rows.forEach(r => { tipos[r.tipo_corte] = true; });

    // Apertura de HOY
    const rAp = await db.query(`
      SELECT id, fondo, empleado_id, hora, fecha
      FROM aperturas_caja
      WHERE sucursal_id=$1
        AND fecha = $2::date
      ORDER BY creado_en DESC LIMIT 1`,
      [sid, hoy]);
    const aperturaHoy = rAp.rows[0] || null;

    // Caja bloqueada SOLO si:
    // 1. Hay corte X pero no Y (esperando turno 2)
    // 2. Hay cierre de día Y no hay apertura nueva después del cierre
    const corteX_sinY = !!tipos['corte_x'] && !tipos['corte_y'];
    const cierreDia   = !!tipos['cierre_dia'];

    // Si hay cierre de día hoy, la caja se bloquea SOLO si no hay apertura POSTERIOR al cierre
    let bloqueadaPorCierre = false;
    if(cierreDia) {
      const rCierre = await db.query(`
        SELECT creado_en FROM cierres_dia
        WHERE sucursal_id=$1 AND fecha=$2 AND tipo_corte='cierre_dia'
        ORDER BY creado_en DESC LIMIT 1`, [sid, hoy]);
      const horaCierre = rCierre.rows[0]?.creado_en;
      if(horaCierre && aperturaHoy) {
        // Si la apertura es POSTERIOR al cierre → no bloquear
        bloqueadaPorCierre = new Date(aperturaHoy.hora) < new Date(horaCierre);
      } else if(horaCierre && !aperturaHoy) {
        bloqueadaPorCierre = true;
      }
    }

    return {
      tiene_corte_x:    !!tipos['corte_x'],
      tiene_corte_y:    !!tipos['corte_y'],
      tiene_cierre_dia: cierreDia,
      apertura_hoy:     aperturaHoy,
      // Bloqueada si:
      // 1. Corte X sin Y (esperando turno 2)
      // 2. Cierre de día ya registrado hoy (requiere nueva apertura mañana)
      caja_bloqueada: corteX_sinY || cierreDia,
    };
  },

  // Cierres pendientes (días sin cierre_dia)
  async cierresPendientes(sucursal_id) {
    const sid = parseInt(sucursal_id);
    const hoy = hoysv();
    // Aperturas de días anteriores que no tienen cierre_dia
    const r = await db.query(`
      SELECT DISTINCT a.fecha,
        COUNT(a.id) AS num_aperturas,
        MAX(a.fondo) AS fondo,
        e.nombre AS empleado_nombre
      FROM aperturas_caja a
      LEFT JOIN empleados e ON e.id = a.empleado_id
      WHERE a.sucursal_id = $1
        AND a.fecha < $2::date
        AND NOT EXISTS (
          SELECT 1 FROM cierres_dia c
          WHERE c.sucursal_id = a.sucursal_id
            AND c.fecha = a.fecha
            AND c.tipo_corte = 'cierre_dia'
        )
      GROUP BY a.fecha, e.nombre
      ORDER BY a.fecha DESC`,
      [sid, hoy]);
    return r.rows;
  },

  async empleados(sucursal_id) {
    const r = await db.query(
      `SELECT id, nombre, cargo FROM empleados WHERE salon_id=$1 AND estado=true ORDER BY nombre`,
      [parseInt(sucursal_id)]);
    return r.rows;
  },
};

module.exports = CierresModel;