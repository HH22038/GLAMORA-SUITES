'use client';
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
}
