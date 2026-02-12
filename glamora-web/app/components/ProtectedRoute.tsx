'use client';
import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/providers/AuthProvider';
import { useSubscription } from '@/providers/SubscriptionProvider';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireSubscription?: boolean;
}

export default function ProtectedRoute({ children, requireSubscription = false }: ProtectedRouteProps) {
  const router = useRouter();
  const { user, token, loading: authLoading } = useAuth();
  const { tieneSuscripcion, loading: subLoading } = useSubscription();

  useEffect(() => {
    if (authLoading || subLoading) return;

    if (!user || !token) {
      router.push('/auth/login');
      return;
    }

    if (requireSubscription && !tieneSuscripcion) {
      router.push('/sin-suscripcion');
      return;
    }
  }, [user, token, tieneSuscripcion, authLoading, subLoading, requireSubscription, router]);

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
          <p style={{ color: '#6b7280', fontSize: 18 }}>Cargando...</p>
        </div>
      </div>
    );
  }

  if (!user || !token) return null;
  if (requireSubscription && !tieneSuscripcion) return null;

  return <>{children}</>;
}