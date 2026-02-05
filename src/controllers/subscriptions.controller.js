// src/controllers/subscriptions.controller.js
const SubscriptionsModel = require('../models/subscriptions.model');
const { createWompiCheckout } = require('../services/payment.service');
const db = require('../config/db');

exports.crearSuscripcion = async (req, res) => {
  try {
    // El usuario viene del token (middleware auth) o desde body (temporal)
    const usuario_id = req.usuario?.id || req.body.usuario_id;
    
    if (!usuario_id) {
      return res.status(400).json({ ok: false, msg: "usuario_id requerido" });
    }

    const {
      sucursal_nombre,
      sucursal_telefono,
      sucursal_direccion,
      sucursal_correo,
      customer_email,
      customer_name,
      plan = 'basico'
    } = req.body;

    // Validaciones básicas
    if (!sucursal_nombre) {
      return res.status(400).json({ ok: false, msg: "sucursal_nombre requerido" });
    }

    // Price fijo $40 por sucursal
    const price = 40.00;

    // Crear registro pending
    const sub = await SubscriptionsModel.crear({
      usuario_id,
      sucursal_nombre,
      sucursal_telefono,
      sucursal_direccion,
      sucursal_correo,
      plan,
      price,
      provider: 'wompi'
    });

    // Crear sesión de checkout con Wompi
    const checkout = await createWompiCheckout({
      subscriptionId: sub.id,
      amount: price,
      customerEmail: customer_email || sucursal_correo,
      customerName: customer_name || sucursal_nombre
    });

    // Guardar provider_session_id
    await db.query(
      `UPDATE suscripciones SET provider_session_id = $1 WHERE id = $2`,
      [checkout.session_id, sub.id]
    );

    res.json({
      ok: true,
      sub: { ...sub, provider_session_id: checkout.session_id },
      checkout_url: checkout.checkout_url
    });

  } catch (error) {
    console.error('Error crearSuscripcion:', error);
    res.status(500).json({ ok: false, msg: 'Error del servidor' });
  }
};

// Webhook que Wompi llamará cuando haya un pago
exports.webhookPago = async (req, res) => {
  try {
    const { event, data } = req.body;

    console.log('📩 Webhook recibido de Wompi:', { event, data });

    // Wompi envía diferentes eventos
    if (event === 'transaction.updated') {
      const { reference, status } = data.transaction;

      // Buscar suscripción por reference (que es nuestro subscription ID)
      const sub = await SubscriptionsModel.obtenerPorId(reference);

      if (!sub) {
        console.log('⚠️ Suscripción no encontrada:', reference);
        return res.status(404).json({ ok: false, msg: 'Suscripción no encontrada' });
      }

      if (status === 'APPROVED') {
        // Marcar como pagado
        await SubscriptionsModel.actualizarEstado(sub.id, 'paid', new Date());

        // Crear la sucursal en la tabla sucursales
        const checkSucursal = await db.query(
          `SELECT * FROM sucursales WHERE nombre = $1 AND usuario_id = $2`,
          [sub.sucursal_nombre, sub.usuario_id]
        );

        if (checkSucursal.rows.length === 0) {
          await db.query(
            `INSERT INTO sucursales (nombre, direccion, telefono, correo, usuario_id)
             VALUES ($1, $2, $3, $4, $5)`,
            [sub.sucursal_nombre, sub.sucursal_direccion, sub.sucursal_telefono, sub.sucursal_correo, sub.usuario_id]
          );
          console.log('✅ Sucursal creada:', sub.sucursal_nombre);
        }

        console.log('✅ Pago aprobado y procesado');
        return res.json({ ok: true });

      } else if (status === 'DECLINED' || status === 'ERROR') {
        await SubscriptionsModel.actualizarEstado(sub.id, 'failed', null);
        console.log('❌ Pago rechazado o con error');
        return res.json({ ok: true });
      }
    }

    res.json({ ok: true });

  } catch (error) {
    console.error('❌ Error en webhookPago:', error);
    res.status(500).json({ ok: false, msg: 'Error procesando webhook' });
  }
};
