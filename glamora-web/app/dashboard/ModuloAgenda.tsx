'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

const C = {
  verde:  '#00d4aa',
  azul:   '#0984e3',
  morado: '#6c5ce7',
  coral:  '#fd79a8',
  amber:  '#fdcb6e',
  rojo:   '#e17055',
};

const ESTADO_COLOR: Record<string, string> = {
  confirmada: C.verde,
  'en curso': C.azul,
  pendiente:  C.amber,
  cancelada:  C.rojo,
  completada: C.morado,
};
const ESTADO_LABEL: Record<string, string> = {
  confirmada: '✓ Confirmada',
  'en curso': '▶ En curso',
  pendiente:  '◌ Pendiente',
  cancelada:  '✕ Cancelada',
  completada: '★ Completada',
};
const PAGO_COLOR: Record<string, string> = {
  pendiente: C.amber,
  adelanto:  C.azul,
  pagado:    C.verde,
};

const DIAS_ES  = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const MESES_ES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

// Horario flexible: 7 AM a 11 PM — cubre salones normales y temporadas altas
const HORAS_TIMELINE = Array.from({ length: 17 }, (_, i) => String(i + 7).padStart(2,'0')); // '07'..'23'
const fmtHora12 = (hh: string) => {
  const h = parseInt(hh);
  if (h === 0)  return '12:00 AM';
  if (h === 12) return '12:00 PM';
  if (h < 12)   return `${h}:00 AM`;
  return `${h - 12}:00 PM`;
};

const BLUR = 'blur(14px)';

interface Cita {
  id: number;
  fecha_cita: string;
  hora_cita: string;
  estado: string;
  estado_pago: string;
  tipo_pago?: string;
  adelanto?: number;
  comentario?: string;
  duracion_minutos?: number;
  cliente_id: number;
  empleado_id?: number;
  servicio_id: number;
  cliente_nombre: string;
  cliente_telefono?: string;
  empleado_nombre?: string;
  servicio_nombre: string;
  servicio_precio: number;
  categoria_nombre?: string;
}
interface SelectData {
  clientes:   { id: number; nombre: string; telefono?: string }[];
  empleados:  { id: number; nombre: string; cargo?: string }[];
  categorias: { id: number; nombre: string; icono?: string }[];
  servicios:  { id: number; nombre: string; precio: number; categoria_id: number }[];
}
interface FormState {
  cliente_id: string; empleado_id: string; categoria_id: string;
  servicio_id: string; hora_cita: string; comentario: string;
  adelanto: string; estado_pago: string; tipo_pago: string;
  duracion_minutos: string; cliente_sin_registro: boolean;
  nombre_sin_registro: string;
}

function getToken()      { return typeof window==='undefined' ? '' : localStorage.getItem('token')||''; }
function getSucursalId() {
  if (typeof window==='undefined') return 1;
  try {
    const user = JSON.parse(localStorage.getItem('user')||'{}');
    if (user.sucursal_id) return user.sucursal_id;
    const tk = localStorage.getItem('token');
    if (tk) {
      const payload = JSON.parse(atob(tk.split('.')[1]));
      if (payload.sucursal_id) return payload.sucursal_id;
    }
    return 1;
  } catch { return 1; }
}

// ── Input de hora manual con datalist ────────────────────
function HoraInput({ value, onChange, t }: { value: string; onChange: (v: string) => void; t: Record<string,string> }) {
  const isDark = !t.text?.startsWith('#1');
  const sugerencias: string[] = [];
  for (let h = 0; h < 24; h++) {
    for (const m of [0,15,30,45]) {
      sugerencias.push(`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`);
    }
  }
  return (
    <div style={{ position:'relative' }}>
      <input
        list="horas-sugeridas"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="HH:MM"
        pattern="[0-2][0-9]:[0-5][0-9]"
        style={{
          ...inputBase(t),
          paddingRight: 36,
        }}
      />
      {/* AM/PM indicator */}
      {value && /^\d{2}:\d{2}$/.test(value) && (
        <span style={{
          position:'absolute', right:10, top:'50%', transform:'translateY(-50%)',
          fontSize:10, fontWeight:700,
          color: parseInt(value)<12 ? C.azul : C.morado,
          pointerEvents:'none',
        }}>
          {parseInt(value)<12?'AM':'PM'}
        </span>
      )}
      <datalist id="horas-sugeridas">
        {sugerencias.map(h => <option key={h} value={h}/>)}
      </datalist>
    </div>
  );
}

// ── SearchSelect con buscador ─────────────────────────────
function SearchSelect({
  label, placeholder, items, value, onChange, t, optional,
}: {
  label: string; placeholder: string; optional?: boolean;
  items: { id: number | string; nombre: string; sub?: string }[];
  value: string; onChange: (v: string) => void; t: Record<string,string>;
}) {
  const [query, setQuery] = useState('');
  const [open,  setOpen]  = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isDark = !t.text?.startsWith('#1');

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const selected = value ? items.find(i => String(i.id)===value)?.nombre || '' : '';
  const filtered = items.filter(i =>
    i.nombre.toLowerCase().includes(query.toLowerCase()) ||
    (i.sub && i.sub.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <div ref={ref} style={{ position:'relative' }}>
      <label style={lblStyle(t)}>{label} {optional && <span style={{ color:t.sub, fontWeight:400, fontSize:10 }}>(opcional)</span>}</label>
      <div onClick={() => setOpen(o=>!o)} style={{
        ...inputBase(t),
        display:'flex', alignItems:'center', justifyContent:'space-between',
        cursor:'pointer', userSelect:'none',
      }}>
        <span style={{ color:selected?t.text:t.sub, fontSize:13 }}>{selected||placeholder}</span>
        <span style={{ color:t.sub, fontSize:10 }}>{open?'▲':'▼'}</span>
      </div>
      {open && (
        <div style={{
          position:'absolute', top:'100%', left:0, right:0, zIndex:9999, marginTop:4,
          background: isDark?'rgba(18,14,38,0.98)':'rgba(250,246,255,0.98)',
          backdropFilter:'blur(20px)',
          border:`1px solid ${isDark?'rgba(255,255,255,0.14)':'rgba(140,100,150,0.30)'}`,
          borderRadius:10, overflow:'hidden',
          boxShadow:'0 8px 32px rgba(0,0,0,0.30)',
        }}>
          <div style={{ padding:'7px 7px 3px' }}>
            <input autoFocus value={query} onChange={e => setQuery(e.target.value)}
              placeholder='Buscar...' style={{ ...inputBase(t), padding:'7px 10px', fontSize:12 }}/>
          </div>
          <div style={{ maxHeight:170, overflowY:'auto', padding:'3px 5px 6px' }}>
            {optional && (
              <div onClick={() => { onChange(''); setOpen(false); setQuery(''); }}
                style={optStyle(value==='', isDark)}>
                <span style={{ color:t.sub, fontSize:12 }}>— Sin asignar —</span>
              </div>
            )}
            {filtered.length===0 ? (
              <div style={{ padding:'10px', textAlign:'center', color:t.sub, fontSize:12 }}>Sin resultados</div>
            ) : filtered.map(item => (
              <div key={item.id} onClick={() => { onChange(String(item.id)); setOpen(false); setQuery(''); }}
                style={optStyle(value===String(item.id), isDark)}>
                <span style={{ fontWeight:600, fontSize:12, color:isDark?'#f0ecff':'#1e0a18' }}>{item.nombre}</span>
                {item.sub && <span style={{ fontSize:11, color:t.sub, marginLeft:6 }}>· {item.sub}</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function optStyle(active: boolean, isDark: boolean): React.CSSProperties {
  return {
    padding:'7px 9px', borderRadius:7, cursor:'pointer', marginBottom:2,
    background: active ? `${C.verde}22` : 'transparent',
    border:`1px solid ${active?C.verde+'44':'transparent'}`,
    transition:'background 0.1s',
  };
}

function inputBase(t: Record<string,string>): React.CSSProperties {
  const isDark = !t.text?.startsWith('#1');
  return {
    width:'100%', padding:'9px 12px',
    background: isDark?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.05)',
    border:`1px solid ${isDark?'rgba(255,255,255,0.14)':'rgba(140,100,120,0.30)'}`,
    borderRadius:10, color:t.text, fontSize:13,
    outline:'none', boxSizing:'border-box' as const,
  };
}

function lblStyle(t: Record<string,string>): React.CSSProperties {
  return {
    display:'block', marginBottom:5, fontSize:10, fontWeight:700,
    color:t.sub, textTransform:'uppercase' as const, letterSpacing:1,
  };
}

// ════════════════════════════════════════════════════════
export default function ModuloAgenda({ t }: { t: Record<string,string> }) {
  const hoy = new Date();
  const [anio,       setAnio]      = useState(hoy.getFullYear());
  const [mes,        setMes]       = useState(hoy.getMonth());
  const [diaSelec,   setDiaSelec]  = useState<number|null>(null);
  const [citasMes,   setCitasMes]  = useState<Cita[]>([]);
  const [citasDia,   setCitasDia]  = useState<Cita[]>([]);
  const [selectData, setSelectData]= useState<SelectData>({ clientes:[], empleados:[], categorias:[], servicios:[] });
  const [panel,      setPanel]     = useState<'nuevo'|null>(null);
  const [citaEdit,   setCitaEdit]  = useState<Cita|null>(null);
  const [saving,     setSaving]    = useState(false);
  const [msg,        setMsg]       = useState('');

  const isDark = !t.text?.startsWith('#1');
  const borderColor    = isDark?'rgba(255,255,255,0.11)':'rgba(140,100,130,0.25)';
  const cellBg         = isDark?'rgba(0,0,0,0.04)':'rgba(0,0,0,0.02)';
  const cellHdrBg      = isDark?'rgba(0,0,0,0.08)':'rgba(180,130,160,0.07)';
  const textPasado     = isDark?'rgba(255,255,255,0.20)':'rgba(120,70,90,0.35)';
  const lineColor      = isDark?'rgba(255,255,255,0.07)':'rgba(140,100,130,0.18)';

  const FORM_VACIO: FormState = {
    cliente_id:'', empleado_id:'', categoria_id:'', servicio_id:'',
    hora_cita:'09:00', comentario:'', adelanto:'',
    estado_pago:'pendiente', tipo_pago:'', duracion_minutos:'60',
    cliente_sin_registro:false, nombre_sin_registro:'',
  };
  const [form, setForm] = useState<FormState>(FORM_VACIO);
  const setF = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm(p => ({ ...p, [k]:v }));

  const cargarMes = useCallback(async () => {
    try {
      const r = await fetch(`${API_URL}/api/citas?mes=${mes+1}&anio=${anio}&sucursal_id=${getSucursalId()}`,
        { headers:{ Authorization:`Bearer ${getToken()}` }});
      const d = await r.json();
      if (d.ok) setCitasMes(d.citas);
    } catch(e) { console.error(e); }
  }, [mes, anio]);

  const cargarDia = useCallback(async (dia: number) => {
    const fecha = `${anio}-${String(mes+1).padStart(2,'0')}-${String(dia).padStart(2,'0')}`;
    try {
      const r = await fetch(`${API_URL}/api/citas/dia?fecha=${fecha}&sucursal_id=${getSucursalId()}`,
        { headers:{ Authorization:`Bearer ${getToken()}` }});
      const d = await r.json();
      if (d.ok) setCitasDia(d.citas);
    } catch(e) { console.error(e); }
  }, [mes, anio]);

  const cargarSelectData = useCallback(async () => {
    try {
      const r = await fetch(`${API_URL}/api/citas/select-data?sucursal_id=${getSucursalId()}`,
        { headers:{ Authorization:`Bearer ${getToken()}` }});
      const d = await r.json();
      if (d.ok) setSelectData(d);
    } catch(e) { console.error(e); }
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { cargarMes(); cargarSelectData(); }, [mes, anio]);

  const clickDia = (dia: number) => {
    if (diaSelec === dia) {
      // Click en el mismo día = cerrar timeline
      setDiaSelec(null); setPanel(null); setCitaEdit(null);
    } else {
      setDiaSelec(dia); cargarDia(dia); setPanel(null); setCitaEdit(null);
    }
  };

  const abrirNuevo = (hora='09:00') => {
    setForm({ ...FORM_VACIO, hora_cita:hora });
    setCitaEdit(null); setPanel('nuevo'); setMsg('');
  };

  const abrirEditar = (cita: Cita) => {
    const catId = selectData.servicios.find(s=>s.id===cita.servicio_id)?.categoria_id||'';
    setForm({
      cliente_id:String(cita.cliente_id), empleado_id:String(cita.empleado_id||''),
      categoria_id:String(catId), servicio_id:String(cita.servicio_id),
      hora_cita:cita.hora_cita.substring(0,5), comentario:cita.comentario||'',
      adelanto:String(cita.adelanto||''), estado_pago:cita.estado_pago||'pendiente',
      tipo_pago:cita.tipo_pago||'', duracion_minutos:String(cita.duracion_minutos||60),
      cliente_sin_registro:false, nombre_sin_registro:'',
    });
    setCitaEdit(cita); setPanel('nuevo'); setMsg('');
  };

  const guardarCita = async () => {
    if (!form.cliente_sin_registro && !form.cliente_id) { setMsg('Selecciona un cliente'); return; }
    if (form.cliente_sin_registro && !form.nombre_sin_registro.trim()) { setMsg('Escribe el nombre'); return; }
    if (!form.servicio_id) { setMsg('Selecciona un servicio'); return; }
    // Validar formato hora
    const horaValida = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(form.hora_cita);
    if (!horaValida) { setMsg('Hora inválida — usa formato HH:MM (ej: 10:30)'); return; }

    setSaving(true); setMsg('');
    const fecha = `${anio}-${String(mes+1).padStart(2,'0')}-${String(diaSelec).padStart(2,'0')}`;
    const body: Record<string,unknown> = {
      cliente_id:       form.cliente_sin_registro ? null : Number(form.cliente_id),
      empleado_id:      form.empleado_id ? Number(form.empleado_id) : null,
      servicio_id:      Number(form.servicio_id),
      fecha_cita:       fecha,
      hora_cita:        form.hora_cita,
      comentario:       form.cliente_sin_registro
                          ? `[Sin registro: ${form.nombre_sin_registro}] ${form.comentario}`.trim()
                          : form.comentario||null,
      adelanto:         Number(form.adelanto)||0,
      estado_pago:      form.estado_pago,
      tipo_pago:        form.tipo_pago||null,
      duracion_minutos: Number(form.duracion_minutos)||60,
      sucursal_id:      getSucursalId(),
    };
    try {
      const url    = citaEdit ? `${API_URL}/api/citas/${citaEdit.id}` : `${API_URL}/api/citas`;
      const method = citaEdit ? 'PUT' : 'POST';
      const r = await fetch(url, {
        method, headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${getToken()}` },
        body:JSON.stringify(body),
      });
      const d = await r.json();
      if (d.ok) {
        setMsg('✓ Guardado');
        setTimeout(()=>setPanel(null), 700);
        cargarMes(); cargarDia(diaSelec!);
      } else { setMsg(d.msg||'Error al guardar'); }
    } catch { setMsg('Error de conexión'); }
    setSaving(false);
  };

  const cambiarEstado = async (citaId: number, estado: string) => {
    try {
      await fetch(`${API_URL}/api/citas/${citaId}/estado`, {
        method:'PATCH',
        headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${getToken()}` },
        body:JSON.stringify({ estado }),
      });
      cargarMes(); if (diaSelec) cargarDia(diaSelec);
    } catch(e) { console.error(e); }
  };

  const cancelarCita = async (id: number) => {
    if (!confirm('¿Cancelar esta cita?')) return;
    try {
      await fetch(`${API_URL}/api/citas/${id}`, { method:'DELETE', headers:{ Authorization:`Bearer ${getToken()}` }});
      cargarMes(); if (diaSelec) cargarDia(diaSelec);
    } catch(e) { console.error(e); }
  };

  // Grid helpers
  const primerDia = new Date(anio,mes,1).getDay();
  const diasEnMes = new Date(anio,mes+1,0).getDate();
  const citasPorDia = (dia: number) => {
    const f=`${anio}-${String(mes+1).padStart(2,'0')}-${String(dia).padStart(2,'0')}`;
    return citasMes.filter(c=>c.fecha_cita?.startsWith(f));
  };
  const esHoy    = (d: number) => d===hoy.getDate()&&mes===hoy.getMonth()&&anio===hoy.getFullYear();
  const esPasado = (d: number) => { const x=new Date(anio,mes,d); x.setHours(0,0,0,0); const h=new Date(); h.setHours(0,0,0,0); return x<h; };

  const serviciosFiltrados = form.categoria_id
    ? selectData.servicios.filter(s=>s.categoria_id===Number(form.categoria_id))
    : selectData.servicios;

  // ── Render ───────────────────────────────────────────────
  return (
    <div className="agenda-root" style={{ display:'flex', gap:14, height:'calc(100vh - 120px)', minHeight:520, flexWrap:'wrap', overflow:'hidden' }}>

      {/* ══ CALENDARIO ════════════════════════════════════ */}
      <div style={{
        width:diaSelec?'clamp(260px,36%,400px)':'100%',
        flexShrink:0, minWidth: diaSelec ? 260 : '100%',
        display:'flex', flexDirection:'column', gap:10,
        height:'100%', overflow:'hidden',
        transition:'width 0.35s cubic-bezier(0.4,0,0.2,1)',
      }}>
        {/* ✅ Leyenda arriba — visible sin scroll */}
        <div style={{
          background:t.card, backdropFilter:BLUR,
          border:`1px solid ${borderColor}`, borderRadius:12,
          padding:'8px 14px', display:'flex', gap:12, flexWrap:'wrap', alignItems:'center', flexShrink:0,
        }}>
          <span style={{ fontSize:11, fontWeight:700, color:t.sub, textTransform:'uppercase', letterSpacing:1, marginRight:4 }}>Estados:</span>
          {Object.entries(ESTADO_COLOR).map(([est,col])=>(
            <div key={est} style={{ display:'flex', alignItems:'center', gap:6 }}>
              <div style={{ width:9, height:9, borderRadius:'50%', background:col, boxShadow:`0 0 5px ${col}66`, flexShrink:0 }}/>
              <span style={{ fontSize:12, fontWeight:600, color:t.text, textTransform:'capitalize' }}>{est}</span>
            </div>
          ))}
        </div>

        {/* Header mes/año */}
        <div style={{
          background:t.card, backdropFilter:BLUR,
          border:`1px solid ${borderColor}`, borderRadius:14,
          padding:'12px 18px', display:'flex', alignItems:'center', justifyContent:'space-between',
        }}>
          <button onClick={()=>{ if(mes===0){setMes(11);setAnio(a=>a-1);}else setMes(m=>m-1); setDiaSelec(null); }}
            style={{ background:isDark?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.07)', border:'none', color:t.text, width:32, height:32, borderRadius:9, cursor:'pointer', fontSize:18 }}>‹</button>
          <div style={{ textAlign:'center' }}>
            <div style={{ fontWeight:800, fontSize:20, color:t.text }}>{MESES_ES[mes]}</div>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:6, marginTop:2 }}>
              <button onClick={()=>{ setAnio(a=>a-1); setDiaSelec(null); }}
                style={{ background:'transparent', border:'none', color:C.verde, cursor:'pointer', fontSize:13, fontWeight:700, padding:'0 3px' }}>‹</button>
              <span style={{ color:C.verde, fontSize:14, fontWeight:800, minWidth:38, textAlign:'center' }}>{anio}</span>
              <button onClick={()=>{ setAnio(a=>a+1); setDiaSelec(null); }}
                style={{ background:'transparent', border:'none', color:C.verde, cursor:'pointer', fontSize:13, fontWeight:700, padding:'0 3px' }}>›</button>
            </div>
          </div>
          <button onClick={()=>{ if(mes===11){setMes(0);setAnio(a=>a+1);}else setMes(m=>m+1); setDiaSelec(null); }}
            style={{ background:isDark?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.07)', border:'none', color:t.text, width:32, height:32, borderRadius:9, cursor:'pointer', fontSize:18 }}>›</button>
        </div>

        {/* Grid */}
        <div style={{ background:t.card, backdropFilter:BLUR, border:`1px solid ${borderColor}`, borderRadius:14, overflow:'hidden', flex:1 }}>
          {/* Cabecera días */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', borderBottom:`1px solid ${borderColor}`, background:cellHdrBg }}>
            {DIAS_ES.map(d=>(
              <div key={d} style={{ padding:'9px 0', textAlign:'center', fontSize:10, fontWeight:700, color:(d==='Dom'||d==='Sáb')?C.coral:t.sub, textTransform:'uppercase', letterSpacing:1 }}>{d}</div>
            ))}
          </div>
          {/* Celdas */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)' }}>
            {Array.from({length:primerDia}).map((_,i)=>(
              <div key={`v${i}`} style={{ borderRight:`1px solid ${borderColor}`, borderBottom:`1px solid ${borderColor}`, minHeight:diaSelec?58:80, background:cellBg }}/>
            ))}
            {Array.from({length:diasEnMes}).map((_,i)=>{
              const dia=i+1, citas=citasPorDia(dia), selec=diaSelec===dia, hoyF=esHoy(dia), pas=esPasado(dia);
              return (
                <div key={dia} onClick={()=>clickDia(dia)}
                  style={{ borderRight:`1px solid ${borderColor}`, borderBottom:`1px solid ${borderColor}`, minHeight:diaSelec?58:80, padding:'5px 6px', cursor:'pointer', background:selec?'rgba(0,212,170,0.09)':'transparent', transition:'background 0.12s', boxSizing:'border-box' }}
                  title={selec ? 'Click para cerrar' : `Ver citas del día ${dia}`}
                  onMouseEnter={e=>{if(!selec)(e.currentTarget as HTMLDivElement).style.background='rgba(0,212,170,0.05)';}}
                  onMouseLeave={e=>{(e.currentTarget as HTMLDivElement).style.background=selec?'rgba(0,212,170,0.09)':'transparent';}}
                >
                  <div style={{ width:22, height:22, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:hoyF?800:400, fontSize:11, background:hoyF?C.verde:selec?'rgba(0,212,170,0.18)':'transparent', color:hoyF?'#000':selec?C.verde:pas?textPasado:t.text, marginBottom:3 }}>{dia}</div>
                  {/* Puntos de citas */}
                  <div style={{ display:'flex', flexWrap:'wrap', gap:2, marginBottom:2 }}>
                    {citas.slice(0,5).map((c,ci)=>(
                      <div key={ci} style={{ width:6, height:6, borderRadius:'50%', background:ESTADO_COLOR[c.estado]||C.verde }}/>
                    ))}
                    {citas.length>5 && <span style={{ fontSize:7, color:t.sub }}>+{citas.length-5}</span>}
                  </div>
                  {/* ✅ Mini citas estilo Fresha — visibles cuando no colapsado */}
                  {!diaSelec && citas.slice(0,3).map((c,ci)=>(
                    <div key={ci} style={{
                      fontSize:10, marginTop:2, borderRadius:4, padding:'2px 6px',
                      background:`${ESTADO_COLOR[c.estado]||C.verde}22`,
                      borderLeft:`2px solid ${ESTADO_COLOR[c.estado]||C.verde}`,
                      color:isDark?(ESTADO_COLOR[c.estado]||C.verde):'#1e0a18',
                      whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis',
                      fontWeight:600, lineHeight:1.3,
                    }}>
                      {c.hora_cita?.substring(0,5)} · {c.cliente_nombre?.split(' ')[0]}
                    </div>
                  ))}
                  {!diaSelec && citas.length>3 && (
                    <div style={{ fontSize:8, color:t.sub, marginTop:1, paddingLeft:4 }}>+{citas.length-3} más</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>


      </div>

      {/* ══ VISTA DÍA + PANEL ═════════════════════════════ */}
      {diaSelec && (
        <div className='agenda-right' style={{ flex:1, display:'flex', gap:12, minWidth:0, height:'100%', overflow:'hidden', animation:'slideIn 0.28s cubic-bezier(0.34,1.2,0.64,1)' }}>

          {/* ── Timeline 24h COMPLETO ── */}
          <div style={{ flex:1, display:'flex', flexDirection:'column', minWidth:0, background:t.card, backdropFilter:BLUR, border:`1px solid ${borderColor}`, borderRadius:14, overflow:'hidden' }}>
            {/* Header día */}
            <div style={{ padding:'12px 16px', borderBottom:`1px solid ${borderColor}`, display:'flex', alignItems:'center', justifyContent:'space-between', background:isDark?'rgba(0,212,170,0.07)':'rgba(0,180,140,0.07)' }}>
              <div>
                <div style={{ fontWeight:800, fontSize:15, color:t.text }}>{DIAS_ES[new Date(anio,mes,diaSelec).getDay()]}, {diaSelec} {MESES_ES[mes]}</div>
                <div style={{ color:t.sub, fontSize:11, marginTop:1 }}>{citasDia.length} cita{citasDia.length!==1?'s':''} agendada{citasDia.length!==1?'s':''}</div>
              </div>
              <button onClick={()=>abrirNuevo()} style={{ background:`linear-gradient(135deg,${C.verde},${C.azul})`, border:'none', color:'#fff', borderRadius:10, padding:'8px 14px', cursor:'pointer', fontWeight:700, fontSize:13, boxShadow:`0 4px 14px rgba(0,212,170,0.28)` }}>+ Nueva cita</button>
            </div>

            {/* ✅ TODAS las 24 horas habilitadas */}
            <div style={{ flex:1, overflowY:'auto', padding:'6px 10px' }}>
              {HORAS_TIMELINE.map(hh=>{
                const hNum = parseInt(hh);
                // Citas que caen en esta hora (cualquier minuto: 10:05, 10:30, etc.)
                const citas = citasDia.filter(c => {
                  const horaC = c.hora_cita?.substring(0,2);
                  return horaC === hh;
                });
                const esNocturna = false;

                return (
                  <div key={hh} style={{ display:'flex', gap:8, marginBottom:1 }}>
                    {/* Hora label */}
                    <div style={{
                      width:42, flexShrink:0, paddingTop:10, textAlign:'right',
                      color:citas.length>0?C.verde:esNocturna?textPasado:t.sub,
                      fontSize:11, fontWeight:citas.length>0?700:500,
                    }}>{fmtHora12(hh)}</div>

                    <div style={{ flex:1, minWidth:0 }}>
                      {/* Línea separadora */}
                      <div style={{
                        height:1,
                        background:citas.length>0
                          ?`linear-gradient(90deg,${C.verde}60,transparent)`
                          :lineColor,
                        margin:'12px 0 3px',
                      }}/>

                      {/* ✅ Citas con color de estado */}
                      {citas.length>0 && (
                        <div style={{ display:'flex', flexDirection:'column', gap:4, marginBottom:6 }}>
                          {citas.map(cita=>{
                            const estadoCol = ESTADO_COLOR[cita.estado]||C.verde;
                            return (
                              <div key={cita.id}
                                style={{
                                  // ✅ Fondo y borde según estado
                                  background:isDark?`${estadoCol}16`:`${estadoCol}12`,
                                  border:`1px solid ${estadoCol}55`,
                                  borderLeft:`4px solid ${estadoCol}`,
                                  borderRadius:8, padding:'8px 10px',
                                  display:'flex', alignItems:'center', gap:8,
                                  transition:'transform 0.12s',
                                  boxShadow:isDark?`0 2px 10px ${estadoCol}18`:`0 2px 8px ${estadoCol}22`,
                                }}
                                onMouseEnter={e=>{(e.currentTarget as HTMLDivElement).style.transform='translateX(3px)';}}
                                onMouseLeave={e=>{(e.currentTarget as HTMLDivElement).style.transform='translateX(0)';}}
                              >
                                {/* Dot estado */}
                                <div style={{ width:8, height:8, borderRadius:'50%', background:estadoCol, boxShadow:`0 0 6px ${estadoCol}`, flexShrink:0, marginTop:5 }}/>
                                {/* Info principal */}
                                <div style={{ flex:1, minWidth:0, overflow:'hidden' }}>
                                  <div style={{ display:'flex', alignItems:'center', gap:5 }}>
                                    <span style={{ fontWeight:700, fontSize:12, color:t.text, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{cita.cliente_nombre}</span>
                                    <span style={{ fontSize:10, color:estadoCol, fontWeight:800, flexShrink:0 }}>{cita.hora_cita?.substring(0,5)}</span>
                                  </div>
                                  <div style={{ color:t.sub, fontSize:10, marginTop:1, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                                    {cita.servicio_nombre}{cita.empleado_nombre?` · ${cita.empleado_nombre}`:''}{cita.duracion_minutos?` · ${cita.duracion_minutos}min`:''}
                                  </div>
                                  <div style={{ display:'flex', gap:4, marginTop:3, flexWrap:'wrap' }}>
                                    <span style={{ fontSize:9, fontWeight:700, borderRadius:99, padding:'1px 6px', background:`${estadoCol}22`, color:estadoCol, border:`1px solid ${estadoCol}44` }}>
                                      {ESTADO_LABEL[cita.estado]||cita.estado}
                                    </span>
                                    <span style={{ fontSize:9, fontWeight:700, borderRadius:99, padding:'1px 6px', background:`${PAGO_COLOR[cita.estado_pago]||C.amber}22`, color:PAGO_COLOR[cita.estado_pago]||C.amber, border:`1px solid ${PAGO_COLOR[cita.estado_pago]||C.amber}44` }}>
                                      {cita.estado_pago==='pagado'?`✓ $${cita.servicio_precio}`:cita.estado_pago}
                                    </span>
                                    {Number(cita.adelanto||0)>0 && (
                                      <span style={{ fontSize:9, fontWeight:700, borderRadius:99, padding:'1px 6px', background:`${C.azul}22`, color:C.azul, border:`1px solid ${C.azul}44` }}>
                                        💰 ${Number(cita.adelanto).toFixed(2)}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                {/* Controles */}
                                <div style={{ display:'flex', alignItems:'center', gap:4, flexShrink:0 }}>
                                  <button onClick={()=>abrirEditar(cita)} style={{ background:isDark?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.07)', border:'none', color:t.text, width:26, height:26, borderRadius:7, cursor:'pointer', fontSize:12 }}>✎</button>
                                  <select value={cita.estado} onChange={e=>cambiarEstado(cita.id,e.target.value)}
                                    style={{ background:isDark?'rgba(0,0,0,0.40)':'rgba(255,255,255,0.90)', border:`1px solid ${borderColor}`, color:t.text, fontSize:10, borderRadius:7, padding:'3px 4px', cursor:'pointer', maxWidth:95 }}>
                                    {Object.entries(ESTADO_LABEL).map(([v,l])=>(
                                      <option key={v} value={v} style={{ background:isDark?'#1a1a2e':'#fff' }}>{l}</option>
                                    ))}
                                  </select>
                                  <button onClick={()=>cancelarCita(cita.id)} style={{ background:'rgba(225,112,85,0.13)', border:'none', color:C.rojo, width:26, height:26, borderRadius:7, cursor:'pointer', fontSize:13 }}>✕</button>
                                </div>
                               </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Slot vacío — clickeable en TODAS las horas */}
                      {citas.length===0 && (
                        <div onClick={()=>abrirNuevo(`${hh}:00`)}
                          style={{ height:24, borderRadius:5, cursor:'pointer', display:'flex', alignItems:'center', paddingLeft:8, color:'rgba(0,190,150,0.28)', fontSize:10, transition:'background 0.12s, color 0.12s' }}
                          onMouseEnter={e=>{const el=e.currentTarget as HTMLDivElement;el.style.background='rgba(0,212,170,0.06)';el.style.color=C.verde;}}
                          onMouseLeave={e=>{const el=e.currentTarget as HTMLDivElement;el.style.background='transparent';el.style.color='rgba(0,190,150,0.28)';}}
                        >+ Agregar cita</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ══ PANEL FORMULARIO ══════════════════════════ */}
          {panel==='nuevo' && (
            <div className="agenda-form" style={{ width:'clamp(280px,320px,360px)', flexShrink:0, background:t.card, backdropFilter:'blur(20px)', border:`1px solid ${borderColor}`, borderRadius:14, display:'flex', flexDirection:'column', overflow:'hidden', animation:'slideInRight 0.25s cubic-bezier(0.34,1.2,0.64,1)', height:'100%', maxHeight:'100%' }}>
              {/* Header */}
              <div style={{ padding:'12px 14px', borderBottom:`1px solid ${borderColor}`, display:'flex', alignItems:'center', justifyContent:'space-between', background:citaEdit?'rgba(108,92,231,0.10)':'rgba(0,212,170,0.08)' }}>
                <div>
                  <div style={{ fontWeight:800, fontSize:14, color:t.text }}>{citaEdit?'✎ Editar cita':'+ Nueva cita'}</div>
                  <div style={{ color:t.sub, fontSize:11 }}>{diaSelec} {MESES_ES[mes]} · {form.hora_cita}</div>
                </div>
                <button onClick={()=>setPanel(null)} style={{ background:isDark?'rgba(255,255,255,0.08)':'rgba(0,0,0,0.07)', border:'none', color:t.text, width:28, height:28, borderRadius:8, cursor:'pointer', fontSize:15 }}>✕</button>
              </div>

              {/* Campos */}
              <div style={{ flex:1, overflowY:'auto', overflowX:'hidden', padding:'12px 14px', display:'flex', flexDirection:'column', gap:10 }}>

                {/* Toggle sin registro */}
                <div style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 10px', background:form.cliente_sin_registro?'rgba(253,203,110,0.10)':isDark?'rgba(255,255,255,0.04)':'rgba(0,0,0,0.04)', borderRadius:10, border:`1px solid ${form.cliente_sin_registro?C.amber+'44':borderColor}`, cursor:'pointer' }}
                  onClick={()=>setF('cliente_sin_registro',!form.cliente_sin_registro)}>
                  <div style={{ width:18, height:18, borderRadius:5, border:`2px solid ${form.cliente_sin_registro?C.amber:t.sub}`, background:form.cliente_sin_registro?C.amber:'transparent', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                    {form.cliente_sin_registro && <span style={{ color:'#000', fontSize:11, fontWeight:700 }}>✓</span>}
                  </div>
                  <span style={{ fontSize:12, fontWeight:600, color:form.cliente_sin_registro?C.amber:t.sub }}>⚡ Cliente sin registro</span>
                </div>

                {form.cliente_sin_registro ? (
                  <div>
                    <label style={lblStyle(t)}>Nombre del cliente</label>
                    <input value={form.nombre_sin_registro} onChange={e=>setF('nombre_sin_registro',e.target.value)}
                      placeholder='Nombre completo...' style={inputBase(t)}/>
                  </div>
                ) : (
                  <SearchSelect label='Cliente' placeholder='— Buscar cliente —'
                    items={selectData.clientes.map(c=>({id:c.id,nombre:c.nombre,sub:c.telefono}))}
                    value={form.cliente_id} onChange={v=>setF('cliente_id',v)} t={t}/>
                )}

                <SearchSelect label='Empleado' placeholder='— Sin asignar —' optional
                  items={selectData.empleados.map(e=>({id:e.id,nombre:e.nombre,sub:e.cargo}))}
                  value={form.empleado_id} onChange={v=>setF('empleado_id',v)} t={t}/>

                {/* Categoría */}
                <div>
                  <label style={lblStyle(t)}>Categoría</label>
                  <select value={form.categoria_id} onChange={e=>{setF('categoria_id',e.target.value);setF('servicio_id','');}} style={inputBase(t)}>
                    <option value=''>— Todas las categorías —</option>
                    {selectData.categorias.map(c=><option key={c.id} value={c.id} style={{ background:isDark?'#1a1a2e':'#fff' }}>{c.icono||''} {c.nombre}</option>)}
                  </select>
                </div>

                {/* Servicio filtrado */}
                <div>
                  <label style={lblStyle(t)}>
                    Servicio *{' '}
                    {form.categoria_id
                      ? <span style={{ color:C.verde, fontWeight:400, fontSize:10 }}>({serviciosFiltrados.length} disponibles)</span>
                      : <span style={{ color:C.amber, fontWeight:400, fontSize:10 }}>← Selecciona categoría primero</span>
                    }
                  </label>
                  <select
                    value={form.servicio_id}
                    onChange={e=>setF('servicio_id',e.target.value)}
                    disabled={!form.categoria_id}
                    style={{
                      ...inputBase(t),
                      opacity: form.categoria_id ? 1 : 0.45,
                      cursor:  form.categoria_id ? 'pointer' : 'not-allowed',
                    }}>
                    <option value=''>{form.categoria_id ? '— Seleccionar servicio —' : '— Primero elige una categoría —'}</option>
                    {serviciosFiltrados.map(s=><option key={s.id} value={s.id} style={{ background:isDark?'#1a1a2e':'#fff' }}>{s.nombre} · ${s.precio}</option>)}
                  </select>
                </div>

                {/* ✅ Hora manual con datalist */}
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
                  <div>
                    <label style={lblStyle(t)}>Hora (HH:MM)</label>
                    <HoraInput value={form.hora_cita} onChange={v=>setF('hora_cita',v)} t={t}/>
                  </div>
                  <div>
                    <label style={lblStyle(t)}>Duración</label>
                    <select value={form.duracion_minutos} onChange={e=>setF('duracion_minutos',e.target.value)} style={inputBase(t)}>
                      {[15,30,45,60,90,120,180].map(m=><option key={m} value={m} style={{ background:isDark?'#1a1a2e':'#fff' }}>{m}min{m>=60?` (${m/60}h)`:''}</option>)}
                    </select>
                  </div>
                </div>

                {/* Estado pago */}
                <div>
                  <label style={lblStyle(t)}>Estado de pago</label>
                  <div style={{ display:'flex', gap:5 }}>
                    {['pendiente','adelanto','pagado'].map(ep=>(
                      <button key={ep} onClick={()=>setF('estado_pago',ep)} style={{ flex:1, padding:'7px 4px', borderRadius:8, cursor:'pointer', fontSize:10, fontWeight:600, border:`1px solid ${form.estado_pago===ep?PAGO_COLOR[ep]:borderColor}`, background:form.estado_pago===ep?`${PAGO_COLOR[ep]}22`:'transparent', color:form.estado_pago===ep?PAGO_COLOR[ep]:t.sub, textTransform:'capitalize' }}>{ep}</button>
                    ))}
                  </div>
                </div>

                {(form.estado_pago==='pagado'||form.estado_pago==='adelanto') && (
                  <div>
                    <label style={lblStyle(t)}>Tipo de pago</label>
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:5 }}>
                      {[{k:'efectivo',i:'💵'},{k:'tarjeta',i:'💳'},{k:'transferencia',i:'🔄'},{k:'bitcoin',i:'₿'},{k:'fidelidad',i:'⭐'}].map(({k,i})=>(
                        <button key={k} onClick={()=>setF('tipo_pago',k)} style={{ padding:'7px', borderRadius:8, cursor:'pointer', fontSize:11, fontWeight:600, border:`1px solid ${form.tipo_pago===k?C.verde:borderColor}`, background:form.tipo_pago===k?`${C.verde}18`:'transparent', color:form.tipo_pago===k?C.verde:t.sub, textTransform:'capitalize' }}>{i} {k}</button>
                      ))}
                    </div>
                  </div>
                )}

                {form.estado_pago==='adelanto' && (
                  <div>
                    <label style={lblStyle(t)}>Monto adelanto $</label>
                    <input type='number' value={form.adelanto} onChange={e=>setF('adelanto',e.target.value)} placeholder='0.00' style={inputBase(t)}/>
                  </div>
                )}

                <div>
                  <label style={lblStyle(t)}>Comentario</label>
                  <textarea value={form.comentario} onChange={e=>setF('comentario',e.target.value)}
                    placeholder='Notas sobre la cita...' rows={2}
                    style={{ ...inputBase(t), resize:'vertical', minHeight:48, maxHeight:100 } as React.CSSProperties}/>
                </div>

                {msg && (
                  <div style={{ padding:'8px 12px', borderRadius:8, fontSize:12, fontWeight:600, background:msg.startsWith('✓')?`${C.verde}20`:`${C.rojo}20`, color:msg.startsWith('✓')?C.verde:C.rojo, border:`1px solid ${msg.startsWith('✓')?C.verde+'44':C.rojo+'44'}` }}>{msg}</div>
                )}
              </div>

              {/* Footer */}
              <div style={{ padding:'10px 14px', borderTop:`1px solid ${borderColor}`, display:'flex', gap:8 }}>
                <button onClick={()=>setPanel(null)} style={{ flex:1, padding:'10px', background:isDark?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.05)', border:`1px solid ${borderColor}`, color:t.sub, borderRadius:10, cursor:'pointer', fontWeight:600, fontSize:12 }}>Cancelar</button>
                <button onClick={guardarCita} disabled={saving} style={{ flex:2, padding:'10px', background:saving?'rgba(0,212,170,0.25)':`linear-gradient(135deg,${C.verde},${C.azul})`, border:'none', color:'#fff', borderRadius:10, cursor:saving?'not-allowed':'pointer', fontWeight:700, fontSize:13, boxShadow:saving?'none':`0 4px 14px rgba(0,212,170,0.28)` }}>
                  {saving?'Guardando...':citaEdit?'✓ Actualizar':'✓ Crear cita'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {!diaSelec && (
        <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:8, color:t.sub }}>
          <div style={{ fontSize:38, opacity:0.25 }}>👆</div>
          <div style={{ fontSize:13, fontWeight:600, opacity:0.5 }}>Selecciona un día del calendario</div>
          <div style={{ fontSize:11, opacity:0.3 }}>para ver y gestionar las citas</div>
        </div>
      )}

      <style>{`
        @keyframes slideIn      { from{opacity:0;transform:translateX(18px)} to{opacity:1;transform:translateX(0)} }
        @keyframes slideInRight { from{opacity:0;transform:translateX(28px)} to{opacity:1;transform:translateX(0)} }
        ::-webkit-scrollbar{width:4px}
        ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:rgba(0,212,170,0.22);border-radius:3px}
        /* Tablet / iPad landscape */
        @media (max-width: 1024px) {
          .agenda-root { flex-direction: column !important; height: auto !important; min-height: 100vh; }
          .agenda-cal  { width: 100% !important; min-width: 100% !important; height: auto !important; overflow: visible !important; }
          .agenda-right{ width: 100% !important; height: auto !important; overflow: visible !important; }
          .agenda-form { width: 100% !important; max-width: 100% !important; height: auto !important; max-height: none !important; }
        }
        /* Mobile / tablet portrait */
        @media (max-width: 768px) {
          .agenda-form-fields { gap: 8px !important; }
          .agenda-form textarea { max-height: 72px !important; }
        }
      `}</style>
    </div>
  );
}

