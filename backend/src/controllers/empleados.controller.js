// backend/src/controllers/empleados.controller.js
const EmpleadosModel = require('../models/empleados.model');

const getSalonId = (req) => parseInt(req.usuario?.sucursal_id) || parseInt(req.usuario?.salon_id);

// ── Stats ──────────────────────────────────────────────
const obtenerStats = async (req, res) => {
  try {
    const stats = await EmpleadosModel.obtenerStats(getSalonId(req));
    res.json({ ok: true, stats });
  } catch(e) { console.error(e); res.status(500).json({ ok:false, msg:'Error' }); }
};

// ── Categorías ─────────────────────────────────────────
const obtenerCategorias = async (req, res) => {
  try {
    const categorias = await EmpleadosModel.obtenerCategorias();
    res.json({ ok: true, categorias });
  } catch(e) { console.error(e); res.status(500).json({ ok:false, msg:'Error' }); }
};

const crearCategoria = async (req, res) => {
  try {
    const { nombre } = req.body;
    if (!nombre) return res.status(400).json({ ok:false, msg:'Nombre requerido' });
    const cat = await EmpleadosModel.crearCategoria(nombre);
    res.status(201).json({ ok:true, categoria: cat });
  } catch(e) { console.error(e); res.status(500).json({ ok:false, msg:'Error' }); }
};

const eliminarCategoria = async (req, res) => {
  try {
    await EmpleadosModel.eliminarCategoria(req.params.id);
    res.json({ ok:true, msg:'Categoría eliminada' });
  } catch(e) { console.error(e); res.status(500).json({ ok:false, msg:'Error' }); }
};

// ── CRUD empleados ─────────────────────────────────────
const obtenerEmpleados = async (req, res) => {
  try {
    const { buscar, cargo, estado } = req.query;
    const [empleados, stats] = await Promise.all([
      EmpleadosModel.obtenerEmpleados(getSalonId(req), {
        buscar, cargo,
        estado: estado !== undefined ? estado === 'true' : undefined,
      }),
      EmpleadosModel.obtenerStats(getSalonId(req)),
    ]);
    res.json({ ok:true, empleados, stats });
  } catch(e) { console.error(e); res.status(500).json({ ok:false, msg:'Error en el servidor' }); }
};

const obtenerEmpleado = async (req, res) => {
  try {
    const emp = await EmpleadosModel.obtenerEmpleadoPorId(req.params.id, getSalonId(req));
    if (!emp) return res.status(404).json({ ok:false, msg:'Empleado no encontrado' });
    const descuentos = EmpleadosModel.calcularDescuentos(emp);
    res.json({ ok:true, empleado: emp, descuentos });
  } catch(e) { console.error(e); res.status(500).json({ ok:false, msg:'Error en el servidor' }); }
};

const crearEmpleado = async (req, res) => {
  try {
    const { nombre, cargo } = req.body;
    if (!nombre) return res.status(400).json({ ok:false, msg:'El nombre es requerido' });
    if (!cargo)  return res.status(400).json({ ok:false, msg:'El cargo es requerido' });
    const emp = await EmpleadosModel.crearEmpleado({
      ...req.body, salon_id: getSalonId(req),
    });
    res.status(201).json({ ok:true, empleado: emp });
  } catch(e) { console.error(e); res.status(500).json({ ok:false, msg:'Error creando empleado' }); }
};

const actualizarEmpleado = async (req, res) => {
  try {
    const emp = await EmpleadosModel.actualizarEmpleado(
      req.params.id, getSalonId(req), req.body
    );
    if (!emp) return res.status(404).json({ ok:false, msg:'No encontrado' });
    res.json({ ok:true, empleado: emp });
  } catch(e) { console.error(e); res.status(500).json({ ok:false, msg:'Error actualizando' }); }
};

const toggleEstado = async (req, res) => {
  try {
    const emp = await EmpleadosModel.toggleEstado(req.params.id, getSalonId(req));
    res.json({ ok:true, empleado: emp });
  } catch(e) { console.error(e); res.status(500).json({ ok:false, msg:'Error' }); }
};

const eliminarEmpleado = async (req, res) => {
  try {
    await EmpleadosModel.desactivarEmpleado(req.params.id, getSalonId(req));
    res.json({ ok:true, msg:'Empleado desactivado' });
  } catch(e) { console.error(e); res.status(500).json({ ok:false, msg:'Error desactivando' }); }
};

module.exports = {
  obtenerStats, obtenerCategorias, crearCategoria, eliminarCategoria,
  obtenerEmpleados, obtenerEmpleado, crearEmpleado, actualizarEmpleado,
  toggleEstado, eliminarEmpleado,
};