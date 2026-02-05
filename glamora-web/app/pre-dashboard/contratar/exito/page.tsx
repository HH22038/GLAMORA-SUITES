'use client';
import React from 'react';
import { useRouter } from 'next/navigation';

export default function PagoExitosoPage() {
  const router = useRouter();

  return (
    <main style={{ 
      padding: 40, 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'center',
      minHeight: '100vh',
      textAlign: 'center'
    }}>
      <div style={{ 
        maxWidth: 600, 
        background: '#f0fdf4', 
        padding: 40, 
        borderRadius: 12,
        border: '2px solid #22c55e'
      }}>
        <h1 style={{ color: '#22c55e', fontSize: 32, marginBottom: 16 }}>
          ✅ ¡Pago Exitoso!
        </h1>
        <p style={{ fontSize: 18, color: '#374151', marginBottom: 24 }}>
          Tu suscripción ha sido procesada correctamente. 
          En breve podrás acceder a tu nueva sucursal.
        </p>
        <p style={{ color: '#6b7280', marginBottom: 32 }}>
          Recibirás un correo de confirmación con los detalles de tu cuenta.
        </p>
        <button 
          onClick={() => router.push('/pre-dashboard')}
          style={{ 
            padding: '12px 24px', 
            background: '#111827', 
            color: '#fff', 
            borderRadius: 8,
            fontSize: 16,
            cursor: 'pointer',
            border: 'none'
          }}
        >
          Ir al Dashboard
        </button>
      </div>
    </main>
  );
}