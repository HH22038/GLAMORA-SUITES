"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { API } from "@/app/lib/api";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();

  const [nombre,   setNombre]   = useState("");
  const [correo,   setCorreo]   = useState("");
  const [password, setPassword] = useState("");
  const [msg,      setMsg]      = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await API.post("/api/auth/register", { nombre, correo, password });
    if (!res.ok) { setMsg(res.data.msg); return; }
    setMsg("Empresa creada correctamente");
    setTimeout(() => router.push("/auth/login"), 1000);
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      fontFamily: "'Segoe UI', system-ui, sans-serif",
    }}>
      {/* Imagen de fondo */}
      <Image src="/Register-unsplash.jpg" alt="bg" fill className="object-cover" priority />

      {/* Overlay oscuro — misma paleta que el login */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(135deg,rgba(10,5,30,0.72) 0%,rgba(30,10,50,0.68) 100%)',
        backdropFilter: 'blur(2px)',
        zIndex: 1,
      }} />

      {/* Card */}
      <div style={{
        position: 'relative',
        zIndex: 2,
        width: '100%',
        maxWidth: 420,
        padding: '0 20px',
      }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center', justifyContent: 'center',
            width: 60, height: 60, borderRadius: 18,
            background: 'linear-gradient(135deg,#ec4899,#8b5cf6)',
            fontSize: 30, marginBottom: 14,
            boxShadow: '0 8px 28px rgba(236,72,153,0.45)',
          }}>💅</div>
          <h1 style={{ color: '#fff', fontSize: 26, fontWeight: 800, margin: 0 }}>
            Glamora{' '}
            <span style={{
              background: 'linear-gradient(135deg,#f9a8d4,#ec4899,#c084fc)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}>Suites</span>
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.50)', marginTop: 6, fontSize: 14 }}>
            Crea tu cuenta y empieza hoy
          </p>
        </div>

        {/* Glass card */}
        <div style={{
          background: 'rgba(15,10,35,0.65)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 22,
          padding: '36px 32px',
          boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
        }}>
          <form onSubmit={handleSubmit}>

            {/* Mensaje */}
            {msg && (
              <div style={{
                background: msg.includes('correctamente')
                  ? 'rgba(16,185,129,0.15)'
                  : 'rgba(239,68,68,0.15)',
                border: `1px solid ${msg.includes('correctamente') ? 'rgba(16,185,129,0.35)' : 'rgba(239,68,68,0.35)'}`,
                color: msg.includes('correctamente') ? '#6ee7b7' : '#fca5a5',
                padding: '12px 16px', borderRadius: 12,
                fontSize: 14, marginBottom: 20,
              }}>
                {msg}
              </div>
            )}

            {/* Nombre */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', color: 'rgba(255,255,255,0.70)', fontSize: 13, fontWeight: 600, marginBottom: 7 }}>
                Nombre del negocio
              </label>
              <input
                placeholder="Mi Salón de Belleza"
                value={nombre}
                onChange={e => setNombre(e.target.value)}
                required
                style={{
                  width: '100%', padding: '12px 16px',
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: 12, color: '#fff', fontSize: 15,
                  outline: 'none', boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Correo */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', color: 'rgba(255,255,255,0.70)', fontSize: 13, fontWeight: 600, marginBottom: 7 }}>
                Correo electrónico
              </label>
              <input
                type="email"
                placeholder="tu@correo.com"
                value={correo}
                onChange={e => setCorreo(e.target.value)}
                required
                style={{
                  width: '100%', padding: '12px 16px',
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: 12, color: '#fff', fontSize: 15,
                  outline: 'none', boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Contraseña */}
            <div style={{ marginBottom: 26 }}>
              <label style={{ display: 'block', color: 'rgba(255,255,255,0.70)', fontSize: 13, fontWeight: 600, marginBottom: 7 }}>
                Contraseña
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                style={{
                  width: '100%', padding: '12px 16px',
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: 12, color: '#fff', fontSize: 15,
                  outline: 'none', boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Botón */}
            <button type="submit" style={{
              width: '100%', padding: '14px',
              background: 'linear-gradient(135deg,#ec4899,#8b5cf6)',
              color: '#fff', border: 'none', borderRadius: 13,
              fontSize: 16, fontWeight: 700, cursor: 'pointer',
              boxShadow: '0 6px 22px rgba(236,72,153,0.40)',
            }}>
              Registrarme
            </button>
          </form>

          <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.40)', fontSize: 13, marginTop: 22, marginBottom: 0 }}>
            ¿Ya tienes cuenta?{' '}
            <Link href="/auth/login" style={{ color: '#ec4899', fontWeight: 700, textDecoration: 'none' }}>
              Inicia sesión
            </Link>
          </p>
        </div>

        <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.18)', fontSize: 11, marginTop: 18 }}>
          © 2025 Glamora Suites · Todos los derechos reservados
        </p>
      </div>
    </div>
  );
}







































































































































/*'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { registerRequest } from '../../lib/auth';

export default function RegisterPage() {
  const router = useRouter();
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    try {
      const res = await registerRequest({ nombre, correo, password });
      if (res.ok) {
        router.push('/auth/login');
      } else {
        setError(res.data?.msg || 'Error al registrarse');
      }
    } catch (err) {
      setError('Error en el servidor');
    }
  }

  return (
    <main style={{ padding: 40, display: 'flex', justifyContent: 'center' }}>
      <form
        onSubmit={handleSubmit}
        style={{ width: 420, display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <h2>Crear cuenta</h2>
        {error && <p style={{ color: 'red' }}>{error}</p>}
        <input
          placeholder="Nombre del salón / dueño"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          style={{ padding: 10 }}
        />
        <input
          placeholder="Correo"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          style={{ padding: 10 }}
        />
        <input
          placeholder="Contraseña"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ padding: 10 }}
        />
        <button
          type="submit"
          style={{
            padding: 10,
            background: '#0f172a',
            color: '#fff',
            borderRadius: 6,
          }}
        >
          Registrarme
        </button>
      </form>
    </main>
  );
} */