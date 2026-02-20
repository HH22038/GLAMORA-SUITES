// src/controllers/categoriasServicios.controller.js
const db = require('../config/db');

exports.obtenerCategorias = async (req, res) => {
    try {
        const result = await db.query("SELECT * FROM categorias_servicios ORDER BY nombre ASC");
        res.json({ ok: true, categorias: result.rows });
    } catch (error) {
        res.status(500).json({ ok: false, msg: "Error obteniendo categorías" });
    }
};

exports.crearCategoria = async (req, res) => {
    const { nombre, icono } = req.body;

    try {
        const result = await db.query(
            "INSERT INTO categorias_servicios (nombre, icono) VALUES ($1, $2) RETURNING *",
            [nombre, icono || null]
        );

        res.json({ ok: true, categoria: result.rows[0] });
    } catch (error) {
        res.status(500).json({ ok: false, msg: "Error creando categoría" });
    }
};

exports.actualizarCategoria = async (req, res) => {
    const { id } = req.params;
    const { nombre, icono } = req.body;

    try {
        const result = await db.query(
            "UPDATE categorias_servicios SET nombre = $1, icono = $2 WHERE id = $3 RETURNING *",
            [nombre, icono || null, id]
        );

        res.json({ ok: true, categoria: result.rows[0] });
    } catch (error) {
        res.status(500).json({ ok: false, msg: "Error actualizando categoría" });
    }
};

exports.eliminarCategoria = async (req, res) => {
    const { id } = req.params;

    try {
        await db.query("DELETE FROM categorias_servicios WHERE id = $1", [id]);
        res.json({ ok: true, msg: "Categoría eliminada" });
    } catch (error) {
        res.status(500).json({ ok: false, msg: "Error eliminando categoría" });
    }
};
