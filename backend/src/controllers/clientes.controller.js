// backend/src/controllers/clientes.controller.js
const ClientesModel = require('../models/clientes.model');

// ── CRUD clientes ──────────────────────────────────────
const crearCliente = async (req, res) => {
  try {
    const { nombre, dui, telefono, correo, fecha_nacimiento, notas } = req.body;
    if (!nombre) return res.status(400).json({ ok:false, msg:'El nombre es requerido' });
    const cliente = await ClientesModel.crearCliente({
      nombre, dui, telefono, correo, fecha_nacimiento, notas,
      sucursal_id: req.usuario.sucursal_id,
    });
    res.status(201).json({ ok:true, cliente });
  } catch(e) {
    console.error('Error crear cliente:', e);
    res.status(500).json({ ok:false, msg:'Error en el servidor' });
  }
};

const obtenerClientes = async (req, res) => {
  try {
    const { buscar, tipo_cliente, estado } = req.query;
    const [clientes, stats] = await Promise.all([
      ClientesModel.obtenerClientesPorSucursal(req.usuario.sucursal_id, {
        buscar,
        tipo_cliente,
        estado: estado !== undefined ? estado === 'true' : undefined,
      }),
      ClientesModel.obtenerStats(req.usuario.sucursal_id),
    ]);
    res.json({ ok:true, clientes, stats });
  } catch(e) {
    console.error('Error obtener clientes:', e);
    res.status(500).json({ ok:false, msg:'Error en el servidor' });
  }
};

const obtenerCliente = async (req, res) => {
  try {
    const cliente = await ClientesModel.obtenerClientePorId(
      req.params.id, req.usuario.sucursal_id
    );
    if (!cliente) return res.status(404).json({ ok:false, msg:'Cliente no encontrado' });
    res.json({ ok:true, cliente });
  } catch(e) {
    console.error('Error obtener cliente:', e);
    res.status(500).json({ ok:false, msg:'Error en el servidor' });
  }
};

const actualizarCliente = async (req, res) => {
  try {
    const c = await ClientesModel.actualizarCliente(
      req.params.id, req.usuario.sucursal_id, req.body
    );
    if (!c) return res.status(404).json({ ok:false, msg:'Cliente no encontrado' });
    res.json({ ok:true, cliente:c });
  } catch(e) {
    console.error('Error actualizar cliente:', e);
    res.status(500).json({ ok:false, msg:'Error actualizando' });
  }
};

const toggleEstado = async (req, res) => {
  try {
    const c = await ClientesModel.toggleEstado(req.params.id, req.usuario.sucursal_id);
    res.json({ ok:true, cliente:c });
  } catch(e) {
    console.error('Error toggle:', e);
    res.status(500).json({ ok:false, msg:'Error' });
  }
};

const eliminarCliente = async (req, res) => {
  try {
    const rol = req.usuario?.rol;
    if (!['admin','superadmin'].includes(rol))
      return res.status(403).json({ ok:false, msg:'Sin permisos' });
    await ClientesModel.eliminarCliente(req.params.id, req.usuario.sucursal_id);
    res.json({ ok:true, msg:'Cliente eliminado' });
  } catch(e) {
    console.error('Error eliminar cliente:', e);
    res.status(500).json({ ok:false, msg:'Error eliminando' });
  }
};

// ── Fidelización ───────────────────────────────────────
const activarMembresia = async (req, res) => {
  try {
    const { meses } = req.body;
    const c = await ClientesModel.activarMembresia(
      req.params.id, req.usuario.sucursal_id, { meses: meses || 1 }
    );
    res.json({ ok:true, cliente:c });
  } catch(e) {
    console.error('Error activar membresía:', e);
    res.status(500).json({ ok:false, msg:'Error activando membresía' });
  }
};

const desactivarMembresia = async (req, res) => {
  try {
    const c = await ClientesModel.desactivarMembresia(
      req.params.id, req.usuario.sucursal_id
    );
    res.json({ ok:true, cliente:c });
  } catch(e) {
    console.error('Error desactivar membresía:', e);
    res.status(500).json({ ok:false, msg:'Error desactivando membresía' });
  }
};

const asignarAlianza = async (req, res) => {
  try {
    const { alianza_id, descuento_porcentaje } = req.body;
    if (!alianza_id) return res.status(400).json({ ok:false, msg:'alianza_id requerido' });
    const c = await ClientesModel.asignarAlianza(
      req.params.id, req.usuario.sucursal_id,
      alianza_id, descuento_porcentaje || 0
    );
    res.json({ ok:true, cliente:c });
  } catch(e) {
    console.error('Error asignar alianza:', e);
    res.status(500).json({ ok:false, msg:'Error asignando alianza' });
  }
};

// ── Alianzas ───────────────────────────────────────────
const obtenerAlianzas = async (req, res) => {
  try {
    const alianzas = await ClientesModel.obtenerAlianzas(req.usuario.sucursal_id);
    res.json({ ok:true, alianzas });
  } catch(e) {
    console.error('Error obtener alianzas:', e);
    res.status(500).json({ ok:false, msg:'Error' });
  }
};

const crearAlianza = async (req, res) => {
  try {
    const { nombre, contacto, telefono, correo, descuento_porcentaje } = req.body;
    if (!nombre) return res.status(400).json({ ok:false, msg:'Nombre requerido' });
    const alianza = await ClientesModel.crearAlianza({
      nombre, contacto, telefono, correo,
      descuento_porcentaje,
      sucursal_id: req.usuario.sucursal_id,
    });
    res.status(201).json({ ok:true, alianza });
  } catch(e) {
    console.error('Error crear alianza:', e);
    res.status(500).json({ ok:false, msg:'Error' });
  }
};

const actualizarAlianza = async (req, res) => {
  try {
    const alianza = await ClientesModel.actualizarAlianza(req.params.id, req.body);
    res.json({ ok:true, alianza });
  } catch(e) {
    console.error('Error actualizar alianza:', e);
    res.status(500).json({ ok:false, msg:'Error' });
  }
};

const eliminarAlianza = async (req, res) => {
  try {
    await ClientesModel.eliminarAlianza(req.params.id);
    res.json({ ok:true, msg:'Alianza eliminada' });
  } catch(e) {
    console.error('Error eliminar alianza:', e);
    res.status(500).json({ ok:false, msg:'Error' });
  }
};

module.exports = {
  crearCliente, obtenerClientes, obtenerCliente,
  actualizarCliente, toggleEstado, eliminarCliente,
  activarMembresia, desactivarMembresia, asignarAlianza,
  obtenerAlianzas, crearAlianza, actualizarAlianza, eliminarAlianza,
};