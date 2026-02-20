'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '../components/ProtectedRoute';
import { useSubscription } from '../providers/SubscriptionProvider';
import { useAuth } from '../providers/AuthProvider';

/* =========================
   Tipo local de Suscripción
========================= */
type Suscripcion = {
  id: number;
  sucursal_nombre: string;
  status: 'paid' | 'expired' | 'pending';
};

export default function DashboardPage() {
  return (
    <ProtectedRoute requireSubscription={true}>
      <DashboardContent />
    </ProtectedRoute>
  );
}

function DashboardContent() {
  const router = useRouter();
  const { user } = useAuth();
  const { suscripciones } = useSubscription();

  // 👇 Forzamos el tipo correctamente
  const lista = (suscripciones || []) as Suscripcion[];

  const activas = lista.filter(sub => sub.status === 'paid');
  const vencidas = lista.filter(sub => sub.status === 'expired');

  const renovar = async (id: number) => {
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/subscriptions/renew`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({ suscripcion_id: id })
        }
      );

      const data = await res.json();

      if (data.checkout_url) {
        router.push(data.checkout_url);
      }
    } catch (error) {
      console.error('Error al renovar:', error);
    }
  };

  const modulos = [
    { nombre: 'Ventas', icono: '💰' },
    { nombre: 'Clientes', icono: '👥' },
    { nombre: 'Citas', icono: '📅' },
    { nombre: 'Empleados', icono: '👔' },
    { nombre: 'Productos', icono: '🛍️' },
    { nombre: 'Servicios', icono: '✨' },
    { nombre: 'Inventario', icono: '📦' },
    { nombre: 'Insumos', icono: '🧴' },
    { nombre: 'Fidelidad', icono: '⭐' },
    { nombre: 'Cierres', icono: '📊' },
    { nombre: 'Reportes', icono: '📈' },
    { nombre: 'Configuración', icono: '⚙️' },
  ];

  return (
    <main style={{ padding: 40, background: '#f9fafb', minHeight: '100vh' }}>

      {/* HEADER */}
      <div
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: 40,
          borderRadius: 16,
          marginBottom: 40,
          color: '#fff'
        }}
      >
        <h1 style={{ fontSize: 36, fontWeight: 'bold', marginBottom: 8 }}>
          ¡Bienvenido, {user?.nombre}! 👋
        </h1>

        <p style={{ fontSize: 18, opacity: 0.9 }}>
          {activas.length} sucursal(es) activa(s)
        </p>
      </div>

      {/* LISTA DE SUCURSALES */}
      <div
        style={{
          background: '#fff',
          padding: 24,
          borderRadius: 12,
          marginBottom: 32,
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}
      >
        <h3 style={{ marginBottom: 16 }}>Mis Sucursales</h3>

        {lista.length === 0 && (
          <p>No tienes sucursales registradas.</p>
        )}

        {lista.map((sub) => (
          <div
            key={sub.id}
            style={{
              border: '1px solid #e5e7eb',
              padding: 16,
              borderRadius: 10,
              marginBottom: 12,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <div>
              <strong>{sub.sucursal_nombre}</strong>

              <div style={{ fontSize: 14, color: '#6b7280' }}>
                Estado:{' '}
                {sub.status === 'paid'
                  ? '🟢 Activa'
                  : sub.status === 'expired'
                  ? '🔴 Vencida'
                  : '🟡 Pendiente'}
              </div>
            </div>

            {sub.status === 'expired' && (
              <button
                onClick={() => renovar(sub.id)}
                style={{
                  background: '#ef4444',
                  color: '#fff',
                  padding: '8px 16px',
                  borderRadius: 8,
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Renovar
              </button>
            )}
          </div>
        ))}
      </div>

      {/* MÓDULOS */}
      {activas.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            gap: 20
          }}
        >
          {modulos.map((modulo) => (
            <div
              key={modulo.nombre}
              style={{
                background: '#fff',
                padding: 32,
                borderRadius: 16,
                textAlign: 'center',
                cursor: 'pointer',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}
            >
              <div style={{ fontSize: 48, marginBottom: 12 }}>
                {modulo.icono}
              </div>

              <h3 style={{ fontSize: 16, fontWeight: 600 }}>
                {modulo.nombre}
              </h3>
            </div>
          ))}
        </div>
      )}

    </main>
  );
}
