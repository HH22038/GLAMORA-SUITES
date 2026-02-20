const ClientesModel = require('../models/clientes.model');

const crearCliente = async (req, res) => {
  try {
    const { nombre, dui, telefono, correo } = req.body;

    if (!nombre) {
      return res.status(400).json({ ok: false, msg: 'El nombre es requerido' });
    }

    const cliente = await ClientesModel.crearCliente({
      nombre,
      dui,
      telefono,
      correo,
      sucursal_id: req.usuario.sucursal_id  // 🔥 CLAVE SAAS
    });

    res.status(201).json({ ok: true, cliente });

  } catch (error) {
    console.error('Error crear cliente:', error);
    res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

const obtenerClientes = async (req, res) => {
  try {

    const clientes = await ClientesModel.obtenerClientesPorSucursal(
      req.usuario.sucursal_id  // 🔥 FILTRO POR SUCURSAL
    );

    res.json({ ok: true, clientes });

  } catch (error) {
    console.error('Error obtener clientes:', error);
    res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

const obtenerCliente = async (req, res) => {
  try {

    const cliente = await ClientesModel.obtenerClientePorId(
      req.params.id,
      req.usuario.sucursal_id   // 🔥 SEGURIDAD
    );

    if (!cliente) {
      return res.status(404).json({ ok: false, msg: 'Cliente no encontrado' });
    }

    res.json({ ok: true, cliente });

  } catch (error) {
    console.error('Error obtener cliente:', error);
    res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

module.exports = { crearCliente, obtenerClientes, obtenerCliente };
