// ✅ src/routes/cierres.routes.js
const express = require("express");
const router = express.Router();

// ✅ IMPORTACIÓN CORRECTA
const verificarToken = require("../services/auth.middleware");

// ✅ IMPORTACIÓN CORRECTA DEL CONTROLADOR
const cierresController = require("../controllers/cierres.controller");

// ✅ RUTAS
router.post("/", verificarToken, cierresController.crearCierre);
router.get("/", verificarToken, cierresController.listar);

module.exports = router;
