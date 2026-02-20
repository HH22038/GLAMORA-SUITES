const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: false, 
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function enviarCorreoCita({ clienteCorreo, clienteNombre, fecha, hora, servicio, sucursal }) {
  const html = `
  <h2>Confirmación de Cita</h2>
  <p>Hola <b>${clienteNombre}</b>, tu cita ha sido registrada exitosamente.</p>
  <p><b>Servicio:</b> ${servicio}</p>
  <p><b>Fecha:</b> ${fecha}</p>
  <p><b>Hora:</b> ${hora}</p>
  <p><b>Sucursal:</b> ${sucursal}</p>
  `;

  return transporter.sendMail({
    from: `"Glamora Suite" <${process.env.SMTP_USER}>`,
    to: clienteCorreo,
    subject: "Confirmación de cita ✔",
    html,
  });
}

module.exports = { enviarCorreoCita };
