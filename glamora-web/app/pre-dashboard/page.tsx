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

    if (!user) {
      router.replace('/auth/login');
      return;
    }

    if (tieneSuscripcion) {
      router.replace('/dashboard');
      return;
    }
  }, [user, tieneSuscripcion, authLoading, subLoading, router]);

  if (authLoading || subLoading) {
    return (
      <div style={{ display:'flex',justifyContent:'center',alignItems:'center',minHeight:'100vh' }}>
        <p>Verificando suscripción...</p>
      </div>
    );
  }

  if (!user) return null;
  if (tieneSuscripcion) return null;

  const modulos = [
    { nombre:'Ventas', icono:'💰', descripcion:'Facturación y punto de venta con categorías visuales' },
    { nombre:'Clientes', icono:'👥', descripcion:'Gestión de clientes y fidelización' },
    { nombre:'Citas', icono:'📅', descripcion:'Agenda de citas con notificaciones automáticas' },
    { nombre:'Empleados', icono:'👔', descripcion:'Registro de empleados y planillas' },
    { nombre:'Productos', icono:'🛍️', descripcion:'Catálogo de productos para venta' },
    { nombre:'Servicios', icono:'✨', descripcion:'Servicios de belleza con precios y comisiones' },
    { nombre:'Inventario', icono:'📦', descripcion:'Control de stock de productos' },
    { nombre:'Reportes', icono:'📊', descripcion:'Análisis y métricas del negocio' },
  ];

  return (
    <main style={{ padding:40, background:'#f9fafb', minHeight:'100vh' }}>
      <h1 style={{ fontSize:42, fontWeight:'bold', marginBottom:20 }}>
        Bienvenido a Glamora Suites 💅
      </h1>

      <p style={{ marginBottom:40 }}>
        Activa tu suscripción para comenzar a utilizar el sistema.
      </p>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:24 }}>
        {modulos.map(m => (
          <div key={m.nombre} style={{ background:'#fff', padding:24, borderRadius:16 }}>
            <div style={{ fontSize:36 }}>{m.icono}</div>
            <h3>{m.nombre}</h3>
            <p>{m.descripcion}</p>
          </div>
        ))}
      </div>

      <div style={{ textAlign:'center', marginTop:50 }}>
        <button
          onClick={() => router.push('/pre-dashboard/contratar/basico')}
          style={{
            padding:'16px 40px',
            background:'#10b981',
            color:'#fff',
            borderRadius:10,
            fontSize:18,
            cursor:'pointer'
          }}
        >
          🚀 Contratar Servicio
        </button>
      </div>
    </main>
  );
}