// src/services/payment.service.js
// Servicio para manejar la integración con Wompi

const createWompiCheckout = async ({ subscriptionId, amount, customerEmail, customerName }) => {
  // Por ahora retornamos datos mock
  // Luego integraremos el SDK real de Wompi
  return {
    checkout_url: `https://checkout.wompi.co/l/demo?amount=${amount * 100}&reference=${subscriptionId}`,
    session_id: `wompi_${subscriptionId}_${Date.now()}`
  };
};

module.exports = {
  createWompiCheckout
};