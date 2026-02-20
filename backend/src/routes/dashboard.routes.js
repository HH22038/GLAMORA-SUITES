// ✅ src/routes/dashboard.routes.js

const express = require("express");
const router = express.Router();
const { resumenDashboard, ventasHistoricas } = require("../controllers/dashboard.controller");
const auth = require("../services/auth.middleware");

router.get("/resumen", auth, resumenDashboard);
router.get("/historico", auth, ventasHistoricas);

module.exports = router;
