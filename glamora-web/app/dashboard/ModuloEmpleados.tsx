'use client';
import React, { useState, useEffect, useCallback } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
const BLUR = 'blur(14px)';
const C = {
  verde:'#00d4aa', azul:'#0984e3', morado:'#8b5cf6',
  amber:'#f59e0b', rojo:'#e17055', pink:'#e879f9',
  gold:'#fbbf24', cyan:'#06b6d4',
};

interface Empleado {
  id:number; codigo_empleado:string; nombre:string; telefono?:string;
  correo?:string; dui?:string; cargo:string; direccion?:string;
  contacto_adicional?:string; sueldo_base:number;
  comision_servicio:number; comision_producto:number;
  seguro:boolean; afp:boolean; numero_isss?:string; numero_afp?:string;
  tipo_descuento:string; porcentaje_renta:number;
  salon_id:number; estado:boolean; fecha_registro:string;
  total_citas?:number; ultima_cita?:string;
}
interface Stats {
  total_activos:number; total_inactivos:number;
  con_planilla:number; servicios_prof:number;
}
interface Categoria { id:number; nombre:string; }
interface Descuentos {
  sueldo_bruto:string; descuento_isss:string; descuento_afp:string;
  descuento_renta:string; total_descuentos:string; sueldo_neto:string;
}

const tok = () => typeof window==='undefined'?'':localStorage.getItem('token')||'';
const hdr = () => ({ Authorization:`Bearer ${tok()}`, 'Content-Type':'application/json' });
const getSalonId = () => {
  try { return JSON.parse(localStorage.getItem('user')||'{}').sucursal_id||1; } catch { return 1; }
};

function inp(t:Record<string,string>):React.CSSProperties {
  const dk=!t.text?.startsWith('#1');
  return { width:'100%', padding:'9px 12px', boxSizing:'border-box' as const,
    background:dk?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.05)',
    border:`1px solid ${dk?'rgba(255,255,255,0.14)':'rgba(100,80,120,0.28)'}`,
    borderRadius:9, color:t.text, fontSize:13, outline:'none' };
}
function lbl(t:Record<string,string>):React.CSSProperties {
  return { display:'block', marginBottom:4, fontSize:10, fontWeight:700,
    color:t.sub, textTransform:'uppercase' as const, letterSpacing:1 };
}
function cardBase(t:Record<string,string>):React.CSSProperties {
  return { background:t.card, backdropFilter:BLUR, WebkitBackdropFilter:BLUR,
    border:`1px solid ${t.border}`, borderRadius:14 };
}

const TIPO_DESCUENTO_CFG: Record<string,{label:string;color:string;desc:string}> = {
  ninguno:  { label:'Sin descuento', color:'rgba(150,150,150,0.7)', desc:'Solo pago de sueldo' },
  planilla: { label:'Planilla',      color:C.azul,  desc:'ISSS 3% + AFP 7.25% + Renta ISR (si aplica)' },
  renta:    { label:'Serv. Prof.',   color:C.amber, desc:'Retención de renta %' },
};

// ── Panel lateral ─────────────────────────────────────────
function Panel({ title, sub, onClose, onSave, saving, msg, children, t, acc=C.azul }:{
  title:string; sub?:string; onClose:()=>void; onSave:()=>void;
  saving:boolean; msg:string; children:React.ReactNode;
  t:Record<string,string>; acc?:string;
}) {
  const dk=!t.text?.startsWith('#1');
  return (
    <div style={{position:'fixed',inset:0,zIndex:500,display:'flex',justifyContent:'flex-end'}}
      onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <div style={{
        width:'clamp(320px,38vw,480px)', height:'100%',
        background:dk?'rgba(14,10,32,0.97)':'rgba(252,248,255,0.97)',
        backdropFilter:'blur(24px)', borderLeft:`1px solid ${t.border}`,
        display:'flex', flexDirection:'column',
        animation:'slideInRight 0.28s cubic-bezier(0.34,1.2,0.64,1)',
        boxShadow:'-8px 0 40px rgba(0,0,0,0.25)',
      }}>
        <div style={{padding:'18px 22px',borderBottom:`1px solid ${t.border}`,background:`${acc}10`,display:'flex',alignItems:'center',justifyContent:'space-between',flexShrink:0}}>
          <div>
            <div style={{fontWeight:800,fontSize:16,color:t.text}}>{title}</div>
            {sub&&<div style={{color:t.sub,fontSize:12,marginTop:2}}>{sub}</div>}
          </div>
          <button onClick={onClose} style={{background:dk?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.07)',border:'none',color:t.text,width:32,height:32,borderRadius:9,cursor:'pointer',fontSize:16}}>✕</button>
        </div>
        <div style={{flex:1,overflowY:'auto',padding:'18px 22px',display:'flex',flexDirection:'column',gap:13}}>
          {children}
        </div>
        <div style={{padding:'14px 22px',borderTop:`1px solid ${t.border}`,flexShrink:0,display:'flex',flexDirection:'column',gap:8}}>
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

// ── Sección con título ────────────────────────────────────
function Seccion({ titulo, children }:{ titulo:string; children:React.ReactNode }) {
  return (
    <div>
      <div style={{fontSize:9,fontWeight:800,textTransform:'uppercase',letterSpacing:1.5,color:'rgba(139,92,246,0.8)',marginBottom:10,paddingBottom:5,borderBottom:'1px solid rgba(139,92,246,0.15)'}}>
        {titulo}
      </div>
      <div style={{display:'flex',flexDirection:'column',gap:10}}>{children}</div>
    </div>
  );
}

// ── Calculadora de descuentos ─────────────────────────────
function CalculadoraDescuentos({ sueldo, tipo, isss, afp, pct_renta, t }:{
  sueldo:number; tipo:string; isss:boolean; afp:boolean; pct_renta:number; t:Record<string,string>;
}) {
  const dk=!t.text?.startsWith('#1');
  let d_isss=0, d_afp=0, d_renta=0;
  if (tipo==='planilla') {
    if (isss) d_isss = Math.min(sueldo * 0.03, 30);
    if (afp)  d_afp  = sueldo * 0.0725;
    // Renta ISR automática tabla mensual MH El Salvador
    const gravable = sueldo - d_isss - d_afp;
    if      (gravable <= 472.00)  d_renta = 0;
    else if (gravable <= 895.24)  d_renta = (gravable - 472.00) * 0.10;
    else if (gravable <= 2038.10) d_renta = 42.32 + (gravable - 895.24) * 0.20;
    else                          d_renta = 271.08 + (gravable - 2038.10) * 0.30;
  } else if (tipo==='renta') {
    d_renta = sueldo * (pct_renta/100);
  }
  const total = d_isss + d_afp + d_renta;
  const neto  = sueldo - total;

  if (!sueldo) return null;
  return (
    <div style={{background:dk?'rgba(0,212,170,0.07)':'rgba(0,212,170,0.05)',border:`1px solid ${C.verde}33`,borderRadius:10,padding:'12px 14px'}}>
      <div style={{fontSize:10,fontWeight:700,color:C.verde,marginBottom:8,textTransform:'uppercase',letterSpacing:1}}>
        📊 Cálculo de descuentos
      </div>
      <div style={{display:'flex',flexDirection:'column',gap:4}}>
        <div style={{display:'flex',justifyContent:'space-between',fontSize:12,color:t.sub}}>
          <span>Sueldo bruto</span>
          <span style={{fontWeight:700,color:t.text}}>${sueldo.toFixed(2)}</span>
        </div>
        {d_isss>0&&<div style={{display:'flex',justifyContent:'space-between',fontSize:12,color:t.sub}}>
          <span>ISSS (3%)</span>
          <span style={{color:C.rojo}}>-${d_isss.toFixed(2)}</span>
        </div>}
        {d_afp>0&&<div style={{display:'flex',justifyContent:'space-between',fontSize:12,color:t.sub}}>
          <span>AFP (7.25%)</span>
          <span style={{color:C.rojo}}>-${d_afp.toFixed(2)}</span>
        </div>}
        {d_renta>0&&<div style={{display:'flex',justifyContent:'space-between',fontSize:12,color:t.sub}}>
          <span>{tipo==='planilla'?'Renta (ISR automático)':('Renta ('+pct_renta+'%)')}</span>
          <span style={{color:C.amber}}>-${d_renta.toFixed(2)}</span>
        </div>}
        <div style={{borderTop:`1px solid ${t.border}`,marginTop:4,paddingTop:4,display:'flex',justifyContent:'space-between',fontSize:13,fontWeight:800}}>
          <span style={{color:t.text}}>Sueldo neto</span>
          <span style={{color:C.verde}}>${neto.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════
interface FormEmp {
  nombre:string; telefono:string; correo:string; dui:string; cargo:string;
  direccion:string; contacto_adicional:string;
  sueldo_base:string; comision_servicio:string; comision_producto:string;
  seguro:boolean; afp:boolean; numero_isss:string; numero_afp:string;
  tipo_descuento:string; porcentaje_renta:string;
}

export default function ModuloEmpleados({ t }:{ t:Record<string,string> }) {
  const dk = !t.text?.startsWith('#1');
  const border = dk?'rgba(255,255,255,0.11)':'rgba(100,80,120,0.22)';

  const [empleados,   setEmpleados]  = useState<Empleado[]>([]);
  const [stats,       setStats]      = useState<Stats>({ total_activos:0,total_inactivos:0,con_planilla:0,servicios_prof:0 });
  const [categorias,  setCategorias] = useState<Categoria[]>([]);
  const [loading,     setLoading]    = useState(true);
  const [buscar,      setBuscar]     = useState('');
  const [filtroCargo, setFiltroCargo]= useState('');
  const [panel,       setPanel]      = useState<'empleado'|'categoria'|null>(null);
  const [editEmp,     setEditEmp]    = useState<Empleado|null>(null);
  const [saving,      setSaving]     = useState(false);
  const [msg,         setMsg]        = useState('');
  const [nuevaCat,    setNuevaCat]   = useState('');


  const F0: FormEmp = {
    nombre:'', telefono:'', correo:'', dui:'', cargo:'',
    direccion:'', contacto_adicional:'',
    sueldo_base:'', comision_servicio:'0', comision_producto:'0',
    seguro:false, afp:false, numero_isss:'', numero_afp:'',
    tipo_descuento:'ninguno', porcentaje_renta:'10',
  };
  const [f, setF] = useState<FormEmp>(F0);
  const sf = (k: keyof FormEmp, v: string | boolean) => setF(p=>({...p,[k]:v}));

  // ── Cargar ──────────────────────────────────────────────
  const cargar = useCallback(async () => {
    try {
      const p = new URLSearchParams();
      if (buscar)      p.set('buscar', buscar);
      if (filtroCargo) p.set('cargo', filtroCargo);
      const r = await fetch(`${API}/api/empleados?${p}`, { headers:{ Authorization:`Bearer ${tok()}` }});
      const d = await r.json();
      if (d.ok) { setEmpleados(d.empleados); setStats(d.stats); }
    } catch(e) { console.error(e); }
  }, [buscar, filtroCargo]);

  const cargarCategorias = useCallback(async () => {
    try {
      const r = await fetch(`${API}/api/empleados/categorias`, { headers:{ Authorization:`Bearer ${tok()}` }});
      const d = await r.json();
      if (d.ok) setCategorias(d.categorias);
    } catch(e) { console.error(e); }
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([cargar(), cargarCategorias()])
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buscar, filtroCargo]);

  // ── Abrir panel ─────────────────────────────────────────
  const abrirNuevo = () => { setEditEmp(null); setF(F0); setMsg(''); setPanel('empleado'); };
  const abrirEditar = (e:Empleado) => {
    setEditEmp(e);
    setF({
      nombre:e.nombre, telefono:e.telefono||'', correo:e.correo||'',
      dui:e.dui||'', cargo:e.cargo, direccion:e.direccion||'',
      contacto_adicional:e.contacto_adicional||'',
      sueldo_base:String(e.sueldo_base||''), comision_servicio:String(e.comision_servicio||0),
      comision_producto:String(e.comision_producto||0),
      seguro:e.seguro||false, afp:e.afp||false,
      numero_isss:e.numero_isss||'', numero_afp:e.numero_afp||'',
      tipo_descuento:e.tipo_descuento||'ninguno',
      porcentaje_renta:String(e.porcentaje_renta||10),
    });
    setMsg(''); setPanel('empleado');
  };

  // ── Guardar empleado ────────────────────────────────────
  const guardar = async () => {
    if (!f.nombre.trim()) { setMsg('El nombre es requerido'); return; }
    if (!f.cargo.trim())  { setMsg('El cargo es requerido');  return; }
    setSaving(true); setMsg('');
    try {
      const url    = editEmp ? `${API}/api/empleados/${editEmp.id}` : `${API}/api/empleados`;
      const method = editEmp ? 'PUT' : 'POST';
      const body   = {
        ...f,
        sueldo_base:       Number(f.sueldo_base)||0,
        comision_servicio: Number(f.comision_servicio)||0,
        comision_producto: Number(f.comision_producto)||0,
        porcentaje_renta:  Number(f.porcentaje_renta)||10,
        salon_id: getSalonId(),
      };
      const r = await fetch(url, { method, headers:hdr(), body:JSON.stringify(body) });
      const d = await r.json();
      if (d.ok) { setMsg('✓ Guardado correctamente'); cargar(); setTimeout(()=>setPanel(null),700); }
      else setMsg(d.msg||'Error al guardar');
    } catch { setMsg('Error de conexión'); }
    setSaving(false);
  };

  // ── Guardar categoría ───────────────────────────────────
  const guardarCategoria = async () => {
    if (!nuevaCat.trim()) { setMsg('Escribe el nombre'); return; }
    setSaving(true);
    try {
      const r = await fetch(`${API}/api/empleados/categorias`, {
        method:'POST', headers:hdr(), body:JSON.stringify({ nombre:nuevaCat.trim() })
      });
      const d = await r.json();
      if (d.ok) { setMsg('✓ Categoría agregada'); setNuevaCat(''); cargarCategorias(); setTimeout(()=>setPanel(null),700); }
      else setMsg(d.msg||'Error');
    } catch { setMsg('Error de conexión'); }
    setSaving(false);
  };

  const eliminarCat = async (id:number, nombre:string) => {
    if (!confirm(`¿Eliminar categoría "${nombre}"?`)) return;
    await fetch(`${API}/api/empleados/categorias/${id}`,{ method:'DELETE', headers:{ Authorization:`Bearer ${tok()}` }});
    cargarCategorias();
  };

  const toggleEmp = async (e:Empleado) => {
    await fetch(`${API}/api/empleados/${e.id}/toggle`,{ method:'PATCH', headers:{ Authorization:`Bearer ${tok()}` }});
    cargar();
  };

  const eliminarEmp = async (e:Empleado) => {
    if (!confirm(`¿Desactivar a ${e.nombre}?`)) return;
    await fetch(`${API}/api/empleados/${e.id}`,{ method:'DELETE', headers:{ Authorization:`Bearer ${tok()}` }});
    cargar();
  };

  const empFiltrados = empleados;

  // ── Cargos únicos para filtro ───────────────────────────
  const cargosUnicos = Array.from(new Set(empleados.map(e=>e.cargo))).filter(Boolean);

  // ── RENDER ───────────────────────────────────────────────
  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>

      {/* ══ STATS ══════════════════════════════════════════ */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(150px,1fr))',gap:10}}>
        {[
          { label:'Empleados activos',  valor:stats.total_activos,   color:C.azul,   icon:'👔' },
          { label:'Inactivos',          valor:stats.total_inactivos,  color:C.rojo,   icon:'⏸️' },
          { label:'En planilla',        valor:stats.con_planilla,     color:C.verde,  icon:'📋' },
          { label:'Serv. profesionales',valor:stats.servicios_prof,   color:C.amber,  icon:'📄' },
        ].map(s=>(
          <div key={s.label} style={{...cardBase(t),padding:'14px 16px'}}>
            <div style={{display:'flex',alignItems:'center',gap:10}}>
              <div style={{width:38,height:38,borderRadius:10,background:`${s.color}18`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:18}}>{s.icon}</div>
              <div>
                <div style={{color:t.sub,fontSize:10,marginBottom:2}}>{s.label}</div>
                <div style={{color:s.color,fontSize:22,fontWeight:800,lineHeight:1}}>{s.valor}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ══ TOOLBAR ════════════════════════════════════════ */}
      <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
        <input value={buscar} onChange={e=>{setBuscar(e.target.value);}}
          placeholder='🔍 Buscar por nombre, DUI, código...'
          style={{...inp(t),flex:1,minWidth:200}}/>
        {cargosUnicos.length>0&&(
          <select value={filtroCargo} onChange={e=>setFiltroCargo(e.target.value)} style={{...inp(t),width:'auto'}}>
            <option value=''>Todos los cargos</option>
            {cargosUnicos.map(c=><option key={c} value={c} style={{background:dk?'#1a1a2e':'#fff'}}>{c}</option>)}
          </select>
        )}
        <button onClick={()=>{setNuevaCat('');setMsg('');setPanel('categoria');}}
          style={{padding:'9px 14px',borderRadius:10,cursor:'pointer',fontWeight:600,fontSize:12,background:dk?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.06)',border:`1px solid ${border}`,color:t.sub}}>
          ⚙️ Cargos
        </button>
        <button onClick={abrirNuevo}
          style={{background:`linear-gradient(135deg,${C.amber},${C.azul})`,border:'none',color:'#fff',borderRadius:10,padding:'9px 16px',cursor:'pointer',fontWeight:700,fontSize:13,boxShadow:`0 4px 14px ${C.amber}30`}}>
          + Nuevo empleado
        </button>
      </div>

      {/* ══ TABLA ══════════════════════════════════════════ */}
      <div style={{...cardBase(t),overflow:'hidden'}}>
        {/* Header tabla */}
        <div style={{display:'grid',gridTemplateColumns:'auto 1fr auto auto auto auto auto',gap:0,padding:'10px 16px',borderBottom:`1px solid ${t.border}`,background:dk?'rgba(255,255,255,0.04)':'rgba(0,0,0,0.03)'}}>
          {['Código','Empleado','Cargo','Sueldo','Descuento','Estado','Acciones'].map(h=>(
            <div key={h} style={{fontSize:10,fontWeight:700,color:t.sub,textTransform:'uppercase',letterSpacing:1,padding:'0 8px'}}>{h}</div>
          ))}
        </div>

        {loading ? (
          <div style={{textAlign:'center',padding:'40px',color:t.sub}}>Cargando empleados...</div>
        ) : empFiltrados.length===0 ? (
          <div style={{textAlign:'center',padding:'50px',color:t.sub}}>
            <div style={{fontSize:40,opacity:0.25,marginBottom:12}}>👔</div>
            <div style={{fontSize:13,fontWeight:600,opacity:0.6}}>No hay empleados registrados</div>
            <button onClick={abrirNuevo} style={{marginTop:14,padding:'9px 22px',background:`linear-gradient(135deg,${C.amber},${C.azul})`,border:'none',color:'#fff',borderRadius:10,cursor:'pointer',fontWeight:700,fontSize:13}}>
              + Registrar primer empleado
            </button>
          </div>
        ) : (
          <div style={{display:'flex',flexDirection:'column'}}>
            {empFiltrados.map((e,i)=>{
              const tipoCfg = TIPO_DESCUENTO_CFG[e.tipo_descuento]||TIPO_DESCUENTO_CFG.ninguno;
              // Calcular descuento inline
              let descuento = 0;
              if (e.tipo_descuento==='planilla') {
                if (e.seguro) descuento += Number(e.sueldo_base)*0.03;
                if (e.afp)    descuento += Number(e.sueldo_base)*0.0725;
              } else if (e.tipo_descuento==='renta') {
                descuento = Number(e.sueldo_base)*(Number(e.porcentaje_renta)/100);
              }
              const neto = Number(e.sueldo_base) - descuento;

              return (
                <div key={e.id} style={{
                  display:'grid',
                  gridTemplateColumns:'auto 1fr auto auto auto auto auto',
                  gap:0, padding:'12px 16px',
                  borderBottom:i<empFiltrados.length-1?`1px solid ${border}`:'none',
                  background:e.estado?(dk?'transparent':'transparent'):(dk?'rgba(225,112,85,0.05)':'rgba(225,112,85,0.04)'),
                  transition:'background 0.15s',
                  alignItems:'center',
                }}>
                  {/* Código */}
                  <div style={{padding:'0 8px',minWidth:90}}>
                    <span style={{fontFamily:'monospace',fontSize:11,fontWeight:700,color:C.morado,background:`${C.morado}14`,padding:'3px 7px',borderRadius:6}}>
                      {e.codigo_empleado||`EMP-${String(e.id).padStart(4,'0')}`}
                    </span>
                  </div>

                  {/* Nombre + info */}
                  <div style={{padding:'0 8px',minWidth:0}}>
                    <div style={{display:'flex',alignItems:'center',gap:8}}>
                      <div style={{width:36,height:36,borderRadius:10,background:`linear-gradient(135deg,${C.amber},${C.azul})`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:15,fontWeight:800,color:'#fff',flexShrink:0}}>
                        {e.nombre.charAt(0).toUpperCase()}
                      </div>
                      <div style={{minWidth:0}}>
                        <div style={{fontWeight:700,fontSize:13,color:t.text,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{e.nombre}</div>
                        <div style={{fontSize:11,color:t.sub,display:'flex',gap:8,flexWrap:'wrap'}}>
                          {e.telefono&&<span>📱 {e.telefono}</span>}
                          {e.correo&&<span style={{overflow:'hidden',textOverflow:'ellipsis',maxWidth:150,whiteSpace:'nowrap'}}>✉️ {e.correo}</span>}
                          {e.total_citas&&Number(e.total_citas)>0?<span style={{color:C.azul,fontWeight:600}}>{e.total_citas} citas</span>:null}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Cargo */}
                  <div style={{padding:'0 8px',minWidth:110}}>
                    <span style={{fontSize:11,fontWeight:600,background:dk?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.06)',color:t.text,padding:'4px 9px',borderRadius:7}}>
                      {e.cargo}
                    </span>
                  </div>

                  {/* Sueldo */}
                  <div style={{padding:'0 8px',minWidth:110,textAlign:'right'}}>
                    <div style={{fontSize:14,fontWeight:800,color:C.verde}}>${Number(e.sueldo_base||0).toFixed(2)}</div>
                    {descuento>0&&<div style={{fontSize:10,color:t.sub}}>Neto: ${neto.toFixed(2)}</div>}
                  </div>

                  {/* Tipo descuento */}
                  <div style={{padding:'0 8px',minWidth:110}}>
                    <span style={{fontSize:10,fontWeight:700,padding:'3px 8px',borderRadius:7,background:`${tipoCfg.color}20`,color:tipoCfg.color,border:`1px solid ${tipoCfg.color}44`}}>
                      {tipoCfg.label}
                    </span>
                    {e.tipo_descuento==='planilla'&&<div style={{fontSize:9,color:t.sub,marginTop:2}}>
                      {[e.seguro&&'ISSS',e.afp&&'AFP'].filter(Boolean).join(' + ')||'Sin deducibles'}
                    </div>}
                    {e.tipo_descuento==='renta'&&<div style={{fontSize:9,color:t.sub,marginTop:2}}>{e.porcentaje_renta}% renta</div>}
                  </div>

                  {/* Estado */}
                  <div style={{padding:'0 8px',minWidth:80}}>
                    <span style={{fontSize:10,fontWeight:700,padding:'3px 8px',borderRadius:7,
                      background:e.estado?`${C.verde}18`:'rgba(225,112,85,0.15)',
                      color:e.estado?C.verde:C.rojo}}>
                      {e.estado?'● Activo':'○ Inactivo'}
                    </span>
                  </div>

                  {/* Acciones */}
                  <div style={{padding:'0 8px',display:'flex',gap:5,flexShrink:0}}>
                    <button onClick={()=>abrirEditar(e)} title='Editar'
                      style={{background:dk?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.07)',border:'none',color:t.text,width:30,height:30,borderRadius:8,cursor:'pointer',fontSize:13}}>✎</button>
                    <button onClick={()=>toggleEmp(e)} title={e.estado?'Desactivar':'Activar'}
                      style={{background:e.estado?'rgba(0,212,170,0.10)':'rgba(139,92,246,0.10)',border:'none',color:e.estado?C.verde:C.morado,width:30,height:30,borderRadius:8,cursor:'pointer',fontSize:13}}>
                      {e.estado?'✓':'↺'}
                    </button>
                    <button onClick={()=>eliminarEmp(e)} title='Desactivar'
                      style={{background:'rgba(225,112,85,0.10)',border:'none',color:C.rojo,width:30,height:30,borderRadius:8,cursor:'pointer',fontSize:13}}>🗑</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ══ PANEL EMPLEADO ═══════════════════════════════════ */}
      {panel==='empleado'&&(
        <Panel title={editEmp?`✎ Editar — ${editEmp.nombre}`:'+ Nuevo empleado'}
          sub={editEmp?`Código: ${editEmp.codigo_empleado||'Auto-generado'}`:'El código se genera automáticamente'}
          onClose={()=>setPanel(null)} onSave={guardar}
          saving={saving} msg={msg} t={t} acc={C.amber}>

          <Seccion titulo='📋 Datos personales'>
            <div>
              <label style={lbl(t)}>Nombre completo *</label>
              <input value={f.nombre} onChange={e=>sf('nombre',e.target.value)} placeholder='Nombre del empleado' style={inp(t)}/>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
              <div>
                <label style={lbl(t)}>DUI</label>
                <input value={f.dui} onChange={e=>sf('dui',e.target.value)} placeholder='00000000-0' style={inp(t)}/>
              </div>
              <div>
                <label style={lbl(t)}>Teléfono</label>
                <input value={f.telefono} onChange={e=>sf('telefono',e.target.value)} placeholder='7000-0000' style={inp(t)}/>
              </div>
            </div>
            <div>
              <label style={lbl(t)}>Correo electrónico</label>
              <input type='email' value={f.correo} onChange={e=>sf('correo',e.target.value)} placeholder='correo@ejemplo.com' style={inp(t)}/>
            </div>
            <div>
              <label style={lbl(t)}>Dirección de residencia</label>
              <input value={f.direccion} onChange={e=>sf('direccion',e.target.value)} placeholder='Colonia, municipio, departamento' style={inp(t)}/>
            </div>
            <div>
              <label style={lbl(t)}>Contacto adicional</label>
              <input value={f.contacto_adicional} onChange={e=>sf('contacto_adicional',e.target.value)} placeholder='Familiar, referencia...' style={inp(t)}/>
            </div>
          </Seccion>

          <Seccion titulo='💼 Cargo y comisiones'>
            <div>
              <label style={lbl(t)}>Cargo *</label>
              <select value={f.cargo} onChange={e=>sf('cargo',e.target.value)} style={inp(t)}>
                <option value=''>— Seleccionar cargo —</option>
                {categorias.map(c=><option key={c.id} value={c.nombre} style={{background:dk?'#1a1a2e':'#fff'}}>{c.nombre}</option>)}
              </select>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10}}>
              <div>
                <label style={lbl(t)}>Sueldo base</label>
                <div style={{position:'relative'}}>
                  <span style={{position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',color:t.sub,fontSize:12}}>$</span>
                  <input type='number' value={f.sueldo_base} onChange={e=>sf('sueldo_base',e.target.value)} placeholder='0.00' min='0' step='0.01' style={{...inp(t),paddingLeft:22}}/>
                </div>
              </div>
              <div>
                <label style={lbl(t)}>Comisión servicio</label>
                <div style={{position:'relative'}}>
                  <input type='number' value={f.comision_servicio} onChange={e=>sf('comision_servicio',e.target.value)} placeholder='0' min='0' max='100' style={{...inp(t),paddingRight:22}}/>
                  <span style={{position:'absolute',right:10,top:'50%',transform:'translateY(-50%)',color:t.sub,fontSize:12}}>%</span>
                </div>
              </div>
              <div>
                <label style={lbl(t)}>Comisión producto</label>
                <div style={{position:'relative'}}>
                  <input type='number' value={f.comision_producto} onChange={e=>sf('comision_producto',e.target.value)} placeholder='0' min='0' max='100' style={{...inp(t),paddingRight:22}}/>
                  <span style={{position:'absolute',right:10,top:'50%',transform:'translateY(-50%)',color:t.sub,fontSize:12}}>%</span>
                </div>
              </div>
            </div>
          </Seccion>

          <Seccion titulo='💰 Descuentos y planilla'>
            <div>
              <label style={lbl(t)}>Tipo de descuento</label>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8}}>
                {Object.entries(TIPO_DESCUENTO_CFG).map(([k,v])=>(
                  <button key={k} onClick={()=>sf('tipo_descuento',k)} style={{
                    padding:'10px 6px', borderRadius:9, cursor:'pointer',
                    border:`1.5px solid ${f.tipo_descuento===k?v.color:border}`,
                    background:f.tipo_descuento===k?`${v.color}18`:'transparent',
                    color:f.tipo_descuento===k?v.color:t.sub,
                    transition:'all 0.12s', textAlign:'center' as const,
                  }}>
                    <div style={{fontSize:11,fontWeight:700}}>{v.label}</div>
                    <div style={{fontSize:9,opacity:0.7,marginTop:2}}>{v.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {f.tipo_descuento==='planilla'&&(
              <>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
                  {([
                    { k:'seguro' as const, label:'ISSS (Seguro Social 3%)', color:C.azul },
                    { k:'afp'    as const, label:'AFP (Fondo Pensiones 7.25%)', color:C.morado },
                  ] as const).map(op=>(
                    <div key={op.k} onClick={()=>sf(op.k, !f[op.k])} style={{
                      display:'flex',alignItems:'center',gap:10,padding:'10px 12px',
                      borderRadius:9,cursor:'pointer',
                      border:`1.5px solid ${f[op.k as keyof FormEmp]?op.color:border}`,
                      background:f[op.k as keyof FormEmp]?`${op.color}12`:'transparent',
                    }}>
                      <div style={{width:18,height:18,borderRadius:5,border:`2px solid ${f[op.k]?op.color:border}`,background:f[op.k]?op.color:'transparent',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                        {f[op.k as keyof FormEmp]&&<span style={{color:'#fff',fontSize:11,fontWeight:800}}>✓</span>}
                      </div>
                      <span style={{fontSize:11,fontWeight:600,color:f[op.k as keyof FormEmp]?op.color:t.sub}}>{op.label}</span>
                    </div>
                  ))}
                </div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
                  <div>
                    <label style={lbl(t)}>Número ISSS {f.seguro&&<span style={{color:C.rojo}}>*</span>}</label>
                    <input value={f.numero_isss} onChange={e=>sf('numero_isss',e.target.value)} placeholder='Número de afiliación' style={inp(t)}/>
                  </div>
                  <div>
                    <label style={lbl(t)}>Número AFP {f.afp&&<span style={{color:C.rojo}}>*</span>}</label>
                    <input value={f.numero_afp} onChange={e=>sf('numero_afp',e.target.value)} placeholder='Número de cuenta AFP' style={inp(t)}/>
                  </div>
                </div>
              </>
            )}

            {f.tipo_descuento==='renta'&&(
              <div>
                <label style={lbl(t)}>Porcentaje de retención de renta</label>
                <div style={{display:'flex',alignItems:'center',gap:8}}>
                  <input type='number' value={f.porcentaje_renta} onChange={e=>sf('porcentaje_renta',e.target.value)} min='1' max='100' step='0.5' style={{...inp(t),flex:1}}/>
                  <span style={{fontSize:18,fontWeight:800,color:C.amber}}>%</span>
                </div>
                <div style={{fontSize:11,color:t.sub,marginTop:4}}>
                  Para servicios profesionales sin relación de dependencia
                </div>
              </div>
            )}

            {/* Calculadora en tiempo real */}
            <CalculadoraDescuentos
              sueldo={Number(f.sueldo_base)||0}
              tipo={f.tipo_descuento}
              isss={f.seguro}
              afp={f.afp}
              pct_renta={Number(f.porcentaje_renta)||10}
              t={t}
            />
          </Seccion>

        </Panel>
      )}

      {/* ══ PANEL CATEGORÍAS DE CARGOS ═══════════════════════ */}
      {panel==='categoria'&&(
        <Panel title='⚙️ Cargos disponibles' sub='Administrar tipos de cargo'
          onClose={()=>setPanel(null)} onSave={guardarCategoria}
          saving={saving} msg={msg} t={t} acc={C.morado}>
          <div>
            <label style={lbl(t)}>Nuevo cargo</label>
            <div style={{display:'flex',gap:8}}>
              <input value={nuevaCat} onChange={e=>setNuevaCat(e.target.value)}
                placeholder='Ej: Colorista, Recepcionista...' style={{...inp(t),flex:1}}
                onKeyDown={e=>e.key==='Enter'&&guardarCategoria()}/>
            </div>
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:6}}>
            {categorias.map(c=>(
              <div key={c.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'9px 12px',borderRadius:9,border:`1px solid ${border}`,background:dk?'rgba(255,255,255,0.04)':'rgba(0,0,0,0.03)'}}>
                <span style={{fontSize:13,color:t.text,fontWeight:600}}>{c.nombre}</span>
                <button onClick={()=>eliminarCat(c.id,c.nombre)}
                  style={{background:'rgba(225,112,85,0.10)',border:'none',color:C.rojo,width:26,height:26,borderRadius:7,cursor:'pointer',fontSize:12}}>✕</button>
              </div>
            ))}
          </div>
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