'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import ModuleCard from '../components/ModuleCard';
import { useAuth } from '../providers/AuthProvider';

type Module = {
  title: string;
  description: string;
  emoji?: string;
  accent?: string;
};

export default function PreDashboardPage() {
  const { token } = useAuth();
  const router = useRouter();

  // estado de selección + modal abierto
  const [selected, setSelected] = useState<Module | null>(null);
  const [open, setOpen] = useState(false);

  // si no hay token, redirigir al login
  useEffect(() => {
    if (!token) {
      router.push('/auth/login');
    }
  }, [token, router]);

  // ✅ Controlar overflow del body de forma segura (evita el error ESLint)
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  // lista de módulos
  const modules: Module[] = [
    { title: 'Ventas', description: 'Registro de facturas, caja y ticket', emoji: '💳', accent: '#0ea5a4' },
    { title: 'Clientes', description: 'Ficha de clientes y fidelidad', emoji: '🧾', accent: '#f97316' },
    { title: 'Citas', description: 'Agendar y administrar citas', emoji: '📅', accent: '#60a5fa' },
    { title: 'Empleados', description: 'Roles, permisos y comisiones', emoji: '🧑‍💼', accent: '#a78bfa' },
    { title: 'Inventario', description: 'Productos para venta y control', emoji: '📦', accent: '#34d399' },
    { title: 'Insumos', description: 'Control de insumos (toallas, algodón...)', emoji: '🧻', accent: '#f472b6' },
    { title: 'Dashboard', description: 'Comparativas mensuales y KPIs', emoji: '📊', accent: '#ef4444' },
    { title: 'Configuración', description: 'Datos del salón, logo, sucursales', emoji: '⚙️', accent: '#64748b' },
    { title: 'Cierres', description: 'Cierre diario y PDF profesional', emoji: '🧾', accent: '#f59e0b' },
    { title: 'Fidelidad', description: 'Programa de puntos y premios', emoji: '🎁', accent: '#10b981' },
  ];

  function openModule(m: Module) {
    setSelected(m);
    setOpen(true);
  }

  function closeModal() {
    setOpen(false);
    // dejamos selected por 240ms para que la animación pueda terminar (opcional)
    setTimeout(() => setSelected(null), 240);
  }

  return (
    <main style={{ padding: 28 }}>
      <h1 style={{ marginBottom: 8, fontSize: 32, fontWeight: 800 }}>Bienvenido a Glamora Suites</h1>
      <p style={{ color: '#6b7280', marginBottom: 20 }}>
        Explora los módulos disponibles. Para comenzar a usar el sistema completa la contratación.
      </p>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: 14,
        marginBottom: 22
      }}>
        {modules.map((m) => (
          <ModuleCard
            key={m.title}
            title={m.title}
            description={m.description}
            emoji={m.emoji}
            accent={m.accent}
            onClick={() => openModule(m)}
          />
        ))}
      </div>

      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <button
          onClick={() => router.push('/pre-dashboard/contratar')}
          style={{
            padding: '12px 18px',
            background: '#111827',
            color: '#fff',
            borderRadius: 8,
            fontWeight: 700
          }}
        >
          Contratar Servicio
        </button>

        <button
          onClick={() => router.push('/')}
          style={{
            padding: '10px 14px',
            background: '#fff',
            border: '1px solid #e5e7eb',
            color: '#111827',
            borderRadius: 8
          }}
        >
          Volver
        </button>
      </div>

      {/* --------- MODAL CENTRADO (overlay) --------- */}
      { (open && selected) && (
        <div
          aria-modal="true"
          role="dialog"
          onClick={closeModal}
          style={{
            position: 'fixed',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            background: 'rgba(15,23,42,0.45)',
            padding: 20,
            transition: 'opacity .18s ease'
          }}
        >
          {/* Card contenedor: evita que el click interno cierre el modal */}
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(920px, 95%)',
              maxWidth: 920,
              borderRadius: 16,
              background: 'linear-gradient(180deg, rgba(255,255,255,0.99), rgba(250,250,250,0.99))',
              boxShadow: '0 30px 80px rgba(2,6,23,0.45)',
              padding: 26,
              transformStyle: 'preserve-3d',
              // efecto 3D / pop-out
              transform: open ? 'translateZ(0) scale(1) translateY(0)' : 'translateZ(-80px) scale(0.96) translateY(8px)',
              transition: 'transform .26s cubic-bezier(.2,.9,.2,1), opacity .22s ease',
              opacity: open ? 1 : 0
            }}
          >
            <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
              <div style={{
                width: 60,
                height: 60,
                borderRadius: 12,
                background: selected.accent || '#0ea5a4',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontSize: 28,
                boxShadow: '0 8px 22px rgba(2,6,23,0.18)'
              }}>
                {selected.emoji}
              </div>

              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 22 }}>{selected.title}</h2>
                    <div style={{ color: '#6b7280', marginTop: 6 }}>{selected.description}</div>
                  </div>

                  <div style={{ marginLeft: 12 }}>
                    <button onClick={closeModal} style={{
                      border: 'none',
                      background: 'transparent',
                      fontSize: 16,
                      color: '#6b7280',
                      cursor: 'pointer',
                      padding: 8
                    }}>✕</button>
                  </div>
                </div>

                <div style={{ marginTop: 18, color: '#374151', lineHeight: 1.6 }}>
                  <p style={{ marginTop: 0 }}>
                    Aquí va una descripción <strong>extendida</strong> de <strong>{selected.title}</strong>. Explicación más profunda del módulo,
                    beneficios, pasos iniciales y ejemplos de uso. Puedes completar esto desde el panel de configuración para cada salón.
                  </p>

                  <p style={{ marginTop: 8 }}>
                    Ejemplos rápidos:
                    <ul style={{ marginTop: 6 }}>
                      <li>Cómo registrar una venta con ticket y devolución.</li>
                      <li>Cómo crear una ficha de cliente y asignar puntos de fidelidad.</li>
                      <li>Ejemplo de cierre diario y envío automático por correo.</li>
                    </ul>
                  </p>
                </div>

                <div style={{ marginTop: 14, display: 'flex', gap: 10 }}>
                  <button onClick={closeModal} style={{
                    padding: '10px 14px',
                    borderRadius: 8,
                    background: '#fff',
                    border: '1px solid #e5e7eb',
                    cursor: 'pointer'
                  }}>Volver</button>

                  <button onClick={() => router.push('/pre-dashboard/contratar')} style={{
                    padding: '10px 14px',
                    borderRadius: 8,
                    background: '#0f172a',
                    color: '#fff',
                    border: 'none',
                    cursor: 'pointer',
                    fontWeight: 700
                  }}>Contratar / Ver más</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) }
    </main>
  );
}
