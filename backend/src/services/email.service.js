// backend/src/services/email.service.js
// Soporta SMTP global (.env) y SMTP por salón (configuracion_sistema)
const nodemailer = require('nodemailer');
const db         = require('../config/db');

// ── Crear transporter — usa config del salón si existe, si no el .env ──
async function getTransporter(sucursal_id) {
  let smtpUser = process.env.SMTP_USER;
  let smtpPass = process.env.SMTP_PASS;
  let smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
  let smtpPort = parseInt(process.env.SMTP_PORT || '587');

  // Si tiene sucursal_id, intentar leer config del salón
  if (sucursal_id) {
    try {
      const r = await db.query(
        `SELECT smtp_user, smtp_pass, smtp_host, smtp_port, nombre_salon
         FROM configuracion_sistema WHERE sucursal_id=$1 LIMIT 1`,
        [parseInt(sucursal_id)]
      );
      const cfg = r.rows[0];
      if (cfg?.smtp_user && cfg?.smtp_pass) {
        smtpUser = cfg.smtp_user;
        smtpPass = cfg.smtp_pass;
        smtpHost = cfg.smtp_host || smtpHost;
        smtpPort = cfg.smtp_port || smtpPort;
      }
    } catch(e) {
      console.warn('No se pudo leer SMTP del salón, usando .env');
    }
  }

  return nodemailer.createTransport({
    host:   smtpHost,
    port:   smtpPort,
    secure: false,
    auth:   { user: smtpUser, pass: smtpPass },
  });
}

// ── Helper fecha ──────────────────────────────────────────
function fmtFecha(f) {
  try {
    const d = new Date(f.includes('T') ? f : f+'T00:00:00');
    return isNaN(d) ? f : d.toLocaleDateString('es-SV',{day:'2-digit',month:'long',year:'numeric'});
  } catch { return f||''; }
}

// ══════════════════════════════════════════════════════════
// 1. CONFIRMACIÓN DE CITA
// ══════════════════════════════════════════════════════════
async function enviarCorreoCita({ clienteCorreo, clienteNombre, fecha, hora, servicio, sucursal, sucursal_id }) {
  const transporter = await getTransporter(sucursal_id);
  const html = `
  <!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"></head>
  <body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,sans-serif;">
  <div style="max-width:520px;margin:30px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.08);">
    <div style="background:linear-gradient(135deg,#0f1628,#1a1a2e);padding:28px 32px;text-align:center;">
      <div style="font-size:22px;font-weight:800;color:#fff;">${sucursal||'Glamora Suites'}</div>
      <div style="margin-top:10px;display:inline-block;background:rgba(0,201,167,0.2);border:1px solid rgba(0,201,167,0.5);border-radius:20px;padding:5px 16px;">
        <span style="color:#00c9a7;font-size:12px;font-weight:700;">✓ CITA CONFIRMADA</span>
      </div>
    </div>
    <div style="padding:28px 32px;">
      <p style="font-size:15px;color:#333;margin:0 0 20px;">Hola <strong>${clienteNombre}</strong>, tu cita ha sido confirmada.</p>
      <div style="background:#f8f9fa;border-radius:10px;padding:20px;border-left:4px solid #00c9a7;">
        <p style="margin:0 0 10px;font-size:14px;color:#333;"><b>Servicio:</b> ${servicio}</p>
        <p style="margin:0 0 10px;font-size:14px;color:#333;"><b>Fecha:</b> ${fecha}</p>
        <p style="margin:0 0 10px;font-size:14px;color:#333;"><b>Hora:</b> ${hora}</p>
        <p style="margin:0;font-size:14px;color:#333;"><b>Sucursal:</b> ${sucursal}</p>
      </div>
    </div>
    <div style="background:#f8f9fa;padding:16px 32px;text-align:center;border-top:1px solid #eee;">
      <div style="font-size:11px;color:#999;">${sucursal||'Glamora Suites'} · Notificacion automatica</div>
    </div>
  </div></body></html>`;

  return transporter.sendMail({
    from:    `"${sucursal||'Glamora Suites'}" <${(await transporter.options?.auth?.user||process.env.SMTP_USER)}>`,
    to:      clienteCorreo,
    subject: `✓ Cita confirmada - ${servicio} el ${fecha} a las ${hora}`,
    html,
  });
}

// ══════════════════════════════════════════════════════════
// 2. BOLETA DE PAGO (planilla)
// ══════════════════════════════════════════════════════════
function generarHTMLBoleta({ emp, planilla, salonNombre, salonDireccion }) {
  const fmt  = (n) => '$' + Number(n||0).toFixed(2);
  const filaI = (l,v) => v>0 ? `<tr><td style="padding:6px 12px;color:#444;font-size:13px;">${l}</td><td style="padding:6px 12px;text-align:right;font-weight:600;">${fmt(v)}</td></tr>` : '';
  const filaD = (l,v) => v>0 ? `<tr><td style="padding:6px 12px;color:#444;font-size:13px;">${l}</td><td style="padding:6px 12px;text-align:right;font-weight:600;color:#ef4444;">-${fmt(v)}</td></tr>` : '';
  const periodo = planilla.quincena
    ? `${planilla.quincena} Quincena · ${fmtFecha(planilla.periodo_inicio)} - ${fmtFecha(planilla.periodo_fin)}`
    : `${fmtFecha(planilla.periodo_inicio)} - ${fmtFecha(planilla.periodo_fin)}`;

  return `
  <!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"></head>
  <body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,sans-serif;">
  <div style="max-width:560px;margin:30px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.08);">
    <div style="background:#1a1a2e;padding:28px 32px;">
      <div style="font-size:22px;font-weight:800;color:#fff;">${salonNombre}</div>
      ${salonDireccion?`<div style="font-size:12px;color:#aaa;margin-top:4px;">${salonDireccion}</div>`:''}
      <div style="margin-top:12px;display:inline-block;background:rgba(0,201,167,0.15);border:1px solid rgba(0,201,167,0.4);border-radius:6px;padding:4px 12px;">
        <span style="color:#00c9a7;font-size:12px;font-weight:700;">BOLETA DE PAGO</span>
      </div>
    </div>
    <div style="background:#f8f9fa;padding:12px 32px;border-bottom:1px solid #eee;font-size:12px;color:#444;">
      Periodo: <strong>${periodo}</strong>
    </div>
    <div style="padding:20px 32px;border-bottom:1px solid #eee;">
      <div style="font-size:18px;font-weight:800;color:#1a1a2e;">${emp.empleado_nombre}</div>
      <div style="font-size:13px;color:#666;margin-top:4px;">${emp.cargo||'Empleado'}</div>
      <div style="margin-top:8px;font-size:12px;color:#555;">
        ${emp.num_isss?`ISSS: <strong>${emp.num_isss}</strong>&nbsp;&nbsp;`:''}
        ${emp.num_afp?`AFP: <strong>${emp.num_afp}</strong>`:''}
      </div>
    </div>
    <div style="padding:20px 32px 0;">
      <div style="font-size:11px;font-weight:700;color:#999;text-transform:uppercase;margin-bottom:8px;">INGRESOS</div>
      <table style="width:100%;border-collapse:collapse;">
        ${filaI('Sueldo base',        emp.sueldo_base)}
        ${filaI('Horas extra',        Number(emp.horas_extra||0)*Number(emp.valor_hora_extra||0))}
        ${filaI('Horas nocturnas',    Number(emp.horas_nocturnas||0)*Number(emp.valor_hora_nocturna||0))}
        ${filaI('Asuetos',            Number(emp.asuetos||0)*Number(emp.valor_asueto||0))}
        ${filaI('Comisiones',         emp.comision||0)}
        ${filaI('Viaticos',           emp.otros_ingresos||0)}
        <tr style="border-top:2px solid #eee;">
          <td style="padding:10px 12px;font-weight:800;font-size:14px;color:#333;">Total ingresos</td>
          <td style="padding:10px 12px;text-align:right;font-weight:800;font-size:14px;color:#10b981;">${fmt(emp.total_ingresos)}</td>
        </tr>
      </table>
    </div>
    ${emp.total_deducciones>0?`
    <div style="padding:0 32px;">
      <div style="font-size:11px;font-weight:700;color:#999;text-transform:uppercase;margin:16px 0 8px;">DEDUCCIONES</div>
      <table style="width:100%;border-collapse:collapse;">
        ${filaD('ISSS empleado (3%)',    emp.isss_empleado)}
        ${filaD('AFP empleado (7.25%)', emp.afp_empleado)}
        ${filaD('Retencion ISR',         emp.renta)}
        ${filaD('Desc. por faltas/danos',emp.otros_descuentos||0)}
        <tr style="border-top:1px solid #eee;">
          <td style="padding:8px 12px;font-weight:700;color:#ef4444;">Total deducciones</td>
          <td style="padding:8px 12px;text-align:right;font-weight:700;color:#ef4444;">-${fmt(emp.total_deducciones)}</td>
        </tr>
      </table>
    </div>`:''}
    <div style="margin:20px 32px;background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:18px 24px;display:flex;justify-content:space-between;align-items:center;">
      <span style="font-size:16px;font-weight:800;color:#333;">NETO A PAGAR</span>
      <span style="font-size:28px;font-weight:900;color:#10b981;">${fmt(emp.neto_pagar)}</span>
    </div>
    ${emp.total_patronal>0?`
    <div style="margin:0 32px 20px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:12px 16px;">
      <div style="font-size:11px;color:#92400e;font-weight:700;margin-bottom:4px;">APORTES PATRONALES (informativo)</div>
      <div style="font-size:12px;color:#78350f;">
        ISSS patronal: <strong>${fmt(emp.isss_patronal)}</strong>&nbsp;&nbsp;
        AFP patronal: <strong>${fmt(emp.afp_patronal)}</strong>
      </div>
    </div>`:''}
    <div style="background:#f8f9fa;padding:16px 32px;text-align:center;border-top:1px solid #eee;">
      <div style="font-size:11px;color:#999;">${salonNombre} · ${new Date().toLocaleDateString('es-SV')}</div>
    </div>
  </div></body></html>`;
}

async function enviarBoleta({ emp, planilla, salonNombre, salonDireccion, sucursal_id }) {
  if (!emp.correo) throw new Error(`${emp.empleado_nombre} no tiene correo registrado`);
  const transporter = await getTransporter(sucursal_id);
  const smtpUser = transporter.options?.auth?.user || process.env.SMTP_USER;
  const periodo = planilla.quincena
    ? `${planilla.quincena} Quincena ${fmtFecha(planilla.periodo_inicio)} al ${fmtFecha(planilla.periodo_fin)}`
    : `${fmtFecha(planilla.periodo_inicio)} al ${fmtFecha(planilla.periodo_fin)}`;
  return transporter.sendMail({
    from:    `"${salonNombre}" <${smtpUser}>`,
    to:      emp.correo,
    subject: `Boleta de pago - ${periodo}`,
    html:    generarHTMLBoleta({ emp, planilla, salonNombre, salonDireccion }),
  });
}

async function enviarTodasLasBoletas({ planilla, salonNombre, salonDireccion, sucursal_id }) {
  const resultados = [];
  for (const emp of planilla.empleados) {
    try {
      await enviarBoleta({ emp, planilla, salonNombre, salonDireccion, sucursal_id });
      resultados.push({ id:emp.id, nombre:emp.empleado_nombre, ok:true });
    } catch(e) {
      resultados.push({ id:emp.id, nombre:emp.empleado_nombre, ok:false, error:e.message });
    }
  }
  return resultados;
}

async function enviarCorreo({ to, subject, html, sucursal_id }) {
  const transporter = await getTransporter(sucursal_id);
  const smtpUser = process.env.SMTP_USER;
  return transporter.sendMail({
    from: `"Glamora Suites" <${smtpUser}>`,
    to, subject, html,
  });
}

module.exports = {
  enviarCorreo,
  enviarCorreoCita,
  enviarBoleta,
  enviarTodasLasBoletas,
  generarHTMLBoleta,
};