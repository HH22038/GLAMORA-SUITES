// src/routes/categoriasServicios.routes.js
const router = require("express").Router();
const verificarToken = require("../services/auth.middleware");
const {
  obtenerCategorias,
  crearCategoria,
  actualizarCategoria,
  eliminarCategoria,
} = require("../controllers/categoriasServicios.controller");

// Obtener categorías (solo superadmin / admin)
router.get("/", verificarToken, obtenerCategorias);

// Crear categoría
router.post("/", verificarToken, crearCategoria);

// Actualizar categoría
router.put("/:id", verificarToken, actualizarCategoria);

// Eliminar categoría
router.delete("/:id", verificarToken, eliminarCategoria);

module.exports = router;
