'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/providers/AuthProvider';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError('');
    setLoading(true);

    try {
      // 🔐 SOLO autentica (NO decide nada del negocio aquí)
      await login(email, password);

      /**
       * 🚨 IMPORTANTE:
       * SIEMPRE mandamos al PRE-DASHBOARD.
       *
       * El PreDashboard es quien decide:
       * - Si ya pagó → lo manda al dashboard real
       * - Si NO ha pagado → muestra módulos informativos
       *
       * El login NO debe tener lógica SaaS.
       */
      router.replace('/pre-dashboard');

    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Error al iniciar sesión';

      setError(message);
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        padding: 40,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          width: 400,
          background: '#fff',
          padding: 40,
          borderRadius: 16,
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
        }}
      >
        <h2
          style={{
            fontSize: 28,
            fontWeight: 'bold',
            marginBottom: 8,
            textAlign: 'center',
          }}
        >
          💅 Glamora Suites
        </h2>

        <p
          style={{
            color: '#6b7280',
            marginBottom: 24,
            textAlign: 'center',
          }}
        >
          Inicia sesión para continuar
        </p>

        {error && (
          <div
            style={{
              background: '#fee2e2',
              color: '#dc2626',
              padding: 12,
              borderRadius: 8,
              marginBottom: 16,
              fontSize: 14,
            }}
          >
            {error}
          </div>
        )}

        <div style={{ marginBottom: 16 }}>
          <label
            style={{
              display: 'block',
              marginBottom: 8,
              fontWeight: 600,
              fontSize: 14,
            }}
          >
            Correo
          </label>

          <input
            type="email"
            placeholder="usuario@ejemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
            required
            style={{
              width: '100%',
              padding: 12,
              fontSize: 16,
              borderRadius: 8,
              border: '1px solid #d1d5db',
            }}
          />
        </div>

        <div style={{ marginBottom: 24 }}>
          <label
            style={{
              display: 'block',
              marginBottom: 8,
              fontWeight: 600,
              fontSize: 14,
            }}
          >
            Contraseña
          </label>

          <input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            required
            style={{
              width: '100%',
              padding: 12,
              fontSize: 16,
              borderRadius: 8,
              border: '1px solid #d1d5db',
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
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Ingresando...' : 'Iniciar Sesión'}
        </button>

        <p
          style={{
            marginTop: 16,
            textAlign: 'center',
            color: '#6b7280',
            fontSize: 14,
          }}
        >
          ¿No tienes cuenta?{' '}
          <a href="/auth/register" style={{ color: '#10b981', fontWeight: 600 }}>
            Regístrate aquí
          </a>
        </p>
      </form>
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