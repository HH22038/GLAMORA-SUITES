// src/services/roles.middleware.js

// Middleware para permitir acceso solo a SuperAdmin
const soloSuperAdmin = (req, res, next) => {
  if (req.usuario.rol !== "superadmin") {
    return res.status(403).json({
      ok: false,
      msg: "Acceso denegado, no tienes permisos de SuperAdmin"
    });
  }
  next();
};

// Middleware para permitir acceso a Admin (dueño del salón) o SuperAdmin
const soloAdmin = (req, res, next) => {
  if (req.usuario.rol !== "admin" && req.usuario.rol !== "superadmin") {
    return res.status(403).json({
      ok: false,
      msg: "Acceso denegado, solo administradores"
    });
  }
  next();
};

// Middleware para permitir acceso a Cajero / Empleado / Admin / SuperAdmin
const soloCajero = (req, res, next) => {
  if (
    req.usuario.rol !== "empleado" &&
    req.usuario.rol !== "admin" &&
    req.usuario.rol !== "superadmin"
  ) {
    return res.status(403).json({
      ok: false,
      msg: "Acceso denegado, solo cajeros o administradores"
    });
  }
  next();
};

module.exports = {
  soloSuperAdmin,
  soloAdmin,
  soloCajero
};
