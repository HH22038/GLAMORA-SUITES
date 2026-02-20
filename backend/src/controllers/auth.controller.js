const db = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

/* =======================
   🔐 LOGIN CON ESTADO EMPRESA
======================= */
const login = async (req, res) => {
  const { email, correo, usuario, password } = req.body;

  const loginField = email || correo || usuario;

  if (!loginField || !password) {
    return res.status(400).json({ ok: false, msg: 'Faltan credenciales' });
  }

  try {
    const result = await db.query(
      'SELECT * FROM usuarios WHERE email = $1 OR usuario = $1',
      [loginField]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ ok: false, msg: 'Usuario no encontrado' });
    }

    const usuarioDB = result.rows[0];

    const passwordValida = await bcrypt.compare(
      password,
      usuarioDB.password_hash
    );

    if (!passwordValida) {
      return res.status(401).json({ ok: false, msg: 'Contraseña incorrecta' });
    }

    // Obtener empresa desde sucursal
    const empresaResult = await db.query(
      `SELECT e.*
       FROM empresas e
       JOIN sucursales s ON s.empresa_id = e.id
       WHERE s.id = $1`,
      [usuarioDB.sucursal_id]
    );

    if (empresaResult.rows.length === 0) {
      return res.status(400).json({
        ok: false,
        msg: 'Empresa no encontrada'
      });
    }

    const empresa = empresaResult.rows[0];

    const token = jwt.sign(
      {
        id: usuarioDB.id,
        email: usuarioDB.email,
        rol: usuarioDB.rol,
        sucursal_id: usuarioDB.sucursal_id,
        empresa_estado: empresa.estado
      },
      process.env.JWT_SECRET || "SECRETO_ULTRA_SEGURO",
      { expiresIn: "8h" }
    );

    return res.json({
      ok: true,
      token,
      usuario: {
        id: usuarioDB.id,
        nombre: usuarioDB.nombre,
        email: usuarioDB.email,
        rol: usuarioDB.rol
      },
      empresa: {
        id: empresa.id,
        nombre: empresa.nombre,
        estado: empresa.estado,
        plan: empresa.plan
      }
    });

  } catch (error) {
    console.error("❌ Error en login:", error);
    return res.status(500).json({ ok: false, msg: "Error del servidor" });
  }
};


/* =======================
   🧾 REGISTER SAAS CORREGIDO
======================= */
const register = async (req, res) => {
  const client = await db.connect();

  try {
    const { nombre, correo, password } = req.body;

    if (!nombre || !correo || !password) {
      return res.status(400).json({
        ok: false,
        msg: 'Todos los campos son obligatorios'
      });
    }

    await client.query('BEGIN');

    // Verificar si ya existe por email
    const existe = await client.query(
      'SELECT * FROM usuarios WHERE email = $1',
      [correo]
    );

    if (existe.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        ok: false,
        msg: 'El correo ya está registrado'
      });
    }

    // Crear empresa
    const empresaResult = await client.query(
      `INSERT INTO empresas (nombre, propietario_email, plan, estado)
       VALUES ($1, $2, 'basic', 'pendiente')
       RETURNING id`,
      [nombre, correo]
    );

    const empresa_id = empresaResult.rows[0].id;

    // Crear sucursal principal
    const sucursalResult = await client.query(
      `INSERT INTO sucursales (nombre, empresa_id)
       VALUES ($1, $2)
       RETURNING id`,
      ['Sucursal Principal', empresa_id]
    );

    const sucursal_id = sucursalResult.rows[0].id;

    // Generar username interno automático (evita conflictos UNIQUE)
    const usernameGenerado = `user_${Date.now()}`;

    const hashedPassword = await bcrypt.hash(password, 10);

    await client.query(
      `INSERT INTO usuarios
       (nombre, email, usuario, password_hash, rol, sucursal_id, fecha_registro)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
      [nombre, correo, usernameGenerado, hashedPassword, 'admin', sucursal_id]
    );

    await client.query('COMMIT');

    return res.status(201).json({
      ok: true,
      msg: 'Empresa creada correctamente. Usuario administrador listo.'
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error en register:', error);
    return res.status(500).json({
      ok: false,
      msg: 'Error en el servidor'
    });
  } finally {
    client.release();
  }
};

module.exports = { login, register };
