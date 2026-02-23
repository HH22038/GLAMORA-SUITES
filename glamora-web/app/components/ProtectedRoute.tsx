'use client';

import React, { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/providers/AuthProvider';
import { useSubscription } from '@/app/providers/SubscriptionProvider';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireSubscription?: boolean;
}

export default function ProtectedRoute({
  children,
  requireSubscription = false,
}: ProtectedRouteProps) {
  const router = useRouter();
  const { user, token, loading: authLoading } = useAuth();
  const { tieneSuscripcion, blocked, loading: subLoading } = useSubscription();

  const alreadyChecked = useRef(false);

  useEffect(() => {
    if (authLoading || subLoading) return;
    if (alreadyChecked.current) return;

    alreadyChecked.current = true;

    // No autenticado → login
    if (!user || !token) {
      router.replace('/auth/login');
      return;
    }

    // Suscripción bloqueada (pago vencido) → pantalla de bloqueo
    if (requireSubscription && blocked) {
      router.replace('/suscripcion-bloqueada');
      return;
    }

    // Requiere suscripción pero no tiene → predashboard a pagar
    if (requireSubscription && !tieneSuscripcion) {
      router.replace('/pre-dashboard');
      return;
    }
  }, [user, token, blocked, tieneSuscripcion, authLoading, subLoading, requireSubscription, router]);

  // Cargando sesión
  if (authLoading || subLoading) {
    return (
      <div style={{ display:'flex', justifyContent:'center', alignItems:'center', minHeight:'100vh', background:'#030712' }}>
        <div style={{ textAlign:'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>💅</div>
          <p style={{ color:'#9ca3af', fontSize: 18 }}>Cargando Glamora...</p>
        </div>
      </div>
    );
  }

  if (!user || !token) return null;
  if (requireSubscription && (blocked || !tieneSuscripcion)) return null;

  return <>{children}</>;
}