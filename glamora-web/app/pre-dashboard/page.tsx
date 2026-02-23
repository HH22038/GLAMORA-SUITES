'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../providers/AuthProvider';
import { useSubscription } from '../providers/SubscriptionProvider';

const MODULOS = [
  { icono: '💰', nombre: 'Ventas / POS',      desc: 'Punto de venta con facturas y cierre de caja diario.' },
  { icono: '📅', nombre: 'Citas y Agenda',     desc: 'Reservas online con recordatorios automáticos.' },
  { icono: '👥', nombre: 'Clientes',           desc: 'Historial, fidelización y ficha por cliente.' },
  { icono: '👔', nombre: 'Empleados',          desc: 'Planilla, comisiones y control de horarios.' },
  { icono: '🛍️', nombre: 'Productos',         desc: 'Catálogo de productos disponibles para venta.' },
  { icono: '✨', nombre: 'Servicios',          desc: 'Servicios con precios, duración y comisiones.' },
  { icono: '📦', nombre: 'Inventario',         desc: 'Control de stock y alertas de nivel bajo.' },
  { icono: '📊', nombre: 'Reportes',           desc: 'Estadísticas de ventas, servicios e ingresos.' },
];

export default function PreDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { tieneSuscripcion, loading: subLoading } = useSubscription();

  useEffect(() => {
    if (authLoading || subLoading) return;

    // No logueado → login
    if (!user) {
      router.replace('/auth/login');
      return;
    }

    // Ya pagó → dashboard real
    if (tieneSuscripcion) {
      router.replace('/dashboard');
    }
  }, [user, tieneSuscripcion, authLoading, subLoading, router]);

  // Cargando
  if (authLoading || subLoading) {
    return (
      <div style={{ minHeight:'100vh', background:'#030712', display:'flex', alignItems:'center', justifyContent:'center' }}>
        <div style={{ textAlign:'center' }}>
          <div style={{
            width: 48, height: 48,
            border: '3px solid #1f2937',
            borderTop: '3px solid #ec4899',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
            margin: '0 auto 16px',
          }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          <p style={{ color:'#6b7280' }}>Verificando suscripción...</p>
        </div>
      </div>
    );
  }

  if (!user || tieneSuscripcion) return null;

  return (
    <main style={{ minHeight:'100vh', background:'#030712', color:'#fff' }}>

      {/* ── NAVBAR ── */}
      <header style={{
        borderBottom: '1px solid #1f2937',
        background: 'rgba(17,24,39,0.8)',
        backdropFilter: 'blur(8px)',
        padding: '16px 32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{
            width:32, height:32, borderRadius:8,
            background:'linear-gradient(135deg,#ec4899,#8b5cf6)',
          }} />
          <span style={{ fontWeight:700, fontSize:18 }}>
            Glamora <span style={{ color:'#ec4899' }}>Suites</span>
          </span>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:16 }}>
          <span style={{ color:'#9ca3af', fontSize:14 }}>
            Hola, <strong style={{ color:'#fff' }}>{user.nombre}</strong>
          </span>
          <button
            onClick={() => { localStorage.removeItem('token'); localStorage.removeItem('user'); window.location.href='/auth/login'; }}
            style={{ background:'#1f2937', border:'1px solid #374151', color:'#9ca3af', padding:'6px 14px', borderRadius:8, cursor:'pointer', fontSize:14 }}
          >
            Salir
          </button>
        </div>
      </header>

      <div style={{ maxWidth:1100, margin:'0 auto', padding:'60px 24px' }}>

        {/* ── HERO ── */}
        <div style={{ textAlign:'center', marginBottom:60 }}>
          <div style={{
            display:'inline-flex', alignItems:'center', gap:8,
            background:'rgba(236,72,153,0.1)', border:'1px solid rgba(236,72,153,0.2)',
            borderRadius:999, padding:'6px 16px', marginBottom:24,
          }}>
            <div style={{ width:8, height:8, borderRadius:'50%', background:'#ec4899' }} />
            <span style={{ color:'#ec4899', fontSize:13, fontWeight:500 }}>Plan disponible · $40/mes</span>
          </div>

          <h2 style={{ fontSize:42, fontWeight:800, lineHeight:1.2, margin:'0 0 16px' }}>
            Todo lo que necesita{' '}
            <span style={{
              background:'linear-gradient(135deg,#ec4899,#8b5cf6)',
              WebkitBackgroundClip:'text',
              WebkitTextFillColor:'transparent',
            }}>
              tu salón
            </span>
          </h2>

          <p style={{ color:'#9ca3af', fontSize:17, maxWidth:560, margin:'0 auto 36px' }}>
            Un solo plan que incluye todos los módulos. Sin costos ocultos.
            Cancela cuando quieras.
          </p>

          <button
            onClick={() => router.push('/pre-dashboard/contratar/basico')}
            style={{
              padding:'14px 40px',
              background:'linear-gradient(135deg,#ec4899,#8b5cf6)',
              color:'#fff',
              border:'none',
              borderRadius:12,
              fontSize:17,
              fontWeight:700,
              cursor:'pointer',
              boxShadow:'0 10px 30px rgba(236,72,153,0.3)',
            }}
          >
            🚀 Contratar ahora
          </button>
        </div>

        {/* ── GRID MÓDULOS ── */}
        <div style={{
          display:'grid',
          gridTemplateColumns:'repeat(auto-fill, minmax(240px, 1fr))',
          gap:20,
          marginBottom:60,
        }}>
          {MODULOS.map(m => (
            <div key={m.nombre} style={{
              background:'#111827',
              border:'1px solid #1f2937',
              borderRadius:16,
              padding:24,
              position:'relative',
              transition:'transform 0.2s',
            }}
            onMouseEnter={e => (e.currentTarget.style.transform='scale(1.02)')}
            onMouseLeave={e => (e.currentTarget.style.transform='scale(1)')}
            >
              {/* Badge */}
              <span style={{
                position:'absolute', top:14, right:14,
                background:'rgba(16,185,129,0.1)', border:'1px solid rgba(16,185,129,0.2)',
                color:'#10b981', fontSize:11, borderRadius:999, padding:'2px 8px',
              }}>
                ✓ Incluido
              </span>

              <div style={{ fontSize:32, marginBottom:12 }}>{m.icono}</div>
              <h3 style={{ color:'#fff', fontWeight:700, fontSize:16, margin:'0 0 8px' }}>{m.nombre}</h3>
              <p style={{ color:'#6b7280', fontSize:14, margin:0, lineHeight:1.6 }}>{m.desc}</p>
            </div>
          ))}
        </div>

        {/* ── CTA FINAL ── */}
        <div style={{
          background:'linear-gradient(135deg,rgba(236,72,153,0.1),rgba(139,92,246,0.1))',
          border:'1px solid rgba(236,72,153,0.2)',
          borderRadius:20,
          padding:'48px 40px',
          textAlign:'center',
        }}>
          <h3 style={{ fontSize:28, fontWeight:800, margin:'0 0 12px' }}>¿Listo para empezar?</h3>
          <p style={{ color:'#9ca3af', margin:'0 0 32px', maxWidth:500, marginLeft:'auto', marginRight:'auto' }}>
            Activa tu cuenta hoy y comienza a gestionar tu salón de forma profesional.
          </p>
          <button
            onClick={() => router.push('/pre-dashboard/contratar/basico')}
            style={{
              padding:'14px 36px',
              background:'#fff',
              color:'#030712',
              border:'none',
              borderRadius:12,
              fontSize:16,
              fontWeight:700,
              cursor:'pointer',
            }}
          >
            💳 Contratar Glamora Suites — $40/mes
          </button>
          <p style={{ color:'#4b5563', fontSize:13, marginTop:14, marginBottom:0 }}>
            Pago seguro con Wompi · Renovación mensual automática
          </p>
        </div>
      </div>
    </main>
  );
}