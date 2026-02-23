'use client';

import React, { useState } from 'react';
import ProtectedRoute from '../components/ProtectedRoute';
import { useAuth } from '../providers/AuthProvider';

const MODULOS = [
  { icono:'💰', nombre:'Ventas',        ruta:'/dashboard/ventas' },
  { icono:'👥', nombre:'Clientes',      ruta:'/dashboard/clientes' },
  { icono:'📅', nombre:'Citas',         ruta:'/dashboard/citas' },
  { icono:'👔', nombre:'Empleados',     ruta:'/dashboard/empleados' },
  { icono:'🛍️', nombre:'Productos',    ruta:'/dashboard/productos' },
  { icono:'✨', nombre:'Servicios',     ruta:'/dashboard/servicios' },
  { icono:'📦', nombre:'Inventario',    ruta:'/dashboard/inventario' },
  { icono:'🧴', nombre:'Insumos',       ruta:'/dashboard/insumos' },
  { icono:'⭐', nombre:'Fidelidad',     ruta:'/dashboard/fidelidad' },
  { icono:'📊', nombre:'Cierres',       ruta:'/dashboard/cierres' },
  { icono:'📈', nombre:'Reportes',      ruta:'/dashboard/reportes' },
  { icono:'⚙️', nombre:'Configuración', ruta:'/dashboard/configuracion' },
];

export default function DashboardPage() {
  return (
    <ProtectedRoute requireSubscription={true}>
      <DashboardContent />
    </ProtectedRoute>
  );
}

function DashboardContent() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [moduloActivo, setModuloActivo] = useState('');

  return (
    <div style={{ minHeight:'100vh', background:'#030712', display:'flex', color:'#fff' }}>

      {/* ── SIDEBAR ── */}
      <aside style={{
        width: sidebarOpen ? 220 : 64,
        background:'#111827',
        borderRight:'1px solid #1f2937',
        display:'flex',
        flexDirection:'column',
        transition:'width 0.3s',
        flexShrink:0,
        overflow:'hidden',
      }}>
        {/* Logo */}
        <div style={{ padding:'20px 16px', borderBottom:'1px solid #1f2937', display:'flex', alignItems:'center', gap:10 }}>
          <div style={{
            width:36, height:36, borderRadius:10, flexShrink:0,
            background:'linear-gradient(135deg,#ec4899,#8b5cf6)',
            display:'flex', alignItems:'center', justifyContent:'center', fontSize:18,
          }}>
            💅
          </div>
          {sidebarOpen && (
            <span style={{ fontWeight:700, fontSize:15, whiteSpace:'nowrap' }}>
              Glamora <span style={{ color:'#ec4899' }}>Suites</span>
            </span>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{ marginLeft:'auto', background:'none', border:'none', color:'#6b7280', cursor:'pointer', fontSize:16, flexShrink:0 }}
          >
            {sidebarOpen ? '◀' : '▶'}
          </button>
        </div>

        {/* Menú */}
        <nav style={{ flex:1, padding:8, overflowY:'auto' }}>
          {MODULOS.map(m => (
            <button
              key={m.nombre}
              onClick={() => setModuloActivo(m.nombre)}
              title={m.nombre}
              style={{
                width:'100%', display:'flex', alignItems:'center', gap:10,
                padding:'10px 12px', borderRadius:10, border:'none', cursor:'pointer',
                background: moduloActivo === m.nombre ? 'rgba(236,72,153,0.15)' : 'transparent',
                color: moduloActivo === m.nombre ? '#ec4899' : '#9ca3af',
                textAlign:'left', fontSize:14, fontWeight: moduloActivo === m.nombre ? 600 : 400,
                transition:'all 0.15s', whiteSpace:'nowrap', overflow:'hidden',
                marginBottom:2,
              }}
            >
              <span style={{ fontSize:18, flexShrink:0 }}>{m.icono}</span>
              {sidebarOpen && m.nombre}
            </button>
          ))}
        </nav>

        {/* Logout */}
        <div style={{ padding:8, borderTop:'1px solid #1f2937' }}>
          <button
            onClick={logout}
            title="Cerrar sesión"
            style={{
              width:'100%', display:'flex', alignItems:'center', gap:10,
              padding:'10px 12px', borderRadius:10, border:'none', cursor:'pointer',
              background:'transparent', color:'#6b7280',
              textAlign:'left', fontSize:14, transition:'all 0.15s',
              whiteSpace:'nowrap', overflow:'hidden',
            }}
          >
            <span style={{ fontSize:18, flexShrink:0 }}>🚪</span>
            {sidebarOpen && 'Cerrar sesión'}
          </button>
        </div>
      </aside>

      {/* ── CONTENIDO PRINCIPAL ── */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>

        {/* Top bar */}
        <header style={{
          borderBottom:'1px solid #1f2937',
          background:'#111827',
          padding:'16px 28px',
          display:'flex', alignItems:'center', justifyContent:'space-between',
        }}>
          <div>
            <h1 style={{ fontSize:20, fontWeight:700, margin:0 }}>
              {moduloActivo ? `${MODULOS.find(m=>m.nombre===moduloActivo)?.icono} ${moduloActivo}` : '🏠 Panel Principal'}
            </h1>
            <p style={{ color:'#6b7280', fontSize:13, margin:0, marginTop:2 }}>
              Bienvenido, <strong style={{ color:'#d1d5db' }}>{user?.nombre}</strong>
            </p>
          </div>
          <div style={{
            width:38, height:38, borderRadius:'50%',
            background:'rgba(236,72,153,0.2)', border:'1px solid rgba(236,72,153,0.3)',
            display:'flex', alignItems:'center', justifyContent:'center',
            color:'#ec4899', fontWeight:700, fontSize:16,
          }}>
            {user?.nombre?.charAt(0).toUpperCase() || 'U'}
          </div>
        </header>

        {/* Área de trabajo */}
        <main style={{ flex:1, padding:28, overflowY:'auto' }}>
          {!moduloActivo ? (
            /* Vista inicial: resumen */
            <div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))', gap:16, marginBottom:32 }}>
                {[
                  { label:'Ventas hoy',    valor:'$0.00',  color:'#10b981' },
                  { label:'Citas hoy',     valor:'0',      color:'#3b82f6' },
                  { label:'Clientes',      valor:'0',      color:'#8b5cf6' },
                  { label:'Empleados',     valor:'0',      color:'#ec4899' },
                ].map(stat => (
                  <div key={stat.label} style={{
                    background:'#111827', border:'1px solid #1f2937',
                    borderRadius:14, padding:'20px 24px',
                  }}>
                    <p style={{ color:'#6b7280', fontSize:13, margin:'0 0 8px' }}>{stat.label}</p>
                    <p style={{ color:stat.color, fontSize:28, fontWeight:700, margin:0 }}>{stat.valor}</p>
                  </div>
                ))}
              </div>

              <div style={{ background:'#111827', border:'1px solid #1f2937', borderRadius:16, padding:32, textAlign:'center' }}>
                <div style={{ fontSize:48, marginBottom:16 }}>🎉</div>
                <h3 style={{ fontSize:22, fontWeight:700, margin:'0 0 10px' }}>¡Tu sistema está activo!</h3>
                <p style={{ color:'#6b7280', margin:0 }}>
                  Selecciona un módulo del menú lateral para comenzar.
                </p>
              </div>
            </div>
          ) : (
            /* Vista de módulo seleccionado */
            <div style={{
              background:'#111827', border:'1px solid #1f2937',
              borderRadius:16, padding:48, textAlign:'center',
            }}>
              <div style={{ fontSize:56, marginBottom:16 }}>
                {MODULOS.find(m => m.nombre === moduloActivo)?.icono}
              </div>
              <h3 style={{ fontSize:24, fontWeight:700, margin:'0 0 12px' }}>{moduloActivo}</h3>
              <p style={{ color:'#6b7280', marginBottom:24 }}>
                Este módulo está en desarrollo. Pronto estará disponible.
              </p>
              <div style={{
                display:'inline-flex', alignItems:'center', gap:8,
                background:'#1f2937', borderRadius:999, padding:'6px 16px',
              }}>
                <div style={{ width:8, height:8, borderRadius:'50%', background:'#f59e0b' }} />
                <span style={{ color:'#f59e0b', fontSize:13 }}>En desarrollo</span>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}