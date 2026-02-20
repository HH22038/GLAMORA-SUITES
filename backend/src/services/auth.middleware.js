// src/services/auth.middleware.js
const jwt = require("jsonwebtoken");
require("dotenv").config();

// Middleware para validar token
const verificarToken = (req, res, next) => {
  const headerToken = req.headers["authorization"];

  if (!headerToken) {
    return res.status(401).json({ ok: false, msg: "No se proporcionó token" });
  }

  // El token debe venir como:  "Bearer TOKEN"
  const token = headerToken.split(" ")[1];

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "SECRETO_ULTRA_SEGURO"
    );

    // Guardamos los datos del usuario que vienen en el token
    req.usuario = decoded;

    next(); // permite que pase a la siguiente función (ruta)
  } catch (error) {
    return res.status(401).json({ ok: false, msg: "Token inválido o expirado" });
  }
};

module.exports = verificarToken;
