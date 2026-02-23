"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { API } from "@/app/lib/api";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();

  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const res = await API.post("/api/auth/register", {
      nombre,
      correo,   // 👈 EXACTO como backend
      password,
    });

    if (!res.ok) {
      setMsg(res.data.msg);
      return;
    }

    setMsg("Empresa creada correctamente");
    setTimeout(() => router.push("/auth/login"), 1000);
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center">
      <Image src="/Register-unsplash.jpg" alt="bg" fill className="object-cover" priority />
      <div className="absolute inset-0 bg-black/40" />

      <div className="relative z-10 bg-white/90 p-10 rounded-3xl shadow-xl w-[420px]">
        <h2 className="text-2xl font-bold text-center text-rose-500">Crear Cuenta</h2>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input className="w-full p-3 border rounded-xl" placeholder="Nombre negocio"
            value={nombre} onChange={(e) => setNombre(e.target.value)} />

          <input className="w-full p-3 border rounded-xl" placeholder="Correo"
            value={correo} onChange={(e) => setCorreo(e.target.value)} />

          <input className="w-full p-3 border rounded-xl" placeholder="Contraseña"
            type="password" value={password}
            onChange={(e) => setPassword(e.target.value)} />

          {msg && <p className="text-center text-sm">{msg}</p>}

          <button className="w-full bg-rose-500 text-white py-3 rounded-xl">
            Registrarme
          </button>
        </form>

        <p className="text-sm text-center mt-4">
          ¿Ya tienes cuenta? <Link href="/auth/login" className="text-rose-500">Login</Link>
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