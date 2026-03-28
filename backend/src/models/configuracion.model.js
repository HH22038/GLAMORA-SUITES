// backend/src/models/configuracion.model.js
const db = require('../config/db');

const ConfigModel = {
  async obtener(sucursal_id) {
    const r = await db.query(
      `SELECT * FROM configuracion_sistema WHERE sucursal_id=$1 LIMIT 1`,
      [parseInt(sucursal_id)]
    );
    return r.rows[0] || null;
  },

  async guardar(sucursal_id, datos) {
    const campos = [
      'nombre_salon','telefono','direccion','correo_salon','logo_url',
      'nombre_propietario','nit','nrc','giro','departamento','municipio',
      'hora_apertura','hora_cierre','dias_laborales',
      'fidelidad_activa','puntos_por_servicio','valor_punto','puntos_minimo_canje',
      'prefijo_factura','iva_porcentaje','regimen_iva',
      'notif_citas_email','notif_stock_bajo','notif_whatsapp',
      'requiere_pin_anulacion','pin_anulacion','max_descuento_cajero',
      'smtp_user','smtp_pass','smtp_host','smtp_port',
      'comisiones_servicios_activas','comisiones_productos_activas',
      'descuento_insumos_auto',
    ];
    const sets = [], vals = [parseInt(sucursal_id)];
    for (const k of campos) {
      if (datos[k] !== undefined) {
        vals.push(datos[k]);
        sets.push(`${k}=$${vals.length}`);
      }
    }
    if (!sets.length) return this.obtener(sucursal_id);

    const r = await db.query(`
      UPDATE configuracion_sistema SET ${sets.join(',')}
      WHERE sucursal_id=$1 RETURNING *`, vals);

    if (!r.rows[0]) {
      // Insertar si no existe
      const r2 = await db.query(`
        INSERT INTO configuracion_sistema (sucursal_id, ${campos.filter(k=>datos[k]!==undefined).join(',')})
        VALUES ($1, ${vals.slice(1).map((_,i)=>`$${i+2}`).join(',')})
        RETURNING *`, vals);
      return r2.rows[0];
    }
    return r.rows[0];
  },
};

module.exports = ConfigModel;