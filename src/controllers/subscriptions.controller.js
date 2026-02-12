// src/controllers/subscriptions.controller.js
const SubscriptionsModel = require('../models/subscriptions.model');
const { createWompiCheckout } = require('../services/payment.service');
const db = require('../config/db');

exports.crearSuscripcion = async (req, res) => {
  try {
    const usuario_id = req.usuario?.id || req.body.usuario_id;
    
    if (!usuario_id) {
      return res.status(400).json({ ok: false, msg: "usuario_id requerido" });
    }

    const {
      sucursal_nombre,
      sucursal_telefono,
      sucursal_direccion,
      sucursal_correo,
      plan = 'basico'
    } = req.body;

    if (!sucursal_nombre) {
      return res.status(400).json({ ok: false, msg: "sucursal_nombre requerido" });
    }

    // Obtener el correo del usuario logueado (más confiable)
    const userQuery = await db.query('SELECT nombre, usuario as email FROM usuarios WHERE id = $1', [usuario_id]);
    const user = userQuery.rows[0];

    const price = 40.00;

    // Crear registro pending
    const sub = await SubscriptionsModel.crear({
      usuario_id,
      sucursal_nombre,
      sucursal_telefono,
      sucursal_direccion,
      sucursal_correo: sucursal_correo || user.email, // Usar correo del usuario si no se provee uno
      plan,
      price,
      provider: 'wompi'
    });

    // Crear sesión de checkout con Wompi (usando datos del usuario logueado)
    const checkout = await createWompiCheckout({
      subscriptionId: sub.id,
      amount: price,
      customerEmail: user.email, // ✅ Siempre usar el correo del usuario logueado
      customerName: user.nombre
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
    console.log('📩 Webhook recibido de Wompi - Body completo:', JSON.stringify(req.body, null, 2));

    const body = req.body;

    // Formato de Wompi El Salvador
    let reference, status, monto, clienteNombre, clienteEmail;

    // Extraer datos del formato de Wompi
    if (body.EnlacePago?.IdentificadorEnlaceComercio) {
      reference = body.EnlacePago.IdentificadorEnlaceComercio;
      status = body.ResultadoTransaccion;
      monto = parseFloat(body.Monto);
      clienteNombre = body.Cliente?.Nombre;
      clienteEmail = body.Cliente?.EMail;
    } else if (body.event && body.data) {
      // Formato alternativo
      reference = body.data.transaction?.reference || body.data.reference;
      status = body.data.transaction?.status || body.data.status;
    } else if (body.identificadorEnlaceComercio || body.reference) {
      // Formato directo
      reference = body.identificadorEnlaceComercio || body.reference;
      status = body.estado || body.status;
    } else {
      console.log('⚠️ Formato de webhook desconocido');
      return res.json({ ok: true, msg: 'Formato no reconocido pero aceptado' });
    }

    console.log('🔍 Reference:', reference);
    console.log('🔍 Status:', status);
    console.log('🔍 Monto:', monto);

    if (!reference) {
      console.log('⚠️ No se encontró reference en el webhook');
      return res.json({ ok: true });
    }

    // Intentar buscar por ID directamente
    let sub = null;
    
    if (!isNaN(reference)) {
      sub = await SubscriptionsModel.obtenerPorId(parseInt(reference));
    }
    
    // Si no se encuentra por ID, buscar la última pending con ese monto
    if (!sub && monto) {
      const querySub = `
        SELECT * FROM suscripciones 
        WHERE status = 'pending' 
          AND price = $1
        ORDER BY created_at DESC 
        LIMIT 1
      `;
      const resultSub = await db.query(querySub, [monto]);
      sub = resultSub.rows[0];
    }

    if (!sub) {
      console.log('⚠️ Suscripción no encontrada:', reference);
      return res.status(404).json({ ok: false, msg: 'Suscripción no encontrada' });
    }

    console.log('📋 Suscripción encontrada:', sub.id, '-', sub.sucursal_nombre);

    // Estados posibles en Wompi
    const estadosAprobados = ['ExitosaAprobada', 'APPROVED', 'APROBADA', 'COMPLETADA', 'EXITOSA'];
    const estadosRechazados = ['Rechazada', 'DECLINED', 'RECHAZADA', 'ERROR', 'FALLIDA'];

    if (estadosAprobados.includes(status)) {
      // Actualizar suscripción a paid
      await SubscriptionsModel.actualizarEstado(sub.id, 'paid', new Date());

      // Verificar si la sucursal ya existe
      const checkSucursal = await db.query(
        `SELECT * FROM sucursales WHERE nombre = $1 AND propietario_id = $2`,
        [sub.sucursal_nombre, sub.usuario_id]
      );

      if (checkSucursal.rows.length === 0) {
        await db.query(
          `INSERT INTO sucursales (nombre, direccion, telefono, correo, propietario_id)
           VALUES ($1, $2, $3, $4, $5)`,
          [sub.sucursal_nombre, sub.sucursal_direccion, sub.sucursal_telefono, sub.sucursal_correo, sub.usuario_id]
        );
        console.log('✅ Sucursal creada automáticamente:', sub.sucursal_nombre);
      } else {
        console.log('ℹ️ Sucursal ya existía:', sub.sucursal_nombre);
      }

      console.log('✅ Pago aprobado y procesado - ID:', sub.id);
      return res.json({ ok: true, msg: 'Pago procesado correctamente' });

    } else if (estadosRechazados.includes(status)) {
      await SubscriptionsModel.actualizarEstado(sub.id, 'failed', null);
      console.log('❌ Pago rechazado o con error');
      return res.json({ ok: true, msg: 'Pago rechazado' });
    }

    console.log('ℹ️ Estado no reconocido:', status);
    res.json({ ok: true });

  } catch (error) {
    console.error('❌ Error en webhookPago:', error);
    res.status(500).json({ ok: false, msg: 'Error procesando webhook' });
  }
};

// Obtener estado de suscripción del usuario
exports.obtenerEstadoSuscripcion = async (req, res) => {
  try {
    const usuario_id = req.usuario?.id;

    if (!usuario_id) {
      return res.status(401).json({ ok: false, msg: 'No autenticado' });
    }

    const query = `
      SELECT s.*, su.id as sucursal_id
      FROM suscripciones s
      LEFT JOIN sucursales su ON su.propietario_id = s.usuario_id AND su.nombre = s.sucursal_nombre
      WHERE s.usuario_id = $1 
        AND s.status = 'paid'
      ORDER BY s.paid_at DESC
    `;
    
    const result = await db.query(query, [usuario_id]);

    res.json({
      ok: true,
      tieneSuscripcion: result.rows.length > 0,
      suscripciones: result.rows,
      totalSucursales: result.rows.length
    });

  } catch (error) {
    console.error('Error obtenerEstadoSuscripcion:', error);
    res.status(500).json({ ok: false, msg: 'Error del servidor' });
  }
};

// Listar todas las suscripciones del usuario
exports.listarSuscripciones = async (req, res) => {
  try {
    const usuario_id = req.usuario?.id;

    if (!usuario_id) {
      return res.status(401).json({ ok: false, msg: 'No autenticado' });
    }

    const query = `
      SELECT s.*, su.id as sucursal_id
      FROM suscripciones s
      LEFT JOIN sucursales su ON su.propietario_id = s.usuario_id AND su.nombre = s.sucursal_nombre
      WHERE s.usuario_id = $1
      ORDER BY s.created_at DESC
    `;
    
    const result = await db.query(query, [usuario_id]);

    res.json({
      ok: true,
      suscripciones: result.rows
    });

  } catch (error) {
    console.error('Error listarSuscripciones:', error);
    res.status(500).json({ ok: false, msg: 'Error del servidor' });
  }
};