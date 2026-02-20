"use client";

import Image from "next/image";
import Link from "next/link";

export default function LoginPage() {
  return (
    <div className="relative min-h-screen flex items-center justify-center">

      {/* Imagen fondo */}
      <Image
        src="/Login-unsplash.jpg"
        alt="Background"
        fill
        className="object-cover"
        priority
      />

      {/* Overlay oscuro glam */}
      <div className="absolute inset-0 bg-gradient-to-br from-black/70 via-rose-900/70 to-pink-700/60" />

      {/* Card */}
      <div className="relative z-10 bg-white/90 backdrop-blur-md p-10 rounded-3xl shadow-2xl w-[380px]">
        <h2 className="text-2xl font-bold text-center text-rose-500">
          Iniciar Sesión
        </h2>

        <form className="mt-6 space-y-4">
          <input className="w-full p-3 border rounded-xl" placeholder="Correo" />
          <input className="w-full p-3 border rounded-xl" placeholder="Contraseña" type="password" />

          <button className="w-full bg-rose-500 text-white py-3 rounded-xl">
            Entrar
          </button>
        </form>

        <p className="text-sm text-center mt-4">
          ¿No tienes cuenta? <Link href="/auth/register" className="text-rose-500">Crear cuenta</Link>
        </p>
      </div>
    </div>
  );
}



































































































/*'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/providers/AuthProvider';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      
      // Si llega aquí, el login fue exitoso
      router.push('/pre-dashboard');
      
    } catch (err) {
      // Manejo seguro de errores
      const errorMessage = err instanceof Error ? err.message : 'Error al iniciar sesión';
      setError(errorMessage);
      setLoading(false);
    }
  }

  return (
    <main style={{ 
      padding: 40, 
      display: 'flex', 
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    }}>
      <form
        onSubmit={handleSubmit}
        style={{ 
          width: 400, 
          background: '#fff',
          padding: 40,
          borderRadius: 16,
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
        }}
      >
        <h2 style={{ fontSize: 28, fontWeight: 'bold', marginBottom: 8, textAlign: 'center' }}>
          💅 Glamora Suites
        </h2>
        <p style={{ color: '#6b7280', marginBottom: 24, textAlign: 'center' }}>
          Inicia sesión para continuar
        </p>

        {error && (
          <div style={{ 
            background: '#fee2e2', 
            color: '#dc2626', 
            padding: 12, 
            borderRadius: 8,
            marginBottom: 16,
            fontSize: 14
          }}>
            {error}
          </div>
        )}

        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 600, fontSize: 14 }}>
            Correo / Usuario
          </label>
          <input
            placeholder="usuario@ejemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
            style={{ 
              width: '100%',
              padding: 12,
              fontSize: 16,
              borderRadius: 8,
              border: '1px solid #d1d5db'
            }}
          />
        </div>

        <div style={{ marginBottom: 24 }}>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 600, fontSize: 14 }}>
            Contraseña
          </label>
          <input
            placeholder="••••••••"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            style={{ 
              width: '100%',
              padding: 12,
              fontSize: 16,
              borderRadius: 8,
              border: '1px solid #d1d5db'
            }}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: 14,
            background: loading ? '#9ca3af' : '#10b981',
            color: '#fff',
            borderRadius: 8,
            fontSize: 16,
            fontWeight: 600,
            border: 'none',
            cursor: loading ? 'not-allowed' : 'pointer'
          }}
        >
          {loading ? 'Ingresando...' : 'Iniciar Sesión'}
        </button>

        <p style={{ marginTop: 16, textAlign: 'center', color: '#6b7280', fontSize: 14 }}>
          ¿No tienes cuenta?{' '}
          <a 
            href="/auth/register" 
            style={{ color: '#10b981', fontWeight: 600 }}
          >
            Regístrate aquí
          </a>
        </p>
      </form>
    </main>
  );
}*/