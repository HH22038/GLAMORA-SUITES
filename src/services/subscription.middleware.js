// src/services/subscription.middleware.js
const db = require('../config/db');

/**
 * Middleware para verificar que el usuario tiene una suscripción activa y pagada
 */
const verificarSuscripcionActiva = async (req, res, next) => {
  try {
    const usuario_id = req.usuario?.id;

    if (!usuario_id) {
      return res.status(401).json({ 
        ok: false, 
        msg: 'No autenticado',
        requiresSubscription: true 
      });
    }

    // Buscar suscripciones activas del usuario
    const query = `
      SELECT s.*, su.nombre as sucursal_nombre_activa, su.id as sucursal_id
      FROM suscripciones s
      LEFT JOIN sucursales su ON su.usuario_id = s.usuario_id AND su.nombre = s.sucursal_nombre
      WHERE s.usuario_id = $1 
        AND s.status = 'paid'
      ORDER BY s.paid_at DESC
    `;
    
    const result = await db.query(query, [usuario_id]);

    if (result.rows.length === 0) {
      return res.status(403).json({ 
        ok: false, 
        msg: 'No tienes una suscripción activa. Por favor contrata el servicio.',
        requiresSubscription: true 
      });
    }

    // Adjuntar info de suscripción al request
    req.suscripcion = result.rows[0];
    req.sucursales = result.rows; // Todas sus sucursales pagadas

    next();
  } catch (error) {
    console.error('Error verificando suscripción:', error);
    res.status(500).json({ 
      ok: false, 
      msg: 'Error verificando suscripción' 
    });
  }
};

/**
 * Middleware opcional - solo verifica pero no bloquea
 */
const verificarSuscripcionOpcional = async (req, res, next) => {
  try {
    const usuario_id = req.usuario?.id;

    if (usuario_id) {
      const query = `
        SELECT s.*, su.nombre as sucursal_nombre_activa, su.id as sucursal_id
        FROM suscripciones s
        LEFT JOIN sucursales su ON su.usuario_id = s.usuario_id AND su.nombre = s.sucursal_nombre
        WHERE s.usuario_id = $1 
          AND s.status = 'paid'
        ORDER BY s.paid_at DESC
      `;
      
      const result = await db.query(query, [usuario_id]);
      
      req.suscripcion = result.rows[0] || null;
      req.sucursales = result.rows || [];
      req.tieneSuscripcion = result.rows.length > 0;
    }

    next();
  } catch (error) {
    console.error('Error verificando suscripción:', error);
    next(); // Continúa aunque falle
  }
};

module.exports = {
  verificarSuscripcionActiva,
  verificarSuscripcionOpcional
};