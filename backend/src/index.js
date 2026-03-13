// src/index.js
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Config DB
const db = require('./config/db');

// ✅ Rutas
const usuariosRoutes = require('./routes/usuarios.routes');
const authRoutes = require('./routes/auth.routes');
const productosRoutes = require('./routes/productos.routes');
const categoriasRoutes = require('./routes/categoriasServicios.routes');
const serviciosRoutes = require('./routes/servicios.routes');
const empleadosRoutes = require('./routes/empleados.routes');
const citasRoutes = require('./routes/citas.routes');
const clientesRoutes = require('./routes/clientes.routes');
const ventasRoutes = require('./routes/ventas.routes');  // ✅ ventas
const dashboardRoutes = require('./routes/dashboard.routes'); // ✅ NUEVO: dashboard
const insumosRoutes = require('./routes/insumos.routes');
const cierresRoutes = require("./routes/cierres.routes");
const configuracionRoutes = require('./routes/configuracion.routes');
const subscriptionsRoutes = require('./routes/subscriptions.routes'); // ✅ NUEVO: subscripciones Wompi

dotenv.config();
const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ✅ Rutas API
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/productos', productosRoutes);
app.use('/api/categorias-servicios', categoriasRoutes);
app.use('/api/servicios', serviciosRoutes);
app.use('/api/empleados', empleadosRoutes);
app.use('/api/citas', citasRoutes);
app.use('/api/clientes', clientesRoutes);
app.use('/api/ventas', ventasRoutes);
app.use('/api/dashboard', dashboardRoutes); // ✅ REGISTRO DASHBOARD
app.use('/api/insumos', insumosRoutes);
app.use("/api/cierres", cierresRoutes);
app.use('/api/configuracion', configuracionRoutes);
app.use('/api/subscriptions', subscriptionsRoutes); // ✅ NUEVO: subscripciones Wompi
app.use('/api', require('./routes/solicitudes.routes'));

app.get('/', (req, res) => {
  res.send('💅 Bienvenido a Glamora Suites API');
});

app.listen(port, () => {
  console.log(`Servidor corriendo en http://localhost:${port}`);
});