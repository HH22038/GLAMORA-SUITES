'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthProvider';

type SubscriptionContextType = {
  tieneSuscripcion: boolean;
  blocked: boolean;
  loading: boolean;
  refresh: () => Promise<void>;
};

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();

  const [tieneSuscripcion, setTieneSuscripcion] = useState<boolean>(false);
  const [blocked, setBlocked] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  /**
   * 🔎 VERIFICAR SUSCRIPCIÓN AUTOMÁTICAMENTE
   * (cuando el usuario hace login)
   */
  useEffect(() => {
    const verificar = async () => {
      if (!token) {
        setTieneSuscripcion(false);
        setBlocked(false);
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/subscriptions/me`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        // 403 = usuario sin suscripción (esto es NORMAL)
        if (res.status === 403) {
          setTieneSuscripcion(false);
          setBlocked(false);
          setLoading(false);
          return;
        }

        if (res.ok) {
          setTieneSuscripcion(true);
          setBlocked(false);
          setLoading(false);
          return;
        }

        setTieneSuscripcion(false);
        setBlocked(false);
        setLoading(false);
      } catch (err) {
        console.error('Error verificando suscripción:', err);
        setTieneSuscripcion(false);
        setBlocked(false);
        setLoading(false);
      }
    };

    verificar();
  }, [token]); // ✅ YA NO MARCA ROJO

  /**
   * 🔄 REFRESH MANUAL
   * (cuando regresa de Wompi)
   */
  const refresh = async () => {
    if (!token) return;

    setLoading(true);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/subscriptions/me`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.ok) {
        setTieneSuscripcion(true);
        setBlocked(false);
      } else {
        setTieneSuscripcion(false);
        setBlocked(false);
      }
    } catch (err) {
      console.error('Error refrescando:', err);
    }

    setLoading(false);
  };

  return (
    <SubscriptionContext.Provider
      value={{
        tieneSuscripcion,
        blocked,
        loading,
        refresh,
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) throw new Error('useSubscription debe usarse dentro de SubscriptionProvider');
  return ctx;
}