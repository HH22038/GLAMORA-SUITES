const express = require("express");
const router = express.Router();
const { crear, listar, actualizarCantidad } = require("../controllers/insumos.controller");

router.post("/", crear);
router.get("/", listar);
router.put("/:id", actualizarCantidad);

module.exports = router;
