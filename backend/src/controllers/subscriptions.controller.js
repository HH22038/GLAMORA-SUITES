// src/controllers/subscriptions.controller.js

const SubscriptionsModel = require('../models/subscriptions.model');
const { createWompiCheckout } = require('../services/payment.service');
const db = require('../config/db');

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3001';

/* ======================================================
   🧾 CREAR SUSCRIPCIÓN
====================================================== */
const crearSuscripcion = async (req, res) => {
  try {
    const usuario_id = req.usuario?.id || req.body.usuario_id;

    if (!usuario_id) {
      return res.status(400).json({ ok: false, msg: 'usuario_id requerido' });
    }

    const {
      sucursal_nombre,
      sucursal_telefono,
      sucursal_direccion,
      sucursal_correo,
      plan = 'basico'
    } = req.body;

    if (!sucursal_nombre) {
      return res.status(400).json({ ok: false, msg: 'sucursal_nombre requerido' });
    }

    const userQuery = await db.query(
      'SELECT nombre, email FROM usuarios WHERE id = $1',
      [usuario_id]
    );

    if (userQuery.rows.length === 0) {
      return res.status(404).json({ ok: false, msg: 'Usuario no encontrado' });
    }

    const user  = userQuery.rows[0];
    const price = 40.00;

    const sub = await SubscriptionsModel.crear({
      usuario_id,
      sucursal_nombre,
      sucursal_telefono,
      sucursal_direccion,
      sucursal_correo: sucursal_correo || user.email,
      plan,
      price,
      provider: 'wompi'
    });

    const checkout = await createWompiCheckout({
      subscriptionId: sub.id,
      amount:         price,
      customerEmail:  user.email,
      customerName:   user.nombre
    });

    await db.query(
      `UPDATE suscripciones SET provider_session_id = $1 WHERE id = $2`,
      [checkout.session_id, sub.id]
    );

    res.json({
      ok:           true,
      sub:          { ...sub, provider_session_id: checkout.session_id },
      checkout_url: checkout.checkout_url
    });

  } catch (error) {
    console.error('Error crearSuscripcion:', error);
    res.status(500).json({ ok: false, msg: 'Error del servidor' });
  }
};

/* ======================================================
   📩 WEBHOOK Wompi
====================================================== */
const webhookPago = async (req, res) => {
  try {
    console.log('📩 Webhook recibido:', JSON.stringify(req.body, null, 2));

    const body = req.body;
    let reference, status;

    if (body.EnlacePago?.IdentificadorEnlaceComercio) {
      reference = body.EnlacePago.IdentificadorEnlaceComercio;
      status    = body.ResultadoTransaccion;
    } else {
      return res.json({ ok: true });
    }

    if (!reference) return res.json({ ok: true });

    const sub = await SubscriptionsModel.obtenerPorId(parseInt(reference));

    if (!sub) {
      return res.status(404).json({ ok: false, msg: 'Suscripción no encontrada' });
    }

    const estadosAprobados = ['ExitosaAprobada', 'APPROVED', 'APROBADA'];

    if (estadosAprobados.includes(status)) {
      await db.query(
        `UPDATE suscripciones
         SET status = 'paid', paid_at = NOW(), next_billing_date = NOW() + INTERVAL '30 days'
         WHERE id = $1`,
        [sub.id]
      );
      console.log('✅ Pago aprobado — suscripción activada:', sub.id);
    } else {
      await db.query(
        `UPDATE suscripciones SET status = 'failed' WHERE id = $1`,
        [sub.id]
      );
      console.log('❌ Pago rechazado');
    }

    res.json({ ok: true });

  } catch (error) {
    console.error('❌ Error en webhookPago:', error);
    res.status(500).json({ ok: false });
  }
};

/* ======================================================
   📊 ESTADO DE SUSCRIPCIÓN — /me y /status
====================================================== */
const obtenerEstadoSuscripcion = async (req, res) => {
  try {
    const usuario_id = req.usuario?.id;

    if (!usuario_id) {
      return res.status(401).json({ ok: false, msg: 'No autenticado' });
    }

    const result = await db.query(
      `SELECT * FROM suscripciones
       WHERE usuario_id = $1
       ORDER BY paid_at DESC NULLS LAST, created_at DESC
       LIMIT 1`,
      [usuario_id]
    );

    // Sin suscripción → 403 (el frontend lo interpreta como "sin suscripción", NO es error)
    if (result.rows.length === 0) {
      return res.status(403).json({ ok: false, tieneSuscripcion: false, msg: 'Sin suscripción' });
    }

    const sub = result.rows[0];

    // Suscripción pagada sin fecha de vencimiento → activa
    if (sub.status === 'paid' && !sub.next_billing_date) {
      return res.json({ ok: true, tieneSuscripcion: true, suscripcion: sub });
    }

    // Suscripción pendiente o fallida → 403
    if (sub.status === 'pending' || sub.status === 'failed') {
      return res.status(403).json({ ok: false, tieneSuscripcion: false, msg: 'Pago pendiente o fallido' });
    }

    if (!sub.next_billing_date) {
      return res.json({ ok: true, tieneSuscripcion: true, suscripcion: sub });
    }

    const now         = new Date();
    const billingDate = new Date(sub.next_billing_date);
    const graceDate   = new Date(billingDate);
    graceDate.setDate(graceDate.getDate() + 1);

    // 🟢 Activa y dentro de fecha
    if (now <= billingDate) {
      return res.json({ ok: true, tieneSuscripcion: true, suscripcion: sub });
    }

    // 🟡 Día de gracia
    if (now > billingDate && now <= graceDate) {
      return res.json({ ok: true, tieneSuscripcion: true, suscripcion: sub, warning: true });
    }

    // 🔴 Vencida → marcar y bloquear con 402
    await db.query(
      `UPDATE suscripciones SET status = 'expired' WHERE id = $1`,
      [sub.id]
    );

    return res.status(402).json({ ok: false, blocked: true, reason: 'expired' });

  } catch (error) {
    console.error('Error obtenerEstadoSuscripcion:', error);
    res.status(500).json({ ok: false, msg: 'Error del servidor' });
  }
};

/* ======================================================
   📋 LISTAR SUSCRIPCIONES
====================================================== */
const listarSuscripciones = async (req, res) => {
  try {
    const usuario_id = req.usuario?.id;

    if (!usuario_id) {
      return res.status(401).json({ ok: false, msg: 'No autenticado' });
    }

    const result = await db.query(
      `SELECT * FROM suscripciones WHERE usuario_id = $1 ORDER BY created_at DESC`,
      [usuario_id]
    );

    res.json({ ok: true, suscripciones: result.rows });

  } catch (error) {
    console.error('Error listarSuscripciones:', error);
    res.status(500).json({ ok: false, msg: 'Error del servidor' });
  }
};

/* ======================================================
   🔁 REDIRECCIÓN POST-PAGO
   Wompi llega aquí → mandamos al /redirect del frontend
====================================================== */
const redirectSuccess = async (req, res) => {
  try {
    // El frontend /redirect llama refresh() y detecta si el pago fue exitoso
    return res.redirect(`${FRONTEND_URL}/redirect`);
  } catch (error) {
    console.error('Error redirectSuccess:', error);
    return res.redirect(`${FRONTEND_URL}/redirect`);
  }
};

/* ======================================================
   🔄 RENOVAR SUSCRIPCIÓN
====================================================== */
const renovarSuscripcion = async (req, res) => {
  try {
    const usuario_id      = req.usuario?.id;
    const { suscripcion_id } = req.body;

    if (!usuario_id || !suscripcion_id) {
      return res.status(400).json({ ok: false, msg: 'Datos incompletos' });
    }

    const result = await db.query(
      `SELECT * FROM suscripciones WHERE id = $1 AND usuario_id = $2`,
      [suscripcion_id, usuario_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ ok: false, msg: 'Suscripción no encontrada' });
    }

    const sub = result.rows[0];

    const checkout = await createWompiCheckout({
      subscriptionId: sub.id,
      amount:         sub.price,
      customerEmail:  sub.sucursal_correo,
      customerName:   sub.sucursal_nombre
    });

    await db.query(
      `UPDATE suscripciones SET status = 'pending', provider_session_id = $1 WHERE id = $2`,
      [checkout.session_id, sub.id]
    );

    res.json({ ok: true, checkout_url: checkout.checkout_url });

  } catch (error) {
    console.error('Error renovarSuscripcion:', error);
    res.status(500).json({ ok: false });
  }
};

module.exports = {
  crearSuscripcion,
  renovarSuscripcion,
  webhookPago,
  obtenerEstadoSuscripcion,
  listarSuscripciones,
  redirectSuccess
};