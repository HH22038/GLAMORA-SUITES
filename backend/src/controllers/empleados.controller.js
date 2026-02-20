const EmpleadosModel = require('../models/empleados.model');

const obtenerEmpleados = async (req, res) => {
  try {
    const empleados = await EmpleadosModel.obtenerEmpleados();
    res.json({ ok: true, empleados });
  } catch (error) {
    console.error('Error obtener empleados:', error);
    res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

const obtenerEmpleado = async (req, res) => {
  try {
    const empleado = await EmpleadosModel.obtenerEmpleadoPorId(req.params.id);
    if (!empleado) return res.status(404).json({ ok: false, msg: 'Empleado no encontrado' });
    res.json({ ok: true, empleado });
  } catch (error) {
    console.error('Error obtener empleado:', error);
    res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

const crearEmpleado = async (req, res) => {
  try {
    const nuevo = await EmpleadosModel.crearEmpleado(req.body);
    res.status(201).json({ ok: true, empleado: nuevo });
  } catch (error) {
    console.error('Error crear empleado:', error);
    res.status(500).json({ ok: false, msg: 'Error creando empleado', error: error.message });
  }
};

const actualizarEmpleado = async (req, res) => {
  try {
    const actualizado = await EmpleadosModel.actualizarEmpleado(req.params.id, req.body);
    res.json({ ok: true, empleado: actualizado });
  } catch (error) {
    console.error('Error actualizar empleado:', error);
    res.status(500).json({ ok: false, msg: 'Error actualizando empleado', error: error.message });
  }
};

const eliminarEmpleado = async (req, res) => {
  try {
    await EmpleadosModel.desactivarEmpleado(req.params.id);
    res.json({ ok: true, msg: 'Empleado desactivado' });
  } catch (error) {
    console.error('Error desactivar empleado:', error);
    res.status(500).json({ ok: false, msg: 'Error desactivando empleado' });
  }
};

module.exports = {
  obtenerEmpleados,
  obtenerEmpleado,
  crearEmpleado,
  actualizarEmpleado,
  eliminarEmpleado
};
