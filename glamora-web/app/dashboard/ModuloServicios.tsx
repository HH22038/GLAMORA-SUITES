'use client';
import React, { useState, useEffect, useCallback } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
const BLUR = 'blur(14px)';

// Paleta de colores para nuevas categorías
const COLORES_PRESET = [
  '#f67280','#c06c84','#6c5ce7','#0984e3','#00d4aa',
  '#fdcb6e','#e17055','#a29bfe','#fd79a8','#55efc4',
  '#00b894','#e84393','#636e72','#f8b195',
];
const ICONOS_PRESET = ['💇','💅','✨','💄','🤲','🛁','🦴','🌿','👁️','💈','💍','🌸','🏷️','⭐','🎨','🧴','💆','🧖','👗','🛍️'];

interface Categoria {
  id: number; nombre: string; icono: string; color: string; total_servicios: number;
}
interface Servicio {
  id: number; nombre: string; precio: number; descripcion?: string;
  duracion_minutos?: number; comision_porcentaje?: number;
  estado: boolean; categoria_id: number;
  categoria_nombre?: string; categoria_icono?: string; categoria_color?: string;
}

function getToken() { return typeof window==='undefined'?'':localStorage.getItem('token')||''; }
function authH() { return { Authorization:`Bearer ${getToken()}`, 'Content-Type':'application/json' }; }

// ── Helpers de estilo ─────────────────────────────────────
function card(t: Record<string,string>): React.CSSProperties {
  return { background:t.card, backdropFilter:BLUR, WebkitBackdropFilter:BLUR, border:`1px solid ${t.border}`, borderRadius:16 };
}
function inp(t: Record<string,string>): React.CSSProperties {
  const dk = !t.text?.startsWith('#1');
  return { width:'100%', padding:'10px 12px', background:dk?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.05)', border:`1px solid ${dk?'rgba(255,255,255,0.14)':'rgba(140,100,120,0.28)'}`, borderRadius:10, color:t.text, fontSize:13, outline:'none', boxSizing:'border-box' as const };
}
function lbl(t: Record<string,string>): React.CSSProperties {
  return { display:'block', marginBottom:5, fontSize:10, fontWeight:700, color:t.sub, textTransform:'uppercase' as const, letterSpacing:1 };
}

// ── Panel lateral genérico ────────────────────────────────
function Panel({ title, sub, onClose, onSave, saving, msg, children, t, accentColor }: {
  title:string; sub?:string; onClose:()=>void; onSave:()=>void;
  saving:boolean; msg:string; children:React.ReactNode;
  t:Record<string,string>; accentColor?:string;
}) {
  const dk = !t.text?.startsWith('#1');
  const acc = accentColor||'#00d4aa';
  return (
    <div style={{ position:'fixed', inset:0, zIndex:500, display:'flex', justifyContent:'flex-end' }}
      onClick={e=>{ if(e.target===e.currentTarget) onClose(); }}>
      <div style={{
        width:'clamp(300px,35vw,420px)', height:'100%',
        background:dk?'rgba(14,10,32,0.97)':'rgba(252,248,255,0.97)',
        backdropFilter:'blur(24px)', borderLeft:`1px solid ${t.border}`,
        display:'flex', flexDirection:'column',
        animation:'slideInRight 0.28s cubic-bezier(0.34,1.2,0.64,1)',
        boxShadow:'-8px 0 40px rgba(0,0,0,0.25)',
      }}>
        {/* Header */}
        <div style={{ padding:'18px 20px', borderBottom:`1px solid ${t.border}`, background:`${acc}10`, display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0 }}>
          <div>
            <div style={{ fontWeight:800, fontSize:16, color:t.text }}>{title}</div>
            {sub && <div style={{ color:t.sub, fontSize:12, marginTop:2 }}>{sub}</div>}
          </div>
          <button onClick={onClose} style={{ background:dk?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.07)', border:'none', color:t.text, width:32, height:32, borderRadius:9, cursor:'pointer', fontSize:16 }}>✕</button>
        </div>
        {/* Body */}
        <div style={{ flex:1, overflowY:'auto', padding:'18px 20px', display:'flex', flexDirection:'column', gap:14 }}>
          {children}
        </div>
        {/* Footer */}
        <div style={{ padding:'14px 20px', borderTop:`1px solid ${t.border}`, display:'flex', gap:8, flexShrink:0 }}>
          {msg && (
            <div style={{ position:'absolute', bottom:80, left:20, right:20, padding:'8px 12px', borderRadius:8, fontSize:12, fontWeight:600,
              background:msg.startsWith('✓')?`${acc}20`:'rgba(225,112,85,0.20)',
              color:msg.startsWith('✓')?acc:'#e17055',
              border:`1px solid ${msg.startsWith('✓')?acc+'44':'rgba(225,112,85,0.44)'}` }}>{msg}</div>
          )}
          <button onClick={onClose} style={{ flex:1, padding:'11px', background:dk?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.05)', border:`1px solid ${t.border}`, color:t.sub, borderRadius:10, cursor:'pointer', fontWeight:600, fontSize:13 }}>Cancelar</button>
          <button onClick={onSave} disabled={saving} style={{ flex:2, padding:'11px', background:saving?`${acc}40`:`linear-gradient(135deg,${acc},${acc}bb)`, border:'none', color:'#fff', borderRadius:10, cursor:saving?'not-allowed':'pointer', fontWeight:700, fontSize:13, boxShadow:saving?'none':`0 4px 14px ${acc}44` }}>
            {saving?'Guardando...':'✓ Guardar'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════
export default function ModuloServicios({ t }: { t: Record<string,string> }) {
  const dk = !t.text?.startsWith('#1');

  const [categorias,    setCategorias]   = useState<Categoria[]>([]);
  const [servicios,     setServicios]    = useState<Servicio[]>([]);
  const [catActiva,     setCatActiva]    = useState<Categoria|null>(null);
  const [loading,       setLoading]      = useState(true);

  // Panels
  const [panelCat,      setPanelCat]     = useState<'nuevo'|'editar'|null>(null);
  const [panelSvc,      setPanelSvc]     = useState<'nuevo'|'editar'|null>(null);
  const [editCat,       setEditCat]      = useState<Categoria|null>(null);
  const [editSvc,       setEditSvc]      = useState<Servicio|null>(null);
  const [saving,        setSaving]       = useState(false);
  const [msg,           setMsg]          = useState('');

  // Forms
  const [fCat,  setFCat]  = useState({ nombre:'', icono:'⭐', color:'#8b5cf6' });
  const [fSvc,  setFSvc]  = useState({ nombre:'', precio:'', descripcion:'', duracion_minutos:'60', comision_porcentaje:'0', activa_comision:false });

  // ── Cargar data ──────────────────────────────────────────
  const cargarCategorias = useCallback(async () => {
    try {
      const r = await fetch(`${API_URL}/api/servicios/categorias`, { headers:{ Authorization:`Bearer ${getToken()}` }});
      const d = await r.json();
      if (d.ok) setCategorias(d.categorias);
    } catch(e) { console.error(e); }
  }, []);

  const cargarServicios = useCallback(async (catId?: number) => {
    try {
      const url = catId ? `${API_URL}/api/servicios?categoria_id=${catId}` : `${API_URL}/api/servicios`;
      const r = await fetch(url, { headers:{ Authorization:`Bearer ${getToken()}` }});
      const d = await r.json();
      if (d.ok) setServicios(d.servicios);
    } catch(e) { console.error(e); }
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    setLoading(true);
    Promise.all([cargarCategorias(), cargarServicios()]).finally(()=>setLoading(false));
  }, []);

  const seleccionarCat = (cat: Categoria) => {
    if (catActiva?.id === cat.id) { setCatActiva(null); cargarServicios(); }
    else { setCatActiva(cat); cargarServicios(cat.id); }
  };

  // ── Guardar categoría ────────────────────────────────────
  const guardarCategoria = async () => {
    if (!fCat.nombre.trim()) { setMsg('El nombre es requerido'); return; }
    setSaving(true); setMsg('');
    try {
      const url    = editCat ? `${API_URL}/api/servicios/categorias/${editCat.id}` : `${API_URL}/api/servicios/categorias`;
      const method = editCat ? 'PUT' : 'POST';
      const r = await fetch(url, { method, headers:authH(), body:JSON.stringify(fCat) });
      const d = await r.json();
      if (d.ok) {
        setMsg('✓ Guardado'); cargarCategorias();
        setTimeout(()=>{ setPanelCat(null); setMsg(''); }, 700);
      } else { setMsg(d.msg||'Error'); }
    } catch { setMsg('Error de conexión'); }
    setSaving(false);
  };

  const eliminarCategoria = async (cat: Categoria) => {
    if (!confirm(`¿Eliminar categoría "${cat.nombre}"? Solo si no tiene servicios activos.`)) return;
    try {
      const r = await fetch(`${API_URL}/api/servicios/categorias/${cat.id}`, { method:'DELETE', headers:{ Authorization:`Bearer ${getToken()}` }});
      const d = await r.json();
      if (d.ok) { cargarCategorias(); if(catActiva?.id===cat.id) setCatActiva(null); }
      else alert(d.msg);
    } catch(e) { console.error(e); }
  };

  // ── Guardar servicio ─────────────────────────────────────
  const guardarServicio = async () => {
    if (!fSvc.nombre.trim()) { setMsg('El nombre es requerido'); return; }
    if (!fSvc.precio || isNaN(Number(fSvc.precio))) { setMsg('El precio debe ser un número'); return; }
    setSaving(true); setMsg('');
    const body = {
      nombre:               fSvc.nombre,
      precio:               Number(fSvc.precio),
      descripcion:          fSvc.descripcion||null,
      duracion_minutos:     Number(fSvc.duracion_minutos)||60,
      comision_porcentaje:  fSvc.activa_comision ? Number(fSvc.comision_porcentaje)||0 : 0,
      categoria_id:         catActiva?.id||null,
    };
    try {
      const url    = editSvc ? `${API_URL}/api/servicios/${editSvc.id}` : `${API_URL}/api/servicios`;
      const method = editSvc ? 'PUT' : 'POST';
      const r = await fetch(url, { method, headers:authH(), body:JSON.stringify(body) });
      const d = await r.json();
      if (d.ok) {
        setMsg('✓ Guardado'); cargarServicios(catActiva?.id); cargarCategorias();
        setTimeout(()=>{ setPanelSvc(null); setMsg(''); }, 700);
      } else { setMsg(d.msg||'Error'); }
    } catch { setMsg('Error de conexión'); }
    setSaving(false);
  };

  const toggleServicio = async (svc: Servicio) => {
    try {
      await fetch(`${API_URL}/api/servicios/${svc.id}/toggle`, { method:'PATCH', headers:{ Authorization:`Bearer ${getToken()}` }});
      cargarServicios(catActiva?.id);
    } catch(e) { console.error(e); }
  };

  const eliminarServicio = async (svc: Servicio) => {
    if (!confirm(`¿Eliminar "${svc.nombre}"?`)) return;
    try {
      await fetch(`${API_URL}/api/servicios/${svc.id}`, { method:'DELETE', headers:{ Authorization:`Bearer ${getToken()}` }});
      cargarServicios(catActiva?.id); cargarCategorias();
    } catch(e) { console.error(e); }
  };

  const abrirNuevaCat = () => {
    setEditCat(null); setFCat({ nombre:'', icono:'⭐', color:COLORES_PRESET[Math.floor(Math.random()*COLORES_PRESET.length)] });
    setMsg(''); setPanelCat('nuevo');
  };

  const abrirEditarCat = (cat: Categoria) => {
    setEditCat(cat); setFCat({ nombre:cat.nombre, icono:cat.icono||'⭐', color:cat.color||'#8b5cf6' });
    setMsg(''); setPanelCat('editar');
  };

  const abrirNuevoSvc = () => {
    setEditSvc(null);
    setFSvc({ nombre:'', precio:'', descripcion:'', duracion_minutos:'60', comision_porcentaje:'0', activa_comision:false });
    setMsg(''); setPanelSvc('nuevo');
  };

  const abrirEditarSvc = (svc: Servicio) => {
    setEditSvc(svc);
    setFSvc({
      nombre:              svc.nombre,
      precio:              String(svc.precio),
      descripcion:         svc.descripcion||'',
      duracion_minutos:    String(svc.duracion_minutos||60),
      comision_porcentaje: String(svc.comision_porcentaje||0),
      activa_comision:     (svc.comision_porcentaje||0) > 0,
    });
    setMsg(''); setPanelSvc('editar');
  };

  const serviciosFiltrados = catActiva
    ? servicios.filter(s=>s.categoria_id===catActiva.id)
    : servicios;

  // ── RENDER ────────────────────────────────────────────────
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:16 }}>

      {/* ══ SECCIÓN CATEGORÍAS ══════════════════════════════ */}
      <div style={{ ...card(t), padding:'18px 20px' }}>
        {/* Header sección */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16 }}>
          <div>
            <div style={{ fontWeight:800, fontSize:15, color:t.text }}>📂 Categorías</div>
            <div style={{ fontSize:12, color:t.sub, marginTop:2 }}>{categorias.length} categorías · click para filtrar servicios</div>
          </div>
          <button onClick={abrirNuevaCat} style={{
            background:`linear-gradient(135deg,#6c5ce7,#0984e3)`,
            border:'none', color:'#fff', borderRadius:10, padding:'8px 16px',
            cursor:'pointer', fontWeight:700, fontSize:13,
            boxShadow:'0 4px 14px rgba(108,92,231,0.30)',
          }}>+ Nueva categoría</button>
        </div>

        {/* Grid de categorías */}
        {loading ? (
          <div style={{ textAlign:'center', padding:'20px', color:t.sub }}>Cargando...</div>
        ) : (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(130px,1fr))', gap:10 }}>
            {categorias.map(cat => {
              const activa = catActiva?.id === cat.id;
              return (
                <div key={cat.id}
                  onClick={()=>seleccionarCat(cat)}
                  style={{
                    borderRadius:14, padding:'14px 12px', cursor:'pointer',
                    background: activa ? `${cat.color||'#8b5cf6'}22` : dk?'rgba(255,255,255,0.05)':'rgba(0,0,0,0.04)',
                    border:`2px solid ${activa ? cat.color||'#8b5cf6' : 'transparent'}`,
                    display:'flex', flexDirection:'column', alignItems:'center', gap:8,
                    transition:'all 0.18s cubic-bezier(0.34,1.2,0.64,1)',
                    transform: activa?'scale(1.04)':'scale(1)',
                    boxShadow: activa?`0 6px 20px ${cat.color||'#8b5cf6'}33`:'none',
                    position:'relative',
                  }}
                >
                  {/* Ícono */}
                  <div style={{
                    width:52, height:52, borderRadius:14, fontSize:24,
                    background:`${cat.color||'#8b5cf6'}22`,
                    border:`1.5px solid ${cat.color||'#8b5cf6'}44`,
                    display:'flex', alignItems:'center', justifyContent:'center',
                  }}>{cat.icono||'⭐'}</div>

                  <div style={{ textAlign:'center' }}>
                    <div style={{ fontWeight:700, fontSize:12, color:t.text, lineHeight:1.2 }}>{cat.nombre}</div>
                    <div style={{ fontSize:10, color:cat.color||'#8b5cf6', fontWeight:600, marginTop:2 }}>
                      {cat.total_servicios} servicio{cat.total_servicios!==1?'s':''}
                    </div>
                  </div>

                  {/* Acciones rápidas */}
                  <div style={{ display:'flex', gap:4 }} onClick={e=>e.stopPropagation()}>
                    <button onClick={()=>abrirEditarCat(cat)}
                      style={{ background:dk?'rgba(255,255,255,0.10)':'rgba(0,0,0,0.08)', border:'none', color:t.sub, width:24, height:24, borderRadius:6, cursor:'pointer', fontSize:11 }}>✎</button>
                    <button onClick={()=>eliminarCategoria(cat)}
                      style={{ background:'rgba(225,112,85,0.12)', border:'none', color:'#e17055', width:24, height:24, borderRadius:6, cursor:'pointer', fontSize:12 }}>✕</button>
                  </div>
                </div>
              );
            })}

            {/* Card vacía para crear */}
            <div onClick={abrirNuevaCat} style={{
              borderRadius:14, padding:'14px 12px', cursor:'pointer',
              background:'transparent',
              border:`2px dashed ${dk?'rgba(255,255,255,0.14)':'rgba(140,100,130,0.25)'}`,
              display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:6,
              minHeight:120, transition:'border-color 0.15s, background 0.15s',
            }}
              onMouseEnter={e=>{(e.currentTarget as HTMLDivElement).style.background=dk?'rgba(255,255,255,0.04)':'rgba(0,0,0,0.03)';(e.currentTarget as HTMLDivElement).style.borderColor='#6c5ce7';}}
              onMouseLeave={e=>{(e.currentTarget as HTMLDivElement).style.background='transparent';(e.currentTarget as HTMLDivElement).style.borderColor=dk?'rgba(255,255,255,0.14)':'rgba(140,100,130,0.25)';}}
            >
              <div style={{ fontSize:24, opacity:0.4 }}>＋</div>
              <div style={{ fontSize:11, color:t.sub, fontWeight:600 }}>Nueva categoría</div>
            </div>
          </div>
        )}
      </div>

      {/* ══ SECCIÓN SERVICIOS ═══════════════════════════════ */}
      <div style={{ ...card(t), padding:'18px 20px' }}>
        {/* Header */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16 }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            {catActiva && (
              <div style={{ width:32, height:32, borderRadius:9, background:`${catActiva.color}22`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:16 }}>{catActiva.icono}</div>
            )}
            <div>
              <div style={{ fontWeight:800, fontSize:15, color:t.text }}>
                {catActiva ? `Servicios · ${catActiva.nombre}` : '🛎️ Todos los servicios'}
              </div>
              <div style={{ fontSize:12, color:t.sub, marginTop:2 }}>
                {serviciosFiltrados.length} servicio{serviciosFiltrados.length!==1?'s':''}
                {catActiva && <span style={{ color:t.sub }}> · <button onClick={()=>{setCatActiva(null);cargarServicios();}} style={{ background:'none', border:'none', color:'#00d4aa', cursor:'pointer', fontSize:12, fontWeight:600 }}>Ver todos</button></span>}
              </div>
            </div>
          </div>
          <button onClick={abrirNuevoSvc} style={{
            background:`linear-gradient(135deg,#00d4aa,#0984e3)`,
            border:'none', color:'#fff', borderRadius:10, padding:'8px 16px',
            cursor:'pointer', fontWeight:700, fontSize:13,
            boxShadow:'0 4px 14px rgba(0,212,170,0.30)',
          }}>+ Nuevo servicio</button>
        </div>

        {/* Lista de servicios */}
        {serviciosFiltrados.length === 0 ? (
          <div style={{ textAlign:'center', padding:'32px', color:t.sub }}>
            <div style={{ fontSize:36, opacity:0.3, marginBottom:10 }}>🛎️</div>
            <div style={{ fontSize:13, fontWeight:600, opacity:0.6 }}>
              {catActiva ? `No hay servicios en ${catActiva.nombre}` : 'No hay servicios creados'}
            </div>
            <div style={{ fontSize:11, opacity:0.4, marginTop:4 }}>Crea el primer servicio con el botón de arriba</div>
          </div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {serviciosFiltrados.map(svc => {
              const catColor = svc.categoria_color || '#8b5cf6';
              return (
                <div key={svc.id} style={{
                  display:'flex', alignItems:'center', gap:12,
                  background: svc.estado
                    ? (dk?'rgba(255,255,255,0.05)':'rgba(0,0,0,0.03)')
                    : (dk?'rgba(255,255,255,0.02)':'rgba(0,0,0,0.01)'),
                  border:`1px solid ${svc.estado ? (dk?'rgba(255,255,255,0.10)':'rgba(140,100,130,0.20)') : 'transparent'}`,
                  borderLeft:`3px solid ${svc.estado?catColor:'rgba(200,200,200,0.20)'}`,
                  borderRadius:12, padding:'12px 14px',
                  opacity: svc.estado ? 1 : 0.5,
                  transition:'all 0.15s',
                }}>
                  {/* Ícono categoría */}
                  <div style={{ width:38, height:38, borderRadius:10, background:`${catColor}18`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>
                    {svc.categoria_icono||'🛎️'}
                  </div>

                  {/* Info */}
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
                      <span style={{ fontWeight:700, fontSize:14, color:t.text }}>{svc.nombre}</span>
                      {!svc.estado && <span style={{ fontSize:9, fontWeight:700, background:'rgba(225,112,85,0.20)', color:'#e17055', borderRadius:99, padding:'1px 7px' }}>Inactivo</span>}
                      {(svc.comision_porcentaje||0)>0 && (
                        <span style={{ fontSize:9, fontWeight:700, background:'rgba(108,92,231,0.18)', color:'#a29bfe', borderRadius:99, padding:'1px 7px' }}>
                          Comisión {svc.comision_porcentaje}%
                        </span>
                      )}
                    </div>
                    <div style={{ display:'flex', gap:10, marginTop:3, flexWrap:'wrap' }}>
                      {svc.categoria_nombre && <span style={{ fontSize:11, color:catColor, fontWeight:600 }}>{svc.categoria_icono} {svc.categoria_nombre}</span>}
                      {svc.duracion_minutos && <span style={{ fontSize:11, color:t.sub }}>⏱ {svc.duracion_minutos}min</span>}
                      {svc.descripcion && <span style={{ fontSize:11, color:t.sub, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:200 }}>{svc.descripcion}</span>}
                    </div>
                  </div>

                  {/* Precio */}
                  <div style={{ textAlign:'right', flexShrink:0 }}>
                    <div style={{ fontSize:18, fontWeight:800, color:'#00d4aa' }}>${Number(svc.precio).toFixed(2)}</div>
                  </div>

                  {/* Acciones */}
                  <div style={{ display:'flex', gap:5, flexShrink:0 }}>
                    <button onClick={()=>abrirEditarSvc(svc)}
                      style={{ background:dk?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.07)', border:'none', color:t.text, width:30, height:30, borderRadius:8, cursor:'pointer', fontSize:13 }}>✎</button>
                    <button onClick={()=>toggleServicio(svc)} title={svc.estado?'Desactivar':'Activar'}
                      style={{ background:svc.estado?'rgba(0,212,170,0.12)':'rgba(200,200,200,0.10)', border:`1px solid ${svc.estado?'rgba(0,212,170,0.30)':'transparent'}`, color:svc.estado?'#00d4aa':t.sub, width:30, height:30, borderRadius:8, cursor:'pointer', fontSize:13 }}>
                      {svc.estado?'✓':'○'}
                    </button>
                    <button onClick={()=>eliminarServicio(svc)}
                      style={{ background:'rgba(225,112,85,0.10)', border:'none', color:'#e17055', width:30, height:30, borderRadius:8, cursor:'pointer', fontSize:13 }}>🗑</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ══ PANEL CATEGORÍA ═════════════════════════════════ */}
      {panelCat && (
        <Panel title={editCat?'Editar categoría':'Nueva categoría'} sub='Organiza tus servicios por tipo'
          onClose={()=>setPanelCat(null)} onSave={guardarCategoria}
          saving={saving} msg={msg} t={t} accentColor='#6c5ce7'>

          <div>
            <label style={lbl(t)}>Nombre de la categoría *</label>
            <input value={fCat.nombre} onChange={e=>setFCat(p=>({...p,nombre:e.target.value}))}
              placeholder='Ej: Extensiones, Tratamientos...' style={inp(t)}/>
          </div>

          {/* Selector de ícono */}
          <div>
            <label style={lbl(t)}>Ícono</label>
            <div style={{ display:'flex', gap:4, flexWrap:'wrap', padding:'10px', background:dk?'rgba(255,255,255,0.04)':'rgba(0,0,0,0.04)', borderRadius:10, border:`1px solid ${t.border}` }}>
              {ICONOS_PRESET.map(ico=>(
                <button key={ico} onClick={()=>setFCat(p=>({...p,icono:ico}))}
                  style={{ width:36, height:36, borderRadius:8, fontSize:18, cursor:'pointer', border:`2px solid ${fCat.icono===ico?'#6c5ce7':'transparent'}`, background:fCat.icono===ico?'rgba(108,92,231,0.20)':'transparent', transition:'all 0.12s' }}>
                  {ico}
                </button>
              ))}
            </div>
            <div style={{ marginTop:8, padding:'10px 12px', background:dk?'rgba(255,255,255,0.04)':'rgba(0,0,0,0.04)', borderRadius:10, border:`1px solid ${t.border}`, display:'flex', alignItems:'center', gap:10 }}>
              <span style={{ fontSize:11, color:t.sub }}>O escribe tu ícono:</span>
              <input value={fCat.icono} onChange={e=>setFCat(p=>({...p,icono:e.target.value}))}
                style={{ ...inp(t), width:70, textAlign:'center', fontSize:18 }}/>
              <div style={{ width:40, height:40, borderRadius:10, background:`${fCat.color}22`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:22 }}>{fCat.icono}</div>
            </div>
          </div>

          {/* Selector de color */}
          <div>
            <label style={lbl(t)}>Color</label>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:8 }}>
              {COLORES_PRESET.map(col=>(
                <button key={col} onClick={()=>setFCat(p=>({...p,color:col}))}
                  style={{ width:28, height:28, borderRadius:'50%', background:col, border:`3px solid ${fCat.color===col?'#fff':'transparent'}`, cursor:'pointer', boxShadow:fCat.color===col?`0 0 0 2px ${col}`:'none', transition:'all 0.12s' }}/>
              ))}
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <input type='color' value={fCat.color} onChange={e=>setFCat(p=>({...p,color:e.target.value}))}
                style={{ width:40, height:36, borderRadius:8, cursor:'pointer', border:'none', background:'transparent' }}/>
              <input value={fCat.color} onChange={e=>setFCat(p=>({...p,color:e.target.value}))}
                placeholder='#color' style={{ ...inp(t), flex:1 }}/>
            </div>
          </div>

          {/* Preview */}
          <div style={{ padding:'14px', background:dk?'rgba(255,255,255,0.04)':'rgba(0,0,0,0.04)', borderRadius:12, border:`1px solid ${t.border}`, display:'flex', alignItems:'center', gap:12 }}>
            <div style={{ width:52, height:52, borderRadius:14, background:`${fCat.color}22`, border:`1.5px solid ${fCat.color}55`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:24 }}>{fCat.icono}</div>
            <div>
              <div style={{ fontWeight:700, fontSize:14, color:t.text }}>{fCat.nombre||'Nombre de categoría'}</div>
              <div style={{ fontSize:11, color:fCat.color, fontWeight:600, marginTop:2 }}>Vista previa</div>
            </div>
          </div>
        </Panel>
      )}

      {/* ══ PANEL SERVICIO ══════════════════════════════════ */}
      {panelSvc && (
        <Panel
          title={editSvc?'Editar servicio':'Nuevo servicio'}
          sub={catActiva?`Categoría: ${catActiva.icono} ${catActiva.nombre}`:'Selecciona una categoría primero para organizar mejor'}
          onClose={()=>setPanelSvc(null)} onSave={guardarServicio}
          saving={saving} msg={msg} t={t} accentColor='#00d4aa'>

          {/* Categoría — si no hay activa */}
          {!catActiva && !editSvc && (
            <div style={{ padding:'10px 12px', background:'rgba(253,203,110,0.12)', border:'1px solid rgba(253,203,110,0.30)', borderRadius:10 }}>
              <span style={{ fontSize:12, color:'#fdcb6e', fontWeight:600 }}>💡 Tip: Selecciona una categoría arriba para asignarla al servicio automáticamente</span>
            </div>
          )}

          <div>
            <label style={lbl(t)}>Nombre del servicio *</label>
            <input value={fSvc.nombre} onChange={e=>setFSvc(p=>({...p,nombre:e.target.value}))}
              placeholder='Ej: Corte dama, Tinte completo...' style={inp(t)}/>
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
            <div>
              <label style={lbl(t)}>Precio ($) *</label>
              <input type='number' value={fSvc.precio} onChange={e=>setFSvc(p=>({...p,precio:e.target.value}))}
                placeholder='0.00' min='0' step='0.50' style={inp(t)}/>
            </div>
            <div>
              <label style={lbl(t)}>Duración est. (min)</label>
              <select value={fSvc.duracion_minutos} onChange={e=>setFSvc(p=>({...p,duracion_minutos:e.target.value}))}
                style={inp(t)}>
                {[15,30,45,60,90,120,180,240].map(m=>(
                  <option key={m} value={m} style={{ background:dk?'#1a1a2e':'#fff' }}>{m}min{m>=60?` (${m/60}h)`:''}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label style={lbl(t)}>Descripción <span style={{ color:t.sub, fontWeight:400 }}>(opcional)</span></label>
            <textarea value={fSvc.descripcion} onChange={e=>setFSvc(p=>({...p,descripcion:e.target.value}))}
              placeholder='Describe el servicio brevemente...' rows={2}
              style={{ ...inp(t), resize:'none' } as React.CSSProperties}/>
          </div>

          {/* Comisión — toggle */}
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 12px', background:fSvc.activa_comision?'rgba(108,92,231,0.10)':'rgba(0,0,0,0.04)', borderRadius:10, border:`1px solid ${fSvc.activa_comision?'rgba(108,92,231,0.30)':t.border}`, cursor:'pointer', transition:'all 0.15s' }}
              onClick={()=>setFSvc(p=>({...p,activa_comision:!p.activa_comision}))}>
              <div style={{ width:20, height:20, borderRadius:6, border:`2px solid ${fSvc.activa_comision?'#6c5ce7':t.sub}`, background:fSvc.activa_comision?'#6c5ce7':'transparent', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                {fSvc.activa_comision && <span style={{ color:'#fff', fontSize:12, fontWeight:700 }}>✓</span>}
              </div>
              <div>
                <span style={{ fontSize:13, fontWeight:600, color:fSvc.activa_comision?'#a29bfe':t.sub }}>Activar comisión por este servicio</span>
                <div style={{ fontSize:11, color:t.sub, marginTop:1 }}>Se asignará al empleado que realice el servicio</div>
              </div>
            </div>
            {fSvc.activa_comision && (
              <div style={{ marginTop:8 }}>
                <label style={lbl(t)}>Porcentaje de comisión (%)</label>
                <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                  <input type='number' value={fSvc.comision_porcentaje}
                    onChange={e=>setFSvc(p=>({...p,comision_porcentaje:e.target.value}))}
                    min='0' max='100' step='1' placeholder='0' style={{ ...inp(t), flex:1 }}/>
                  <span style={{ fontSize:13, color:'#a29bfe', fontWeight:700 }}>%</span>
                  {fSvc.precio && Number(fSvc.precio)>0 && Number(fSvc.comision_porcentaje)>0 && (
                    <span style={{ fontSize:12, color:'#00d4aa', fontWeight:600, whiteSpace:'nowrap' }}>
                      = ${(Number(fSvc.precio)*Number(fSvc.comision_porcentaje)/100).toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </Panel>
      )}

      <style>{`
        @keyframes slideInRight { from{opacity:0;transform:translateX(30px)} to{opacity:1;transform:translateX(0)} }
        ::-webkit-scrollbar{width:3px}
        ::-webkit-scrollbar-thumb{background:rgba(108,92,231,0.25);border-radius:3px}
      `}</style>
    </div>
  );
}