const db = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

/* =======================
   🔐 LOGIN
======================= */
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ ok: false, msg: 'Faltan credenciales' });
  }

  try {
    const result = await db.query(
      'SELECT * FROM usuarios WHERE email = $1',
      [email]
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

    const token = jwt.sign(
      {
        id: usuarioDB.id,
        email: usuarioDB.email,
        rol: usuarioDB.rol,
        sucursal_id: usuarioDB.sucursal_id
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
      }
    });

  } catch (error) {
    console.error("❌ Error en login:", error);
    return res.status(500).json({ ok: false, msg: "Error del servidor" });
  }
};


/* =======================
   🧾 REGISTER
======================= */
const register = async (req, res) => {
  try {
    const { nombre, correo, password } = req.body;

    if (!nombre || !correo || !password) {
      return res.status(400).json({ ok: false, msg: 'Todos los campos son obligatorios' });
    }

    const existe = await db.query(
      'SELECT * FROM usuarios WHERE email = $1',
      [correo]
    );

    if (existe.rows.length > 0) {
      return res.status(400).json({ ok: false, msg: 'El usuario ya existe' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.query(
      `INSERT INTO usuarios 
       (nombre, email, usuario, password_hash, rol, fecha_registro)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [nombre, correo, correo, hashedPassword, 'admin']
    );

    return res.status(201).json({ ok: true, msg: 'Usuario registrado correctamente' });

  } catch (error) {
    console.error('❌ Error en register:', error);
    return res.status(500).json({ ok: false, msg: 'Error en el servidor' });
  }
};

module.exports = { login, register };
