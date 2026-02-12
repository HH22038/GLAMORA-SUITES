'use client';
import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../providers/AuthProvider';
import { useSubscription } from '../providers/SubscriptionProvider';

export default function PreDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { tieneSuscripcion, loading: subLoading } = useSubscription();

  useEffect(() => {
    if (authLoading || subLoading) return;

    // Si no está autenticado, redirigir al login
    if (!user) {
      router.push('/auth/login');
      return;
    }

    // Si ya tiene suscripción, redirigir al dashboard real
    if (tieneSuscripcion) {
      router.push('/dashboard');
      return;
    }
  }, [user, tieneSuscripcion, authLoading, subLoading, router]);

  if (authLoading || subLoading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh' 
      }}>
        <p>Cargando...</p>
      </div>
    );
  }

  const modulos = [
    { nombre: 'Ventas', icono: '💰', descripcion: 'Facturación y punto de venta con categorías visuales' },
    { nombre: 'Clientes', icono: '👥', descripcion: 'Gestión de clientes y fidelización' },
    { nombre: 'Citas', icono: '📅', descripcion: 'Agenda de citas con notificaciones automáticas' },
    { nombre: 'Empleados', icono: '👔', descripcion: 'Registro de empleados y planillas' },
    { nombre: 'Productos', icono: '🛍️', descripcion: 'Catálogo de productos para venta' },
    { nombre: 'Servicios', icono: '✨', descripcion: 'Servicios de belleza con precios y comisiones' },
    { nombre: 'Inventario', icono: '📦', descripcion: 'Control de stock de productos' },
    { nombre: 'Reportes', icono: '📊', descripcion: 'Análisis y métricas de tu negocio' },
  ];

  return (
    <main style={{ padding: 40, background: '#f9fafb', minHeight: '100vh' }}>
      {/* Hero Section */}
      <div style={{ 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: 60,
        borderRadius: 20,
        marginBottom: 60,
        color: '#fff',
        textAlign: 'center'
      }}>
        <h1 style={{ fontSize: 48, fontWeight: 'bold', marginBottom: 16 }}>
          💅 Bienvenido a Glamora Suites
        </h1>
        <p style={{ fontSize: 20, opacity: 0.95, marginBottom: 32 }}>
          El sistema completo de gestión para tu salón de belleza
        </p>
        <div style={{ 
          background: 'rgba(255,255,255,0.2)', 
          backdropFilter: 'blur(10px)',
          padding: 24,
          borderRadius: 12,
          display: 'inline-block'
        }}>
          <p style={{ fontSize: 16, marginBottom: 8 }}>Plan Básico</p>
          <p style={{ fontSize: 42, fontWeight: 'bold' }}>
            $40 <span style={{ fontSize: 18 }}>/mes por sucursal</span>
          </p>
          <p style={{ fontSize: 14, opacity: 0.9 }}>Incluye 1 usuario + todos los módulos</p>
        </div>
      </div>

      {/* Módulos Info */}
      <h2 style={{ fontSize: 32, fontWeight: 'bold', marginBottom: 32, color: '#111827', textAlign: 'center' }}>
        Módulos Incluidos
      </h2>
      
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
        gap: 24,
        marginBottom: 60
      }}>
        {modulos.map((modulo) => (
          <div
            key={modulo.nombre}
            style={{
              background: '#fff',
              padding: 28,
              borderRadius: 16,
              boxShadow: '0 4px 6px rgba(0,0,0,0.07)',
              border: '1px solid #e5e7eb'
            }}
          >
            <div style={{ fontSize: 40, marginBottom: 12 }}>
              {modulo.icono}
            </div>
            <h3 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8, color: '#111827' }}>
              {modulo.nombre}
            </h3>
            <p style={{ color: '#6b7280', fontSize: 14, lineHeight: 1.6 }}>
              {modulo.descripcion}
            </p>
          </div>
        ))}
      </div>

      {/* CTA */}
      <div style={{ textAlign: 'center' }}>
        <button
          onClick={() => router.push('/pre-dashboard/contratar/basico')}
          style={{
            padding: '18px 48px',
            background: '#10b981',
            color: '#fff',
            fontSize: 20,
            fontWeight: 600,
            borderRadius: 12,
            border: 'none',
            cursor: 'pointer',
            boxShadow: '0 10px 25px rgba(16, 185, 129, 0.3)',
            transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 15px 35px rgba(16, 185, 129, 0.4)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 10px 25px rgba(16, 185, 129, 0.3)';
          }}
        >
          🚀 Contratar Servicio Ahora
        </button>
      </div>
    </main>
  );
}