'use client';
import React, { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/app/providers/AuthProvider'; // ✅ ESTE ES EL CORRECTO

export default function ContratarPlanPage() {
  const router = useRouter();
  const params = useParams();
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const plan = params.plan as string || 'basico';

  // Formulario sucursal
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [direccion, setDireccion] = useState('');
  const [correo, setCorreo] = useState('');

  async function crearSuscripcion() {
    setError('');
    if (!nombre) return setError('Nombre de sucursal requerido');
    
    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/subscriptions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          sucursal_nombre: nombre,
          sucursal_telefono: telefono,
          sucursal_direccion: direccion,
          sucursal_correo: correo,
          plan: plan,
          provider: 'wompi'
        })
      });

      const json = await res.json();
      
      if (!res.ok || !json.ok) {
        setError(json.msg || 'Error creando suscripción');
        setLoading(false);
        return;
      }

      // Abrir checkout de Wompi
      const url = json.checkout_url;
      if (url) {
        window.location.href = url;
      }
    } catch (err) {
      setError('Error de red');
      setLoading(false);
    }
  }

  return (
    <main style={{ padding: 40, maxWidth: 800, margin: '0 auto', minHeight: '100vh' }}>
      <button
        onClick={() => router.back()}
        style={{
          padding: '8px 16px',
          background: '#e5e7eb',
          border: 'none',
          borderRadius: 8,
          cursor: 'pointer',
          marginBottom: 20
        }}
      >
        ← Volver
      </button>

      <h1 style={{ fontSize: 36, fontWeight: 'bold', marginBottom: 8 }}>
        Contratar Plan {plan.charAt(0).toUpperCase() + plan.slice(1)}
      </h1>
      <p style={{ color: '#6b7280', marginBottom: 32 }}>
        Completa los datos de tu sucursal para continuar con el pago.
      </p>

      <div style={{ background: '#fff', padding: 32, borderRadius: 16, boxShadow: '0 4px 6px rgba(0,0,0,0.07)' }}>
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>
            Nombre de la Sucursal *
          </label>
          <input
            value={nombre}
            onChange={e => setNombre(e.target.value)}
            placeholder="Ej: Salón Merliot"
            style={{ width: '100%', padding: 12, fontSize: 16, borderRadius: 8, border: '1px solid #d1d5db' }}
          />
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>
            Teléfono
          </label>
          <input
            value={telefono}
            onChange={e => setTelefono(e.target.value)}
            placeholder="Ej: 7777-7777"
            style={{ width: '100%', padding: 12, fontSize: 16, borderRadius: 8, border: '1px solid #d1d5db' }}
          />
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>
            Dirección
          </label>
          <input
            value={direccion}
            onChange={e => setDireccion(e.target.value)}
            placeholder="Ej: Centro Comercial Merliot, Local 23"
            style={{ width: '100%', padding: 12, fontSize: 16, borderRadius: 8, border: '1px solid #d1d5db' }}
          />
        </div>

        <div style={{ marginBottom: 24 }}>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>
            Correo Electrónico
          </label>
          <input
            type="email"
            value={correo}
            onChange={e => setCorreo(e.target.value)}
            placeholder="Ej: salon@ejemplo.com"
            style={{ width: '100%', padding: 12, fontSize: 16, borderRadius: 8, border: '1px solid #d1d5db' }}
          />
        </div>

        {error && (
          <div style={{ background: '#fee2e2', color: '#dc2626', padding: 12, borderRadius: 8, marginBottom: 20 }}>
            {error}
          </div>
        )}

        <div style={{ 
          background: '#f0fdf4', 
          border: '2px solid #10b981',
          padding: 20, 
          borderRadius: 12,
          marginBottom: 24
        }}>
          <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>Resumen del Plan</h3>
          <p style={{ fontSize: 32, fontWeight: 'bold', color: '#10b981' }}>
            $40.00 <span style={{ fontSize: 16, color: '#6b7280' }}>/mes</span>
          </p>
          <p style={{ color: '#6b7280', fontSize: 14 }}>
            ✅ Acceso completo a todos los módulos<br/>
            ✅ 1 usuario incluido<br/>
            ✅ Soporte técnico
          </p>
        </div>

        <button
          onClick={crearSuscripcion}
          disabled={loading}
          style={{
            width: '100%',
            padding: '16px',
            background: loading ? '#9ca3af' : '#10b981',
            color: '#fff',
            fontSize: 18,
            fontWeight: 600,
            borderRadius: 12,
            border: 'none',
            cursor: loading ? 'not-allowed' : 'pointer'
          }}
        >
          {loading ? 'Procesando...' : '💳 Proceder al Pago'}
        </button>
      </div>
    </main>
  );
}
