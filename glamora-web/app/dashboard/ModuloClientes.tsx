'use client';
import React, { useState, useEffect, useCallback } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
const BLUR = 'blur(14px)';
const C = {
  verde:'#00d4aa', azul:'#0984e3', morado:'#8b5cf6',
  coral:'#f67280', amber:'#fdcb6e', rojo:'#e17055',
  pink:'#e879f9',  gold:'#fbbf24',
};
const TIPO_CFG: Record<string,{label:string;color:string;icon:string}> = {
  normal:    { label:'Cliente',     color:C.azul,   icon:'👤' },
  frecuente: { label:'Frecuente',   color:C.verde,  icon:'⭐' },
  membresia: { label:'VIP',         color:C.gold,   icon:'👑' },
  empresa:   { label:'Empresarial', color:C.morado, icon:'🤝' },
};

interface Cliente {
  id:number; nombre:string; dui?:string; telefono?:string; correo?:string;
  fecha_nacimiento?:string; notas?:string; estado:boolean;
  tipo_cliente:string; puntos_fidelidad:number; servicios_acumulados:number;
  membresia_activa:boolean; membresia_inicio?:string; membresia_vence?:string;
  alianza_id?:number; alianza_nombre?:string; descuento_porcentaje:number;
  tarjeta_id?:string; fecha_registro:string; total_citas?:number; ultima_visita?:string;
}
interface Stats {
  total_activos:number; total_membresia:number;
  total_empresa:number; total_frecuente:number; nuevos_mes:number;
}
interface Alianza {
  id:number; nombre:string; contacto?:string; telefono?:string;
  correo?:string; descuento_porcentaje:number; total_clientes?:number;
}

const tok = () => typeof window==='undefined'?'':localStorage.getItem('token')||'';
const hdr = () => ({ Authorization:`Bearer ${tok()}`, 'Content-Type':'application/json' });

function inp(t:Record<string,string>):React.CSSProperties {
  const dk=!t.text?.startsWith('#1');
  return { width:'100%', padding:'10px 12px', boxSizing:'border-box' as const,
    background:dk?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.05)',
    border:`1px solid ${dk?'rgba(255,255,255,0.14)':'rgba(140,100,120,0.28)'}`,
    borderRadius:10, color:t.text, fontSize:13, outline:'none' };
}
function lbl(t:Record<string,string>):React.CSSProperties {
  return { display:'block', marginBottom:5, fontSize:10, fontWeight:700,
    color:t.sub, textTransform:'uppercase' as const, letterSpacing:1 };
}

// ── Tarjeta digital ───────────────────────────────────────
function TarjetaDigital({ c, t }:{ c:Cliente; t:Record<string,string> }) {
  const tipo = TIPO_CFG[c.tipo_cliente]||TIPO_CFG.normal;
  const esVip = c.tipo_cliente==='membresia';
  const vence = c.membresia_vence
    ? new Date(c.membresia_vence).toLocaleDateString('es-SV',{month:'short',year:'numeric'})
    : null;
  return (
    <div style={{
      borderRadius:16, padding:'18px 20px', position:'relative', overflow:'hidden',
      background: esVip
        ? 'linear-gradient(135deg,#1a0a2e 0%,#2d1b69 45%,#1a3a2e 100%)'
        : `linear-gradient(135deg,${tipo.color}20 0%,${tipo.color}06 100%)`,
      border:`1.5px solid ${esVip?C.gold+'55':tipo.color+'44'}`,
      boxShadow: esVip?`0 8px 32px ${C.gold}22`:`0 4px 16px ${tipo.color}18`,
    }}>
      {esVip && <>
        <div style={{position:'absolute',top:-18,right:-18,width:90,height:90,borderRadius:'50%',background:`${C.gold}10`,pointerEvents:'none'}}/>
        <div style={{position:'absolute',bottom:-12,left:24,width:55,height:55,borderRadius:'50%',background:`${C.morado}14`,pointerEvents:'none'}}/>
        <div style={{position:'absolute',top:10,right:55,fontSize:9,color:`${C.gold}55`,pointerEvents:'none'}}>✦</div>
      </>}
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:12}}>
        <div>
          <div style={{fontSize:9,fontWeight:700,letterSpacing:2,textTransform:'uppercase',color:esVip?C.gold:tipo.color,marginBottom:3}}>
            {tipo.icon} Glamora Suites · {tipo.label}
          </div>
          <div style={{fontSize:16,fontWeight:800,color:esVip?'#fff':t.text}}>{c.nombre}</div>
        </div>
        <div style={{fontSize:20}}>{esVip?'👑':c.tipo_cliente==='empresa'?'🤝':''}</div>
      </div>
      <div style={{fontFamily:'monospace',fontSize:13,fontWeight:700,letterSpacing:3,color:esVip?`${C.gold}cc`:`${tipo.color}cc`,marginBottom:10}}>
        {c.tarjeta_id||`GS-${String(c.id).padStart(6,'0')}`}
      </div>
      <div style={{display:'flex',gap:14,flexWrap:'wrap'}}>
        <div>
          <div style={{fontSize:9,color:esVip?'rgba(255,255,255,0.45)':t.sub,textTransform:'uppercase',letterSpacing:1}}>Visitas</div>
          <div style={{fontSize:15,fontWeight:800,color:esVip?'#fff':t.text}}>{c.total_citas||0}</div>
        </div>
        <div>
          <div style={{fontSize:9,color:esVip?'rgba(255,255,255,0.45)':t.sub,textTransform:'uppercase',letterSpacing:1}}>Puntos</div>
          <div style={{fontSize:15,fontWeight:800,color:esVip?C.gold:tipo.color}}>{c.puntos_fidelidad||0}</div>
        </div>
        {(c.descuento_porcentaje||0)>0 && (
          <div>
            <div style={{fontSize:9,color:esVip?'rgba(255,255,255,0.45)':t.sub,textTransform:'uppercase',letterSpacing:1}}>Descuento</div>
            <div style={{fontSize:15,fontWeight:800,color:C.verde}}>{c.descuento_porcentaje}%</div>
          </div>
        )}
        {vence && (
          <div style={{marginLeft:'auto',textAlign:'right'}}>
            <div style={{fontSize:9,color:'rgba(255,255,255,0.45)',textTransform:'uppercase',letterSpacing:1}}>Vence</div>
            <div style={{fontSize:11,fontWeight:700,color:C.gold}}>{vence}</div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Panel lateral ─────────────────────────────────────────
function Panel({ title, sub, onClose, onSave, saving, msg, children, t, acc='#0984e3' }:{
  title:string; sub?:string; onClose:()=>void; onSave:()=>void;
  saving:boolean; msg:string; children:React.ReactNode;
  t:Record<string,string>; acc?:string;
}) {
  const dk=!t.text?.startsWith('#1');
  return (
    <div style={{position:'fixed',inset:0,zIndex:500,display:'flex',justifyContent:'flex-end'}}
      onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <div style={{
        width:'clamp(300px,36vw,440px)', height:'100%',
        background:dk?'rgba(14,10,32,0.97)':'rgba(252,248,255,0.97)',
        backdropFilter:'blur(24px)', borderLeft:`1px solid ${t.border}`,
        display:'flex', flexDirection:'column',
        animation:'slideInRight 0.28s cubic-bezier(0.34,1.2,0.64,1)',
        boxShadow:'-8px 0 40px rgba(0,0,0,0.25)',
      }}>
        <div style={{padding:'18px 20px',borderBottom:`1px solid ${t.border}`,background:`${acc}10`,display:'flex',alignItems:'center',justifyContent:'space-between',flexShrink:0}}>
          <div>
            <div style={{fontWeight:800,fontSize:16,color:t.text}}>{title}</div>
            {sub&&<div style={{color:t.sub,fontSize:12,marginTop:2}}>{sub}</div>}
          </div>
          <button onClick={onClose} style={{background:dk?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.07)',border:'none',color:t.text,width:32,height:32,borderRadius:9,cursor:'pointer',fontSize:16}}>✕</button>
        </div>
        <div style={{flex:1,overflowY:'auto',padding:'18px 20px',display:'flex',flexDirection:'column',gap:14}}>
          {children}
        </div>
        <div style={{padding:'14px 20px',borderTop:`1px solid ${t.border}`,flexShrink:0,display:'flex',flexDirection:'column',gap:8}}>
          {msg&&<div style={{padding:'8px 12px',borderRadius:8,fontSize:12,fontWeight:600,
            background:msg.startsWith('✓')?`${acc}20`:'rgba(225,112,85,0.18)',
            color:msg.startsWith('✓')?acc:C.rojo,
            border:`1px solid ${msg.startsWith('✓')?acc+'44':'rgba(225,112,85,0.40)'}`}}>{msg}</div>}
          <div style={{display:'flex',gap:8}}>
            <button onClick={onClose} style={{flex:1,padding:'11px',background:dk?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.05)',border:`1px solid ${t.border}`,color:t.sub,borderRadius:10,cursor:'pointer',fontWeight:600,fontSize:13}}>Cancelar</button>
            <button onClick={onSave} disabled={saving} style={{flex:2,padding:'11px',background:saving?`${acc}40`:`linear-gradient(135deg,${acc},${acc}bb)`,border:'none',color:'#fff',borderRadius:10,cursor:saving?'not-allowed':'pointer',fontWeight:700,fontSize:13,boxShadow:saving?'none':`0 4px 14px ${acc}44`}}>
              {saving?'Guardando...':'✓ Guardar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════
export default function ModuloClientes({ t }:{ t:Record<string,string> }) {
  const dk = !t.text?.startsWith('#1');
  const border = dk?'rgba(255,255,255,0.11)':'rgba(140,100,130,0.25)';

  const [clientes,    setClientes]   = useState<Cliente[]>([]);
  const [stats,       setStats]      = useState<Stats>({ total_activos:0,total_membresia:0,total_empresa:0,total_frecuente:0,nuevos_mes:0 });
  const [alianzas,    setAlianzas]   = useState<Alianza[]>([]);
  const [loading,     setLoading]    = useState(true);
  const [buscar,      setBuscar]     = useState('');
  const resetPagina = () => setPagina(1);
  const [filtroTipo,  setFiltroTipo] = useState('');
  const [tab,         setTab]        = useState<'clientes'|'alianzas'>('clientes');
  const [panel,       setPanel]      = useState<'cliente'|'alianza'|'fidelizar'|null>(null);
  const [editC,       setEditC]      = useState<Cliente|null>(null);
  const [editA,       setEditA]      = useState<Alianza|null>(null);
  const [clienteSel,  setClienteSel] = useState<Cliente|null>(null);
  const [saving,      setSaving]     = useState(false);
  const [msg,         setMsg]        = useState('');
  const POR_PAG = 24; // tarjetas por página
  const [pagina,      setPagina]     = useState(1);

  const FC0 = { nombre:'',dui:'',telefono:'',correo:'',fecha_nacimiento:'',notas:'' };
  const FA0 = { nombre:'',contacto:'',telefono:'',correo:'',descuento_porcentaje:'0' };
  const FF0 = { tipo:'membresia',meses:'1',alianza_id:'',descuento_porcentaje:'0' };
  const [fC,setFC] = useState(FC0);
  const [fA,setFA] = useState(FA0);
  const [fF,setFF] = useState(FF0);

  // ── Cargar ──────────────────────────────────────────────
  const cargar = useCallback(async () => {
    try {
      const p = new URLSearchParams();
      if (buscar)     p.set('buscar', buscar);
      if (filtroTipo) p.set('tipo_cliente', filtroTipo);
      const r = await fetch(`${API}/api/clientes?${p}`, { headers:{ Authorization:`Bearer ${tok()}` }});
      const d = await r.json();
      if (d.ok) { setClientes(d.clientes); setStats(d.stats); }
    } catch(e) { console.error(e); }
  }, [buscar, filtroTipo]);

  const cargarAlianzas = useCallback(async () => {
    try {
      const r = await fetch(`${API}/api/clientes/alianzas`, { headers:{ Authorization:`Bearer ${tok()}` }});
      const d = await r.json();
      if (d.ok) setAlianzas(d.alianzas);
    } catch(e) { console.error(e); }
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    setLoading(true);
    Promise.all([cargar(), cargarAlianzas()]).finally(()=>setLoading(false));
  }, [buscar, filtroTipo]);

  // ── Abrir panels ────────────────────────────────────────
  const abrirNuevoCliente = () => { setEditC(null); setFC(FC0); setMsg(''); setPanel('cliente'); };
  const abrirEditarCliente = (c:Cliente) => {
    setEditC(c);
    setFC({ nombre:c.nombre, dui:c.dui||'', telefono:c.telefono||'', correo:c.correo||'', fecha_nacimiento:c.fecha_nacimiento?.substring(0,10)||'', notas:c.notas||'' });
    setMsg(''); setPanel('cliente');
  };
  const abrirFidelizar = (c:Cliente) => {
    setClienteSel(c);
    setFF({ tipo:'membresia', meses:'1', alianza_id:String(c.alianza_id||''), descuento_porcentaje:String(c.descuento_porcentaje||0) });
    setMsg(''); setPanel('fidelizar');
  };

  // ── Guardar ─────────────────────────────────────────────
  const guardarCliente = async () => {
    if (!fC.nombre.trim()) { setMsg('El nombre es requerido'); return; }
    setSaving(true); setMsg('');
    try {
      const url    = editC ? `${API}/api/clientes/${editC.id}` : `${API}/api/clientes`;
      const method = editC ? 'PUT' : 'POST';
      const r = await fetch(url, { method, headers:hdr(), body:JSON.stringify(fC) });
      const d = await r.json();
      if (d.ok) { setMsg('✓ Guardado'); cargar(); setTimeout(()=>setPanel(null),700); }
      else setMsg(d.msg||'Error al guardar');
    } catch { setMsg('Error de conexión'); }
    setSaving(false);
  };

  const guardarAlianza = async () => {
    if (!fA.nombre.trim()) { setMsg('El nombre es requerido'); return; }
    setSaving(true); setMsg('');
    try {
      const url    = editA ? `${API}/api/clientes/alianzas/${editA.id}` : `${API}/api/clientes/alianzas`;
      const method = editA ? 'PUT' : 'POST';
      const r = await fetch(url, { method, headers:hdr(), body:JSON.stringify({ ...fA, descuento_porcentaje:Number(fA.descuento_porcentaje) }) });
      const d = await r.json();
      if (d.ok) { setMsg('✓ Guardado'); cargarAlianzas(); setTimeout(()=>setPanel(null),700); }
      else setMsg(d.msg||'Error al guardar');
    } catch { setMsg('Error de conexión'); }
    setSaving(false);
  };

  const guardarFidelizacion = async () => {
    if (!clienteSel) return;
    setSaving(true); setMsg('');
    try {
      let url='', body={};
      if (fF.tipo==='membresia') {
        url=`${API}/api/clientes/${clienteSel.id}/membresia`;
        body={ meses:Number(fF.meses) };
      } else if (fF.tipo==='empresa') {
        if (!fF.alianza_id) { setMsg('Selecciona una alianza'); setSaving(false); return; }
        url=`${API}/api/clientes/${clienteSel.id}/alianza`;
        body={ alianza_id:Number(fF.alianza_id), descuento_porcentaje:Number(fF.descuento_porcentaje) };
      } else {
        // frecuente — solo cambia tipo
        url=`${API}/api/clientes/${clienteSel.id}`;
        const method='PUT';
        const r = await fetch(url, { method, headers:hdr(), body:JSON.stringify({ tipo_cliente:'frecuente' }) });
        const d = await r.json();
        if (d.ok) { setMsg('✓ Cliente marcado como frecuente'); cargar(); setTimeout(()=>setPanel(null),700); }
        else setMsg(d.msg||'Error');
        setSaving(false); return;
      }
      const r = await fetch(url, { method:'PATCH', headers:hdr(), body:JSON.stringify(body) });
      const d = await r.json();
      if (d.ok) { setMsg('✓ Fidelización aplicada'); cargar(); setTimeout(()=>setPanel(null),700); }
      else setMsg(d.msg||'Error');
    } catch { setMsg('Error de conexión'); }
    setSaving(false);
  };

  const toggleCliente = async (c:Cliente) => {
    try {
      await fetch(`${API}/api/clientes/${c.id}/toggle`,{ method:'PATCH', headers:{ Authorization:`Bearer ${tok()}` }});
      cargar();
    } catch(e){ console.error(e); }
  };

  const eliminarCliente = async (c:Cliente) => {
    if (!confirm(`¿Eliminar a ${c.nombre}? Esta acción no se puede deshacer.`)) return;
    try {
      await fetch(`${API}/api/clientes/${c.id}`,{ method:'DELETE', headers:{ Authorization:`Bearer ${tok()}` }});
      cargar();
    } catch(e){ console.error(e); }
  };

  const eliminarAlianza = async (a:Alianza) => {
    if (!confirm(`¿Eliminar alianza "${a.nombre}"? Los clientes asociados quedarán sin alianza.`)) return;
    try {
      await fetch(`${API}/api/clientes/alianzas/${a.id}`,{ method:'DELETE', headers:{ Authorization:`Bearer ${tok()}` }});
      cargarAlianzas();
    } catch(e){ console.error(e); }
  };

  // ── RENDER ───────────────────────────────────────────────
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:14 }}>

      {/* ══ STATS ══════════════════════════════════════════ */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(155px,1fr))', gap:10 }}>
        {[
          { label:'Clientes activos', valor:stats.total_activos,   color:C.azul,   icon:'👥', tipo:'' },
          { label:'Nuevos este mes',  valor:stats.nuevos_mes,      color:C.verde,  icon:'✨', tipo:'' },
          { label:'Miembros VIP',     valor:stats.total_membresia, color:C.gold,   icon:'👑', tipo:'membresia' },
          { label:'Empresariales',    valor:stats.total_empresa,   color:C.morado, icon:'🤝', tipo:'empresa' },
          { label:'Frecuentes',       valor:stats.total_frecuente, color:C.coral,  icon:'⭐', tipo:'frecuente' },
        ].map(s=>(
          <div key={s.label}
            onClick={()=>s.tipo&&setFiltroTipo(filtroTipo===s.tipo?'':s.tipo)}
            style={{
              background:t.card, backdropFilter:BLUR, border:`1.5px solid ${filtroTipo===s.tipo&&s.tipo?s.color:t.border}`,
              borderRadius:14, padding:'14px 16px',
              cursor:s.tipo?'pointer':'default',
              transform:filtroTipo===s.tipo&&s.tipo?'scale(1.03)':'scale(1)',
              transition:'all 0.15s',
            }}>
            <div style={{display:'flex',alignItems:'center',gap:10}}>
              <div style={{width:38,height:38,borderRadius:10,background:`${s.color}18`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:18}}>{s.icon}</div>
              <div>
                <div style={{color:t.sub,fontSize:10,marginBottom:2}}>{s.label}</div>
                <div style={{color:s.color,fontSize:24,fontWeight:800,lineHeight:1}}>{s.valor}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ══ TABS + ACCIONES ════════════════════════════════ */}
      <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
        {(['clientes','alianzas'] as const).map(tb=>(
          <button key={tb} onClick={()=>setTab(tb)} style={{
            padding:'8px 18px', borderRadius:10, cursor:'pointer', fontWeight:700, fontSize:13,
            background:tab===tb?`linear-gradient(135deg,${C.azul},${C.morado})`:'transparent',
            border:`1px solid ${tab===tb?'transparent':border}`,
            color:tab===tb?'#fff':t.sub,
            boxShadow:tab===tb?`0 4px 14px ${C.azul}30`:'none',
          }}>
            {tb==='clientes'?`👥 Clientes (${stats.total_activos})`:`🤝 Alianzas (${alianzas.length})`}
          </button>
        ))}
        <div style={{flex:1}}/>
        {tab==='clientes'&&(
          <button onClick={abrirNuevoCliente} style={{background:`linear-gradient(135deg,${C.azul},${C.morado})`,border:'none',color:'#fff',borderRadius:10,padding:'8px 16px',cursor:'pointer',fontWeight:700,fontSize:13,boxShadow:`0 4px 14px ${C.azul}30`}}>+ Nuevo cliente</button>
        )}
        {tab==='alianzas'&&(
          <button onClick={()=>{setEditA(null);setFA(FA0);setMsg('');setPanel('alianza');}} style={{background:`linear-gradient(135deg,${C.morado},${C.pink})`,border:'none',color:'#fff',borderRadius:10,padding:'8px 16px',cursor:'pointer',fontWeight:700,fontSize:13,boxShadow:`0 4px 14px ${C.morado}30`}}>+ Nueva alianza</button>
        )}
      </div>

      {/* ══ TAB CLIENTES ════════════════════════════════════ */}
      {tab==='clientes'&&(
        <div style={{background:t.card,backdropFilter:BLUR,border:`1px solid ${t.border}`,borderRadius:16,padding:'16px 18px'}}>
          {/* Buscador + filtro tipo */}
          <div style={{display:'flex',gap:10,marginBottom:16,flexWrap:'wrap'}}>
            <input value={buscar} onChange={e=>{setBuscar(e.target.value);setPagina(1);}}
              placeholder='🔍 Buscar por nombre, teléfono, DUI...'
              style={{...inp(t),flex:1,minWidth:200}}/>
            <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
              {Object.entries(TIPO_CFG).map(([k,v])=>(
                <button key={k} onClick={()=>{setFiltroTipo(filtroTipo===k?'':k);setPagina(1);}} style={{
                  padding:'8px 12px',borderRadius:9,cursor:'pointer',fontSize:11,fontWeight:600,
                  border:`1px solid ${filtroTipo===k?v.color:border}`,
                  background:filtroTipo===k?`${v.color}20`:'transparent',
                  color:filtroTipo===k?v.color:t.sub,
                }}>{v.icon} {v.label}</button>
              ))}
            </div>
          </div>

          {/* Grid de clientes */}
          {loading ? (
            <div style={{textAlign:'center',padding:'40px',color:t.sub}}>Cargando clientes...</div>
          ) : clientes.length===0 ? (
            <div style={{textAlign:'center',padding:'40px',color:t.sub}}>
              <div style={{fontSize:36,opacity:0.3,marginBottom:10}}>👥</div>
              <div style={{fontSize:13,fontWeight:600,opacity:0.6}}>{buscar?`Sin resultados para "${buscar}"`:'No hay clientes registrados'}</div>
              <button onClick={abrirNuevoCliente} style={{marginTop:12,padding:'9px 20px',background:`linear-gradient(135deg,${C.azul},${C.morado})`,border:'none',color:'#fff',borderRadius:10,cursor:'pointer',fontWeight:700,fontSize:13}}>+ Registrar primer cliente</button>
            </div>
          ) : (
            <>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(310px,1fr))',gap:12}}>
              {clientes.slice((pagina-1)*POR_PAG, pagina*POR_PAG).map(c=>{
                const tipo=TIPO_CFG[c.tipo_cliente]||TIPO_CFG.normal;
                return (
                  <div key={c.id} style={{
                    borderRadius:14, padding:'14px 16px',
                    background:dk?'rgba(255,255,255,0.05)':'rgba(0,0,0,0.03)',
                    border:`1px solid ${c.tipo_cliente==='membresia'?C.gold+'44':border}`,
                    borderLeft:`3px solid ${tipo.color}`,
                    opacity:c.estado?1:0.5, transition:'all 0.15s',
                  }}>
                    <div style={{display:'flex',alignItems:'flex-start',gap:12}}>
                      {/* Avatar inicial */}
                      <div style={{width:46,height:46,borderRadius:13,background:`${tipo.color}22`,border:`1.5px solid ${tipo.color}44`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:19,flexShrink:0,fontWeight:800,color:tipo.color}}>
                        {c.nombre.charAt(0).toUpperCase()}
                      </div>

                      <div style={{flex:1,minWidth:0}}>
                        {/* Nombre + badges */}
                        <div style={{display:'flex',alignItems:'center',gap:6,flexWrap:'wrap',marginBottom:3}}>
                          <span style={{fontWeight:700,fontSize:14,color:t.text}}>{c.nombre}</span>
                          <span style={{fontSize:9,fontWeight:700,borderRadius:99,padding:'2px 7px',background:`${tipo.color}20`,color:tipo.color}}>{tipo.icon} {tipo.label}</span>
                          {!c.estado&&<span style={{fontSize:9,fontWeight:700,background:'rgba(225,112,85,0.20)',color:C.rojo,borderRadius:99,padding:'2px 7px'}}>Inactivo</span>}
                          {c.membresia_activa&&<span style={{fontSize:9,fontWeight:700,background:`${C.gold}20`,color:C.gold,borderRadius:99,padding:'2px 7px'}}>👑 VIP</span>}
                        </div>
                        {/* Contacto */}
                        <div style={{color:t.sub,fontSize:11,display:'flex',gap:10,flexWrap:'wrap',marginBottom:6}}>
                          {c.telefono&&<span>📱 {c.telefono}</span>}
                          {c.correo&&<span style={{overflow:'hidden',textOverflow:'ellipsis',maxWidth:170,whiteSpace:'nowrap'}}>✉️ {c.correo}</span>}
                          {c.dui&&<span>🪪 {c.dui}</span>}
                        </div>
                        {/* Stats mini */}
                        <div style={{display:'flex',gap:12}}>
                          <span style={{fontSize:11,color:t.sub}}><span style={{fontWeight:700,color:C.azul}}>{c.total_citas||0}</span> visitas</span>
                          <span style={{fontSize:11,color:t.sub}}><span style={{fontWeight:700,color:C.gold}}>{c.puntos_fidelidad||0}</span> pts</span>
                          {(c.descuento_porcentaje||0)>0&&<span style={{fontSize:11,fontWeight:700,color:C.verde}}>{c.descuento_porcentaje}% dto</span>}
                          {c.alianza_nombre&&<span style={{fontSize:10,color:C.morado,fontWeight:600}}>🤝 {c.alianza_nombre}</span>}
                        </div>
                      </div>

                      {/* Acciones */}
                      <div style={{display:'flex',flexDirection:'column',gap:5,flexShrink:0}}>
                        <button onClick={()=>abrirEditarCliente(c)} title='Editar'
                          style={{background:dk?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.07)',border:'none',color:t.text,width:28,height:28,borderRadius:7,cursor:'pointer',fontSize:12}}>✎</button>
                        <button onClick={()=>abrirFidelizar(c)} title='Fidelizar'
                          style={{background:`${C.gold}14`,border:`1px solid ${C.gold}33`,color:C.gold,width:28,height:28,borderRadius:7,cursor:'pointer',fontSize:13}}>⭐</button>
                        <button onClick={()=>toggleCliente(c)} title={c.estado?'Desactivar':'Activar'}
                          style={{background:c.estado?'rgba(0,212,170,0.10)':'rgba(200,200,200,0.08)',border:'none',color:c.estado?C.verde:t.sub,width:28,height:28,borderRadius:7,cursor:'pointer',fontSize:13}}>
                          {c.estado?'✓':'○'}
                        </button>
                        <button onClick={()=>eliminarCliente(c)} title='Eliminar'
                          style={{background:'rgba(225,112,85,0.10)',border:'none',color:C.rojo,width:28,height:28,borderRadius:7,cursor:'pointer',fontSize:12}}>🗑</button>
                      </div>
                    </div>

                    {/* Tarjeta digital — solo VIP o empresa */}
                    {(c.tipo_cliente==='membresia'||c.tipo_cliente==='empresa')&&(
                      <div style={{marginTop:12}}>
                        <TarjetaDigital c={c} t={t}/>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {/* Paginador */}
            {clientes.length > POR_PAG && (
              <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:8,marginTop:16,flexWrap:'wrap'}}>
                <button onClick={()=>setPagina(p=>Math.max(1,p-1))} disabled={pagina===1}
                  style={{padding:'7px 14px',borderRadius:9,cursor:pagina===1?'not-allowed':'pointer',background:dk?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.06)',border:`1px solid ${border}`,color:pagina===1?t.sub:t.text,fontWeight:600,fontSize:13,opacity:pagina===1?0.4:1}}>‹ Anterior</button>
                {Array.from({length:Math.ceil(clientes.length/POR_PAG)},(_,i)=>i+1)
                  .filter(n=>n===1||n===Math.ceil(clientes.length/POR_PAG)||Math.abs(n-pagina)<=2)
                  .reduce((acc:number[],n,i,arr)=>{
                    if(i>0&&n-arr[i-1]>1)acc.push(-1);
                    acc.push(n); return acc;
                  },[] as number[])
                  .map((n,i)=>n===-1?(
                    <span key={`e${i}`} style={{color:t.sub,fontSize:13}}>…</span>
                  ):(
                    <button key={n} onClick={()=>setPagina(n)}
                      style={{width:34,height:34,borderRadius:9,cursor:'pointer',fontWeight:700,fontSize:13,
                        background:pagina===n?`linear-gradient(135deg,${C.azul},${C.morado})`:'transparent',
                        border:`1px solid ${pagina===n?'transparent':border}`,
                        color:pagina===n?'#fff':t.text,
                        boxShadow:pagina===n?`0 3px 10px ${C.azul}40`:'none'}}>
                      {n}
                    </button>
                  ))}
                <button onClick={()=>setPagina(p=>Math.min(Math.ceil(clientes.length/POR_PAG),p+1))} disabled={pagina===Math.ceil(clientes.length/POR_PAG)}
                  style={{padding:'7px 14px',borderRadius:9,cursor:pagina===Math.ceil(clientes.length/POR_PAG)?'not-allowed':'pointer',background:dk?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.06)',border:`1px solid ${border}`,color:pagina===Math.ceil(clientes.length/POR_PAG)?t.sub:t.text,fontWeight:600,fontSize:13,opacity:pagina===Math.ceil(clientes.length/POR_PAG)?0.4:1}}>Siguiente ›</button>
                <span style={{fontSize:11,color:t.sub,marginLeft:4}}>{clientes.length} clientes · Página {pagina} de {Math.ceil(clientes.length/POR_PAG)}</span>
              </div>
            )}
            </>
          )}
        </div>
      )}

      {/* ══ TAB ALIANZAS ═══════════════════════════════════ */}
      {tab==='alianzas'&&(
        <div style={{background:t.card,backdropFilter:BLUR,border:`1px solid ${t.border}`,borderRadius:16,padding:'16px 18px'}}>
          {alianzas.length===0?(
            <div style={{textAlign:'center',padding:'40px',color:t.sub}}>
              <div style={{fontSize:36,opacity:0.3,marginBottom:10}}>🤝</div>
              <div style={{fontSize:13,fontWeight:600,opacity:0.6}}>No hay alianzas registradas</div>
              <div style={{fontSize:11,opacity:0.4,marginTop:4}}>Crea alianzas con empresas, influencers o marcas</div>
            </div>
          ):(
            <div style={{display:'flex',flexDirection:'column',gap:10}}>
              {alianzas.map(a=>(
                <div key={a.id} style={{display:'flex',alignItems:'center',gap:12,padding:'13px 15px',borderRadius:12,background:dk?'rgba(255,255,255,0.05)':'rgba(0,0,0,0.03)',border:`1px solid ${C.morado}33`,borderLeft:`3px solid ${C.morado}`}}>
                  <div style={{width:44,height:44,borderRadius:12,background:`${C.morado}20`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:20,flexShrink:0}}>🤝</div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontWeight:700,fontSize:14,color:t.text}}>{a.nombre}</div>
                    <div style={{color:t.sub,fontSize:11,marginTop:2,display:'flex',gap:10,flexWrap:'wrap'}}>
                      {a.contacto&&<span>{a.contacto}</span>}
                      {a.telefono&&<span>📱 {a.telefono}</span>}
                      {a.correo&&<span>✉️ {a.correo}</span>}
                    </div>
                    <div style={{fontSize:11,color:C.morado,fontWeight:600,marginTop:3}}>
                      {a.total_clientes||0} cliente{(a.total_clientes||0)!==1?'s':''} asociado{(a.total_clientes||0)!==1?'s':''}
                    </div>
                  </div>
                  <div style={{textAlign:'right',flexShrink:0,marginRight:8}}>
                    <div style={{fontSize:22,fontWeight:800,color:C.verde}}>{a.descuento_porcentaje}%</div>
                    <div style={{fontSize:10,color:t.sub}}>descuento</div>
                  </div>
                  <div style={{display:'flex',gap:5,flexShrink:0}}>
                    <button onClick={()=>{setEditA(a);setFA({nombre:a.nombre,contacto:a.contacto||'',telefono:a.telefono||'',correo:a.correo||'',descuento_porcentaje:String(a.descuento_porcentaje)});setMsg('');setPanel('alianza');}}
                      style={{background:dk?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.07)',border:'none',color:t.text,width:30,height:30,borderRadius:8,cursor:'pointer',fontSize:13}}>✎</button>
                    <button onClick={()=>eliminarAlianza(a)}
                      style={{background:'rgba(225,112,85,0.10)',border:'none',color:C.rojo,width:30,height:30,borderRadius:8,cursor:'pointer',fontSize:13}}>🗑</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ══ PANEL CLIENTE ════════════════════════════════════ */}
      {panel==='cliente'&&(
        <Panel title={editC?'✎ Editar cliente':'+ Nuevo cliente'} sub='Datos personales'
          onClose={()=>setPanel(null)} onSave={guardarCliente}
          saving={saving} msg={msg} t={t} acc={C.azul}>
          <div>
            <label style={lbl(t)}>Nombre completo *</label>
            <input value={fC.nombre} onChange={e=>setFC(p=>({...p,nombre:e.target.value}))} placeholder='Ej: María González' style={inp(t)}/>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
            <div>
              <label style={lbl(t)}>Teléfono</label>
              <input value={fC.telefono} onChange={e=>setFC(p=>({...p,telefono:e.target.value}))} placeholder='7000-0000' style={inp(t)}/>
            </div>
            <div>
              <label style={lbl(t)}>DUI</label>
              <input value={fC.dui} onChange={e=>setFC(p=>({...p,dui:e.target.value}))} placeholder='00000000-0' style={inp(t)}/>
            </div>
          </div>
          <div>
            <label style={lbl(t)}>Correo electrónico</label>
            <input type='email' value={fC.correo} onChange={e=>setFC(p=>({...p,correo:e.target.value}))} placeholder='correo@ejemplo.com' style={inp(t)}/>
          </div>
          <div>
            <label style={lbl(t)}>Fecha de nacimiento</label>
            <input type='date' value={fC.fecha_nacimiento} onChange={e=>setFC(p=>({...p,fecha_nacimiento:e.target.value}))} style={inp(t)}/>
          </div>
          <div>
            <label style={lbl(t)}>Notas <span style={{color:t.sub,fontWeight:400}}>(alergias, preferencias...)</span></label>
            <textarea value={fC.notas} onChange={e=>setFC(p=>({...p,notas:e.target.value}))} rows={2} placeholder='Observaciones sobre el cliente...' style={{...inp(t),resize:'none'} as React.CSSProperties}/>
          </div>
        </Panel>
      )}

      {/* ══ PANEL ALIANZA ════════════════════════════════════ */}
      {panel==='alianza'&&(
        <Panel title={editA?'✎ Editar alianza':'🤝 Nueva alianza'} sub='Empresas, influencers o marcas'
          onClose={()=>setPanel(null)} onSave={guardarAlianza}
          saving={saving} msg={msg} t={t} acc={C.morado}>
          <div>
            <label style={lbl(t)}>Nombre *</label>
            <input value={fA.nombre} onChange={e=>setFA(p=>({...p,nombre:e.target.value}))} placeholder='Empresa, influencer o marca...' style={inp(t)}/>
          </div>
          <div>
            <label style={lbl(t)}>Persona de contacto</label>
            <input value={fA.contacto} onChange={e=>setFA(p=>({...p,contacto:e.target.value}))} placeholder='Nombre del responsable' style={inp(t)}/>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
            <div>
              <label style={lbl(t)}>Teléfono</label>
              <input value={fA.telefono} onChange={e=>setFA(p=>({...p,telefono:e.target.value}))} placeholder='7000-0000' style={inp(t)}/>
            </div>
            <div>
              <label style={lbl(t)}>Correo</label>
              <input value={fA.correo} onChange={e=>setFA(p=>({...p,correo:e.target.value}))} placeholder='empresa@correo.com' style={inp(t)}/>
            </div>
          </div>
          <div>
            <label style={lbl(t)}>% Descuento en servicios</label>
            <div style={{display:'flex',alignItems:'center',gap:8}}>
              <input type='number' value={fA.descuento_porcentaje} onChange={e=>setFA(p=>({...p,descuento_porcentaje:e.target.value}))} min='0' max='100' step='1' style={{...inp(t),flex:1}}/>
              <span style={{fontSize:18,fontWeight:800,color:C.verde}}>%</span>
            </div>
          </div>
        </Panel>
      )}

      {/* ══ PANEL FIDELIZAR ══════════════════════════════════ */}
      {panel==='fidelizar'&&clienteSel&&(
        <Panel title={`⭐ Fidelizar — ${clienteSel.nombre}`} sub='Asignar tipo de fidelización'
          onClose={()=>setPanel(null)} onSave={guardarFidelizacion}
          saving={saving} msg={msg} t={t} acc={C.gold}>

          {/* Preview tarjeta */}
          <TarjetaDigital c={{...clienteSel,tipo_cliente:fF.tipo}} t={t}/>

          <div>
            <label style={lbl(t)}>Tipo de fidelización</label>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8}}>
              {[
                { k:'membresia', label:'👑 VIP',        color:C.gold },
                { k:'empresa',   label:'🤝 Empresarial', color:C.morado },
                { k:'frecuente', label:'⭐ Frecuente',   color:C.verde },
              ].map(op=>(
                <button key={op.k} onClick={()=>setFF(p=>({...p,tipo:op.k}))} style={{
                  padding:'10px 6px', borderRadius:10, cursor:'pointer', fontSize:11, fontWeight:700,
                  border:`1.5px solid ${fF.tipo===op.k?op.color:border}`,
                  background:fF.tipo===op.k?`${op.color}20`:'transparent',
                  color:fF.tipo===op.k?op.color:t.sub, transition:'all 0.12s',
                }}>{op.label}</button>
              ))}
            </div>
          </div>

          {fF.tipo==='membresia'&&(
            <div>
              <label style={lbl(t)}>Duración</label>
              <select value={fF.meses} onChange={e=>setFF(p=>({...p,meses:e.target.value}))} style={inp(t)}>
                {[1,2,3,6,12].map(m=>(
                  <option key={m} value={m} style={{background:dk?'#1a1a2e':'#fff'}}>
                    {m} {m===1?'mes':'meses'}{m===12?' (1 año)':''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {fF.tipo==='empresa'&&(
            <>
              <div>
                <label style={lbl(t)}>Alianza empresarial</label>
                <select value={fF.alianza_id} onChange={e=>{
                  const al=alianzas.find(x=>x.id===Number(e.target.value));
                  setFF(p=>({...p,alianza_id:e.target.value,descuento_porcentaje:String(al?.descuento_porcentaje||0)}));
                }} style={inp(t)}>
                  <option value=''>— Seleccionar alianza —</option>
                  {alianzas.map(a=>(
                    <option key={a.id} value={a.id} style={{background:dk?'#1a1a2e':'#fff'}}>{a.nombre} · {a.descuento_porcentaje}% dto</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={lbl(t)}>% Descuento específico para este cliente</label>
                <div style={{display:'flex',alignItems:'center',gap:8}}>
                  <input type='number' value={fF.descuento_porcentaje} onChange={e=>setFF(p=>({...p,descuento_porcentaje:e.target.value}))} min='0' max='100' style={{...inp(t),flex:1}}/>
                  <span style={{color:C.verde,fontWeight:800,fontSize:18}}>%</span>
                </div>
              </div>
            </>
          )}

          {fF.tipo==='frecuente'&&(
            <div style={{padding:'12px',background:dk?'rgba(0,212,170,0.08)':'rgba(0,212,170,0.06)',borderRadius:10,border:`1px solid ${C.verde}33`}}>
              <p style={{margin:0,fontSize:12,color:t.sub,lineHeight:1.6}}>
                Este cliente será marcado como <strong style={{color:C.verde}}>Frecuente</strong>.<br/>
                Los servicios acumulados se contabilizan automáticamente al facturar.<br/>
                El premio configurable se activa desde <strong style={{color:C.verde}}>Configuración → Fidelización</strong>.
              </p>
            </div>
          )}

          {clienteSel.membresia_activa&&(
            <button onClick={async()=>{
              await fetch(`${API}/api/clientes/${clienteSel.id}/membresia/desactivar`,{method:'PATCH',headers:{Authorization:`Bearer ${tok()}`}});
              setPanel(null); cargar();
            }} style={{padding:'10px',background:'rgba(225,112,85,0.12)',border:`1px solid ${C.rojo}44`,color:C.rojo,borderRadius:10,cursor:'pointer',fontWeight:600,fontSize:12}}>
              ✕ Desactivar membresía VIP actual
            </button>
          )}
        </Panel>
      )}

      <style>{`
        @keyframes slideInRight{from{opacity:0;transform:translateX(30px)}to{opacity:1;transform:translateX(0)}}
        ::-webkit-scrollbar{width:3px}
        ::-webkit-scrollbar-thumb{background:rgba(139,92,246,0.25);border-radius:3px}
      `}</style>
    </div>
  );
}
