'use client';

// components/CampanaNotificaciones.tsx
// Reemplaza el botón 🔔 estático del layout principal
// Props: t (tema), API_URL

import { useState, useEffect, useCallback, useRef } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

function getToken() { return typeof window === 'undefined' ? '' : localStorage.getItem('token') || ''; }
function getSid()   { try { return JSON.parse(localStorage.getItem('user') || '{}').sucursal_id || 1; } catch { return 1; } }

interface Notificacion {
  id: number; tipo: string; titulo: string; mensaje: string;
  leida: boolean; fecha: string; referencia_id?: number; referencia_tipo?: string;
}
interface Solicitud {
  id: number; nombre_cliente: string; telefono_cliente?: string; correo_cliente?: string;
  servicio_id?: number; nombre_servicio?: string; servicio_nombre_cat?: string;
  fecha_solicitada: string; hora_solicitada: string; comentario?: string;
  adelanto?: number; tipo_pago_adelanto?: string; estado: string;
  fecha_creacion: string;
}

interface Props {
  t: Record<string, string>;
  BLUR: string;
}

export default function CampanaNotificaciones({ t, BLUR }: Props) {
  const [abierto,       setAbierto]       = useState(false);
  const [tab,           setTab]           = useState<'notifs'|'solicitudes'>('solicitudes');
  const [notifs,        setNotifs]        = useState<Notificacion[]>([]);
  const [solicitudes,   setSolicitudes]   = useState<Solicitud[]>([]);
  const [noLeidas,      setNoLeidas]      = useState(0);
  const [pendientes,    setPendientes]    = useState(0);
  const [cargando,      setCargando]      = useState(false);
  // Para modal aceptar (asignar empleado)
  const [modalAcep,     setModalAcep]     = useState<Solicitud|null>(null);
  const [empleadoSel,   setEmpleadoSel]   = useState('');
  const [empleados,     setEmpleados]     = useState<{id:number;nombre:string}[]>([]);
  const [procesando,    setProcesando]    = useState(false);
  const [msg,           setMsg]           = useState('');
  const ref = useRef<HTMLDivElement>(null);

  // Total badge = no leidas + pendientes
  const totalBadge = noLeidas + pendientes;

  const headers = { Authorization: `Bearer ${getToken()}` };

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const [rN, rS] = await Promise.all([
        fetch(`${API_URL}/api/notificaciones`, { headers }),
        fetch(`${API_URL}/api/solicitudes`, { headers }),
      ]);
      const dN = await rN.json();
      const dS = await rS.json();
      if (dN.ok) { setNotifs(dN.notificaciones || []); setNoLeidas(dN.no_leidas || 0); }
      if (dS.ok) { setSolicitudes(dS.solicitudes || []); setPendientes(dS.pendientes || 0); }
    } catch (e) { console.error(e); }
    setCargando(false);
  }, []);

  const cargarEmpleados = useCallback(async () => {
    try {
      const r = await fetch(`${API_URL}/api/ventas/select-data`, { headers });
      const d = await r.json();
      if (d.ok) setEmpleados(d.empleados || []);
    } catch (e) { console.error(e); }
  }, []);

  // Polling cada 30s para el badge
  useEffect(() => {
    const poll = async () => {
      try {
        const r = await fetch(`${API_URL}/api/solicitudes/pendientes`, { headers });
        const d = await r.json();
        if (d.ok) setPendientes(d.pendientes || 0);
        const rN = await fetch(`${API_URL}/api/notificaciones?noLeidas=true`, { headers });
        const dN = await rN.json();
        if (dN.ok) setNoLeidas(dN.no_leidas || 0);
      } catch { /* silencioso */ }
    };
    poll();
    const interval = setInterval(poll, 30000);
    return () => clearInterval(interval);
  }, []);

  // Cerrar al click fuera
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const abrirPanel = () => {
    setAbierto(p => !p);
    if (!abierto) { cargar(); cargarEmpleados(); }
  };

  const marcarTodasLeidas = async () => {
    await fetch(`${API_URL}/api/notificaciones/leer-todas`, { method: 'PATCH', headers });
    setNoLeidas(0);
    setNotifs(p => p.map(n => ({ ...n, leida: true })));
  };

  const aceptar = async () => {
    if (!modalAcep) return;
    setProcesando(true);
    setMsg('');
    try {
      const r = await fetch(`${API_URL}/api/solicitudes/${modalAcep.id}/aceptar`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ empleado_id: empleadoSel || null }),
      });
      const d = await r.json();
      if (d.ok) {
        setMsg('✓ Cita confirmada y agregada al calendario');
        setTimeout(() => { setModalAcep(null); setMsg(''); cargar(); }, 1800);
      } else {
        setMsg(d.msg || 'Error al aceptar');
      }
    } catch { setMsg('Error de conexión'); }
    setProcesando(false);
  };

  const rechazar = async (sol: Solicitud) => {
    const motivo = window.prompt('Motivo del rechazo (opcional):') ?? '';
    try {
      await fetch(`${API_URL}/api/solicitudes/${sol.id}/rechazar`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ motivo }),
      });
      cargar();
    } catch { /* silencioso */ }
  };

  const colEst = (e: string) =>
    e === 'pendiente' ? '#f59e0b' : e === 'aceptada' ? '#00c9a7' : '#ef4444';

  const fmtFecha = (f: string) =>
    new Date(f).toLocaleString('es-SV', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      {/* ── Botón campana ── */}
      <button
        onClick={abrirPanel}
        style={{
          width: 34, height: 34, borderRadius: 9,
          background: abierto ? 'rgba(0,201,167,0.15)' : t.inner,
          backdropFilter: BLUR,
          border: `1px solid ${abierto ? '#00c9a7' : t.border}`,
          cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 15, position: 'relative', transition: 'all 0.18s',
        }}
      >
        🔔
        {totalBadge > 0 && (
          <div style={{
            position: 'absolute', top: -4, right: -4,
            minWidth: 16, height: 16, borderRadius: 8,
            background: '#ef4444', border: '2px solid rgba(0,0,0,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 9, fontWeight: 800, color: '#fff', padding: '0 3px',
          }}>
            {totalBadge > 99 ? '99+' : totalBadge}
          </div>
        )}
      </button>

      {/* ── Panel dropdown ── */}
      {abierto && (
        <div style={{
          position: 'absolute', top: 42, right: 0, zIndex: 9999,
          width: 380, maxHeight: 520,
          background: '#0f1628', border: '1px solid #1e2d50',
          borderRadius: 14, boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
          animation: 'slideDown 0.2s cubic-bezier(0.34,1.2,0.64,1)',
        }}>
          {/* Header */}
          <div style={{ padding: '12px 14px', borderBottom: '1px solid #1e2d50', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 13, color: '#fff' }}>Centro de notificaciones</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {tab === 'notifs' && noLeidas > 0 && (
                <button onClick={marcarTodasLeidas} style={{ fontSize: 10, color: '#00c9a7', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}>
                  Marcar todas leídas
                </button>
              )}
              <button onClick={() => setAbierto(false)} style={{ background: 'none', border: 'none', color: '#4a6080', cursor: 'pointer', fontSize: 16 }}>✕</button>
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid #1e2d50', flexShrink: 0 }}>
            {([
              { k: 'solicitudes', label: '📅 Solicitudes', badge: pendientes },
              { k: 'notifs',      label: '🔔 Sistema',     badge: noLeidas  },
            ] as const).map(({ k, label, badge }) => (
              <button key={k} onClick={() => setTab(k)} style={{
                flex: 1, padding: '9px 8px', background: 'none',
                border: 'none', borderBottom: `2px solid ${tab === k ? '#00c9a7' : 'transparent'}`,
                color: tab === k ? '#00c9a7' : '#4a6080',
                fontSize: 11, fontWeight: 700, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
              }}>
                {label}
                {badge > 0 && (
                  <span style={{ background: '#ef4444', color: '#fff', borderRadius: 8, padding: '1px 5px', fontSize: 9, fontWeight: 800 }}>
                    {badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Contenido */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {cargando ? (
              <div style={{ textAlign: 'center', padding: '30px', color: '#4a6080', fontSize: 12 }}>Cargando...</div>
            ) : tab === 'solicitudes' ? (
              solicitudes.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px', color: '#4a6080' }}>
                  <div style={{ fontSize: 28, opacity: 0.3, marginBottom: 6 }}>📅</div>
                  <div style={{ fontSize: 12 }}>Sin solicitudes</div>
                </div>
              ) : solicitudes.map(sol => (
                <div key={sol.id} style={{
                  background: '#151d35', border: `1px solid ${colEst(sol.estado)}33`,
                  borderRadius: 10, padding: '10px 12px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 12, color: '#fff' }}>{sol.nombre_cliente}</div>
                      {sol.telefono_cliente && <div style={{ fontSize: 10, color: '#4a6080' }}>📞 {sol.telefono_cliente}</div>}
                    </div>
                    <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 7px', borderRadius: 5, background: `${colEst(sol.estado)}18`, color: colEst(sol.estado), textTransform: 'capitalize', flexShrink: 0 }}>
                      {sol.estado}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: '#a0b4cc', marginBottom: 4 }}>
                    📅 {sol.fecha_solicitada} · {sol.hora_solicitada?.substring(0, 5)}
                  </div>
                  {(sol.servicio_nombre_cat || sol.nombre_servicio) && (
                    <div style={{ fontSize: 11, color: '#a0b4cc', marginBottom: 4 }}>
                      ✨ {sol.servicio_nombre_cat || sol.nombre_servicio}
                    </div>
                  )}
                  {Number(sol.adelanto || 0) > 0 && (
                    <div style={{ fontSize: 10, color: '#f59e0b', marginBottom: 4 }}>
                      💰 Adelanto: ${Number(sol.adelanto).toFixed(2)} · {sol.tipo_pago_adelanto}
                    </div>
                  )}
                  {sol.comentario && (
                    <div style={{ fontSize: 10, color: '#4a6080', fontStyle: 'italic', marginBottom: 6 }}>
                      &ldquo;{sol.comentario}&rdquo;
                    </div>
                  )}
                  <div style={{ fontSize: 9, color: '#2a3d55', marginBottom: sol.estado === 'pendiente' ? 8 : 0 }}>
                    Recibido: {fmtFecha(sol.fecha_creacion)}
                  </div>
                  {sol.estado === 'pendiente' && (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => { setModalAcep(sol); setEmpleadoSel(''); }}
                        style={{ flex: 1, padding: '6px', borderRadius: 7, border: '1px solid #00c9a744', background: '#00c9a718', color: '#00c9a7', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>
                        ✓ Aceptar
                      </button>
                      <button onClick={() => rechazar(sol)}
                        style={{ flex: 1, padding: '6px', borderRadius: 7, border: '1px solid #ef444444', background: '#ef444418', color: '#ef4444', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>
                        ✕ Rechazar
                      </button>
                    </div>
                  )}
                </div>
              ))
            ) : (
              notifs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px', color: '#4a6080' }}>
                  <div style={{ fontSize: 28, opacity: 0.3, marginBottom: 6 }}>🔔</div>
                  <div style={{ fontSize: 12 }}>Sin notificaciones</div>
                </div>
              ) : notifs.map(n => (
                <div key={n.id} style={{
                  background: n.leida ? '#0f1628' : '#151d35',
                  border: `1px solid ${n.leida ? '#1e2d50' : '#00c9a733'}`,
                  borderRadius: 9, padding: '9px 11px',
                  opacity: n.leida ? 0.6 : 1,
                }}>
                  <div style={{ fontWeight: 700, fontSize: 12, color: '#fff', marginBottom: 3 }}>{n.titulo}</div>
                  {n.mensaje && <div style={{ fontSize: 11, color: '#a0b4cc', marginBottom: 3 }}>{n.mensaje}</div>}
                  <div style={{ fontSize: 9, color: '#2a3d55' }}>{fmtFecha(n.fecha)}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ── Modal aceptar solicitud ── */}
      {modalAcep && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999,
        }} onClick={() => !procesando && setModalAcep(null)}>
          <div style={{
            background: '#0f1628', border: '1px solid #1e2d50', borderRadius: 14,
            padding: '22px 24px', width: 340, boxShadow: '0 24px 80px rgba(0,0,0,0.6)',
          }} onClick={e => e.stopPropagation()}>
            <div style={{ fontWeight: 800, fontSize: 15, color: '#fff', marginBottom: 4 }}>✅ Confirmar solicitud</div>
            <div style={{ fontSize: 12, color: '#4a6080', marginBottom: 16 }}>
              {modalAcep.nombre_cliente} · {modalAcep.fecha_solicitada} {modalAcep.hora_solicitada?.substring(0,5)}
            </div>

            <label style={{ fontSize: 11, fontWeight: 700, color: '#4a6080', display: 'block', marginBottom: 5 }}>
              ASIGNAR EMPLEADO (opcional)
            </label>
            <select value={empleadoSel} onChange={e => setEmpleadoSel(e.target.value)} style={{
              width: '100%', padding: '8px 10px', background: '#151d35',
              border: '1px solid #1e2d50', borderRadius: 8, color: '#fff',
              fontSize: 12, marginBottom: 16, outline: 'none', boxSizing: 'border-box',
            }}>
              <option value=''>— Sin asignar —</option>
              {empleados.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
            </select>

            {Number(modalAcep.adelanto || 0) > 0 && (
              <div style={{ background: '#f59e0b18', border: '1px solid #f59e0b33', borderRadius: 8, padding: '8px 12px', marginBottom: 14, fontSize: 11, color: '#f59e0b' }}>
                💰 Adelanto registrado: ${Number(modalAcep.adelanto).toFixed(2)}
                {modalAcep.tipo_pago_adelanto && ` · ${modalAcep.tipo_pago_adelanto}`}
              </div>
            )}

            {msg && (
              <div style={{ padding: '8px 12px', borderRadius: 8, fontSize: 11, fontWeight: 700, marginBottom: 12, background: msg.startsWith('✓') ? '#00c9a720' : '#ef444420', color: msg.startsWith('✓') ? '#00c9a7' : '#ef4444', border: `1px solid ${msg.startsWith('✓') ? '#00c9a744' : '#ef444444'}` }}>
                {msg}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setModalAcep(null)} disabled={procesando}
                style={{ flex: 1, padding: '9px', borderRadius: 9, border: '1px solid #1e2d50', background: 'transparent', color: '#4a6080', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                Cancelar
              </button>
              <button onClick={aceptar} disabled={procesando}
                style={{ flex: 2, padding: '9px', borderRadius: 9, border: 'none', background: procesando ? '#00c9a744' : 'linear-gradient(135deg,#00c9a7,#3b82f6)', color: '#fff', fontSize: 12, fontWeight: 700, cursor: procesando ? 'not-allowed' : 'pointer' }}>
                {procesando ? 'Confirmando...' : '✓ Confirmar y crear cita'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slideDown {
          from { opacity:0; transform: translateY(-8px) scale(0.97); }
          to   { opacity:1; transform: translateY(0)   scale(1); }
        }
      `}</style>
    </div>
  );
}