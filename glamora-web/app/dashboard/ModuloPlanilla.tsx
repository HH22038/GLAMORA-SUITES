'use client';
import React, { useState, useEffect, useCallback } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
const tok = () => typeof window==='undefined'?'':localStorage.getItem('token')||'';
const hdr = () => ({ Authorization:`Bearer ${tok()}`, 'Content-Type':'application/json' });
const fmt = (n:number|string) => '$'+Number(n||0).toFixed(2);
const fmtF = (f:string) => { try { return new Date(f+'T00:00:00').toLocaleDateString('es-SV',{day:'2-digit',month:'short',year:'numeric'}); } catch { return f||''; } };

const C = { bg:'#0a0e1a', panel:'#0f1628', card:'#151d35', border:'#1e2d50', texto:'#e8eaf6', sub:'#4a6080', acc:'#00c9a7', acc2:'#3b82f6', gold:'#f59e0b', rojo:'#ef4444', verde:'#10b981', morado:'#8b5cf6' };
const inp = { padding:'8px 10px', background:'#0a0e1a', border:`1px solid #1e2d50`, borderRadius:7, color:'#e8eaf6', fontSize:12, outline:'none', boxSizing:'border-box' as const };
const lbl = { fontSize:9, color:'#4a6080', fontWeight:700 as const, display:'block' as const, marginBottom:3, textTransform:'uppercase' as const };

// ── Interfaces ────────────────────────────────────────────
interface Empleado {
  id:number; nombre:string; cargo?:string; correo?:string;
  sueldo_base:number;
  tipo_descuento?:string;   // planilla | renta | ninguno
  tipo_planilla?:string;
  afp?:boolean; seguro?:boolean;
  porcentaje_renta?:number;
  comision_servicio?:number;
  numero_isss?:string; numero_afp?:string;
  fecha_ingreso?:string; fecha_registro?:string;
}
interface EmpleadoFila {
  id:number; nombre:string; cargo?:string; correo?:string;
  tipo_planilla_sel:string; sueldo_base:number;
  // Config original del empleado para calculos correctos
  tipo_descuento_orig:string; seguro_orig:boolean; afp_orig:boolean; pct_renta_orig:number;
  horas_extra:number; valor_hora_extra:number;
  horas_nocturnas:number; valor_hora_nocturna:number;
  asuetos:number; valor_asueto:number;
  comision:number; otros_ingresos:number; otros_descuentos:number;
  _comision_auto:number;
  total_ingresos:number; isss_empleado:number; afp_empleado:number;
  renta:number; total_deducciones:number; neto_pagar:number;
  isss_patronal:number; afp_patronal:number; total_patronal:number;
  incluido:boolean;
}
interface Planilla {
  id:number; periodo_inicio:string; periodo_fin:string;
  tipo_periodo:string; quincena?:string; estado:string;
  total_bruto:number; total_deducciones:number; total_neto:number;
  total_patronal:number; total_empleados:number; fecha_registro:string;
}
interface PlanillaDetalle extends Planilla {
  empleados:(EmpleadoFila & {
    empleado_nombre:string; num_isss?:string; num_afp?:string;
    boleta_enviada:boolean; correo?:string; tipo_planilla?:string;
  })[];
}

// ── Cálculo fiscal ────────────────────────────────────────
function calcRenta(g:number):number {
  if(g<=472)     return 0;
  if(g<=895.24)  return (g-472)*0.10;
  if(g<=2038.10) return 42.32+(g-895.24)*0.20;
  return 271.08+(g-2038.10)*0.30;
}
// Tabla ISR quincenal MH El Salvador 2026
function calcRentaQuincenal(g:number):number {
  if(g<=275.00)   return 0;
  if(g<=447.62)   return 8.83  + (g-275.01)*0.10;
  if(g<=1019.05)  return 26.08 + (g-447.63)*0.20;
  return 140.54 + (g-1019.05)*0.30;
}

function calcDed(tipo:string, total:number, esQuincenal=false) {
  let ie=0,ae=0,r=0,ip=0,ap=0;
  if(tipo==='planilla_fija'){
    ie=Math.min(total*0.03, esQuincenal?15:30);
    ae=total*0.0725;
    ip=Math.min(total*0.075, esQuincenal?37.50:75);
    ap=total*0.0775;
    const gravable=total-ie-ae;
    r = esQuincenal ? calcRentaQuincenal(gravable) : calcRenta(gravable);
  } else if(tipo==='servicios_profesionales'){
    r=total*0.10;
  }
  return {
    isss_empleado:+ie.toFixed(2), afp_empleado:+ae.toFixed(2), renta:+r.toFixed(2),
    isss_patronal:+ip.toFixed(2), afp_patronal:+ap.toFixed(2),
    total_deducciones:+(ie+ae+r).toFixed(2), total_patronal:+(ip+ap).toFixed(2),
  };
}
function calcFila(f:EmpleadoFila, esQ=false):EmpleadoFila {
  const ti = +(
    Number(f.sueldo_base||0) +
    Number(f.horas_extra||0)*Number(f.valor_hora_extra||0) +
    Number(f.horas_nocturnas||0)*Number(f.valor_hora_nocturna||0) +
    Number(f.asuetos||0)*Number(f.valor_asueto||0) +
    Number(f.comision||0)+Number(f.otros_ingresos||0)
  ).toFixed(2);
  const d = calcDed(f.tipo_planilla_sel,+ti,esQ);
  return {...f, total_ingresos:+ti, ...d, neto_pagar:+(+ti-d.total_deducciones-Number(f.otros_descuentos||0)).toFixed(2)};
}
function detectarTipo(e:Empleado):string {
  // Leer directamente tipo_descuento configurado en módulo Equipo
  if(e.tipo_descuento==='planilla') return 'planilla_fija';
  if(e.tipo_descuento==='renta')    return 'servicios_profesionales';
  if(e.tipo_descuento==='ninguno')  return 'sin_descuento';
  // Fallback por boolean
  if(e.afp && e.seguro) return 'planilla_fija';
  if(!e.afp && !e.seguro) return 'servicios_profesionales';
  return 'sin_descuento';
}
function fechasQ(q:'1ra'|'2da', mes:string) {
  const [y,m] = mes.split('-').map(Number);
  const dias = new Date(y,m,0).getDate();
  const mm = String(m).padStart(2,'0');
  if(q==='1ra') return {inicio:`${y}-${mm}-01`, fin:`${y}-${mm}-15`};
  return {inicio:`${y}-${mm}-16`, fin:`${y}-${mm}-${dias}`};
}

// ── MODAL BOLETA ──────────────────────────────────────────
function ModalBoleta({ emp, planilla, onCerrar }:{
  emp:PlanillaDetalle['empleados'][0]; planilla:PlanillaDetalle; onCerrar:()=>void;
}) {
  const filas=[
    {l:'Sueldo base',                     v:+emp.sueldo_base},
    {l:'Horas extra',                     v:+(emp.horas_extra||0)*(emp.valor_hora_extra||0)},
    {l:'Horas nocturnas',                 v:+(emp.horas_nocturnas||0)*(emp.valor_hora_nocturna||0)},
    {l:'Asuetos',                         v:+(emp.asuetos||0)*(emp.valor_asueto||0)},
    {l:'Comisiones',                      v:+(emp.comision||0)},
    {l:'Viáticos',                        v:+(emp.otros_ingresos||0)},
  ].filter(f=>f.v>0);
  const deds=[
    {l:'ISSS empleado (3%)',              v:+(emp.isss_empleado||0)},
    {l:'AFP empleado (7.25%)',            v:+(emp.afp_empleado||0)},
    {l:'Retención ISR',                   v:+(emp.renta||0)},
    {l:'Desc. por faltas/daños',          v:+(emp.otros_descuentos||0)},
  ].filter(f=>f.v>0);
  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.85)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:10000}} onClick={onCerrar}>
      <div style={{background:'#fff',borderRadius:12,width:520,maxHeight:'92vh',overflowY:'auto',color:'#111'}} onClick={e=>e.stopPropagation()}>
        <div style={{background:'#1a1a2e',padding:'20px 24px',borderRadius:'12px 12px 0 0'}}>
          <div style={{fontSize:18,fontWeight:800,color:'#fff'}}>Glamora Suites</div>
          <div style={{fontSize:11,color:'#aaa',marginTop:2}}>BOLETA DE PAGO {planilla.quincena?'· '+planilla.quincena+' Quincena':''}</div>
          <div style={{fontSize:11,color:'#888',marginTop:4}}>{fmtF(planilla.periodo_inicio)} — {fmtF(planilla.periodo_fin)}</div>
        </div>
        <div style={{padding:'16px 24px',borderBottom:'1px solid #eee'}}>
          <div style={{fontWeight:700,fontSize:15}}>{emp.empleado_nombre}</div>
          <div style={{fontSize:12,color:'#666',marginTop:2}}>{emp.cargo||'Empleado'}</div>
          <div style={{fontSize:11,color:'#555',marginTop:6,display:'flex',gap:16,flexWrap:'wrap'}}>
            {emp.num_isss&&<span>ISSS: {emp.num_isss}</span>}
            {emp.num_afp&&<span>AFP: {emp.num_afp}</span>}
          </div>
        </div>
        <div style={{padding:'16px 24px'}}>
          <div style={{fontWeight:700,fontSize:10,color:'#999',textTransform:'uppercase',letterSpacing:1,marginBottom:8}}>Ingresos</div>
          {filas.map(f=>(
            <div key={f.l} style={{display:'flex',justifyContent:'space-between',padding:'5px 0',borderBottom:'1px solid #f5f5f5',fontSize:13}}>
              <span style={{color:'#444'}}>{f.l}</span><span style={{fontWeight:600}}>{fmt(f.v)}</span>
            </div>
          ))}
          <div style={{display:'flex',justifyContent:'space-between',padding:'8px 0',borderTop:'2px solid #eee',marginTop:4,fontWeight:800,fontSize:14}}>
            <span>Total ingresos</span><span style={{color:'#10b981'}}>{fmt(emp.total_ingresos)}</span>
          </div>
        </div>
        {deds.length>0&&(
          <div style={{padding:'0 24px 16px'}}>
            <div style={{fontWeight:700,fontSize:10,color:'#999',textTransform:'uppercase',letterSpacing:1,marginBottom:8}}>Deducciones</div>
            {deds.map(f=>(
              <div key={f.l} style={{display:'flex',justifyContent:'space-between',padding:'5px 0',borderBottom:'1px solid #f5f5f5',fontSize:13}}>
                <span style={{color:'#444'}}>{f.l}</span><span style={{fontWeight:600,color:'#ef4444'}}>-{fmt(f.v)}</span>
              </div>
            ))}
            <div style={{display:'flex',justifyContent:'space-between',padding:'6px 0',borderTop:'1px solid #eee',marginTop:4,fontWeight:700,fontSize:13}}>
              <span style={{color:'#ef4444'}}>Total deducciones</span><span style={{color:'#ef4444'}}>-{fmt(emp.total_deducciones)}</span>
            </div>
          </div>
        )}
        <div style={{margin:'0 24px 16px',background:'#f0fdf4',border:'1px solid #86efac',borderRadius:10,padding:'14px 18px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <span style={{fontWeight:800,fontSize:15}}>NETO A PAGAR</span>
          <span style={{fontWeight:900,fontSize:22,color:'#10b981'}}>{fmt(emp.neto_pagar)}</span>
        </div>
        {+(emp.total_patronal||0)>0&&(
          <div style={{margin:'0 24px 16px',border:'1px solid #e5e7eb',borderRadius:8,padding:'12px 16px',fontSize:12,color:'#666'}}>
            <div style={{fontWeight:700,marginBottom:4,fontSize:10,textTransform:'uppercase',color:'#999'}}>Aportes patronales (referencia)</div>
            ISSS: {fmt(emp.isss_patronal)}&nbsp;&nbsp;AFP: {fmt(emp.afp_patronal)}
          </div>
        )}
        <div style={{padding:'0 24px 20px',display:'flex',gap:8}}>
          <button onClick={onCerrar} style={{flex:1,padding:'10px',borderRadius:8,border:'1px solid #ddd',background:'#fff',cursor:'pointer',fontWeight:600,fontSize:12}}>Cerrar</button>
          <button onClick={()=>window.print()} style={{flex:2,padding:'10px',borderRadius:8,border:'none',background:'#1a1a2e',color:'#fff',cursor:'pointer',fontWeight:700,fontSize:12}}>Imprimir boleta</button>
        </div>
      </div>
    </div>
  );
}

// ── COMPONENTE PRINCIPAL ──────────────────────────────────
export default function ModuloPlanilla() {
  const [tab,       setTab]       = useState<'nueva'|'historial'|'constancias'>('nueva');
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [planillas, setPlanillas] = useState<Planilla[]>([]);
  const [detalle,   setDetalle]   = useState<PlanillaDetalle|null>(null);
  const [filas,     setFilas]     = useState<EmpleadoFila[]>([]);
  const [cargando,  setCargando]  = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [boletaEmp, setBoletaEmp] = useState<PlanillaDetalle['empleados'][0]|null>(null);
  const [constancia, setConstancia] = useState<{
    id:number; nombre:string; cargo?:string; dui?:string;
    sueldo_base:number; tipo_descuento?:string; porcentaje_renta?:number;
    salon_nombre?:string; salon_direccion?:string; salon_telefono?:string;
    salon_nit?:string; nombre_propietario?:string; municipio?:string;
    fecha_ingreso?:string; anios?:number; meses?:number;
  }|null>(null);
  const [cargandoCons, setCargandoCons] = useState(false);
  const [enviando,  setEnviando]  = useState<number|'todas'|null>(null);
  const [msg,       setMsg]       = useState('');

  // Filtros nueva planilla
  const hoy = new Date();
  const mesActual = `${hoy.getFullYear()}-${String(hoy.getMonth()+1).padStart(2,'0')}`;
  const [mes,       setMes]       = useState(mesActual);
  const [quincena,  setQuincena]  = useState<''|'1ra'|'2da'>('');
  const [tipoPer,   setTipoPer]   = useState<'quincenal'|'mensual'>('quincenal');
  const [fechaIni,  setFechaIni]  = useState('');
  const [fechaFin,  setFechaFin]  = useState('');
  const [buscarNueva,setBuscarNueva]=useState('');

  // Filtros historial
  const [filtIni,   setFiltIni]   = useState('');
  const [filtFin,   setFiltFin]   = useState('');
  const [filtEmp,   setFiltEmp]   = useState('');

  const flash = (m:string) => { setMsg(m); setTimeout(()=>setMsg(''),3500); };

  const cargarListas = useCallback(async()=>{
    try {
      const [rE,rP] = await Promise.all([
        fetch(`${API}/api/planilla/empleados`,{headers:hdr()}),
        fetch(`${API}/api/planilla`,{headers:hdr()}),
      ]);
      const [dE,dP] = await Promise.all([rE.json(),rP.json()]);
      if(dE.ok) setEmpleados(dE.empleados||[]);
      if(dP.ok) setPlanillas(dP.planillas||[]);
    } catch(e){ console.error(e); }
  },[]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{ cargarListas(); },[]);

  // Seleccionar quincena rápida
  const selQ = (q:'1ra'|'2da') => {
    const f = fechasQ(q, mes);
    setQuincena(q); setFechaIni(f.inicio); setFechaFin(f.fin); setTipoPer('quincenal');
  };
  const selMensual = () => {
    const [y,m2] = mes.split('-').map(Number);
    const dias = new Date(y,m2,0).getDate();
    const mm = String(m2).padStart(2,'0');
    setQuincena(''); setTipoPer('mensual');
    setFechaIni(`${y}-${mm}-01`); setFechaFin(`${y}-${mm}-${dias}`);
  };

  // Iniciar planilla — cargar empleados con cálculos automáticos
  const iniciar = async () => {
    if(!fechaIni||!fechaFin) return flash('Selecciona el período primero');
    setCargando(true);
    const esQ = tipoPer==='quincenal';

    // Verificar si comisiones por servicios está activa en config
    let comisionesActivas = false;
    try {
      const rc = await fetch(`${API}/api/configuracion`,{headers:hdr()});
      const dc = await rc.json();
      comisionesActivas = dc.config?.comisiones_servicios_activas === true;
    } catch{}

    const fs:EmpleadoFila[] = await Promise.all(empleados.map(async e=>{
      let com=0;
      // Solo jalar comisiones si está activa la config
      if(comisionesActivas || Number(e.comision_servicio||0)>0) {
        try {
          const r=await fetch(`${API}/api/planilla/comisiones?empleado_id=${e.id}&fecha_inicio=${fechaIni}&fecha_fin=${fechaFin}`,{headers:hdr()});
          const d=await r.json(); if(d.ok) com=Number(d.total_comision||0);
        } catch{}
      }
      const sueldo = esQ ? +(Number(e.sueldo_base||0)/2).toFixed(2) : Number(e.sueldo_base||0);
      const f:EmpleadoFila = {
        id:e.id, nombre:e.nombre, cargo:e.cargo, correo:e.correo,
        tipo_planilla_sel: detectarTipo(e),
        tipo_descuento_orig: e.tipo_descuento||'ninguno',
        seguro_orig: e.seguro||false, afp_orig: e.afp||false,
        pct_renta_orig: e.porcentaje_renta||10,
        sueldo_base:sueldo, horas_extra:0, valor_hora_extra:0,
        horas_nocturnas:0, valor_hora_nocturna:0, asuetos:0, valor_asueto:0,
        comision:com, otros_ingresos:0, otros_descuentos:0, _comision_auto:com,
        total_ingresos:0, isss_empleado:0, afp_empleado:0, renta:0,
        total_deducciones:0, neto_pagar:0, isss_patronal:0, afp_patronal:0,
        total_patronal:0, incluido:true,
      };
      return calcFila(f, tipoPer==='quincenal');
    }));
    setFilas(fs); setCargando(false);
  };

  const updFila = (id:number,campo:string,val:number|string|boolean) =>
    setFilas(p=>p.map(f=>f.id!==id?f:calcFila({...f,[campo]:val}, tipoPer==='quincenal')));

  const guardar = async () => {
    const inc = filas.filter(f=>f.incluido);
    if(!inc.length) return flash('No hay empleados incluidos');
    setGuardando(true);
    try {
      const r=await fetch(`${API}/api/planilla`,{method:'POST',headers:hdr(),body:JSON.stringify({
        periodo_inicio:fechaIni, periodo_fin:fechaFin,
        tipo_periodo:tipoPer, quincena:quincena||null,
        empleados_data:inc.map(f=>({
          empleado_id:f.id, tipo_planilla:f.tipo_planilla_sel,
          tipo_descuento:f.tipo_descuento_orig, seguro:f.seguro_orig,
          afp:f.afp_orig, porcentaje_renta:f.pct_renta_orig,
          sueldo_base:f.sueldo_base, horas_extra:f.horas_extra, valor_hora_extra:f.valor_hora_extra,
          horas_nocturnas:f.horas_nocturnas, valor_hora_nocturna:f.valor_hora_nocturna,
          asuetos:f.asuetos, valor_asueto:f.valor_asueto, comision:f.comision,
          otros_ingresos:f.otros_ingresos, otros_descuentos:f.otros_descuentos,
        })),
      })});
      const d=await r.json();
      if(d.ok){
        flash('Planilla procesada. Enviando boletas por correo...');
        cargarListas(); setFilas([]);
        // Enviar boletas automáticamente
        setTimeout(async()=>{
          try {
            await fetch(`${API}/api/planilla/${d.planilla.id}/enviar-todas`,{method:'POST',headers:hdr()});
            flash('Boletas enviadas por correo a todos los empleados');
          } catch{ flash('Planilla guardada. Error al enviar correos'); }
        }, 1000);
      } else flash('Error: '+d.msg);
    } catch{ flash('Error de conexión'); }
    setGuardando(false);
  };

  const verDetalle = async (id:number) => {
    try {
      const r=await fetch(`${API}/api/planilla/${id}`,{headers:hdr()});
      const d=await r.json(); if(d.ok) setDetalle(d.planilla);
    } catch{}
  };

  const eliminarPlanilla = async (id:number) => {
    if(!confirm('¿Eliminar esta planilla? Esta acción no se puede deshacer.')) return;
    try {
      const r=await fetch(`${API}/api/planilla/${id}`,{method:'DELETE',headers:hdr()});
      const d=await r.json();
      if(d.ok){ cargarListas(); flash('Planilla eliminada'); }
      else flash('Error: '+d.msg);
    } catch{ flash('Error al eliminar'); }
  };

  const enviarBoleta = async (pid:number,eid:number) => {
    setEnviando(eid);
    try {
      const r=await fetch(`${API}/api/planilla/enviar-boleta`,{method:'POST',headers:hdr(),body:JSON.stringify({planilla_id:pid,empleado_planilla_id:eid})});
      const d=await r.json(); d.ok?flash('Boleta enviada'):flash('Error: '+d.msg);
    } catch{ flash('Error al enviar'); }
    setEnviando(null);
  };

  const enviarTodas = async (pid:number) => {
    setEnviando('todas');
    try {
      const r=await fetch(`${API}/api/planilla/${pid}/enviar-todas`,{method:'POST',headers:hdr()});
      const d=await r.json(); d.ok?flash(`Enviadas ${d.enviados} boletas`):flash('Error: '+d.msg);
    } catch{ flash('Error al enviar'); }
    setEnviando(null);
  };

  const colEstado = (e:string) => e==='pagada'?C.verde:e==='procesada'?C.acc:C.gold;

  const cargarConstancia = async (emp_id:number) => {
    setCargandoCons(true);
    try {
      const r=await fetch(`${API}/api/planilla/constancia/${emp_id}`,{headers:hdr()});
      const d=await r.json();
      if(d.ok) setConstancia(d.datos);
      else flash('Error: '+d.msg);
    } catch{ flash('Error al cargar constancia'); }
    setCargandoCons(false);
  };
  const inc = filas.filter(f=>f.incluido);
  const totB=inc.reduce((a,f)=>a+f.total_ingresos,0);
  const totD=inc.reduce((a,f)=>a+f.total_deducciones,0);
  const totN=inc.reduce((a,f)=>a+f.neto_pagar,0);
  const totP=inc.reduce((a,f)=>a+f.total_patronal,0);

  // Filtrar historial
  const planFilt = planillas.filter(p=>{
    if(filtIni && p.periodo_inicio < filtIni) return false;
    if(filtFin && p.periodo_fin   > filtFin)  return false;
    return true;
  });

  // Filtrar filas nueva planilla
  const filasFilt = filas.filter(f=>!buscarNueva||f.nombre.toLowerCase().includes(buscarNueva.toLowerCase()));

  return (
    <div style={{display:'flex',flexDirection:'column',height:'calc(100vh - 70px)',background:C.bg,overflow:'hidden'}}>

      {msg&&<div style={{position:'fixed',top:16,right:16,zIndex:9999,padding:'10px 18px',borderRadius:9,background:msg.startsWith('Error')?`${C.rojo}22`:`${C.verde}22`,border:`1px solid ${msg.startsWith('Error')?C.rojo:C.verde}`,color:msg.startsWith('Error')?C.rojo:C.verde,fontSize:13,fontWeight:700,boxShadow:'0 4px 20px rgba(0,0,0,0.3)',maxWidth:400}}>{msg}</div>}

      {/* Header + Tabs */}
      <div style={{padding:'14px 20px 0',borderBottom:`1px solid ${C.border}`,flexShrink:0}}>
        <div style={{fontSize:20,fontWeight:800,color:C.texto,marginBottom:2}}>Planilla</div>
        <div style={{fontSize:12,color:C.sub,marginBottom:12}}>Nomina y comisiones de empleados</div>
        <div style={{display:'flex'}}>
          {([{k:'nueva',l:'+ Nueva planilla'},{k:'historial',l:'Historial'},{k:'constancias',l:'Constancias laborales'}] as const).map(t=>(
            <button key={t.k} onClick={()=>setTab(t.k)}
              style={{padding:'9px 20px',border:'none',borderBottom:`2px solid ${tab===t.k?C.acc:'transparent'}`,background:'transparent',color:tab===t.k?C.acc:C.sub,fontWeight:700,fontSize:12,cursor:'pointer'}}>
              {t.l}
            </button>
          ))}
        </div>
      </div>

      {/* ══ NUEVA PLANILLA ══════════════════════════════════ */}
      {tab==='nueva'&&(
        <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>

          {/* Config período */}
          <div style={{padding:'14px 18px',borderBottom:`1px solid ${C.border}`,background:C.panel,flexShrink:0}}>
            <div style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'end'}}>
              {/* Mes */}
              <div>
                <label style={lbl}>Mes</label>
                <input type='month' value={mes} onChange={e=>setMes(e.target.value)} style={{...inp,width:140}}/>
              </div>
              {/* Quincena rápida */}
              <div>
                <label style={lbl}>Selección rápida</label>
                <div style={{display:'flex',gap:6}}>
                  {(['1ra','2da'] as const).map(q=>(
                    <button key={q} onClick={()=>selQ(q)}
                      style={{padding:'8px 14px',borderRadius:7,border:`1px solid ${quincena===q?C.acc:C.border}`,background:quincena===q?`${C.acc}18`:'transparent',color:quincena===q?C.acc:C.sub,cursor:'pointer',fontWeight:700,fontSize:11}}>
                      {q} Quincena
                    </button>
                  ))}
                  <button onClick={selMensual}
                    style={{padding:'8px 14px',borderRadius:7,border:`1px solid ${tipoPer==='mensual'?C.morado:C.border}`,background:tipoPer==='mensual'?`${C.morado}18`:'transparent',color:tipoPer==='mensual'?C.morado:C.sub,cursor:'pointer',fontWeight:700,fontSize:11}}>
                    Mensual
                  </button>
                </div>
              </div>
              {/* Fechas manuales */}
              <div>
                <label style={lbl}>Desde</label>
                <input type='date' value={fechaIni} onChange={e=>{setFechaIni(e.target.value);setQuincena('');}}
                  style={{...inp,width:130}}/>
              </div>
              <div>
                <label style={lbl}>Hasta</label>
                <input type='date' value={fechaFin} onChange={e=>{setFechaFin(e.target.value);setQuincena('');}}
                  style={{...inp,width:130}}/>
              </div>
              <button onClick={iniciar} disabled={!fechaIni||!fechaFin||cargando}
                style={{padding:'9px 20px',borderRadius:8,border:'none',background:fechaIni&&fechaFin?`linear-gradient(135deg,${C.acc},${C.acc2})`:C.border,color:fechaIni&&fechaFin?'#fff':C.sub,fontWeight:700,fontSize:12,cursor:fechaIni&&fechaFin?'pointer':'not-allowed'}}>
                {cargando?'Cargando...':'Cargar empleados'}
              </button>
            </div>
            {fechaIni&&fechaFin&&(
              <div style={{marginTop:8,fontSize:11,color:C.sub}}>
                Período: <strong style={{color:C.acc}}>{fmtF(fechaIni)} — {fmtF(fechaFin)}</strong>
                {quincena&&<span style={{marginLeft:8,color:C.gold,fontWeight:700}}>{quincena} Quincena</span>}
                {tipoPer==='quincenal'&&<span style={{marginLeft:6,fontSize:10,color:C.sub}}>(sueldo mensual ÷ 2)</span>}
              </div>
            )}
          </div>

          {/* Barra acciones */}
          {filas.length>0&&(
            <div style={{padding:'8px 14px',borderBottom:`1px solid ${C.border}`,flexShrink:0,display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',justifyContent:'space-between'}}>
              <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
                <input value={buscarNueva} onChange={e=>setBuscarNueva(e.target.value)}
                  placeholder='Buscar empleado...' style={{...inp,width:170}}/>
                <button onClick={()=>setFilas(p=>p.map(f=>({...f,incluido:true})))}
                  style={{padding:'6px 10px',borderRadius:6,border:`1px solid ${C.border}`,background:'transparent',color:C.sub,cursor:'pointer',fontSize:10,fontWeight:700}}>
                  Incluir todos
                </button>
                <button onClick={()=>setFilas(p=>p.map(f=>({...f,incluido:false})))}
                  style={{padding:'6px 10px',borderRadius:6,border:`1px solid ${C.border}`,background:'transparent',color:C.sub,cursor:'pointer',fontSize:10,fontWeight:700}}>
                  Excluir todos
                </button>
                <span style={{fontSize:11,color:C.sub}}>{inc.length}/{filas.length} empleados</span>
              </div>
              <div style={{display:'flex',gap:8,alignItems:'center'}}>
                {[{l:'Total Bruto',v:totB,c:C.texto},{l:'Deducciones',v:totD,c:C.rojo},{l:'Neto a Pagar',v:totN,c:C.verde},{l:'Costo Patronal',v:totP,c:C.gold}].map(s=>(
                  <div key={s.l} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:7,padding:'5px 10px',textAlign:'center' as const}}>
                    <div style={{fontSize:8,color:C.sub}}>{s.l}</div>
                    <div style={{fontSize:13,fontWeight:800,color:s.c}}>{fmt(s.v)}</div>
                  </div>
                ))}
                <button onClick={guardar} disabled={guardando||!inc.length}
                  style={{padding:'9px 18px',borderRadius:8,border:'none',background:inc.length?`linear-gradient(135deg,${C.acc},${C.acc2})`:C.border,color:inc.length?'#fff':C.sub,fontWeight:700,fontSize:12,cursor:inc.length?'pointer':'not-allowed'}}>
                  {guardando?'Procesando...':'Procesar y enviar boletas'}
                </button>
              </div>
            </div>
          )}

          {/* Tabla editable */}
          <div style={{flex:1,overflowX:'auto',overflowY:'auto'}}>
            {filas.length===0
              ?<div style={{textAlign:'center',padding:'60px',color:C.sub}}>
                <div style={{fontSize:40,opacity:0.15,marginBottom:12}}>💼</div>
                <div style={{fontSize:14,marginBottom:4}}>Configura el período y presiona Cargar empleados</div>
                <div style={{fontSize:12,color:C.sub,opacity:0.7}}>Se cargarán todos los empleados activos de la sucursal</div>
              </div>
              :<table style={{borderCollapse:'collapse',fontSize:11,minWidth:1300}}>
                <thead>
                  <tr style={{background:C.card,borderBottom:`2px solid ${C.border}`,position:'sticky' as const,top:0,zIndex:1}}>
                    {[
                      {l:'✓',      c:C.sub},   {l:'Empleado',   c:C.sub},
                      {l:'Tipo',   c:C.sub},   {l:'Sueldo',     c:C.sub},
                      {l:'H.Extra (cant × val)', c:C.sub},
                      {l:'H.Noct (cant × val)',  c:C.sub},
                      {l:'Asuetos (cant × val)', c:C.sub},
                      {l:'Comisión',c:C.gold}, {l:'Viáticos',   c:C.acc2},
                      {l:'Desc.Faltas',c:C.rojo},{l:'Total ing.', c:C.acc},
                      {l:'ISSS',    c:C.rojo},  {l:'AFP',        c:C.rojo},
                      {l:'Renta',   c:C.rojo},  {l:'Tot.Ded.',   c:C.rojo},
                      {l:'Neto',    c:C.verde},  {l:'Patronal',  c:C.gold},
                    ].map(h=>(
                      <th key={h.l} style={{padding:'8px 9px',color:h.c,fontWeight:700,fontSize:10,borderRight:`1px solid ${C.border}`,whiteSpace:'nowrap' as const,textAlign:'left' as const}}>{h.l}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filasFilt.map((f,i)=>(
                    <tr key={f.id} style={{borderBottom:`1px solid ${C.border}`,background:!f.incluido?`${C.rojo}08`:i%2===0?'transparent':`${C.card}44`,opacity:f.incluido?1:0.5}}>
                      <td style={{padding:'6px 9px',textAlign:'center' as const,borderRight:`1px solid ${C.border}`}}>
                        <input type='checkbox' checked={f.incluido} onChange={e=>updFila(f.id,'incluido',e.target.checked)} style={{cursor:'pointer'}}/>
                      </td>
                      <td style={{padding:'6px 9px',borderRight:`1px solid ${C.border}`,minWidth:120}}>
                        <div style={{fontWeight:700,color:C.texto,fontSize:11}}>{f.nombre}</div>
                        <div style={{fontSize:9,color:C.sub}}>{f.cargo}</div>
                        {f._comision_auto>0&&<div style={{fontSize:9,color:C.gold}}>Com: {fmt(f._comision_auto)}</div>}
                      </td>
                      <td style={{padding:'6px 9px',borderRight:`1px solid ${C.border}`}}>
                        <select value={f.tipo_planilla_sel} onChange={e=>updFila(f.id,'tipo_planilla_sel',e.target.value)}
                          style={{...inp,width:110,fontSize:10,padding:'4px 5px'}}>
                          <option value='planilla_fija'>Planilla fija</option>
                          <option value='servicios_profesionales'>Serv. Prof.</option>
                          <option value='sin_descuento'>Sin descuento</option>
                        </select>
                      </td>
                      <td style={{padding:'6px 9px',borderRight:`1px solid ${C.border}`}}>
                        <input type='number' value={f.sueldo_base} onChange={e=>updFila(f.id,'sueldo_base',Number(e.target.value))} style={{...inp,width:80,padding:'4px 6px'}}/>
                      </td>
                      {/* H.Extra */}
                      <td style={{padding:'6px 9px',borderRight:`1px solid ${C.border}`}}>
                        <div style={{display:'flex',gap:2,alignItems:'center'}}>
                          <input type='number' value={f.horas_extra} onChange={e=>updFila(f.id,'horas_extra',Number(e.target.value))} placeholder='0' step='0.5' style={{...inp,width:36,padding:'4px'}}/>
                          <span style={{color:C.sub,fontSize:10}}>×</span>
                          <input type='number' value={f.valor_hora_extra} onChange={e=>updFila(f.id,'valor_hora_extra',Number(e.target.value))} placeholder='0.00' step='0.01' style={{...inp,width:50,padding:'4px'}}/>
                        </div>
                      </td>
                      {/* H.Nocturnas */}
                      <td style={{padding:'6px 9px',borderRight:`1px solid ${C.border}`}}>
                        <div style={{display:'flex',gap:2,alignItems:'center'}}>
                          <input type='number' value={f.horas_nocturnas} onChange={e=>updFila(f.id,'horas_nocturnas',Number(e.target.value))} placeholder='0' step='0.5' style={{...inp,width:36,padding:'4px'}}/>
                          <span style={{color:C.sub,fontSize:10}}>×</span>
                          <input type='number' value={f.valor_hora_nocturna} onChange={e=>updFila(f.id,'valor_hora_nocturna',Number(e.target.value))} placeholder='0.00' step='0.01' style={{...inp,width:50,padding:'4px'}}/>
                        </div>
                      </td>
                      {/* Asuetos */}
                      <td style={{padding:'6px 9px',borderRight:`1px solid ${C.border}`}}>
                        <div style={{display:'flex',gap:2,alignItems:'center'}}>
                          <input type='number' value={f.asuetos} onChange={e=>updFila(f.id,'asuetos',Number(e.target.value))} placeholder='0' step='0.5' style={{...inp,width:36,padding:'4px'}}/>
                          <span style={{color:C.sub,fontSize:10}}>×</span>
                          <input type='number' value={f.valor_asueto} onChange={e=>updFila(f.id,'valor_asueto',Number(e.target.value))} placeholder='0.00' step='0.01' style={{...inp,width:50,padding:'4px'}}/>
                        </div>
                      </td>
                      <td style={{padding:'6px 9px',borderRight:`1px solid ${C.border}`}}>
                        <input type='number' value={f.comision} onChange={e=>updFila(f.id,'comision',Number(e.target.value))} style={{...inp,width:72,padding:'4px 6px'}}/>
                      </td>
                      <td style={{padding:'6px 9px',borderRight:`1px solid ${C.border}`}} title='Viáticos: se suman al total pero no afectan deducciones'>
                        <input type='number' value={f.otros_ingresos} onChange={e=>updFila(f.id,'otros_ingresos',Number(e.target.value))} placeholder='0.00' step='0.01' min='0' style={{...inp,width:65,padding:'4px 6px'}}/>
                      </td>
                      <td style={{padding:'6px 9px',borderRight:`1px solid ${C.border}`}} title='Descuento por faltas/daños: se resta del neto'>
                        <input type='number' value={f.otros_descuentos} onChange={e=>updFila(f.id,'otros_descuentos',Number(e.target.value))} placeholder='0.00' step='0.01' min='0' style={{...inp,width:65,padding:'4px 6px'}}/>
                      </td>
                      <td style={{padding:'6px 9px',color:C.acc,fontWeight:700,borderRight:`1px solid ${C.border}`,whiteSpace:'nowrap' as const}}>{fmt(f.total_ingresos)}</td>
                      <td style={{padding:'6px 9px',color:C.rojo,borderRight:`1px solid ${C.border}`,whiteSpace:'nowrap' as const}}>{fmt(f.isss_empleado)}</td>
                      <td style={{padding:'6px 9px',color:C.rojo,borderRight:`1px solid ${C.border}`,whiteSpace:'nowrap' as const}}>{fmt(f.afp_empleado)}</td>
                      <td style={{padding:'6px 9px',color:C.rojo,borderRight:`1px solid ${C.border}`,whiteSpace:'nowrap' as const}}>{fmt(f.renta)}</td>
                      <td style={{padding:'6px 9px',color:C.rojo,fontWeight:700,borderRight:`1px solid ${C.border}`,whiteSpace:'nowrap' as const}}>{fmt(f.total_deducciones)}</td>
                      <td style={{padding:'6px 9px',color:C.verde,fontWeight:800,borderRight:`1px solid ${C.border}`,whiteSpace:'nowrap' as const}}>{fmt(f.neto_pagar)}</td>
                      <td style={{padding:'6px 9px',color:C.gold,whiteSpace:'nowrap' as const}}>{fmt(f.total_patronal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
          </div>
        </div>
      )}

      {/* ══ HISTORIAL ══════════════════════════════════════ */}
      {tab==='historial'&&(
        <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>

          {/* Filtros */}
          <div style={{padding:'12px 16px',borderBottom:`1px solid ${C.border}`,background:C.panel,flexShrink:0,display:'flex',gap:10,flexWrap:'wrap',alignItems:'end'}}>
            <div>
              <label style={lbl}>Desde</label>
              <input type='date' value={filtIni} onChange={e=>setFiltIni(e.target.value)} style={{...inp,width:130}}/>
            </div>
            <div>
              <label style={lbl}>Hasta</label>
              <input type='date' value={filtFin} onChange={e=>setFiltFin(e.target.value)} style={{...inp,width:130}}/>
            </div>
            <div>
              <label style={lbl}>Buscar empleado en planillas</label>
              <input value={filtEmp} onChange={e=>setFiltEmp(e.target.value)} placeholder='Nombre del empleado...' style={{...inp,width:200}}/>
            </div>
            {(filtIni||filtFin||filtEmp)&&(
              <button onClick={()=>{setFiltIni('');setFiltFin('');setFiltEmp('');}}
                style={{padding:'8px 12px',borderRadius:7,border:`1px solid ${C.border}`,background:'transparent',color:C.sub,cursor:'pointer',fontSize:11,fontWeight:700}}>
                Limpiar filtros
              </button>
            )}
            <div style={{marginLeft:'auto',fontSize:11,color:C.sub}}>{planFilt.length} planilla{planFilt.length!==1?'s':''} encontrada{planFilt.length!==1?'s':''}</div>
          </div>

          {/* Lista */}
          <div style={{flex:1,overflowY:'auto'}}>
            {planFilt.length===0
              ?<div style={{textAlign:'center',padding:'50px',color:C.sub}}>
                <div style={{fontSize:40,opacity:0.15,marginBottom:8}}>📋</div>
                <div>No hay planillas{filtIni||filtFin?' en ese período':''}</div>
              </div>
              :<table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                <thead>
                  <tr style={{background:C.card,borderBottom:`2px solid ${C.border}`,position:'sticky' as const,top:0,zIndex:1}}>
                    {['Período','Tipo','Empleados','Total bruto','Deducciones','Neto a pagar','Costo patronal','Estado','Acciones'].map(h=>(
                      <th key={h} style={{padding:'9px 11px',textAlign:'left' as const,color:C.sub,fontWeight:700,fontSize:11,whiteSpace:'nowrap' as const}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {planFilt.map((p,i)=>(
                    <tr key={p.id} style={{borderBottom:`1px solid ${C.border}`,background:i%2===0?'transparent':`${C.card}44`}}>
                      <td style={{padding:'9px 11px',color:C.texto,fontWeight:600,whiteSpace:'nowrap' as const}}>
                        {fmtF(p.periodo_inicio)} — {fmtF(p.periodo_fin)}
                        {p.quincena&&<div style={{fontSize:9,color:C.gold,fontWeight:700}}>{p.quincena} Quincena</div>}
                      </td>
                      <td style={{padding:'9px 11px',color:C.sub,textTransform:'capitalize' as const}}>{p.tipo_periodo}</td>
                      <td style={{padding:'9px 11px',color:C.acc,fontWeight:700,textAlign:'center' as const}}>{p.total_empleados}</td>
                      <td style={{padding:'9px 11px',color:C.texto,fontWeight:700}}>{fmt(p.total_bruto)}</td>
                      <td style={{padding:'9px 11px',color:C.rojo}}>{fmt(p.total_deducciones)}</td>
                      <td style={{padding:'9px 11px',color:C.verde,fontWeight:800}}>{fmt(p.total_neto)}</td>
                      <td style={{padding:'9px 11px',color:C.gold}}>{fmt(p.total_patronal)}</td>
                      <td style={{padding:'9px 11px'}}>
                        <span style={{fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:5,background:`${colEstado(p.estado)}18`,color:colEstado(p.estado),textTransform:'capitalize' as const}}>{p.estado}</span>
                      </td>
                      <td style={{padding:'9px 11px'}}>
                        <div style={{display:'flex',gap:5}}>
                          <button onClick={()=>verDetalle(p.id)}
                            style={{background:`${C.acc2}18`,border:`1px solid ${C.acc2}33`,borderRadius:6,padding:'5px 9px',color:C.acc2,cursor:'pointer',fontSize:11,fontWeight:700}}>
                            Ver
                          </button>
                          <button onClick={()=>eliminarPlanilla(p.id)}
                            style={{background:`${C.rojo}18`,border:`1px solid ${C.rojo}33`,borderRadius:6,padding:'5px 9px',color:C.rojo,cursor:'pointer',fontSize:11,fontWeight:700}}>
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
          </div>
        </div>
      )}


      {/* ══ CONSTANCIAS LABORALES ══════════════════════════ */}
      {tab==='constancias'&&(
        <div style={{flex:1,display:'flex',overflow:'hidden'}}>
          {/* Lista empleados */}
          <div style={{width:240,borderRight:`1px solid ${C.border}`,overflowY:'auto',padding:'10px 8px',flexShrink:0}}>
            <div style={{fontSize:10,color:C.sub,fontWeight:700,padding:'4px 8px',marginBottom:6,textTransform:'uppercase' as const}}>Seleccionar empleado</div>
            {empleados.map(e=>(
              <button key={e.id} onClick={()=>cargarConstancia(e.id)}
                style={{display:'flex',alignItems:'center',gap:8,width:'100%',padding:'9px 10px',borderRadius:8,border:'none',background:constancia?.id===e.id?`${C.acc}18`:'transparent',color:constancia?.id===e.id?C.acc:C.sub,cursor:'pointer',fontSize:12,fontWeight:constancia?.id===e.id?700:400,textAlign:'left' as const,marginBottom:2}}>
                <div style={{width:30,height:30,borderRadius:'50%',background:`${C.acc2}22`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:800,color:C.acc2,flexShrink:0}}>
                  {e.nombre.charAt(0).toUpperCase()}
                </div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontWeight:600,fontSize:11,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' as const}}>{e.nombre}</div>
                  <div style={{fontSize:9,color:C.sub}}>{e.cargo||'Empleado'}</div>
                </div>
              </button>
            ))}
          </div>

          {/* Constancia */}
          <div style={{flex:1,overflowY:'auto',padding:'20px'}}>
            {cargandoCons&&<div style={{textAlign:'center',padding:'50px',color:C.sub}}>Cargando...</div>}
            {!constancia&&!cargandoCons&&(
              <div style={{textAlign:'center',padding:'60px',color:C.sub}}>
                <div style={{fontSize:40,opacity:0.15,marginBottom:10}}>📄</div>
                <div>Selecciona un empleado para generar su constancia laboral</div>
              </div>
            )}
            {constancia&&!cargandoCons&&(
              <div style={{maxWidth:600,margin:'0 auto'}}>
                {/* Botón imprimir */}
                <div style={{display:'flex',justifyContent:'flex-end',marginBottom:14,gap:8}}>
                  <button onClick={()=>window.print()}
                    style={{padding:'9px 18px',borderRadius:8,border:'none',background:`linear-gradient(135deg,${C.acc},${C.acc2})`,color:'#fff',fontWeight:700,fontSize:12,cursor:'pointer'}}>
                    Imprimir constancia
                  </button>
                </div>
                {/* Documento */}
                <div style={{background:'#fff',borderRadius:12,padding:'40px',color:'#111',boxShadow:'0 4px 20px rgba(0,0,0,0.15)'}}>
                  {/* Header empresa */}
                  <div style={{textAlign:'center' as const,borderBottom:'2px solid #1a1a2e',paddingBottom:16,marginBottom:20}}>
                    <div style={{fontSize:20,fontWeight:800,color:'#1a1a2e'}}>{constancia.salon_nombre||'Glamora Suites'}</div>
                    {constancia.salon_direccion&&<div style={{fontSize:12,color:'#666',marginTop:4}}>{constancia.salon_direccion}</div>}
                    {constancia.salon_telefono&&<div style={{fontSize:12,color:'#666'}}>Tel: {constancia.salon_telefono}</div>}
                    {constancia.salon_nit&&<div style={{fontSize:12,color:'#666'}}>NIT: {constancia.salon_nit}</div>}
                  </div>
                  {/* Título */}
                  <div style={{textAlign:'center' as const,marginBottom:24}}>
                    <div style={{fontSize:16,fontWeight:800,color:'#1a1a2e',letterSpacing:1,textTransform:'uppercase' as const}}>CONSTANCIA LABORAL</div>
                  </div>
                  {/* Cuerpo */}
                  <div style={{fontSize:13,color:'#333',lineHeight:1.8,marginBottom:20}}>
                    <p style={{margin:'0 0 12px'}}>
                      La empresa <strong>{constancia.salon_nombre||'Glamora Suites'}</strong> hace constar que el/la señor/a{' '}
                      <strong>{constancia.nombre}</strong>, con DUI <strong>{constancia.dui||'_______________'}</strong>,
                      labora en esta empresa desempeñando el cargo de <strong>{constancia.cargo||'Empleado'}</strong>.
                    </p>
                    <p style={{margin:'0 0 12px'}}>
                      Devengando un salario mensual de <strong style={{color:'#10b981'}}>${Number(constancia.sueldo_base||0).toFixed(2)}</strong>,
                      {constancia.tipo_descuento==='planilla'&&<span> sujeto a descuentos de ISSS y AFP según ley.</span>}
                      {constancia.tipo_descuento==='renta'&&<span> sujeto a retención de renta del {constancia.porcentaje_renta||10}%.</span>}
                      {constancia.tipo_descuento==='ninguno'&&<span> sin deducciones de ley.</span>}
                    </p>
                    {constancia.fecha_ingreso&&(
                      <p style={{margin:'0 0 12px'}}>
                        Con una antigüedad de <strong>{Math.floor(Number(constancia.anios||0))} año(s)</strong> y{' '}
                        <strong>{Math.floor(Number(constancia.meses||0))} mes(es)</strong> al servicio de la empresa,
                        a partir del <strong>{new Date(constancia.fecha_ingreso+'T00:00:00').toLocaleDateString('es-SV',{day:'2-digit',month:'long',year:'numeric'})}</strong>.
                      </p>
                    )}
                    <p style={{margin:'0'}}>
                      La presente constancia se extiende a petición del interesado, en la ciudad de{' '}
                      {constancia.municipio||'San Salvador'}, a los{' '}
                      {new Date().toLocaleDateString('es-SV',{day:'numeric',month:'long',year:'numeric'})}.
                    </p>
                  </div>
                  {/* Firma */}
                  <div style={{marginTop:50,display:'flex',justifyContent:'center'}}>
                    <div style={{textAlign:'center' as const}}>
                      <div style={{borderTop:'1px solid #333',paddingTop:8,minWidth:200}}>
                        <div style={{fontWeight:700,fontSize:13}}>{constancia.nombre_propietario||'Propietario/a'}</div>
                        <div style={{fontSize:11,color:'#666'}}>{constancia.salon_nombre}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══ MODAL DETALLE PLANILLA ══════════════════════════ */}
      {detalle&&(
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.75)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:999}} onClick={()=>setDetalle(null)}>
          <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:14,width:'92%',maxWidth:980,maxHeight:'90vh',display:'flex',flexDirection:'column'}} onClick={e=>e.stopPropagation()}>
            <div style={{padding:'16px 20px',borderBottom:`1px solid ${C.border}`,display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:8}}>
              <div>
                <div style={{fontWeight:800,fontSize:15,color:C.texto}}>
                  {fmtF(detalle.periodo_inicio)} — {fmtF(detalle.periodo_fin)}
                  {detalle.quincena&&<span style={{marginLeft:8,fontSize:12,color:C.gold}}>{detalle.quincena} Quincena</span>}
                </div>
                <div style={{fontSize:11,color:C.sub,marginTop:2}}>
                  {detalle.tipo_periodo} · {detalle.empleados?.length} empleados ·
                  <span style={{color:colEstado(detalle.estado),fontWeight:700,marginLeft:4}}>{detalle.estado}</span>
                </div>
              </div>
              <div style={{display:'flex',gap:8,alignItems:'center'}}>
                <button onClick={()=>enviarTodas(detalle.id)} disabled={enviando==='todas'}
                  style={{padding:'8px 14px',borderRadius:7,border:`1px solid ${C.morado}`,background:`${C.morado}18`,color:C.morado,cursor:'pointer',fontWeight:700,fontSize:11}}>
                  {enviando==='todas'?'Enviando...':'Enviar todas las boletas'}
                </button>
                <button onClick={()=>setDetalle(null)} style={{background:'none',border:'none',color:C.sub,cursor:'pointer',fontSize:20,lineHeight:1}}>×</button>
              </div>
            </div>
            <div style={{flex:1,overflowY:'auto'}}>
              <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                <thead>
                  <tr style={{background:C.card,borderBottom:`2px solid ${C.border}`}}>
                    {['Empleado','Tipo','Total ing.','ISSS','AFP','Renta','Tot.Ded.','Neto','Patronal','Boleta'].map(h=>(
                      <th key={h} style={{padding:'9px 11px',textAlign:'left' as const,color:C.sub,fontWeight:700,fontSize:11,whiteSpace:'nowrap' as const}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {detalle.empleados?.map((e,i)=>(
                    <tr key={e.id} style={{borderBottom:`1px solid ${C.border}`,background:i%2===0?'transparent':`${C.card}44`}}>
                      <td style={{padding:'9px 11px',fontWeight:700,color:C.texto}}>
                        {e.empleado_nombre}
                        {!e.correo&&<div style={{fontSize:9,color:C.rojo}}>Sin correo</div>}
                        {e.boleta_enviada&&<div style={{fontSize:9,color:C.verde}}>Boleta enviada</div>}
                      </td>
                      <td style={{padding:'9px 11px',color:C.sub,fontSize:10,textTransform:'capitalize' as const}}>
                        {String(e.tipo_planilla||e.tipo_planilla_sel||'').replace(/_/g,' ')}
                      </td>
                      <td style={{padding:'9px 11px',color:C.acc,fontWeight:700}}>{fmt(e.total_ingresos)}</td>
                      <td style={{padding:'9px 11px',color:C.rojo}}>{fmt(e.isss_empleado)}</td>
                      <td style={{padding:'9px 11px',color:C.rojo}}>{fmt(e.afp_empleado)}</td>
                      <td style={{padding:'9px 11px',color:C.rojo}}>{fmt(e.renta)}</td>
                      <td style={{padding:'9px 11px',color:C.rojo,fontWeight:700}}>{fmt(e.total_deducciones)}</td>
                      <td style={{padding:'9px 11px',color:C.verde,fontWeight:800}}>{fmt(e.neto_pagar)}</td>
                      <td style={{padding:'9px 11px',color:C.gold}}>{fmt(e.total_patronal)}</td>
                      <td style={{padding:'9px 11px'}}>
                        <div style={{display:'flex',gap:4}}>
                          <button onClick={()=>setBoletaEmp(e)}
                            style={{background:`${C.morado}18`,border:`1px solid ${C.morado}33`,borderRadius:6,padding:'4px 8px',color:C.morado,cursor:'pointer',fontSize:10,fontWeight:700}}>
                            Ver
                          </button>
                          <button onClick={()=>e.correo&&enviarBoleta(detalle.id,e.id)} disabled={enviando===e.id||!e.correo}
                            title={!e.correo?'Sin correo':'Enviar boleta'}
                            style={{background:`${C.acc2}18`,border:`1px solid ${C.acc2}33`,borderRadius:6,padding:'4px 8px',color:e.correo?C.acc2:C.sub,cursor:e.correo?'pointer':'not-allowed',fontSize:10,fontWeight:700,opacity:e.correo?1:0.5}}>
                            {enviando===e.id?'...':'Enviar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Totales */}
            <div style={{padding:'12px 20px',borderTop:`1px solid ${C.border}`,display:'flex',gap:10,flexWrap:'wrap'}}>
              {[{l:'Bruto',v:detalle.total_bruto,c:C.texto},{l:'Deducciones',v:detalle.total_deducciones,c:C.rojo},{l:'Neto total',v:detalle.total_neto,c:C.verde},{l:'Costo patronal',v:detalle.total_patronal,c:C.gold}].map(s=>(
                <div key={s.l} style={{background:C.card,borderRadius:7,padding:'7px 14px'}}>
                  <div style={{fontSize:9,color:C.sub}}>{s.l.toUpperCase()}</div>
                  <div style={{fontSize:14,fontWeight:800,color:s.c}}>{fmt(s.v)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {boletaEmp&&detalle&&(
        <ModalBoleta emp={boletaEmp} planilla={detalle} onCerrar={()=>setBoletaEmp(null)}/>
      )}
    </div>
  );
}