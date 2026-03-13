// backend/src/controllers/ventas.controller.js
const VentasModel = require('../models/ventas.model');
const db = require('../config/db');

// ── SELECT DATA para el POS ────────────────────────────
const obtenerSelectData = async (req, res) => {
  try {
    const sid = parseInt(req.usuario?.sucursal_id) || parseInt(req.query.sucursal_id);
    const data = await VentasModel.obtenerSelectData(sid);
    res.json({ ok: true, ...data });
  } catch(e) {
    console.error('Error select data POS:', e);
    res.status(500).json({ ok: false, msg: 'Error cargando datos' });
  }
};

// ── Citas del día para cargar en POS ──────────────────
const obtenerCitasDia = async (req, res) => {
  try {
    const sid = parseInt(req.usuario?.sucursal_id);
    const citas = await VentasModel.obtenerCitasDia(sid);
    res.json({ ok: true, citas });
  } catch(e) {
    console.error('Error citas día POS:', e);
    res.status(500).json({ ok: false, msg: 'Error' });
  }
};

const obtenerCitaPOS = async (req, res) => {
  try {
    const sid  = parseInt(req.usuario?.sucursal_id);
    const cita = await VentasModel.obtenerCitaParaPOS(req.params.id, sid);
    if (!cita) return res.status(404).json({ ok: false, msg: 'Cita no encontrada' });
    res.json({ ok: true, cita });
  } catch(e) {
    console.error('Error cita POS:', e);
    res.status(500).json({ ok: false, msg: 'Error' });
  }
};

// ── CREAR VENTA ────────────────────────────────────────
const crearVenta = async (req, res) => {
  try {
    const usuario_id = req.usuario?.id;
    const sucursal_id = parseInt(req.usuario?.sucursal_id);
    const {
      cliente_id, tipo_factura, items, pagos,
      descuento_global, puntos_usados, puntos_ganados,
      notas, cita_id,
    } = req.body;

    if (!items?.length) return res.status(400).json({ ok:false, msg:'Sin items' });
    if (!pagos?.length)  return res.status(400).json({ ok:false, msg:'Sin método de pago' });
    if (!tipo_factura)   return res.status(400).json({ ok:false, msg:'Tipo de factura requerido' });

    const venta = await VentasModel.crearVenta({
      usuario_id, cliente_id: cliente_id||null, sucursal_id,
      tipo_factura, items, pagos,
      descuento_global: descuento_global||0,
      puntos_usados: puntos_usados||0,
      puntos_ganados: puntos_ganados||0,
      notas, cita_id,
    });

    // PDF async — no bloquea respuesta
    try {
      const { generarPDFVenta, enviarFacturaPorCorreo } = require('../services/invoice.service');
      const completa = await VentasModel.obtenerVentaPorId(venta.id);
      let cliente = null;
      if (cliente_id) {
        const cr = await db.query(`SELECT nombre,correo FROM clientes WHERE id=$1`,[cliente_id]);
        cliente = cr.rows[0];
      }
      generarPDFVenta(completa, cliente||{}).then(async buf => {
        await db.query(`UPDATE ventas SET recibo_pdf=$1 WHERE id=$2`,
          [buf.toString('base64'), venta.id]);
        if (cliente?.correo) {
          await enviarFacturaPorCorreo({ clienteCorreo:cliente.correo,
            clienteNombre:cliente.nombre, venta:completa.venta });
        }
      }).catch(err => console.warn('PDF/correo error:', err.message));
    } catch(svcErr) {
      console.warn('invoice.service no disponible:', svcErr.message);
    }

    res.status(201).json({ ok: true, msg: 'Venta creada', venta });
  } catch(e) {
    console.error('Error crear venta:', e);
    res.status(500).json({ ok: false, msg: e.message || 'Error en el servidor' });
  }
};

// ── LISTAR VENTAS ──────────────────────────────────────
const listarVentas = async (req, res) => {
  try {
    const sid   = parseInt(req.usuario?.sucursal_id);
    const fecha = req.query.fecha;
    const [ventas, stats] = await Promise.all([
      VentasModel.listarVentas(sid, { fecha }),
      VentasModel.obtenerStatsDia(sid),
    ]);
    res.json({ ok: true, ventas, stats });
  } catch(e) {
    console.error('Error listar ventas:', e);
    res.status(500).json({ ok: false, msg: 'Error' });
  }
};

// ── OBTENER VENTA ──────────────────────────────────────
const obtenerVenta = async (req, res) => {
  try {
    const v = await VentasModel.obtenerVentaPorId(req.params.id);
    if (!v.venta) return res.status(404).json({ ok:false, msg:'No encontrada' });
    res.json({ ok: true, ...v });
  } catch(e) {
    console.error('Error obtener venta:', e);
    res.status(500).json({ ok: false, msg: 'Error' });
  }
};

// ── STATS del día ──────────────────────────────────────
const obtenerStats = async (req, res) => {
  try {
    const sid   = parseInt(req.usuario?.sucursal_id);
    const stats = await VentasModel.obtenerStatsDia(sid);
    res.json({ ok: true, stats });
  } catch(e) {
    res.status(500).json({ ok: false, msg: 'Error' });
  }
};

module.exports = {
  obtenerSelectData, obtenerCitasDia, obtenerCitaPOS,
  crearVenta, listarVentas, obtenerVenta, obtenerStats,
};

// ── Anular venta ──────────────────────────────────────
const anularVenta = async (req, res) => {
  try {
    const sid     = parseInt(req.usuario?.sucursal_id);
    const uid     = req.usuario?.id;
    const { motivo } = req.body;
    if (!motivo?.trim()) return res.status(400).json({ ok:false, msg:'Motivo requerido' });
    await VentasModel.anularVenta(req.params.id, sid, motivo, uid);
    res.json({ ok:true, msg:'Venta anulada' });
  } catch(e) {
    console.error('Error anular venta:', e);
    res.status(400).json({ ok:false, msg: e.message||'Error' });
  }
};

// ── Categorías del día ─────────────────────────────────
const categoriasDia = async (req, res) => {
  try {
    const sid   = parseInt(req.usuario?.sucursal_id);
    const fecha = req.query.fecha;
    const categorias = await VentasModel.categoriasDia(sid, fecha);
    res.json({ ok:true, categorias });
  } catch(e) {
    console.error('Error categorias dia:', e);
    res.status(500).json({ ok:false, msg:'Error' });
  }
};

module.exports = Object.assign(module.exports, { anularVenta, categoriasDia });

const listarAnulaciones = async (req, res) => {
  try {
    const sid   = parseInt(req.usuario?.sucursal_id);
    const fecha = req.query.fecha;
    const anulaciones = await VentasModel.listarAnulaciones(sid, fecha);
    res.json({ ok:true, anulaciones });
  } catch(e) {
    res.status(500).json({ ok:false, msg:'Error' });
  }
};
module.exports = Object.assign(module.exports, { listarAnulaciones });