// ✅ src/services/cierre.service.js
const PDFDocument = require("pdfkit");
const nodemailer = require("nodemailer");

function generarPDFCierre(cierre) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: "A4" });

      let buffers = [];
      doc.on("data", buffers.push.bind(buffers));
      doc.on("end", () => resolve(Buffer.concat(buffers)));

      doc.fontSize(20).text("CIERRE DEL DÍA", { align: "center" });
      doc.moveDown();

      doc.fontSize(12).text(`Fecha: ${cierre.fecha ?? new Date().toLocaleString()}`);
      doc.text(`Responsable: ${cierre.nombre_responsable}`);
      doc.moveDown();

      doc.text("🟢 Detalle de montos:");
      doc.text(`Efectivo: $${cierre.efectivo}`);
      doc.text(`Tarjeta: $${cierre.tarjeta}`);
      doc.text(`Transferencia: $${cierre.transferencia}`);
      doc.text(`Bitcoin: $${cierre.bitcoin}`);
      doc.text(`Canjes: $${cierre.canje}`);
      doc.text(`Otros: $${cierre.otros}`);
      doc.moveDown();

      doc.fontSize(16).text(`TOTAL: $${cierre.total}`, { align: "right" });
      doc.moveDown();

      if (cierre.comentario) {
        doc.fontSize(12).text("Comentarios:");
        doc.text(cierre.comentario);
      }

      doc.end();

    } catch (err) {
      reject(err);
    }
  });
}

async function enviarCorreoCierre(cierre, pdfBase64) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log("⚠️ No hay configuración SMTP, no se enviará correo");
    return;
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: `Glamora Suites <${process.env.SMTP_USER}>`,
    to: process.env.CIERRE_CORREO_DESTINO || process.env.SMTP_USER,
    subject: `CIERRE DEL DÍA - ${cierre.fecha}`,
    text: "Se adjunta el cierre del día.",
    attachments: [
      {
        filename: `cierre_${cierre.id}.pdf`,
        content: pdfBase64,
        encoding: "base64",
      },
    ],
  });
}

module.exports = { generarPDFCierre, enviarCorreoCierre };
