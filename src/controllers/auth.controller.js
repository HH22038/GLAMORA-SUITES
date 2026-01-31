const db = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

/* =======================
   🔐 LOGIN DE USUARIO
   ======================= */
const login = async (req, res) => {
  const usuario = req.body.usuario;
  const contraseña = req.body.password || req.body.contraseña;

  if (!usuario || !contraseña) {
    return res.status(400).json({ ok: false, msg: 'Faltan usuario o contraseña' });
  }

  try {
    const result = await db.query('SELECT * FROM usuarios WHERE usuario = $1', [usuario]);

    if (result.rows.length === 0) {
      return res.status(401).json({ ok: false, msg: 'Usuario no encontrado' });
    }

    const usuarioDB = result.rows[0];
    const passwordValida = await bcrypt.compare(contraseña, usuarioDB.contraseña);

    if (!passwordValida) {
      return res.status(401).json({ ok: false, msg: 'Contraseña incorrecta' });
    }

    const token = jwt.sign(
      {
        id: usuarioDB.id,
        usuario: usuarioDB.usuario,
        rol: usuarioDB.rol
      },
      process.env.JWT_SECRET || "SECRETO_ULTRA_SEGURO",
      { expiresIn: "8h" }
    );

    return res.json({
      ok: true,
      msg: "Inicio de sesión exitoso",
      token
    });

  } catch (error) {
    console.error("❌ Error en login:", error);
    return res.status(500).json({ ok: false, msg: "Error del servidor" });
  }
};

/* =======================
   🧾 REGISTRO DE USUARIO
   ======================= */
const register = async (req, res) => {
  try {
    const { nombre, correo, password } = req.body;

    if (!nombre || !correo || !password) {
      return res.status(400).json({ ok: false, msg: 'Todos los campos son obligatorios' });
    }

    // En tu tabla, "usuario" guarda el correo como identificador
    const existe = await db.query('SELECT * FROM usuarios WHERE usuario = $1', [correo]);
    if (existe.rows.length > 0) {
      return res.status(400).json({ ok: false, msg: 'El usuario ya existe' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Ajustamos la inserción según tu tabla real
    await db.query(
      'INSERT INTO usuarios (nombre, usuario, contraseña, rol, fecha_registro) VALUES ($1, $2, $3, $4, NOW())',
      [nombre, correo, hashedPassword, 'admin']
    );

    return res.status(201).json({ ok: true, msg: 'Usuario registrado correctamente' });

  } catch (error) {
    console.error('❌ Error en register:', error.message);
    return res.status(500).json({ ok: false, msg: 'Error en el servidor', error: error.message });
  }
};

module.exports = { login, register };
