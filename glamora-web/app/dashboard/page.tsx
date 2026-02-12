'use client';
import React from 'react';
import ProtectedRoute from '../components/ProtectedRoute';
import { useSubscription } from '../providers/SubscriptionProvider';
import { useAuth } from '../providers/AuthProvider';

export default function DashboardPage() {
  return (
    <ProtectedRoute requireSubscription={true}>
      <DashboardContent />
    </ProtectedRoute>
  );
}

function DashboardContent() {
  const { user } = useAuth();
  const { suscripciones } = useSubscription();

  const modulos = [
    { nombre: 'Ventas', icono: '💰', ruta: '/dashboard/ventas', color: '#10b981' },
    { nombre: 'Clientes', icono: '👥', ruta: '/dashboard/clientes', color: '#3b82f6' },
    { nombre: 'Citas', icono: '📅', ruta: '/dashboard/citas', color: '#8b5cf6' },
    { nombre: 'Empleados', icono: '👔', ruta: '/dashboard/empleados', color: '#f59e0b' },
    { nombre: 'Productos', icono: '🛍️', ruta: '/dashboard/productos', color: '#ec4899' },
    { nombre: 'Servicios', icono: '✨', ruta: '/dashboard/servicios', color: '#06b6d4' },
    { nombre: 'Inventario', icono: '📦', ruta: '/dashboard/inventario', color: '#84cc16' },
    { nombre: 'Insumos', icono: '🧴', ruta: '/dashboard/insumos', color: '#a855f7' },
    { nombre: 'Fidelidad', icono: '⭐', ruta: '/dashboard/fidelidad', color: '#eab308' },
    { nombre: 'Cierres', icono: '📊', ruta: '/dashboard/cierres', color: '#ef4444' },
    { nombre: 'Reportes', icono: '📈', ruta: '/dashboard/reportes', color: '#6366f1' },
    { nombre: 'Configuración', icono: '⚙️', ruta: '/dashboard/configuracion', color: '#64748b' },
  ];

  return (
    <main style={{ padding: 40, background: '#f9fafb', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: 40,
        borderRadius: 16,
        marginBottom: 40,
        color: '#fff'
      }}>
        <h1 style={{ fontSize: 36, fontWeight: 'bold', marginBottom: 8 }}>
          ¡Bienvenido, {user?.nombre}! 👋
        </h1>
        <p style={{ fontSize: 18, opacity: 0.9 }}>
          Tienes {suscripciones.length} sucursal(es) activa(s)
        </p>
      </div>

      {/* Selector de Sucursal */}
      <div style={{ 
        background: '#fff', 
        padding: 24, 
        borderRadius: 12,
        marginBottom: 32,
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
      }}>
        <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16, color: '#111827' }}>
          Sucursal Activa:
        </h3>
        <select style={{ 
          width: '100%', 
          maxWidth: 400,
          padding: 12, 
          fontSize: 16,
          borderRadius: 8,
          border: '1px solid #d1d5db'
        }}>
          {suscripciones.map((sub) => (
            <option key={sub.id} value={sub.sucursal_id}>
              {sub.sucursal_nombre}
            </option>
          ))}
        </select>
      </div>

      {/* Módulos en Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
        gap: 20
      }}>
        {modulos.map((modulo) => (
          <div
            key={modulo.nombre}
            onClick={() => alert(`Próximamente: ${modulo.nombre}`)}
            style={{
              background: '#fff',
              padding: 32,
              borderRadius: 16,
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
              border: `3px solid ${modulo.color}20`,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-8px)';
              e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.15)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.1)';
            }}
          >
            <div style={{ fontSize: 48, marginBottom: 12 }}>
              {modulo.icono}
            </div>
            <h3 style={{ 
              fontSize: 16, 
              fontWeight: 600,
              color: modulo.color 
            }}>
              {modulo.nombre}
            </h3>
          </div>
        ))}
      </div>

      {/* Stats Cards */}
      <div style={{ 
        marginTop: 40,
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: 20
      }}>
        <div style={{ background: '#fff', padding: 24, borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 8 }}>Ventas del Día</p>
          <p style={{ fontSize: 32, fontWeight: 'bold', color: '#10b981' }}>$0.00</p>
        </div>
        <div style={{ background: '#fff', padding: 24, borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 8 }}>Citas Hoy</p>
          <p style={{ fontSize: 32, fontWeight: 'bold', color: '#3b82f6' }}>0</p>
        </div>
        <div style={{ background: '#fff', padding: 24, borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 8 }}>Clientes Activos</p>
          <p style={{ fontSize: 32, fontWeight: 'bold', color: '#8b5cf6' }}>0</p>
        </div>
        <div style={{ background: '#fff', padding: 24, borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 8 }}>Empleados</p>
          <p style={{ fontSize: 32, fontWeight: 'bold', color: '#f59e0b' }}>0</p>
        </div>
      </div>
    </main>
  );
}