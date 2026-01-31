'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

// ❗ IMPORTACIÓN FINAL CORRECTA
import { loginRequest } from '@/lib/auth';
import { useAuth } from '@/providers/AuthProvider';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    try {
      const res = await loginRequest(correo, password);

      if (res.ok) {
        const { token, user } = res.data;

        login(token, user);
        router.push('/pre-dashboard');
      } else {
        setError(res.data?.msg || 'Credenciales incorrectas');
      }
    } catch (err) {
      setError('Error al iniciar sesión');
    }
  }

  return (
    <main style={{ padding: 40, display: 'flex', justifyContent: 'center' }}>
      <form
        onSubmit={handleSubmit}
        style={{ width: 360, display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <h2>Iniciar sesión</h2>

        {error && <p style={{ color: 'red' }}>{error}</p>}

        <input
          placeholder="Correo o usuario"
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
            background: '#111827',
            color: '#fff',
            borderRadius: 6,
          }}
        >
          Entrar
        </button>
      </form>
    </main>
  );
}
