'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ContratarPage() {
  const router = useRouter();
  const [empresa, setEmpresa] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Aquí podrías llamar al backend para crear sesión de pago.
    // Por ahora simulamos y mostramos mensaje:
    setMsg('Simulación de pago iniciada. En producción redirigirías a Stripe/PayPal.');
    setTimeout(() => router.push('/'), 1800); // redirige al home luego de un momento
  }

  return (
    <main style={{ padding: 28 }}>
      <h2>Contratar Glamora Suites</h2>
      <p style={{ color: '#6b7280' }}>Completa estos datos para iniciar el proceso de contratación.</p>

      <form onSubmit={handleSubmit} style={{ marginTop: 18, display: 'grid', gap: 12, maxWidth: 560 }}>
        <input placeholder="Nombre del salón" value={empresa} onChange={e => setEmpresa(e.target.value)} style={{ padding: 10 }} />
        <input placeholder="Correo de contacto" value={correo} onChange={e => setCorreo(e.target.value)} style={{ padding: 10 }} />
        <input placeholder="Teléfono" value={telefono} onChange={e => setTelefono(e.target.value)} style={{ padding: 10 }} />
        <button style={{ padding: 10, background: '#111827', color: '#fff', borderRadius: 6 }}>Pagar y activar servicio</button>
      </form>

      {msg && <p style={{ marginTop: 12, color: '#059669' }}>{msg}</p>}
    </main>
  );
}
