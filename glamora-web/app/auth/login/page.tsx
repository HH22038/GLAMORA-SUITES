'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/app/providers/AuthProvider';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      // Siempre va al pre-dashboard — él decide si ya tiene suscripción
      router.replace('/pre-dashboard');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión');
      setLoading(false);
    }
  }

  return (
    <main style={{
      minHeight: '100vh',
      background: '#030712',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    }}>
      <div style={{ width: '100%', maxWidth: 420 }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 56,
            height: 56,
            borderRadius: 16,
            background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
            fontSize: 28,
            marginBottom: 16,
          }}>
            💅
          </div>
          <h1 style={{ color: '#fff', fontSize: 26, fontWeight: 700, margin: 0 }}>
            Glamora <span style={{ color: '#ec4899' }}>Suites</span>
          </h1>
          <p style={{ color: '#6b7280', marginTop: 6, fontSize: 14 }}>
            Bienvenido de vuelta
          </p>
        </div>

        {/* Card */}
        <div style={{
          background: '#111827',
          border: '1px solid #1f2937',
          borderRadius: 20,
          padding: 36,
          boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
        }}>
          <form onSubmit={handleSubmit}>

            {/* Error */}
            {error && (
              <div style={{
                background: 'rgba(239,68,68,0.1)',
                border: '1px solid rgba(239,68,68,0.3)',
                color: '#f87171',
                padding: '12px 16px',
                borderRadius: 10,
                fontSize: 14,
                marginBottom: 20,
              }}>
                {error}
              </div>
            )}

            {/* Email */}
            <div style={{ marginBottom: 18 }}>
              <label style={{ display:'block', color:'#d1d5db', fontSize:14, fontWeight:500, marginBottom:8 }}>
                Correo electrónico
              </label>
              <input
                type="email"
                placeholder="tu@correo.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                disabled={loading}
                required
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  background: '#1f2937',
                  border: '1px solid #374151',
                  borderRadius: 10,
                  color: '#fff',
                  fontSize: 15,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Password */}
            <div style={{ marginBottom: 28 }}>
              <label style={{ display:'block', color:'#d1d5db', fontSize:14, fontWeight:500, marginBottom:8 }}>
                Contraseña
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                disabled={loading}
                required
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  background: '#1f2937',
                  border: '1px solid #374151',
                  borderRadius: 10,
                  color: '#fff',
                  fontSize: 15,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Botón */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                padding: '14px',
                background: loading
                  ? '#374151'
                  : 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                color: '#fff',
                border: 'none',
                borderRadius: 12,
                fontSize: 16,
                fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'opacity 0.2s',
              }}
            >
              {loading ? 'Ingresando...' : 'Iniciar Sesión'}
            </button>
          </form>

          {/* Registro */}
          <p style={{ textAlign:'center', color:'#6b7280', fontSize:14, marginTop:24, marginBottom:0 }}>
            ¿No tienes cuenta?{' '}
            <Link href="/auth/register" style={{ color:'#ec4899', fontWeight:600, textDecoration:'none' }}>
              Regístrate gratis
            </Link>
          </p>
        </div>

        <p style={{ textAlign:'center', color:'#374151', fontSize:12, marginTop:20 }}>
          © 2025 Glamora Suites · Todos los derechos reservados
        </p>
      </div>
    </main>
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