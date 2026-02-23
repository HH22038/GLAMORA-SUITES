'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSubscription } from '../providers/SubscriptionProvider';
import { useAuth } from '../providers/AuthProvider';

export default function RedirectPage() {
  const router  = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { refresh, tieneSuscripcion, loading: subLoading } = useSubscription();

  useEffect(() => {
    if (authLoading) return;

    // No está logueado → mandarlo a login
    if (!user) {
      router.replace('/auth/login');
      return;
    }

    // Llamar refresh para verificar si Wompi procesó el pago
    refresh();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user]);

  useEffect(() => {
    if (subLoading) return;

    if (tieneSuscripcion) {
      // ✅ Pago confirmado → Dashboard real
      router.replace('/dashboard');
    } else {
      // ❌ Pago no procesado aún → volver al predashboard
      router.replace('/pre-dashboard');
    }
  }, [subLoading, tieneSuscripcion, router]);

  return (
    <div style={{
      minHeight: '100vh',
      background: '#030712',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 20,
    }}>
      {/* Spinner */}
      <div style={{
        width: 56,
        height: 56,
        border: '3px solid #374151',
        borderTop: '3px solid #ec4899',
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite',
      }} />

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      <h2 style={{ color: '#fff', fontSize: 20, fontWeight: 600, margin: 0 }}>
        Verificando tu pago...
      </h2>
      <p style={{ color: '#6b7280', margin: 0 }}>
        Un momento, estamos procesando tu suscripción.
      </p>
    </div>
  );
}