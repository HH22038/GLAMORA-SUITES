'use client';
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthProvider';

interface Suscripcion {
  id: number;
  sucursal_nombre: string;
  sucursal_id?: number;
  status: string;
  plan: string;
  paid_at: string;
}

interface SubscriptionContextType {
  tieneSuscripcion: boolean;
  suscripciones: Suscripcion[];
  loading: boolean;
  blocked: boolean;
  subscriptionWarning: boolean;
  verificarSuscripcion: () => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextType>({
  tieneSuscripcion: false,
  suscripciones: [],
  loading: true,
  blocked: false,
  subscriptionWarning: false,
  verificarSuscripcion: async () => {},
});

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const { token, user } = useAuth();
  const [tieneSuscripcion, setTieneSuscripcion] = useState(false);
  const [suscripciones, setSuscripciones] = useState<Suscripcion[]>([]);
  const [loading, setLoading] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [subscriptionWarning, setSubscriptionWarning] = useState(false);

  const verificarSuscripcion = async () => {
    if (!token || !user) {
      setTieneSuscripcion(false);
      setSuscripciones([]);
      setBlocked(false);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/subscriptions/status`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (res.status === 403) {
        const data = await res.json();

        if (data.blocked) {
          setBlocked(true);
          setTieneSuscripcion(false);
          setSuscripciones([]);
        }

        return;
      }

      if (res.ok) {
        const data = await res.json();
        setTieneSuscripcion(data.tieneSuscripcion || false);
        setSuscripciones(data.suscripciones || []);
        setBlocked(false);
      } else {
        setTieneSuscripcion(false);
        setSuscripciones([]);
      }

    } catch (error) {
      console.error('Error verificando suscripción:', error);
      setTieneSuscripcion(false);
      setSuscripciones([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    verificarSuscripcion();
  }, [token, user]);

  return (
    <SubscriptionContext.Provider
      value={{
        tieneSuscripcion,
        suscripciones,
        loading,
        blocked,
        subscriptionWarning,
        verificarSuscripcion
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  return useContext(SubscriptionContext);
}
