'use client';

import { useRouter } from 'next/navigation';

export default function SuscripcionBloqueada() {
  const router = useRouter();

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#f3f4f6'
    }}>
      <div style={{
        background: '#fff',
        padding: 50,
        borderRadius: 20,
        textAlign: 'center',
        maxWidth: 500,
        boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
      }}>
        <h1 style={{ fontSize: 28, marginBottom: 20, color: '#ef4444' }}>
          ⚠ Suscripción vencida
        </h1>

        <p style={{ marginBottom: 30, color: '#6b7280' }}>
          Tu suscripción ha vencido.  
          Realiza tu pago para continuar utilizando Glamora Suites.
        </p>

        <button
          onClick={() => router.push('/pre-dashboard')}
          style={{
            padding: '14px 30px',
            borderRadius: 10,
            border: 'none',
            background: '#6366f1',
            color: '#fff',
            fontWeight: 'bold',
            cursor: 'pointer'
          }}
        >
          Pagar ahora
        </button>
      </div>
    </div>
  );
}
