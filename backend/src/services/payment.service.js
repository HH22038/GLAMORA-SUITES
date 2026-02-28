// src/services/payment.service.js
const axios = require('axios');

const WOMPI_AUTH_URL = 'https://id.wompi.sv/connect/token';
const WOMPI_API_URL  = 'https://api.wompi.sv';
const WOMPI_APP_ID   = process.env.WOMPI_APP_ID;
const WOMPI_API_SECRET = process.env.WOMPI_API_SECRET;

// URL de ngrok (apunta al backend para webhook, y al frontend para retorno)
const NGROK_URL    = process.env.NGROK_URL    || 'https://isleless-deidra-nonpropitiative.ngrok-free.dev';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3001';

/**
 * Obtener token OAuth2 de Wompi
 */
const getWompiAuthToken = async () => {
  try {
    const params = new URLSearchParams();
    params.append('grant_type',    'client_credentials');
    params.append('client_id',     WOMPI_APP_ID);
    params.append('client_secret', WOMPI_API_SECRET);
    params.append('audience',      'wompi.sv');

    const response = await axios.post(WOMPI_AUTH_URL, params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });

    return response.data.access_token;
  } catch (error) {
    console.error('❌ Error obteniendo token de Wompi:', error.response?.data || error.message);
    throw error;
  }
};

/**
 * Crear enlace de pago en Wompi
 */
const createWompiCheckout = async ({ subscriptionId, amount, customerEmail, customerName }) => {
  try {
    console.log('🔵 Creando checkout en Wompi...');
    console.log('App ID:', WOMPI_APP_ID);
    console.log('Amount:', amount);
    console.log('Reference:', subscriptionId);

    // Paso 1: token OAuth
    const authToken = await getWompiAuthToken();
    console.log('✅ Token de autenticación obtenido');

    // Paso 2: crear enlace
    const data = {
      idAplicativo: WOMPI_APP_ID,
      identificadorEnlaceComercio: subscriptionId.toString(),
      monto: amount,
      nombreProducto: 'Suscripción Glamora Suites',
      configuracion: {
        // ✅ Wompi redirige al backend → backend redirige al frontend /redirect
        urlRetorno: `${NGROK_URL}/api/subscriptions/redirect-success`,
        // ✅ Webhook al backend vía ngrok
        urlWebhook: `${NGROK_URL}/api/subscriptions/webhook`,
        emailsNotificacion: customerEmail || 'cliente@glamora.com'
      }
    };

    console.log('📤 Datos enviados a Wompi:', JSON.stringify(data, null, 2));

    const response = await axios.post(
      `${WOMPI_API_URL}/EnlacePago`,
      data,
      {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('✅ Respuesta de Wompi:', response.data);

    return {
      checkout_url: response.data.urlEnlace || response.data.urlEnlaceCorto,
      session_id:   response.data.identificadorEnlaceComercio || `wompi_${subscriptionId}_${Date.now()}`
    };

  } catch (error) {
    console.error('❌ Error creando checkout en Wompi:');
    console.error('Status:', error.response?.status);
    console.error('Data:',   error.response?.data);
    console.error('Message:', error.message);

    // Fallback con enlace directo
    console.log('⚠️ Usando enlace directo de Wompi como fallback');
    return {
      checkout_url: `https://s.wompi.sv/8599869_c?amount=${amount}&reference=${subscriptionId}`,
      session_id:   `wompi_direct_${subscriptionId}_${Date.now()}`
    };
  }
};

module.exports = { createWompiCheckout };