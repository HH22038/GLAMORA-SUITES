"use client";

import Link from "next/link";
import Image from "next/image"; // ← IMPORTANTE PARA OPTIMIZAR IMAGEN
import { motion } from "framer-motion";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-pink-100 text-gray-800">
      
      {/* NAVBAR */}
      <header className="flex justify-between items-center px-10 py-6 bg-white/70 backdrop-blur-md border-b border-rose-100">
        <h1 className="text-2xl font-bold tracking-wide text-rose-500">
          GLAMORA <span className="text-gray-800">SUITES</span>
        </h1>

        <nav className="flex gap-8 text-sm font-medium">
          <Link href="/auth/login" className="hover:text-rose-500 transition">Login</Link>
          <Link
            href="/auth/register"
            className="px-5 py-2 rounded-full bg-rose-500 text-white hover:bg-rose-600 transition shadow"
          >
            Register
          </Link>
        </nav>
      </header>

      {/* HERO */}
      <section className="grid md:grid-cols-2 gap-10 items-center px-10 md:px-20 py-20">
        
        {/* TEXTO IZQUIERDA */}
        <div>
          <motion.h2
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-5xl font-bold leading-tight"
          >
            Eleva tu salón
            <span className="block text-rose-500">sin complicaciones</span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-6 text-lg text-gray-600 max-w-xl"
          >
            Gestiona citas, clientes, ingresos y sucursales desde una sola plataforma moderna.
            Diseñado para negocios de belleza que quieren crecer con tecnología.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex gap-4 mt-8"
          >
            <Link
              href="/auth/register"
              className="px-8 py-4 rounded-xl bg-rose-500 text-white font-semibold hover:bg-rose-600 transition shadow-lg"
            >
              Crear mi negocio
            </Link>

            <Link
              href="/auth/login"
              className="px-8 py-4 rounded-xl border border-gray-300 hover:border-rose-400 hover:text-rose-500 transition"
            >
              Iniciar sesión
            </Link>
          </motion.div>
        </div>

        {/* IMAGEN DERECHA */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7 }}
          className="relative h-[500px] rounded-3xl overflow-hidden shadow-2xl border border-rose-100"
        >
          {/* ===== SE INSERTA LA IMAGEN ===== */}
          <Image
            src="/oliver-johnson-landing-unsplash.jpg"
            alt="Salon Glamora"
            fill
            className="object-cover"
            priority
          />

          {/* Overlay rosado elegante */}
          <div className="absolute inset-0 bg-gradient-to-tr from-rose-500/30 to-transparent" />
        </motion.div>
      </section>

      {/* FEATURES */}
      <section className="px-10 md:px-20 pb-24 grid md:grid-cols-3 gap-8">
        {features.map((f, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.15 }}
            className="bg-white p-8 rounded-2xl shadow-lg border border-rose-100 hover:shadow-xl transition"
          >
            <h3 className="text-xl font-semibold text-rose-500 mb-3">{f.title}</h3>
            <p className="text-gray-600">{f.desc}</p>
          </motion.div>
        ))}
      </section>

      {/* FOOTER */}
      <footer className="text-center pb-10 text-sm text-gray-500">
        © {new Date().getFullYear()} Glamora Suites · Plataforma profesional para salones de belleza
      </footer>
    </div>
  );
}

const features = [
  {
    title: "Agenda Inteligente",
    desc: "Control total de citas, recordatorios automáticos y disponibilidad en tiempo real."
  },
  {
    title: "Clientes Fidelizados",
    desc: "Historial de servicios, preferencias y seguimiento personalizado."
  },
  {
    title: "Reportes y Finanzas",
    desc: "Visualiza ingresos, servicios más vendidos y rendimiento del negocio."
  }
];
