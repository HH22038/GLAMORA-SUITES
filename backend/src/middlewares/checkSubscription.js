const db = require('../config/db');

const checkSubscription = async (req, res, next) => {
  try {
    const userId = req.usuario?.id;

    if (!userId) {
      return res.status(401).json({
        ok: false,
        msg: 'Usuario no autenticado'
      });
    }

    const result = await db.query(
      `SELECT status, next_billing_date
       FROM suscripciones
       WHERE usuario_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(403).json({
        ok: false,
        blocked: true,
        reason: 'no_subscription'
      });
    }

    const sub = result.rows[0];

    if (sub.status !== 'paid') {
      return res.status(403).json({
        ok: false,
        blocked: true,
        reason: 'inactive'
      });
    }

    if (!sub.next_billing_date) {
      return next();
    }

    const now = new Date();
    const billingDate = new Date(sub.next_billing_date);

    // 🔥 Día de gracia
    const graceDate = new Date(billingDate);
    graceDate.setDate(graceDate.getDate() + 1);

    // Dentro de los 30 días
    if (now <= billingDate) {
      return next();
    }

    // Dentro del día de gracia
    if (now > billingDate && now <= graceDate) {
      req.subscriptionWarning = true;
      return next();
    }

    // ❌ Expirada completamente
    await db.query(
      `UPDATE suscripciones
       SET status = 'expired'
       WHERE usuario_id = $1
       AND status = 'paid'`,
      [userId]
    );

    return res.status(403).json({
      ok: false,
      blocked: true,
      reason: 'expired'
    });

  } catch (error) {
    console.error('Error checkSubscription:', error);
    return res.status(500).json({
      ok: false,
      msg: 'Error verificando suscripción'
    });
  }
};

module.exports = checkSubscription;
