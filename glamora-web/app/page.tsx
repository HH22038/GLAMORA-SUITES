"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";

export default function Home() {
  return (
    <div className="min-h-screen text-gray-100" style={{ background: '#0a0a0f' }}>
      
      {/* NAVBAR */}
      <header className="flex justify-between items-center px-10 py-6 border-b"
        style={{ background: 'rgba(10,8,20,0.85)', backdropFilter: 'blur(12px)', borderColor: 'rgba(236,72,153,0.15)' }}>
        
        <h1 className="text-2xl font-bold tracking-wide">
          <span style={{
            background: 'linear-gradient(135deg,#f9a8d4,#ec4899,#c084fc)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}>GLAMORA</span>{' '}
          <span style={{ color: 'rgba(255,255,255,0.90)' }}>SUITES</span>
        </h1>

        <nav className="flex gap-8 text-sm font-medium">
          <Link href="/auth/login"
            style={{ color: 'rgba(255,255,255,0.65)' }}
            className="hover:text-white transition">
            Login
          </Link>
          <Link href="/auth/register"
            className="px-5 py-2 rounded-full font-semibold transition shadow-lg"
            style={{ background: 'linear-gradient(135deg,#ec4899,#8b5cf6)', color: '#fff' }}>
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
            style={{ color: '#fff' }}
          >
            Eleva tu salón
            <span className="block" style={{
              background: 'linear-gradient(135deg,#f9a8d4,#ec4899,#c084fc)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}>
              sin complicaciones
            </span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-6 text-lg max-w-xl"
            style={{ color: 'rgba(255,255,255,0.55)' }}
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
            <Link href="/auth/register"
              className="px-8 py-4 rounded-xl font-semibold transition"
              style={{ background: 'linear-gradient(135deg,#ec4899,#8b5cf6)', color: '#fff', boxShadow: '0 8px 28px rgba(236,72,153,0.40)' }}>
              Crear mi negocio
            </Link>
            <Link href="/auth/login"
              className="px-8 py-4 rounded-xl transition"
              style={{ border: '1px solid rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.65)', background: 'rgba(255,255,255,0.05)' }}>
              Iniciar sesión
            </Link>
          </motion.div>
        </div>

        {/* IMAGEN DERECHA */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7 }}
          className="relative h-[500px] rounded-3xl overflow-hidden shadow-2xl"
          style={{ border: '1px solid rgba(236,72,153,0.20)' }}
        >
          <Image
            src="/oliver-johnson-landing-unsplash.jpg"
            alt="Salon Glamora"
            fill
            className="object-cover"
            priority
          />
          {/* Overlay oscuro con tinte rosado */}
          <div className="absolute inset-0"
            style={{ background: 'linear-gradient(135deg,rgba(236,72,153,0.25) 0%,rgba(10,8,20,0.40) 100%)' }} />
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
            className="p-8 rounded-2xl transition"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(236,72,153,0.15)',
              backdropFilter: 'blur(12px)',
            }}
          >
            <h3 className="text-xl font-semibold mb-3" style={{
              background: 'linear-gradient(135deg,#f9a8d4,#ec4899)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}>{f.title}</h3>
            <p style={{ color: 'rgba(255,255,255,0.50)' }}>{f.desc}</p>
          </motion.div>
        ))}
      </section>

      {/* FOOTER */}
      <footer className="text-center pb-10 text-sm" style={{ color: 'rgba(255,255,255,0.25)' }}>
        © {new Date().getFullYear()} Glamora Suites · Plataforma profesional para salones de belleza
      </footer>
    </div>
  );
}

const features = [
  { title: "Agenda Inteligente",   desc: "Control total de citas, recordatorios automáticos y disponibilidad en tiempo real." },
  { title: "Clientes Fidelizados", desc: "Historial de servicios, preferencias y seguimiento personalizado." },
  { title: "Reportes y Finanzas",  desc: "Visualiza ingresos, servicios más vendidos y rendimiento del negocio." },
];