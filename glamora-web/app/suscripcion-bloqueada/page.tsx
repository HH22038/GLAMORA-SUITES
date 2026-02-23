'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '../providers/AuthProvider';

export default function SuscripcionBloqueadaPage() {
  const router = useRouter();
  const { user, logout } = useAuth();

  return (
    <main style={{
      minHeight:'100vh',
      background:'#030712',
      display:'flex',
      alignItems:'center',
      justifyContent:'center',
      padding:24,
    }}>
      <div style={{
        maxWidth:480,
        width:'100%',
        background:'#111827',
        border:'1px solid #374151',
        borderRadius:20,
        padding:48,
        textAlign:'center',
      }}>
        <div style={{ fontSize:56, marginBottom:20 }}>🔒</div>

        <h1 style={{ color:'#fff', fontSize:26, fontWeight:700, margin:'0 0 12px' }}>
          Suscripción vencida
        </h1>

        <p style={{ color:'#9ca3af', fontSize:15, lineHeight:1.6, margin:'0 0 32px' }}>
          Hola <strong style={{ color:'#fff' }}>{user?.nombre}</strong>, tu suscripción
          ha vencido o no pudo procesarse el pago automático.
          Renueva para seguir usando Glamora Suites.
        </p>

        <div style={{
          background:'rgba(239,68,68,0.1)',
          border:'1px solid rgba(239,68,68,0.2)',
          borderRadius:12, padding:16, marginBottom:32,
        }}>
          <p style={{ color:'#f87171', fontSize:14, margin:0 }}>
            ⚠️ Tu acceso al sistema está suspendido hasta que regularices el pago.
          </p>
        </div>

        <button
          onClick={() => router.push('/pre-dashboard/contratar/basico')}
          style={{
            width:'100%',
            padding:'14px',
            background:'linear-gradient(135deg,#ec4899,#8b5cf6)',
            color:'#fff',
            border:'none',
            borderRadius:12,
            fontSize:16,
            fontWeight:600,
            cursor:'pointer',
            marginBottom:12,
          }}
        >
          💳 Renovar suscripción
        </button>

        <button
          onClick={logout}
          style={{
            width:'100%',
            padding:'12px',
            background:'transparent',
            color:'#6b7280',
            border:'1px solid #374151',
            borderRadius:12,
            fontSize:14,
            cursor:'pointer',
          }}
        >
          Cerrar sesión
        </button>
      </div>
    </main>
  );
}