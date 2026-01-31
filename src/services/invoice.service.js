const PDFDocument = require("pdfkit");
const nodemailer = require("nodemailer");

function generarPDFVenta(ventaCompleta, cliente = {}) {
  return new Promise((resolve, reject) => {
    try {
      const venta = ventaCompleta.venta;
      const items = ventaCompleta.detalle || ventaCompleta.items || []; // ✅ aseguro que items exista

      const doc = new PDFDocument({ size: "A4" });

      let buffers = [];
      doc.on("data", buffers.push.bind(buffers));
      doc.on("end", () => resolve(Buffer.concat(buffers)));

      doc.fontSize(18).text("FACTURA / RECIBO", { align: "center" });
      doc.moveDown();

      doc.fontSize(12).text(`Factura Nº: ${venta.numero_factura}`);
      doc.text(`Fecha: ${new Date(venta.fecha).toLocaleString()}`);
      doc.text(`Método de pago: ${venta.metodo_pago}`);
      doc.text(`Tipo de factura: ${venta.tipo_factura}`);
      doc.moveDown();

      if (cliente && cliente.nombre) {
        doc.text(`Cliente: ${cliente.nombre}`);
        if (cliente.correo) doc.text(`Correo: ${cliente.correo}`);
      } else {
        doc.text("Cliente: Consumidor Final");
      }

      doc.moveDown().text("Detalle de venta:", { underline: true });

      // ✅ Se asegura que siempre recorra items
      items.forEach((item) => {
        doc.text(
          `${item.tipo_item.toUpperCase()} (${item.item_id}) x${item.cantidad} — $${item.precio}`
        );
      });

      doc.moveDown();
      doc.fontSize(14).text(`TOTAL: $${venta.total}`, { align: "right" });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

async function enviarFacturaPorCorreo({ clienteCorreo, clienteNombre, venta }) {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,     // ✅ ahora usa SMTP_HOST
    port: process.env.SMTP_PORT,     // ✅ ahora usa SMTP_PORT
    secure: false,
    auth: {
      user: process.env.SMTP_USER,   // ✅ ahora usa SMTP_USER
      pass: process.env.SMTP_PASS,   // ✅ ahora usa SMTP_PASS
    },
  });

  await transporter.sendMail({
    from: `"Glamora Suites" <${process.env.SMTP_USER}>`,
    to: clienteCorreo,
    subject: `Factura ${venta.numero_factura}`,
    text: `Hola ${clienteNombre}, adjuntamos tu factura.`,
  });
}

module.exports = { generarPDFVenta, enviarFacturaPorCorreo };
