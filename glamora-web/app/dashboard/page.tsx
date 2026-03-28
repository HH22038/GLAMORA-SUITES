'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import ModuloAgenda from './ModuloAgenda';
import ModuloServicios from './ModuloServicios';
import ModuloClientes from './ModuloClientes';
import ModuloEmpleados from './ModuloEmpleados';
import ModuloCobrar from './ModuloCobrar';
import ModuloProductos    from './ModuloProductos';
import ModuloInventario   from './ModuloInventario';
import ModuloPlanilla     from './ModuloPlanilla';
import ModuloCierres      from './ModuloCierres';
import ModuloReportes     from './ModuloReportes';
import ModuloConfiguracion from './ModuloConfiguracion';
import ProtectedRoute from '../components/ProtectedRoute';
import { useAuth } from '../providers/AuthProvider';
import { useRouter } from 'next/navigation';
import CampanaNotificaciones from '../components/CampanaNotificaciones';


type ModuloKey =
  | 'home' | 'ventas' | 'agenda' | 'clientes' | 'empleados'
  | 'servicios' | 'productos' | 'inventario' | 'insumos'
  | 'cobrar' | 'planilla' | 'cierres' | 'reportes' | 'configuracion';

interface Modulo { key: ModuloKey; label: string; emoji: string; gradient: string; glow: string; desc: string; }
interface Sucursal { id: number; nombre: string; }
type Tema = typeof TEMA_OSC;

const MODULOS: Modulo[] = [
  { key:'home',          label:'Dashboard',  emoji:'📊', gradient:'linear-gradient(145deg,#f472b6,#ec4899)', glow:'rgba(236,72,153,0.30)',  desc:'Resumen del negocio' },
  { key:'cobrar',        label:'Cobrar',     emoji:'💳', gradient:'linear-gradient(145deg,#34d399,#10b981)', glow:'rgba(16,185,129,0.30)',  desc:'Punto de venta y facturación' },
  { key:'agenda',        label:'Agenda',     emoji:'📅', gradient:'linear-gradient(145deg,#60a5fa,#3b82f6)', glow:'rgba(59,130,246,0.30)',  desc:'Citas y calendario del salón' },
  { key:'clientes',      label:'Clientes',   emoji:'👥', gradient:'linear-gradient(145deg,#a78bfa,#8b5cf6)', glow:'rgba(139,92,246,0.30)',  desc:'Base de clientes y fidelidad' },
  { key:'empleados',     label:'Equipo',     emoji:'👔', gradient:'linear-gradient(145deg,#fbbf24,#f59e0b)', glow:'rgba(245,158,11,0.30)',  desc:'Personal, roles y comisiones' },
  { key:'servicios',     label:'Servicios',  emoji:'✨', gradient:'linear-gradient(145deg,#e879f9,#d946ef)', glow:'rgba(217,70,239,0.30)',  desc:'Catálogo de servicios' },
  { key:'productos',     label:'Productos',  emoji:'🛍️', gradient:'linear-gradient(145deg,#fb923c,#f97316)', glow:'rgba(249,115,22,0.30)',  desc:'Productos para venta directa' },
  { key:'inventario',    label:'Inventario', emoji:'📦', gradient:'linear-gradient(145deg,#22d3ee,#06b6d4)', glow:'rgba(6,182,212,0.30)',   desc:'Control de stock' },
  { key:'insumos',       label:'Insumos',    emoji:'🧴', gradient:'linear-gradient(145deg,#4ade80,#22c55e)', glow:'rgba(34,197,94,0.30)',   desc:'Materiales de uso interno' },
  { key:'planilla',      label:'Planilla',   emoji:'💼', gradient:'linear-gradient(145deg,#f87171,#ef4444)', glow:'rgba(239,68,68,0.30)',   desc:'Nómina y comisiones' },
  { key:'cierres',       label:'Cierres',    emoji:'🗂️', gradient:'linear-gradient(145deg,#818cf8,#6366f1)', glow:'rgba(99,102,241,0.30)',  desc:'Cierre de caja diario' },
  { key:'reportes',      label:'Reportes',   emoji:'📈', gradient:'linear-gradient(145deg,#fb7185,#f43f5e)', glow:'rgba(244,63,94,0.30)',   desc:'Estadísticas e informes' },
  { key:'configuracion', label:'Config',     emoji:'⚙️', gradient:'linear-gradient(145deg,#94a3b8,#64748b)', glow:'rgba(100,116,139,0.30)', desc:'Sucursales, usuarios y sistema' },
];

const FUNCIONES_MODULO: Record<string, string[]> = {
  ventas:        ['Seleccionar servicios por categoría','Agregar productos','Múltiples métodos de pago','Generar factura electrónica DTE'],
  agenda:        ['Calendario interactivo','Agendar citas con cliente y empleado','Recordatorios automáticos','Vista día / semana / mes'],
  clientes:      ['Alta de clientes con DUI','Historial de servicios','Programa de fidelidad y puntos','Estadísticas por cliente'],
  empleados:     ['Expediente digital','Configuración de comisiones','Control de ISSS / AFP','Asignación de roles y permisos'],
  servicios:     ['Crear categorías (Cabello, Uñas, etc.)','Servicios por categoría con precio','Duración y comisión por servicio','Vincular insumos'],
  productos:     ['Catálogo de productos para venta','Precios y stock','Categorías de productos','Integración con POS'],
  inventario:    ['Control de existencias','Alertas de stock bajo','Entradas y salidas','Historial de movimientos'],
  insumos:       ['Registro de materiales internos','Costo por servicio','Consumo por período','Control por sucursal'],
  planilla:      ['Cálculo automático de comisiones','Deducciones ISSS / AFP','Bonos y descuentos manuales','Historial de pagos'],
  cierres:       ['Cuadre de caja al cierre','Efectivo vs sistema','Reporte en PDF','Historial de cierres'],
  reportes:      ['Ventas por período','Servicios más vendidos','Rendimiento por empleado','Exportar Excel / PDF'],
  configuracion: ['Datos de sucursal y logo','Gestión de usuarios y roles','Agregar sucursales','Facturación electrónica El Salvador'],
};

const BLUR = 'blur(14px)';
const IDLE_TIMEOUT = 60000;

// ── MODO CLARO — gris pale glass en nav, blanco en cards ──
const TEMA_CLR = {
  sidebar:    'rgba(200,195,210,0.45)',   // gris pale glass
  border:     'rgba(255,255,255,0.30)',
  card:       'rgba(255,255,255,0.82)',   // blanco limpio
  inner:      'rgba(248,246,252,0.75)',
  shadow:     '0 2px 18px rgba(120,80,130,0.10)',
  text:       '#1e0a18',                  // texto oscuro para cards
  sub:        '#8a5060',
  iconBg:     'rgba(192,108,132,0.10)',
  labelAct:   '#c06c84',
  banner:     'linear-gradient(135deg,#c06c84 0%,#6c5b7b 55%,#355c7d 100%)',
  overlay:    'linear-gradient(160deg,rgba(255,228,218,0.68) 0%,rgba(245,215,230,0.62) 50%,rgba(215,222,242,0.60) 100%)',
  accentBtn:  '#c06c84',
  notifDot:   '#f67280',
  avatarGrad: 'linear-gradient(135deg,#f67280,#c06c84)',
  lengueta:   'rgba(192,108,132,0.82)',
  lenguetaHv: 'rgba(192,108,132,1.0)',
  tabColor:   '#c06c84',
  navText:    '#1e1a2e',                  // texto oscuro en nav glass claro
  navSub:     'rgba(80,60,100,0.70)',
};

// ── MODO OSCURO — sin cambios ─────────────────────────────
const TEMA_OSC = {
  sidebar:    'rgba(18,12,38,0.68)',
  border:     'rgba(90,70,130,0.38)',
  card:       'rgba(22,14,45,0.70)',
  inner:      'rgba(14,8,30,0.62)',
  shadow:     '0 4px 28px rgba(10,5,30,0.40)',
  text:       '#ede9ff',
  sub:        'rgba(190,165,225,0.58)',
  iconBg:     'rgba(90,70,130,0.22)',
  labelAct:   '#a78bfa',
  banner:     'linear-gradient(135deg,#0d0826 0%,#1e1048 40%,#2d1b69 70%,#1a3a5c 100%)',
  overlay:    'linear-gradient(160deg,rgba(10,5,25,0.72) 0%,rgba(30,16,72,0.68) 50%,rgba(18,35,60,0.75) 100%)',
  accentBtn:  '#7c3aed',
  notifDot:   '#8b5cf6',
  avatarGrad: 'linear-gradient(135deg,#4c1d95,#1e3a5f)',
  lengueta:   'rgba(76,29,149,0.82)',
  lenguetaHv: 'rgba(76,29,149,1)',
  tabColor:   '#7c3aed',
  navText:    '#ede9ff',
  navSub:     'rgba(190,165,225,0.58)',
};

// ── SIDEBAR ──────────────────────────────────────────────
function Sidebar({ activo, onSelect, collapsed, onToggle, t, idle }: {
  activo: ModuloKey; onSelect: (k: ModuloKey) => void;
  collapsed: boolean; onToggle: () => void; t: Tema; idle: boolean;
}) {
  const [pressed, setPressed] = useState<ModuloKey | null>(null);

  return (
    <div style={{
      position: 'relative', flexShrink: 0, display: 'flex',
      opacity: idle ? 0 : 1,
      transition: 'opacity 1.5s ease',
    }}>
      <aside style={{
        // ✅ Nunca se oculta del todo — mínimo 68px con iconos
        width: collapsed ? 68 : 252,
        minWidth: collapsed ? 68 : 252,
        background: t.sidebar,
        backdropFilter: BLUR,
        WebkitBackdropFilter: BLUR,
        borderRight: `1px solid ${t.border}`,
        display: 'flex', flexDirection: 'column', flexShrink: 0,
        transition: 'width 0.30s cubic-bezier(0.4,0,0.2,1), min-width 0.30s cubic-bezier(0.4,0,0.2,1)',
        overflow: 'hidden',
      }}>

        {/* Logo — emoji centrado cuando colapsado */}
        <div style={{
          height: 64,
          padding: collapsed ? '0 8px' : '0 14px',
          borderBottom: `1px solid ${t.border}`,
          display: 'flex', alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-start',
          gap: 10, flexShrink: 0,
        }}>
          <div style={{
            width: 40, height: 40, borderRadius: 12, flexShrink: 0,
            background: 'linear-gradient(135deg,#8b5cf6,#355c7d)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 20, boxShadow: '0 4px 14px rgba(139,92,246,0.45)',
          }}>💅</div>

          {/* Texto — solo expandido */}
          {!collapsed && (
            <div style={{ flex: 1, overflow: 'hidden', minWidth: 0, whiteSpace: 'nowrap' }}>
              <div style={{ fontWeight: 800, fontSize: 15, color: t.navText, lineHeight: 1.1 }}>
                Glamora <span style={{ color: t.tabColor }}>Suites</span>
              </div>
              <div style={{ fontSize: 10, color: t.navSub, marginTop: 2 }}>Panel de gestión</div>
            </div>
          )}
        </div>

        {/* Label módulos — solo expandido */}
        {!collapsed && (
          <div style={{ padding: '10px 14px 6px', flexShrink: 0 }}>
            <span style={{ fontSize: 9, fontWeight: 800, color: t.navSub, textTransform: 'uppercase', letterSpacing: 1.5 }}>
              Módulos
            </span>
          </div>
        )}

        {/* ── MÓDULOS ── */}
        <div style={{
          flex: 1, overflowY: 'auto', overflowX: 'hidden',
          padding: collapsed ? '8px 4px' : '4px 8px',
        }}>
          {collapsed ? (
            // ✅ COLAPSADO — iconos en columna centrada (como la captura)
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              {MODULOS.map(m => {
                const isActive  = activo === m.key;
                const isPressed = pressed === m.key;
                return (
                  <button
                    key={m.key}
                    onMouseDown={() => setPressed(m.key)}
                    onMouseUp={() => { setPressed(null); onSelect(m.key); }}
                    onMouseLeave={() => setPressed(null)}
                    onTouchStart={() => setPressed(m.key)}
                    onTouchEnd={() => { setPressed(null); onSelect(m.key); }}
                    title={m.label}
                    style={{
                      width: 52, height: 52, borderRadius: 16, flexShrink: 0,
                      background: m.gradient,
                      border: isActive ? '2px solid rgba(255,255,255,0.55)' : '2px solid transparent',
                      cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 24,
                      boxShadow: isActive
                        ? `0 0 0 2px ${m.glow.replace('0.30','0.65')}, 0 4px 14px ${m.glow}`
                        : isPressed ? `0 1px 4px ${m.glow}` : `0 4px 12px ${m.glow}`,
                      transform: isPressed ? 'scale(0.82) translateY(2px)' : isActive ? 'scale(1.08)' : 'scale(1)',
                      transition: isPressed ? 'transform 0.07s' : 'transform 0.28s cubic-bezier(0.34,1.56,0.64,1)',
                    }}
                  >
                    {m.emoji}
                  </button>
                );
              })}
            </div>
          ) : (
            // EXPANDIDO — grid 3 columnas con label
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 5 }}>
              {MODULOS.map(m => {
                const isActive  = activo === m.key;
                const isPressed = pressed === m.key;
                return (
                  <button
                    key={m.key}
                    onMouseDown={() => setPressed(m.key)}
                    onMouseUp={() => { setPressed(null); onSelect(m.key); }}
                    onMouseLeave={() => setPressed(null)}
                    onTouchStart={() => setPressed(m.key)}
                    onTouchEnd={() => { setPressed(null); onSelect(m.key); }}
                    title={m.desc}
                    style={{
                      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                      background: isActive ? 'rgba(139,92,246,0.15)' : 'transparent',
                      border: 'none', cursor: 'pointer', padding: '8px 2px', borderRadius: 12,
                      transform: isPressed ? 'scale(0.82) translateY(2px)' : isActive ? 'scale(1.06)' : 'scale(1)',
                      transition: isPressed ? 'transform 0.07s' : 'transform 0.28s cubic-bezier(0.34,1.56,0.64,1)',
                    }}
                  >
                    <div style={{
                      width: 54, height: 54, borderRadius: 16, background: m.gradient,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24,
                      boxShadow: isActive
                        ? `0 0 0 2.5px ${m.glow.replace('0.30','0.65')}, 0 5px 14px ${m.glow}`
                        : isPressed ? `0 1px 4px ${m.glow}` : `0 4px 12px ${m.glow}`,
                      transition: 'box-shadow 0.15s',
                    }}>{m.emoji}</div>
                    <span style={{
                      fontSize: 9, fontWeight: isActive ? 700 : 500,
                      color: isActive ? t.labelAct : t.navSub,
                      textAlign: 'center', lineHeight: 1.2, userSelect: 'none', transition: 'color 0.2s',
                    }}>{m.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Suscripción — solo expandido */}
        {!collapsed && (
          <div style={{
            margin: '10px', background: t.inner, backdropFilter: BLUR,
            border: `1px solid ${t.border}`, borderRadius: 12, padding: '10px 12px', flexShrink: 0,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3 }}>
              <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 5px rgba(16,185,129,0.6)' }} />
              <span style={{ color: t.text, fontSize: 11, fontWeight: 700 }}>Suscripción activa</span>
            </div>
            <p style={{ color: t.sub, fontSize: 10, margin: 0, lineHeight: 1.5 }}>
              Plan básico · $40/mes · Renovación automática
            </p>
          </div>
        )}

        <style>{`
          aside::-webkit-scrollbar{width:3px}
          aside::-webkit-scrollbar-track{background:transparent}
          aside::-webkit-scrollbar-thumb{background:rgba(139,92,246,0.25);border-radius:3px}
        `}</style>
      </aside>

      {/* Lengüeta lateral */}
      <button
        onClick={onToggle}
        title={collapsed ? 'Expandir menú' : 'Colapsar menú'}
        style={{
          position: 'absolute', right: -18, top: '50%',
          transform: 'translateY(-50%)', zIndex: 300,
          width: 18, height: 64,
          background: t.lengueta,
          backdropFilter: BLUR, border: 'none',
          borderRadius: '0 10px 10px 0',
          cursor: 'pointer',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          gap: 3, transition: 'background 0.2s',
          boxShadow: '2px 0 12px rgba(139,92,246,0.25)',
        }}
        onMouseEnter={e => (e.currentTarget.style.background = t.lenguetaHv)}
        onMouseLeave={e => (e.currentTarget.style.background = t.lengueta)}
      >
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: 3, height: 14, borderRadius: 99,
            background: 'rgba(255,255,255,0.90)',
            transition: 'transform 0.3s',
            transform: collapsed
              ? (i === 1 ? 'scaleY(0.5)' : `translateY(${i === 0 ? '3px' : '-3px'})`)
              : 'none',
          }} />
        ))}
      </button>
    </div>
  );
}

// ── TOPBAR ────────────────────────────────────────────────
function Topbar({ activo, user, sucursales, sucursalId, onSucursal, dark, onTheme, onLogout, t, idle }: {
  activo: ModuloKey; user: { nombre: string } | null;
  sucursales: Sucursal[]; sucursalId: number; onSucursal: (id: number) => void;
  dark: boolean; onTheme: () => void; onLogout: () => void; t: Tema; idle: boolean;
}) {
  const m = MODULOS.find(x => x.key === activo)!;
  const today = new Date().toLocaleDateString('es-SV', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <header style={{
      background: t.sidebar,
      backdropFilter: BLUR, WebkitBackdropFilter: BLUR,
      borderBottom: `1px solid ${t.border}`,
      padding: '0 20px', height: 64,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      position: 'sticky', top: 0, zIndex: 200, gap: 16,
      boxShadow: t.shadow,
      opacity: idle ? 0 : 1,
      transition: 'opacity 1.5s ease',
    }}>

      {/* Módulo activo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        <div style={{
          width: 34, height: 34, borderRadius: 10, flexShrink: 0,
          background: m.gradient,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 17, boxShadow: `0 3px 10px ${m.glow}`,
        }}>{m.emoji}</div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 800, fontSize: 14, color: t.navText, lineHeight: 1.1 }}>{m.label}</div>
          <div style={{ fontSize: 10, color: t.navSub, textTransform: 'capitalize' }}>{today}</div>
        </div>
      </div>

      {/* Selector sucursal */}
      {sucursales.length > 1 && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: t.inner, backdropFilter: BLUR,
          border: `1px solid ${t.border}`, borderRadius: 10, padding: '5px 12px',
        }}>
          <span style={{ fontSize: 13 }}>🏪</span>
          <select value={sucursalId} onChange={e => onSucursal(Number(e.target.value))} style={{
            background: 'transparent', border: 'none', color: t.navText,
            fontSize: 12, fontWeight: 600, cursor: 'pointer', outline: 'none',
          }}>
            {sucursales.map(s => (
              <option key={s.id} value={s.id} style={{ background: dark ? '#1e1245' : '#fff', color: dark ? '#ede9ff' : '#1e0a18' }}>
                {s.nombre}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Acciones */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexShrink: 0 }}>

        {/* Toggle tema */}
        <button onClick={onTheme} style={{
          width: 46, height: 26, borderRadius: 13,
          background: dark ? t.accentBtn : 'rgba(139,92,246,0.28)',
          border: `1px solid ${t.border}`,
          cursor: 'pointer', position: 'relative', transition: 'background 0.3s', flexShrink: 0,
        }}>
          <div style={{
            position: 'absolute', top: 3, left: dark ? 23 : 3,
            width: 20, height: 20, borderRadius: 10, background: '#fff',
            transition: 'left 0.25s cubic-bezier(0.34,1.56,0.64,1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 11, boxShadow: '0 1px 5px rgba(0,0,0,0.25)',
          }}>{dark ? '🌙' : '🌤️'}</div>
        </button>

        {/* Notif */}
        <CampanaNotificaciones t={t} BLUR={BLUR} />

        {/* Avatar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <div style={{
            width: 34, height: 34, borderRadius: '50%',
            background: t.avatarGrad,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 800, fontSize: 14,
            boxShadow: '0 3px 10px rgba(139,92,246,0.40)',
          }}>{user?.nombre?.charAt(0).toUpperCase() || 'G'}</div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: t.navText, lineHeight: 1.1 }}>{user?.nombre || 'Usuario'}</div>
            <div style={{ fontSize: 10, color: t.navSub }}>Administrador</div>
          </div>
        </div>

        {/* Salir */}
        <button onClick={onLogout} style={{
          background: t.inner, border: `1px solid ${t.border}`,
          color: t.navSub, borderRadius: 9, padding: '6px 12px',
          cursor: 'pointer', fontSize: 12, fontWeight: 600,
        }}>Salir</button>
      </div>
    </header>
  );
}

// ── HOME ──────────────────────────────────────────────────
function ModuloHome({ t }: { t: Tema }) {
  const stats = [
    { label: 'Ventas hoy',        valor: '$0.00', icon: '💰', color: '#a78bfa' },
    { label: 'Citas de hoy',      valor: '5',     icon: '📅', color: '#60a5fa' },
    { label: 'Clientes totales',  valor: '0',     icon: '👥', color: '#c084fc' },
    { label: 'Empleados activos', valor: '0',     icon: '👔', color: '#38bdf8' },
  ];
  const citas = [
    { nombre: 'Monica Pérez',   servicio: 'Facial',           hora: '9:00 AM',  color: '#a78bfa', estado: 'confirmada' },
    { nombre: 'Sofía López',    servicio: 'Ext. de Pestañas', hora: '10:30 AM', color: '#c084fc', estado: 'confirmada' },
    { nombre: 'Laura Martínez', servicio: 'Corte y Tinte',    hora: '12:00 PM', color: '#60a5fa', estado: 'en curso'   },
    { nombre: 'Isabella Gómez', servicio: 'Manicura Spa',     hora: '1:30 PM',  color: '#818cf8', estado: 'pendiente'  },
    { nombre: 'Ana Torres',     servicio: 'Pedicura',         hora: '3:00 PM',  color: '#38bdf8', estado: 'pendiente'  },
  ];
  const ec: Record<string, string> = { 'confirmada': '#10b981', 'en curso': '#60a5fa', 'pendiente': '#a78bfa', 'cancelada': '#ef4444' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* Banner */}
      <div style={{
        background: t.banner, borderRadius: 16, padding: '16px 22px', color: '#fff',
        position: 'relative', overflow: 'hidden',
        boxShadow: '0 8px 32px rgba(30,16,72,0.35)',
      }}>
        <div style={{ position: 'absolute', top: -16, right: -16, width: 90, height: 90, borderRadius: '50%', background: 'rgba(139,92,246,0.12)' }} />
        <div style={{ position: 'absolute', bottom: -20, right: 50, width: 60, height: 60, borderRadius: '50%', background: 'rgba(53,92,125,0.15)' }} />
        <div style={{ position: 'absolute', top: 10, right: 80, fontSize: 10, opacity: 0.4 }}>✦</div>
        <div style={{ position: 'absolute', top: 20, right: 120, fontSize: 7, opacity: 0.3 }}>✦</div>
        <h2 style={{ margin: '0 0 2px', fontSize: 17, fontWeight: 800 }}>¡Bienvenido de vuelta! 👋</h2>
        <p style={{ margin: 0, opacity: 0.78, fontSize: 12 }}>Resumen de hoy en Glamora Suites.</p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 10 }}>
        {stats.map(s => (
          <div key={s.label} style={{
            background: t.card, backdropFilter: BLUR, WebkitBackdropFilter: BLUR,
            border: `1px solid ${t.border}`, borderRadius: 14,
            padding: '12px 16px', boxShadow: t.shadow,
            display: 'flex', alignItems: 'center', gap: 12,
          }}>
            <div style={{ width: 38, height: 38, borderRadius: 11, background: t.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>
              {s.icon}
            </div>
            <div>
              <div style={{ color: t.sub, fontSize: 10, marginBottom: 2 }}>{s.label}</div>
              <div style={{ color: s.color, fontSize: 22, fontWeight: 800, lineHeight: 1 }}>{s.valor}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Agenda */}
      <div style={{ background: t.card, backdropFilter: BLUR, WebkitBackdropFilter: BLUR, border: `1px solid ${t.border}`, borderRadius: 16, overflow: 'hidden', boxShadow: t.shadow }}>
        <div style={{ padding: '11px 16px', borderBottom: `1px solid ${t.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 15 }}>📅</span>
            <span style={{ color: t.text, fontWeight: 700, fontSize: 13 }}>Agenda de hoy</span>
            <span style={{ background: 'rgba(139,92,246,0.15)', color: '#a78bfa', borderRadius: 99, padding: '1px 8px', fontSize: 10, fontWeight: 700 }}>{citas.length}</span>
          </div>
          <button style={{ background: 'transparent', border: 'none', color: '#a78bfa', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>Ver todo →</button>
        </div>
        <div style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {citas.map((c, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, background: t.inner, backdropFilter: BLUR, borderRadius: 10, padding: '8px 12px' }}>
              <div style={{ width: 3, height: 34, borderRadius: 3, background: c.color, flexShrink: 0 }} />
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: `${c.color}28`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: c.color, fontWeight: 800, fontSize: 11, flexShrink: 0 }}>
                {c.nombre.charAt(0)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ color: t.text, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.nombre}</div>
                <div style={{ color: t.sub, fontSize: 10 }}>{c.servicio}</div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ color: t.text, fontSize: 11, fontWeight: 700 }}>{c.hora}</div>
                <div style={{ fontSize: 9, color: ec[c.estado], fontWeight: 600, textTransform: 'capitalize' }}>{c.estado}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ padding: '6px 16px 10px', textAlign: 'center', borderTop: `1px solid ${t.border}` }}>
          <span style={{ color: t.sub, fontSize: 10 }}>📌 Datos de ejemplo</span>
        </div>
      </div>
    </div>
  );
}

// ── PLACEHOLDER ───────────────────────────────────────────
function ModuloPlaceholder({ modKey, t }: { modKey: ModuloKey; t: Tema }) {
  const m = MODULOS.find(x => x.key === modKey)!;
  const lista = FUNCIONES_MODULO[modKey] || [];
  return (
    <div style={{ background: t.card, backdropFilter: BLUR, WebkitBackdropFilter: BLUR, border: `1px solid ${t.border}`, borderRadius: 20, padding: '32px 36px', boxShadow: t.shadow, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, minHeight: 300 }}>
      <div style={{ textAlign: 'center' }}>
        <p style={{ color: t.sub, fontSize: 13, margin: 0 }}>{m.desc}</p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.28)', borderRadius: 99, padding: '7px 16px' }}>
        <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#8b5cf6', animation: 'pulseDot 1.5s ease-in-out infinite' }} />
        <span style={{ color: '#a78bfa', fontSize: 11, fontWeight: 700 }}>En desarrollo · Próximamente</span>
      </div>
      {lista.length > 0 && (
        <div style={{ background: t.inner, backdropFilter: BLUR, border: `1px solid ${t.border}`, borderRadius: 14, padding: '16px 20px', width: '100%', maxWidth: 460 }}>
          <p style={{ color: t.text, fontSize: 12, fontWeight: 700, margin: '0 0 10px' }}>🚀 ¿Qué incluirá este módulo?</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {lista.map((f, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#8b5cf6', flexShrink: 0 }} />
                <span style={{ color: t.sub, fontSize: 12 }}>{f}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <style>{`
        @keyframes floatIcon{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
        @keyframes pulseDot{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.5;transform:scale(1.4)}}
      `}</style>
    </div>
  );
}

// ── PANEL PRINCIPAL ───────────────────────────────────────
function PanelGlamora() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [modulo,     setModulo]     = useState<ModuloKey>('home');
  const [dark,       setDark]       = useState(false);
  const [collapsed,  setCollapsed]  = useState(false);
  const [sucursales, setSucursales] = useState<Sucursal[]>([{ id: 1, nombre: 'Sucursal Principal' }]);
  const [sucursalId, setSucursalId] = useState(1);
  const [idle,       setIdle]       = useState(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetIdle = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    setIdle(false);
    idleTimer.current = setTimeout(() => setIdle(true), IDLE_TIMEOUT);
  }, []);

  useEffect(() => {
    const init = setTimeout(() => resetIdle(), 0);
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click'];
    events.forEach(e => window.addEventListener(e, resetIdle, { passive: true }));
    return () => {
      clearTimeout(init);
      if (idleTimer.current) clearTimeout(idleTimer.current);
      events.forEach(e => window.removeEventListener(e, resetIdle));
    };
  }, [resetIdle]);

  useEffect(() => {
    const id = setTimeout(() => {
      if (localStorage.getItem('glamora_theme')   === 'dark')      setDark(true);
      if (localStorage.getItem('glamora_sidebar') === 'collapsed') setCollapsed(true);
    }, 0);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/configuracion/sucursales`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then(r => r.json()).then(d => {
      if (d.ok && d.sucursales?.length > 0) { setSucursales(d.sucursales); setSucursalId(d.sucursales[0].id); }
    }).catch(() => {});
  }, []);

  const toggleTheme   = () => { const n = !dark;      setDark(n);      localStorage.setItem('glamora_theme',   n ? 'dark' : 'light'); };
  const toggleSidebar = () => { const n = !collapsed; setCollapsed(n); localStorage.setItem('glamora_sidebar', n ? 'collapsed' : 'expanded'); };
  const handleLogout  = () => { logout(); localStorage.removeItem('token'); localStorage.removeItem('user'); router.replace('/auth/login'); };

  const t = dark ? TEMA_OSC : TEMA_CLR;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', fontFamily: "'Segoe UI',system-ui,sans-serif", color: t.text, position: 'relative', overflow: 'hidden' }}>

      {/* Imagen de fondo */}
      <div style={{ position: 'fixed', inset: 0, backgroundImage: "url('/Dasboard imagen-unsplash.jpg')", backgroundSize: 'cover', backgroundPosition: 'center', zIndex: 0 }} />

      {/* Overlay — se desvanece en idle */}
      <div style={{
        position: 'fixed', inset: 0,
        background: dark
          ? 'linear-gradient(160deg,rgba(10,5,25,0.72) 0%,rgba(30,16,72,0.68) 50%,rgba(18,35,60,0.75) 100%)'
          : 'linear-gradient(160deg,rgba(255,228,218,0.68) 0%,rgba(245,215,230,0.62) 50%,rgba(215,222,242,0.60) 100%)',
        zIndex: 1,
        opacity: idle ? 0 : 1,
        transition: 'opacity 1.5s ease',
      }} />

      {/* Indicador screensaver */}
      {idle && (
        <div style={{
          position: 'fixed', bottom: 30, left: '50%', transform: 'translateX(-50%)',
          zIndex: 500, color: 'rgba(255,255,255,0.45)',
          fontSize: 12, fontWeight: 500, letterSpacing: 1,
          animation: 'fadeInUp 1s ease',
          fontFamily: "'Segoe UI',system-ui,sans-serif",
          textShadow: '0 2px 8px rgba(0,0,0,0.5)',
        }}>
          Toca o mueve el mouse para continuar
        </div>
      )}

      {/* Contenido */}
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <Topbar activo={modulo} user={user} sucursales={sucursales} sucursalId={sucursalId} onSucursal={setSucursalId} dark={dark} onTheme={toggleTheme} onLogout={handleLogout} t={t} idle={idle} />

        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          <Sidebar activo={modulo} onSelect={setModulo} collapsed={collapsed} onToggle={toggleSidebar} t={t} idle={idle} />

          <main style={{ flex: 1, padding: '16px 20px', overflowY: 'auto', opacity: idle ? 0 : 1, transition: 'opacity 1.5s ease', display:'flex', flexDirection:'column', gap:14 }}>

            {/* ── Header del módulo activo — siempre visible con ícono flotante ── */}
            {modulo !== 'home' && (() => {
              const m = MODULOS.find(x => x.key === modulo)!;
              return (
                <div key={`hdr-${modulo}`} style={{
                  display:'flex', alignItems:'center', gap:16,
                  animation:'fadeSlide 0.22s ease', flexShrink:0,
                }}>
                  {/* Ícono flotante */}
                  <div style={{
                    width:64, height:64, borderRadius:20, flexShrink:0,
                    background:m.gradient,
                    display:'flex', alignItems:'center', justifyContent:'center',
                    fontSize:30,
                    boxShadow:`0 10px 28px ${m.glow}`,
                    animation:'floatIcon 3s ease-in-out infinite',
                  }}>{m.emoji}</div>
                  {/* Info módulo */}
                  <div>
                    <h2 style={{ margin:0, fontSize:22, fontWeight:800, color:t.text, lineHeight:1.1 }}>{m.label}</h2>
                    <p style={{ margin:'3px 0 0', fontSize:13, color:t.sub }}>{m.desc}</p>
                  </div>
                </div>
              );
            })()}

            {/* ── Contenido del módulo ── */}
            <div key={modulo} style={{ animation:'fadeSlide 0.22s ease', flex:1 }}>
              {modulo === 'home'
                ? <ModuloHome t={t} />
                : modulo === 'agenda'
                ? <ModuloAgenda t={t} />
                : modulo === 'servicios'
                ? <ModuloServicios t={t} />
                : modulo === 'clientes'
                ? <ModuloClientes t={t} />
                : modulo === 'empleados'
                ? <ModuloEmpleados t={t} />
                : modulo === 'cobrar'
                ? <ModuloCobrar t={t} />
                : modulo === 'productos'
                ? <ModuloProductos />
                : modulo === 'inventario'
                ? <ModuloInventario />
                : modulo === 'planilla'
                ? <ModuloPlanilla />
                : modulo === 'cierres'
                ? <ModuloCierres />
                : modulo === 'reportes'
                ? <ModuloReportes />
                : modulo === 'configuracion'
                ? <ModuloConfiguracion />
                : <ModuloPlaceholder modKey={modulo} t={t} />
              }
            </div>
          </main>
        </div>
      </div>

      <style>{`
        @keyframes fadeSlide{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        @keyframes fadeInUp{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translate(-50%,0)}}
        @keyframes floatIcon{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
        ::-webkit-scrollbar{width:4px}
        ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:rgba(139,92,246,0.30);border-radius:4px}
        ::-webkit-scrollbar-thumb:hover{background:#8b5cf6}
        *{box-sizing:border-box}
      `}</style>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute requireSubscription={true}>
      <PanelGlamora />
    </ProtectedRoute>
  );
}