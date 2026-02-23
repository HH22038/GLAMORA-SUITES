'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { loginRequest } from '@/app/lib/auth';

interface User {
  id: number;
  nombre: string;
  correo: string;
}

interface AuthContextType {
  token: string | null;
  user: User | null;
  loading: boolean;
  login: (correo: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  token: null,
  user: null,
  loading: true,
  login: async () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  /**
   * 🔁 Restaurar sesión SIN romper hidratación de Next.js
   * Se difiere al siguiente "tick" del navegador.
   */
  useEffect(() => {
    const restoreSession = () => {
      try {
        const savedToken = window.localStorage.getItem('token');
        const savedUser = window.localStorage.getItem('user');

        if (savedToken && savedUser) {
          setToken(savedToken);
          setUser(JSON.parse(savedUser));
        }
      } catch (error) {
        console.error('Error restaurando sesión:', error);
      } finally {
        setLoading(false);
      }
    };

    // 👇 esto evita el warning de React 18
    const id = setTimeout(restoreSession, 0);
    return () => clearTimeout(id);
  }, []);

  const login = async (correo: string, password: string) => {
    const res = await loginRequest(correo, password);

    if (!res.data.ok) {
      throw new Error(res.data.msg || 'Login incorrecto');
    }

    const receivedToken = res.data.token;
    const receivedUser = res.data.usuario;

    setToken(receivedToken);
    setUser(receivedUser);

    localStorage.setItem('token', receivedToken);
    localStorage.setItem('user', JSON.stringify(receivedUser));
  };

  const logout = () => {
    setToken(null);
    setUser(null);

    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider value={{ token, user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);












































/*'use client';
import React, { createContext, useContext, useState, useEffect } from 'react';

interface User {
  id: number;
  nombre: string;
  email: string;
  rol: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  loading: true,
  login: async () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Verificar si hay sesión guardada en localStorage
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          usuario: email,
          password: password 
        }),
      });

      const data = await res.json();

      console.log('📩 Respuesta del backend:', data);

      if (!res.ok || !data.ok) {
        throw new Error(data.msg || 'Error en login');
      }

      if (!data.token || !data.usuario) {
        throw new Error('Respuesta incompleta del servidor');
      }

      // Guardar en estado y localStorage
      setToken(data.token);
      setUser(data.usuario);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.usuario));

      console.log('✅ Login exitoso:', data.usuario);

    } catch (error) {
      console.error('❌ Error en login:', error);
      throw error;
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
} 
  */
