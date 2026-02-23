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
  const { blocked, loading: subLoading } = useSubscription();

  // 👇 evita que el redirect corra 2 veces (StrictMode)
  const alreadyChecked = useRef(false);

  useEffect(() => {
    if (authLoading || subLoading) return;
    if (alreadyChecked.current) return;

    alreadyChecked.current = true;

    // ❌ No autenticado → login
    if (!user || !token) {
      router.replace('/auth/login'); // ⚠️ replace, NO push
      return;
    }

    // ❌ Suscripción bloqueada
    if (requireSubscription && blocked) {
      router.replace('/suscripcion-bloqueada'); // ⚠️ replace
      return;
    }
  }, [user, token, blocked, authLoading, subLoading, requireSubscription, router]);

  // ⏳ Mientras valida sesión
  if (authLoading || subLoading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>💅</div>
          <p style={{ color: '#6b7280', fontSize: 18 }}>Cargando Glamora...</p>
        </div>
      </div>
    );
  }

  // 🚫 No renderizar nada si no cumple (evita parpadeos)
  if (!user || !token) return null;
  if (requireSubscription && blocked) return null;

  return <>{children}</>;
}
