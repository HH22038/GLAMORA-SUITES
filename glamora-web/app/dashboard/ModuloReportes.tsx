'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ComposedChart
} from 'recharts';
import {
  DollarSign, TrendingUp, TrendingDown, Users, Scissors,
  Package, Calendar, CreditCard, ShoppingBag, AlertTriangle,
  CheckCircle, XCircle, Clock, RefreshCw, ArrowUpRight,
  ArrowDownRight, BarChart2, FileText, Star, Zap
} from 'lucide-react';

// ── Config ────────────────────────────────────────────────
const API  = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
const tok  = () => typeof window==='undefined' ? '' : localStorage.getItem('token')||'';
const hdr  = () => ({ Authorization:`Bearer ${tok()}` });
const fmt  = (n:unknown) => '$'+Number(n||0).toLocaleString('es-SV',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmtN = (n:unknown) => Number(n||0).toLocaleString('es-SV');
const fmtP = (n:unknown) => `${Number(n||0).toFixed(1)}%`;
const fmtD = (s:string)  => { try { return new Date(s+'T00:00:00').toLocaleDateString('es-SV',{day:'2-digit',month:'short'}); } catch { return s?.substring(5)||s; } };
const getHoy  = () => new Date().toISOString().split('T')[0];
const getIniMes = () => getHoy().substring(0,8)+'01';

// ── Paleta ────────────────────────────────────────────────
const C = {
  teal:'#00d4a8', blue:'#4f8ef7', purple:'#c084fc', pink:'#f472b6',
  gold:'#f5b942', green:'#22c87a', red:'#f05252', cyan:'#22d3ee',
  orange:'#fb923c',
  bg:'#05080f', panel:'rgba(255,255,255,0.035)', border:'rgba(255,255,255,0.07)',
  text:'#f0f4ff', sub:'#5a7090',
};
const PAL = [C.teal,C.purple,C.pink,C.gold,C.blue,C.green,C.cyan,C.orange];

// ── Framer variants ───────────────────────────────────────
const V = {
  list:  { hidden:{}, show:{ transition:{ staggerChildren:0.06 } } },
  item:  { hidden:{opacity:0,y:14}, show:{opacity:1,y:0,transition:{duration:0.32,ease:'easeOut'}} },
  fade:  { hidden:{opacity:0}, show:{opacity:1,transition:{duration:0.25}} },
  alert: { animate:{ scale:[1,1.04,1], transition:{ duration:2, repeat:Infinity, ease:'easeInOut' } } },
};

// ── Interfaces ────────────────────────────────────────────
interface VentasData {
  kpis: { num_ventas:number; total_ventas:number; ticket_promedio:number;
          total_cf:number; total_ccf:number; num_cf:number; num_ccf:number;
          total_ant:number; num_ant:number; crecimiento:number|null;
          ingresos_con_cliente:number; ingresos_sin_cliente:number;
          ventas_con_cliente:number; ventas_sin_cliente:number; };
  porDia: { dia:string; num_ventas:number; total:number; cf:number; ccf:number; }[];
  metodos: { metodo:string; cantidad:number; total:number; }[];
  facturas: { tipo_factura:string; cantidad:number; total:number; }[];
  horaPico: { hora:number; ventas:number; total:number; }[];
}
interface ServProdData {
  topSrv: { nombre:string; cantidad:number; total:number; categoria:string; icono:string; }[];
  topPrd: { nombre:string; cantidad:number; total:number; ganancia_neta:number; costo_total:number; }[];
  categorias: { categoria:string; icono:string; cantidad:number; total:number; }[];
  margenPrd: { valor_venta:number; valor_compra:number; ganancia_potencial:number; num_productos:number; bajo_stock:number; };
}
interface EmpData {
  lista: { id:number; nombre:string; cargo:string; sueldo_base:number;
           num_servicios:number; num_productos:number;
           total_servicios:number; total_productos:number; total_generado:number;
           comision_servicios:number; comision_productos:number; citas_atendidas:number; }[];
  planilla: { total_empleados:number; nomina_bruta:number; isss_patronal:number; afp_patronal:number; costo_total_patronal:number; };
}
interface ClienteData {
  segmentos: { total:number; inactivos:number; nuevos:number; recurrentes:number; frecuentes:number; };
  topClientes: { nombre:string; visitas:number; gasto_total:number; puntos_actuales:number; }[];
  puntos: { total_puntos:number; clientes_con_puntos:number; };
  nuevosPorMes: { mes:string; nuevos:number; }[];
}
interface CitasData {
  resumen: { total:number; completadas:number; canceladas:number; pendientes:number; con_cliente:number; sin_cliente:number; };
  porDia:  { dia:string; total:number; completadas:number; canceladas:number; }[];
  porEmpleado: { empleado:string; total:number; completadas:number; canceladas:number; }[];
  porServicio: { servicio:string; total:number; }[];
  tasaConversion: { citas_completadas:number; citas_con_venta:number; };
}
interface FinData {
  ingresos_brutos:number; iva_estimado:number; ingresos_netos:number;
  gastos_operativos:number; nomina_bruta:number; cargas_sociales:number;
  costo_productos:number; total_costos:number; utilidad_neta:number;
  margen_pct:number; ganancia_productos:number;
}
interface InsumosData {
  insumos: { id:number; nombre:string; categoria:string; cantidad_actual:number; cantidad_inicial:number; unidad_medida:string; critico:boolean; bajo:boolean; pct_restante:number; }[];
  gastosPeriodo: { total_gastos:number; num_gastos:number; };
  gastosCat: { categoria:string; total:number; cantidad:number; }[];
}
interface CompData {
  periodo_a: { label:string; data:{dia:string;total:number}[]; total:number; ventas:number; ticket:number; };
  periodo_b: { label:string; data:{dia:string;total:number}[]; total:number; ventas:number; ticket:number; };
  diferencia:number; crecimiento:number|null;
}

// ── Tooltip custom ────────────────────────────────────────
interface TTProps { active?:boolean; payload?:{color?:string;fill?:string;value?:number;name?:string}[]; label?:string; }
const TT = ({active,payload,label}:TTProps) => {
  if(!active||!payload?.length) return null;
  return (
    <div style={{background:'rgba(5,8,15,0.97)',border:'1px solid rgba(0,212,168,0.25)',
      borderRadius:14,padding:'12px 16px',boxShadow:'0 8px 32px rgba(0,0,0,0.7)',minWidth:130}}>
      {label&&<p style={{fontSize:11,color:C.sub,fontWeight:700,marginBottom:8}}>{label}</p>}
      {payload.map((p,i)=>(
        <div key={i} style={{display:'flex',alignItems:'center',gap:8,marginBottom:i<payload.length-1?4:0}}>
          <div style={{width:8,height:8,borderRadius:'50%',background:p.color||p.fill||C.teal,flexShrink:0}}/>
          <span style={{fontSize:13,color:C.text,fontWeight:800}}>
            {Number(p.value||0)>100 ? fmt(p.value) : fmtN(p.value)}
          </span>
          {p.name&&<span style={{fontSize:10,color:C.sub}}>{p.name}</span>}
        </div>
      ))}
    </div>
  );
};

// ── KPI Card ──────────────────────────────────────────────
interface KpiProps {
  icon:React.ComponentType<{size?:number}>;
  label:string; value:string;
  sub?:string; color:string;
  trend?:number|null; alert?:boolean;
}
const KpiCard = ({icon:Icon,label,value,sub,color,trend,alert=false}:KpiProps) => (
  <motion.div variants={V.item}
    style={{background:C.panel,border:`1px solid ${alert?color+'66':C.border}`,
      borderRadius:18,padding:'18px',position:'relative',overflow:'hidden'}}
    whileHover={{y:-2,borderColor:`${color}55`,boxShadow:`0 8px 28px ${color}15`}}>
    {alert&&<motion.div {...V.alert} style={{position:'absolute',top:12,right:12,
      width:8,height:8,borderRadius:'50%',background:color,boxShadow:`0 0 8px ${color}`}}/>}
    <div style={{position:'absolute',top:-6,right:-6,opacity:0.04}}><Icon size={64}/></div>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:10}}>
      <div style={{width:34,height:34,borderRadius:10,background:`${color}18`,border:`1px solid ${color}33`,
        display:'flex',alignItems:'center',justifyContent:'center',color}}><Icon size={15}/></div>
      {trend!=null&&(
        <span style={{fontSize:10,fontWeight:800,padding:'2px 8px',borderRadius:20,
          background:trend>=0?`${C.green}15`:`${C.red}15`,color:trend>=0?C.green:C.red}}>
          {trend>=0?'▲':'▼'} {Math.abs(trend)}%
        </span>
      )}
    </div>
    <div style={{fontSize:21,fontWeight:900,color,letterSpacing:-0.5,marginBottom:2}}>{value}</div>
    <div style={{fontSize:9,color:C.sub,fontWeight:700,textTransform:'uppercase',letterSpacing:0.8}}>{label}</div>
    {sub&&<div style={{fontSize:10,color:C.sub,marginTop:3}}>{sub}</div>}
  </motion.div>
);

// ── Card ──────────────────────────────────────────────────
const Card = ({children,title,sub,style}:{children:React.ReactNode;title?:string;sub?:string;style?:React.CSSProperties}) => (
  <motion.div variants={V.item}
    style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:20,padding:'20px 22px',...style}}>
    {title&&<div style={{marginBottom:14}}>
      <div style={{fontWeight:800,color:C.text,fontSize:14}}>{title}</div>
      {sub&&<div style={{fontSize:11,color:C.sub,marginTop:2}}>{sub}</div>}
    </div>}
    {children}
  </motion.div>
);

// ── Date Range Picker ────────────────────────────────────
const DatePicker = ({fi,ff,onFi,onFf}:{fi:string;ff:string;onFi:(v:string)=>void;onFf:(v:string)=>void}) => (
  <div style={{display:'flex',alignItems:'center',gap:8,background:'rgba(255,255,255,0.04)',
    padding:'8px 12px',borderRadius:12,border:`1px solid ${C.border}`}}>
    <Calendar size={13} color={C.teal}/>
    <input type="date" value={fi} onChange={e=>onFi(e.target.value)}
      style={{background:'transparent',border:'none',color:C.text,fontSize:12,outline:'none',cursor:'pointer'}}/>
    <span style={{color:C.sub,fontSize:11}}>→</span>
    <input type="date" value={ff} onChange={e=>onFf(e.target.value)}
      style={{background:'transparent',border:'none',color:C.text,fontSize:12,outline:'none',cursor:'pointer'}}/>
  </div>
);

// ── Barra horizontal empleado ─────────────────────────────
const EmpRow = ({emp,max,rank,color}:{emp:EmpData['lista'][0];max:number;rank:number;color:string}) => {
  const medals=['🥇','🥈','🥉'];
  const ini = emp.nombre.split(' ').map((p:string)=>p[0]).join('').substring(0,2).toUpperCase();
  return (
    <motion.div variants={V.item}
      style={{display:'flex',alignItems:'center',gap:10,padding:'10px 0',borderBottom:`1px solid ${C.border}`}}>
      <div style={{fontSize:14,width:22,textAlign:'center',flexShrink:0}}>
        {rank<=3?medals[rank-1]:<span style={{fontSize:11,fontWeight:900,color:C.sub}}>{rank}</span>}
      </div>
      <div style={{width:30,height:30,borderRadius:'50%',background:`${color}18`,
        border:`1px solid ${color}33`,display:'flex',alignItems:'center',justifyContent:'center',
        fontSize:10,fontWeight:900,color,flexShrink:0}}>{ini}</div>
      <div style={{flex:1,minWidth:0}}>
        <div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}>
          <span style={{fontSize:12,fontWeight:700,color:C.text,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{emp.nombre}</span>
          <span style={{fontSize:13,fontWeight:900,color,flexShrink:0,marginLeft:6}}>{fmt(emp.total_generado)}</span>
        </div>
        <div style={{background:'rgba(255,255,255,0.05)',borderRadius:3,height:4,marginBottom:3}}>
          <motion.div initial={{width:0}} animate={{width:`${max>0?(emp.total_generado/max)*100:0}%`}}
            transition={{duration:0.7,delay:rank*0.04,ease:'easeOut'}}
            style={{background:`linear-gradient(90deg,${color},${color}88)`,borderRadius:3,height:4}}/>
        </div>
        <div style={{display:'flex',gap:10,fontSize:10,color:C.sub}}>
          <span>✂️ {fmtN(emp.num_servicios)}</span>
          <span>📦 {fmtN(emp.num_productos)}</span>
          <span>📅 {fmtN(emp.citas_atendidas)} citas</span>
          {emp.cargo&&<span style={{color:`${color}99`}}>{emp.cargo}</span>}
        </div>
      </div>
    </motion.div>
  );
};

// ══════════════════════════════════════════════════════════
// COMPONENTE PRINCIPAL
// ══════════════════════════════════════════════════════════
const TABS = [
  {k:'ventas',    l:'💰 Ventas'},
  {k:'servicios', l:'✂️ Servicios'},
  {k:'equipo',    l:'👥 Equipo'},
  {k:'clientes',  l:'👤 Clientes'},
  {k:'citas',     l:'📅 Citas'},
  {k:'financiero',l:'📊 P&L'},
  {k:'insumos',   l:'📦 Insumos'},
  {k:'comparar',  l:'🔁 Comparar'},
] as const;
type TabKey = typeof TABS[number]['k'];

export default function ModuloReportes() {
  const [tab,  setTab]  = useState<TabKey>('ventas');
  const [fi,   setFi]   = useState(getIniMes);
  const [ff,   setFf]   = useState(getHoy);
  // Estados de datos
  const [ventasD,  setVentasD]  = useState<VentasData|null>(null);
  const [spD,      setSpD]      = useState<ServProdData|null>(null);
  const [empD,     setEmpD]     = useState<EmpData|null>(null);
  const [cliD,     setCliD]     = useState<ClienteData|null>(null);
  const [citD,     setCitD]     = useState<CitasData|null>(null);
  const [finD,     setFinD]     = useState<FinData|null>(null);
  const [insD,     setInsD]     = useState<InsumosData|null>(null);
  const [compD,    setCompD]    = useState<CompData|null>(null);
  const [loading,  setLoading]  = useState(true);
  const [lastUpd,  setLastUpd]  = useState('');
  // Comparativa pickers
  const [cIA,setCIA] = useState(()=>{const d=new Date();d.setMonth(d.getMonth()-1,1);return d.toISOString().split('T')[0];});
  const [cFA,setCFA] = useState(()=>{const d=new Date();d.setDate(0);return d.toISOString().split('T')[0];});
  const [cIB,setCIB] = useState(getIniMes);
  const [cFB,setCFB] = useState(getHoy);
  const intRef = useRef<ReturnType<typeof setInterval>|null>(null);

  const cargar = useCallback(async(silent=false) => {
    if(!silent) setLoading(true);
    const p = `?fecha_ini=${fi}&fecha_fin=${ff}`;
    try {
      const urls = [
        `${API}/api/reportes/ventas${p}`,
        `${API}/api/reportes/serv-prod${p}`,
        `${API}/api/reportes/empleados${p}`,
        `${API}/api/reportes/clientes${p}`,
        `${API}/api/reportes/citas${p}`,
        `${API}/api/reportes/financiero${p}`,
        `${API}/api/reportes/insumos-gastos${p}`,
        `${API}/api/reportes/comparativa?ini_a=${cIA}&fin_a=${cFA}&ini_b=${cIB}&fin_b=${cFB}`,
      ];
      const res = await Promise.all(urls.map(u=>fetch(u,{headers:hdr()}).then(r=>r.json()).catch(()=>({ok:false}))));
      if(res[0].ok) setVentasD(res[0].data);
      if(res[1].ok) setSpD(res[1].data);
      if(res[2].ok) setEmpD(res[2].data);
      if(res[3].ok) setCliD(res[3].data);
      if(res[4].ok) setCitD(res[4].data);
      if(res[5].ok) setFinD(res[5].data);
      if(res[6].ok) setInsD(res[6].data);
      if(res[7].ok) setCompD(res[7].data);
      setLastUpd(new Date().toLocaleTimeString('es-SV',{hour:'2-digit',minute:'2-digit'}));
    } catch(e){ console.error(e); }
    if(!silent) setLoading(false);
  },[fi,ff,cIA,cFA,cIB,cFB]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{ cargar(); },[fi,ff]);
  useEffect(()=>{
    intRef.current = setInterval(()=>cargar(true),3*60*1000);
    return ()=>{ if(intRef.current) clearInterval(intRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[fi,ff]);

  const insAlert = (insD?.insumos||[]).filter(i=>i.critico).length;
  const margenAlert = finD ? finD.margen_pct < 20 : false;
  const maxEmp = Math.max(...(empD?.lista||[]).map(e=>e.total_generado),1);

  // Datos derivados sin errores
  const serieData = (ventasD?.porDia||[]).map(d=>({
    name:fmtD(String(d.dia)), Ingresos:Number(d.total), CF:Number(d.cf), CCF:Number(d.ccf), Ventas:Number(d.num_ventas)
  }));
  const compMerged = compD ? (() => {
    const maxLen = Math.max(compD.periodo_a.data.length, compD.periodo_b.data.length);
    return Array.from({length:maxLen},(_,i)=>({
      dia:`Día ${i+1}`,
      'Período A': Number(compD.periodo_a.data[i]?.total||0),
      'Período B': Number(compD.periodo_b.data[i]?.total||0),
    }));
  })() : [];

  return (
    <div style={{height:'calc(100vh - 70px)',overflowY:'auto',background:C.bg,color:C.text,
      fontFamily:"'Plus Jakarta Sans','Segoe UI',sans-serif"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800;900&display=swap');
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:rgba(0,212,168,0.25);border-radius:4px}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes livePulse{0%,100%{opacity:1}50%{opacity:0.3}}
        input[type=date]::-webkit-calendar-picker-indicator{filter:invert(0.5);cursor:pointer}
      `}</style>

      <div style={{padding:'16px 20px',maxWidth:1440,margin:'0 auto'}}>

        {/* ── HEADER ──────────────────────────────────── */}
        <div style={{marginBottom:18}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-end',
            flexWrap:'wrap',gap:12,marginBottom:14}}>
            <div>
              <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:5}}>
                <div style={{width:6,height:6,borderRadius:'50%',background:C.green,
                  animation:'livePulse 2s ease infinite',boxShadow:`0 0 8px ${C.green}`}}/>
                <span style={{fontSize:10,fontWeight:900,textTransform:'uppercase',
                  letterSpacing:'0.18em',color:C.green}}>EN VIVO · Refresh 3min</span>
                {lastUpd&&<span style={{fontSize:10,color:C.sub}}>· {lastUpd}</span>}
              </div>
              <h1 style={{fontSize:26,fontWeight:900,letterSpacing:-0.8,margin:0}}>
                Glamora <span style={{color:'rgba(255,255,255,0.1)'}}>Analytics</span>
              </h1>
            </div>
            <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
              <DatePicker fi={fi} ff={ff} onFi={setFi} onFf={setFf}/>
              {insAlert>0&&(
                <motion.div {...V.alert}
                  style={{display:'flex',alignItems:'center',gap:5,padding:'7px 12px',
                    borderRadius:10,background:`${C.red}12`,border:`1px solid ${C.red}44`,
                    color:C.red,fontSize:11,fontWeight:700}}>
                  <AlertTriangle size={12}/> {insAlert} crítico{insAlert>1?'s':''}
                </motion.div>
              )}
              <button onClick={()=>cargar()}
                style={{display:'flex',alignItems:'center',gap:5,padding:'8px 14px',
                  borderRadius:10,background:`${C.teal}15`,border:`1px solid ${C.teal}33`,
                  color:C.teal,fontSize:11,fontWeight:700,cursor:'pointer',fontFamily:'inherit'}}>
                <RefreshCw size={12}/> Actualizar
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div style={{display:'flex',gap:2,flexWrap:'wrap',background:'rgba(255,255,255,0.03)',
            padding:'4px',borderRadius:16,border:`1px solid ${C.border}`,width:'fit-content'}}>
            {TABS.map(t=>(
              <motion.button key={t.k} onClick={()=>setTab(t.k)} whileTap={{scale:0.95}}
                style={{padding:'6px 14px',borderRadius:12,fontSize:11,fontWeight:800,
                  border:'none',cursor:'pointer',fontFamily:'inherit',whiteSpace:'nowrap',
                  background:tab===t.k?C.teal:'transparent',
                  color:tab===t.k?'#000':C.sub,
                  boxShadow:tab===t.k?`0 0 14px ${C.teal}44`:'none'}}>
                {t.l}
                {t.k==='insumos'&&insAlert>0&&<span style={{marginLeft:4,color:tab===t.k?'#000':C.red}}>⚠</span>}
                {t.k==='financiero'&&margenAlert&&<span style={{marginLeft:4,color:tab===t.k?'#000':C.gold}}>!</span>}
              </motion.button>
            ))}
          </div>
        </div>

        {loading&&(
          <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',height:280,gap:12}}>
            <div style={{width:42,height:42,borderRadius:'50%',
              border:`3px solid rgba(255,255,255,0.07)`,borderTop:`3px solid ${C.teal}`,
              animation:'spin 0.8s linear infinite'}}/>
            <p style={{color:C.sub,fontSize:13}}>Cargando datos del sistema...</p>
          </div>
        )}

        <AnimatePresence mode="wait">
        {!loading&&(
          <motion.div key={`${tab}-${fi}-${ff}`} variants={V.list} initial="hidden" animate="show">

            {/* ══════════════════════════════════════════
                TAB: VENTAS
            ══════════════════════════════════════════ */}
            {tab==='ventas'&&ventasD&&(
              <div style={{display:'flex',flexDirection:'column',gap:14}}>
                {/* KPIs */}
                <motion.div variants={V.list}
                  style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(175px,1fr))',gap:10}}>
                  <KpiCard icon={DollarSign}  label="Total ventas"     value={fmt(ventasD.kpis.total_ventas)}    color={C.teal}   trend={ventasD.kpis.crecimiento} sub={`${fmtN(ventasD.kpis.num_ventas)} transacciones`}/>
                  <KpiCard icon={TrendingUp}  label="Ticket promedio"  value={fmt(ventasD.kpis.ticket_promedio)} color={C.purple} sub="Promedio por venta"/>
                  <KpiCard icon={CreditCard}  label="CF emitidos"      value={`${fmtN(ventasD.kpis.num_cf)} fact.`} color={C.green}  sub={fmt(ventasD.kpis.total_cf)}/>
                  <KpiCard icon={ShoppingBag} label="CCF emitidos"     value={`${fmtN(ventasD.kpis.num_ccf)} fact.`} color={C.blue}   sub={fmt(ventasD.kpis.total_ccf)}/>
                  <KpiCard icon={Users}       label="Con cliente regis." value={fmtN(ventasD.kpis.ventas_con_cliente)} color={C.pink} sub={fmt(ventasD.kpis.ingresos_con_cliente)}/>
                  <KpiCard icon={Zap}         label="Período anterior" value={fmt(ventasD.kpis.total_ant)}       color={C.sub}    sub={`${fmtN(ventasD.kpis.num_ant)} ventas`}/>
                </motion.div>

                {/* Área principal + donut métodos */}
                <div style={{display:'grid',gridTemplateColumns:'2fr 1fr',gap:14}}>
                  <Card title="📈 Ingresos diarios — CF vs CCF" sub="Serie temporal del período">
                    <div style={{height:260}}>
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={serieData}>
                          <defs>
                            {[{id:'gT',c:C.teal},{id:'gB',c:C.blue},{id:'gG',c:C.green}].map(g=>(
                              <linearGradient key={g.id} id={g.id} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%"  stopColor={g.c} stopOpacity={0.3}/>
                                <stop offset="95%" stopColor={g.c} stopOpacity={0}/>
                              </linearGradient>
                            ))}
                          </defs>
                          <CartesianGrid strokeDasharray="0" stroke="rgba(255,255,255,0.03)" vertical={false}/>
                          <XAxis dataKey="name" stroke={C.sub} fontSize={10} tickLine={false} axisLine={false} dy={5}/>
                          <YAxis stroke={C.sub} fontSize={10} tickLine={false} axisLine={false} tickFormatter={v=>`$${v}`} width={55}/>
                          <Tooltip content={<TT/>}/>
                          <Area type="monotone" dataKey="Ingresos" stroke={C.teal}  strokeWidth={3} fill="url(#gT)" animationDuration={1200}/>
                          <Area type="monotone" dataKey="CF"       stroke={C.green} strokeWidth={1.5} fill="none" strokeDasharray="4 2" animationDuration={1400}/>
                          <Area type="monotone" dataKey="CCF"      stroke={C.blue}  strokeWidth={1.5} fill="none" strokeDasharray="4 2" animationDuration={1600}/>
                          <Legend formatter={v=><span style={{fontSize:10,color:C.sub,fontWeight:700}}>{v}</span>}/>
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                  <Card title="💳 Métodos de pago">
                    <div style={{height:170}}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={ventasD.metodos.map(m=>({name:m.metodo,value:Number(m.total)}))}
                            innerRadius={50} outerRadius={74} paddingAngle={4} dataKey="value" stroke="none" animationDuration={1000}>
                            {ventasD.metodos.map((_,i)=><Cell key={i} fill={PAL[i%PAL.length]}/>)}
                          </Pie>
                          <Tooltip content={<TT/>}/>
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    {ventasD.metodos.map((m,i)=>(
                      <div key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',
                        padding:'5px 9px',borderRadius:8,background:'rgba(255,255,255,0.03)',
                        border:`1px solid ${C.border}`,marginTop:5}}>
                        <div style={{display:'flex',alignItems:'center',gap:6}}>
                          <div style={{width:7,height:7,borderRadius:'50%',background:PAL[i%PAL.length]}}/>
                          <span style={{fontSize:11,color:C.sub,textTransform:'capitalize',fontWeight:600}}>{m.metodo}</span>
                        </div>
                        <div style={{textAlign:'right'}}>
                          <div style={{fontSize:12,fontWeight:900,color:PAL[i%PAL.length]}}>{fmt(m.total)}</div>
                          <div style={{fontSize:9,color:C.sub}}>{fmtN(m.cantidad)} cobros</div>
                        </div>
                      </div>
                    ))}
                  </Card>
                </div>

                {/* Barras por día + CF/CCF donut */}
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
                  <Card title="📊 Transacciones por día">
                    <div style={{height:200}}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={serieData} barSize={14}>
                          <CartesianGrid strokeDasharray="0" stroke="rgba(255,255,255,0.03)" vertical={false}/>
                          <XAxis dataKey="name" stroke={C.sub} fontSize={10} tickLine={false} axisLine={false}/>
                          <YAxis stroke={C.sub} fontSize={10} tickLine={false} axisLine={false} width={28}/>
                          <Tooltip content={<TT/>}/>
                          <Bar dataKey="Ventas" radius={[5,5,0,0]} animationDuration={1000}>
                            {serieData.map((_,i)=><Cell key={i} fill={i%2===0?C.purple:C.pink}/>)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                  <Card title="🧾 CF vs CCF — Distribución">
                    <div style={{height:160}}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={[
                            {name:`CF (${fmtN(ventasD.kpis.num_cf)})`,  value:Number(ventasD.kpis.total_cf)},
                            {name:`CCF (${fmtN(ventasD.kpis.num_ccf)})`,value:Number(ventasD.kpis.total_ccf)},
                          ]} innerRadius={45} outerRadius={70} paddingAngle={6} dataKey="value" stroke="none" animationDuration={1000}>
                            <Cell fill={C.teal}/><Cell fill={C.blue}/>
                          </Pie>
                          <Tooltip content={<TT/>}/>
                          <Legend formatter={v=><span style={{fontSize:10,color:C.sub,fontWeight:700}}>{v}</span>}/>
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginTop:6}}>
                      {[
                        {l:'Consumidor Final',v:ventasD.kpis.total_cf, n:ventasD.kpis.num_cf, c:C.teal},
                        {l:'Crédito Fiscal',  v:ventasD.kpis.total_ccf,n:ventasD.kpis.num_ccf,c:C.blue},
                      ].map((r,i)=>(
                        <div key={i} style={{padding:'9px 12px',borderRadius:10,background:'rgba(255,255,255,0.03)',
                          border:`1px solid ${C.border}`,textAlign:'center'}}>
                          <div style={{fontSize:9,color:C.sub,fontWeight:700,marginBottom:3}}>{r.l}</div>
                          <div style={{fontSize:14,fontWeight:900,color:r.c}}>{fmt(r.v)}</div>
                          <div style={{fontSize:10,color:C.sub}}>{fmtN(r.n)} facturas</div>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>

                {/* Hora pico */}
                {ventasD.horaPico.length>0&&(
                  <Card title="⏰ Hora pico de ventas" sub="Qué hora del día genera más ingresos">
                    <div style={{height:180}}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={ventasD.horaPico.map(h=>({hora:`${h.hora}h`,ventas:Number(h.ventas),total:Number(h.total)}))} barSize={16}>
                          <CartesianGrid strokeDasharray="0" stroke="rgba(255,255,255,0.03)" vertical={false}/>
                          <XAxis dataKey="hora" stroke={C.sub} fontSize={10} tickLine={false} axisLine={false}/>
                          <YAxis stroke={C.sub} fontSize={10} tickLine={false} axisLine={false} width={28}/>
                          <Tooltip content={<TT/>}/>
                          <Bar dataKey="ventas" name="# Ventas" radius={[5,5,0,0]} animationDuration={900}>
                            {ventasD.horaPico.map((_,i)=><Cell key={i} fill={PAL[i%PAL.length]}/>)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                )}
              </div>
            )}

            {/* ══════════════════════════════════════════
                TAB: SERVICIOS Y PRODUCTOS
            ══════════════════════════════════════════ */}
            {tab==='servicios'&&spD&&(
              <div style={{display:'flex',flexDirection:'column',gap:14}}>
                <motion.div variants={V.list}
                  style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(175px,1fr))',gap:10}}>
                  <KpiCard icon={Scissors}    label="Total servicios vendidos" value={fmtN((spD.topSrv||[]).reduce((a,s)=>a+s.cantidad,0))} color={C.teal}/>
                  <KpiCard icon={Package}     label="Total productos vendidos"  value={fmtN((spD.topPrd||[]).reduce((a,p)=>a+p.cantidad,0))} color={C.pink}/>
                  <KpiCard icon={TrendingUp}  label="Ganancia en productos"     value={fmt(spD.margenPrd?.ganancia_potencial||0)} color={C.green} sub="Inventario actual"/>
                  <KpiCard icon={AlertTriangle} label="Productos bajo stock"    value={fmtN(spD.margenPrd?.bajo_stock||0)} color={C.gold} alert={(spD.margenPrd?.bajo_stock||0)>0}/>
                </motion.div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
                  <Card title="✂️ Top servicios" sub="Por cantidad realizada">
                    {(spD.topSrv||[]).length===0
                      ?<div style={{color:C.sub,textAlign:'center',padding:24,fontSize:12}}>Sin datos</div>
                      :<div style={{height:240}}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={spD.topSrv.map(s=>({name:s.nombre.substring(0,14),cant:s.cantidad,total:Number(s.total)}))} layout="vertical" barSize={11}>
                            <XAxis type="number" stroke={C.sub} fontSize={9} tickLine={false} axisLine={false}/>
                            <YAxis type="category" dataKey="name" stroke={C.sub} fontSize={9} tickLine={false} axisLine={false} width={92}/>
                            <Tooltip content={<TT/>}/>
                            <Bar dataKey="cant" name="Veces" radius={[0,5,5,0]} animationDuration={900}>
                              {spD.topSrv.map((_,i)=><Cell key={i} fill={PAL[i%PAL.length]}/>)}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    }
                  </Card>
                  <Card title="📦 Top productos" sub="Por cantidad vendida">
                    {(spD.topPrd||[]).length===0
                      ?<div style={{color:C.sub,textAlign:'center',padding:24,fontSize:12}}>Sin ventas de productos</div>
                      :<div style={{height:240}}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={spD.topPrd.map(p=>({name:p.nombre.substring(0,14),cant:p.cantidad,ganancia:Number(p.ganancia_neta)}))} layout="vertical" barSize={11}>
                            <XAxis type="number" stroke={C.sub} fontSize={9} tickLine={false} axisLine={false}/>
                            <YAxis type="category" dataKey="name" stroke={C.sub} fontSize={9} tickLine={false} axisLine={false} width={92}/>
                            <Tooltip content={<TT/>}/>
                            <Bar dataKey="cant" name="Vendidos" radius={[0,5,5,0]} animationDuration={900}>
                              {spD.topPrd.map((_,i)=><Cell key={i} fill={PAL[(i+2)%PAL.length]}/>)}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    }
                  </Card>
                </div>

                {/* Categorías */}
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
                  <Card title="🗂️ Categorías de servicios" sub="Ingresos por categoría">
                    {(spD.categorias||[]).length===0
                      ?<div style={{color:C.sub,textAlign:'center',padding:24,fontSize:12}}>Sin datos</div>
                      :<>
                        <div style={{height:180}}>
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie data={spD.categorias.map(c=>({name:`${c.icono} ${c.categoria}`,value:Number(c.total)}))}
                                innerRadius={45} outerRadius={72} paddingAngle={4} dataKey="value" stroke="none" animationDuration={1000}>
                                {spD.categorias.map((_,i)=><Cell key={i} fill={PAL[i%PAL.length]}/>)}
                              </Pie>
                              <Tooltip content={<TT/>}/>
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                        {spD.categorias.map((cat,i)=>(
                          <div key={i} style={{display:'flex',justifyContent:'space-between',fontSize:12,
                            padding:'5px 0',borderBottom:`1px solid ${C.border}`}}>
                            <span style={{color:C.sub}}>{cat.icono} {cat.categoria}</span>
                            <div style={{textAlign:'right'}}>
                              <span style={{fontWeight:900,color:PAL[i%PAL.length]}}>{fmt(cat.total)}</span>
                              <span style={{fontSize:10,color:C.sub,marginLeft:6}}>{fmtN(cat.cantidad)} serv.</span>
                            </div>
                          </div>
                        ))}
                      </>
                    }
                  </Card>
                  {/* Margen productos */}
                  <Card title="💹 Margen de inventario actual">
                    <div style={{display:'flex',flexDirection:'column',gap:10}}>
                      {[
                        {l:'Valor de venta (inventario)',v:fmt(spD.margenPrd?.valor_venta||0), c:C.teal},
                        {l:'Costo de compra (inventario)',v:fmt(spD.margenPrd?.valor_compra||0), c:C.red},
                        {l:'Ganancia potencial',v:fmt(spD.margenPrd?.ganancia_potencial||0), c:C.green},
                        {l:'Productos registrados',v:fmtN(spD.margenPrd?.num_productos||0), c:C.purple},
                        {l:'Bajo stock (<5 unidades)',v:fmtN(spD.margenPrd?.bajo_stock||0), c:C.gold},
                      ].map((r,i)=>(
                        <div key={i} style={{display:'flex',justifyContent:'space-between',
                          padding:'9px 12px',borderRadius:9,background:'rgba(255,255,255,0.03)',
                          border:`1px solid ${C.border}`}}>
                          <span style={{fontSize:11,color:C.sub}}>{r.l}</span>
                          <span style={{fontSize:13,fontWeight:900,color:r.c}}>{r.v}</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════
                TAB: EQUIPO
            ══════════════════════════════════════════ */}
            {tab==='equipo'&&empD&&(
              <div style={{display:'flex',flexDirection:'column',gap:14}}>
                <motion.div variants={V.list}
                  style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(175px,1fr))',gap:10}}>
                  <KpiCard icon={Users}      label="Empleados activos"   value={fmtN(empD.planilla.total_empleados)}     color={C.teal}/>
                  <KpiCard icon={DollarSign} label="Nómina bruta"         value={fmt(empD.planilla.nomina_bruta)}         color={C.gold}/>
                  <KpiCard icon={TrendingUp} label="Costo total patronal" value={fmt(empD.planilla.costo_total_patronal)} color={C.red} alert={true} sub="Nómina + ISSS + AFP"/>
                  <KpiCard icon={Star}       label="Top generó"           value={fmt(empD.lista[0]?.total_generado||0)}   color={C.purple} sub={empD.lista[0]?.nombre||''}/>
                </motion.div>

                {/* Barras rendimiento */}
                <Card title="📊 Rendimiento del equipo — Servicios vs Productos" sub="Ingresos generados por cada empleado">
                  {empD.lista.length===0
                    ?<div style={{textAlign:'center',padding:40,color:C.sub}}>Sin datos</div>
                    :<div style={{height:260}}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={empD.lista.map(e=>({
                          name:e.nombre.split(' ')[0],
                          'Servicios $':Number(e.total_servicios),
                          'Productos $':Number(e.total_productos),
                        }))} barGap={3} barSize={18}>
                          <CartesianGrid strokeDasharray="0" stroke="rgba(255,255,255,0.03)" vertical={false}/>
                          <XAxis dataKey="name" stroke={C.sub} fontSize={10} tickLine={false} axisLine={false}/>
                          <YAxis stroke={C.sub} fontSize={10} tickLine={false} axisLine={false} tickFormatter={v=>`$${v}`} width={55}/>
                          <Tooltip content={<TT/>}/>
                          <Bar dataKey="Servicios $" fill={C.teal} radius={[5,5,0,0]} animationDuration={900}/>
                          <Bar dataKey="Productos $" fill={C.pink} radius={[5,5,0,0]} animationDuration={1100}/>
                          <Legend formatter={v=><span style={{fontSize:10,color:C.sub,fontWeight:700}}>{v}</span>}/>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  }
                </Card>

                {/* Ranking y comisiones */}
                <div style={{display:'grid',gridTemplateColumns:'2fr 1fr',gap:14}}>
                  <Card title="🏆 Ranking del equipo">
                    <motion.div variants={V.list}>
                      {empD.lista.map((e,i)=>(
                        <EmpRow key={e.id} emp={e} max={maxEmp} rank={i+1} color={PAL[i%PAL.length]}/>
                      ))}
                    </motion.div>
                  </Card>
                  <Card title="💰 Comisiones estimadas">
                    {empD.lista.filter(e=>e.total_generado>0).map((e,i)=>(
                      <div key={e.id} style={{display:'flex',justifyContent:'space-between',
                        padding:'8px 0',borderBottom:`1px solid ${C.border}`,fontSize:12}}>
                        <span style={{color:C.sub,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',maxWidth:100}}>{e.nombre.split(' ')[0]}</span>
                        <div style={{textAlign:'right',flexShrink:0}}>
                          <div style={{fontWeight:900,color:C.gold}}>{fmt(Number(e.comision_servicios)+Number(e.comision_productos))}</div>
                          <div style={{fontSize:9,color:C.sub}}>srv+prd</div>
                        </div>
                      </div>
                    ))}
                    <div style={{marginTop:12,padding:'10px 14px',borderRadius:10,
                      background:`${C.gold}10`,border:`1px solid ${C.gold}33`,textAlign:'center'}}>
                      <div style={{fontSize:10,color:C.sub,marginBottom:3}}>TOTAL COMISIONES EST.</div>
                      <div style={{fontSize:18,fontWeight:900,color:C.gold}}>
                        {fmt(empD.lista.reduce((a,e)=>a+Number(e.comision_servicios)+Number(e.comision_productos),0))}
                      </div>
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════
                TAB: CLIENTES
            ══════════════════════════════════════════ */}
            {tab==='clientes'&&cliD&&(
              <div style={{display:'flex',flexDirection:'column',gap:14}}>
                <motion.div variants={V.list}
                  style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(165px,1fr))',gap:10}}>
                  <KpiCard icon={Users}      label="Total clientes"    value={fmtN(cliD.segmentos.total)}       color={C.teal}/>
                  <KpiCard icon={Star}       label="Frecuentes (VIP)"  value={fmtN(cliD.segmentos.frecuentes)}  color={C.gold}  sub="5+ visitas"/>
                  <KpiCard icon={RefreshCw}  label="Recurrentes"       value={fmtN(cliD.segmentos.recurrentes)} color={C.purple} sub="2-4 visitas"/>
                  <KpiCard icon={Zap}        label="Nuevos"            value={fmtN(cliD.segmentos.nuevos)}      color={C.green}  sub="1ra visita"/>
                  <KpiCard icon={Clock}      label="Puntos activos"    value={fmtN(cliD.puntos.total_puntos)}   color={C.pink}   sub={`${fmtN(cliD.puntos.clientes_con_puntos)} con puntos`}/>
                </motion.div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
                  {/* Donut segmentos */}
                  <Card title="👥 Segmentación de clientes">
                    <div style={{height:200}}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={[
                            {name:'Nuevos',      value:cliD.segmentos.nuevos},
                            {name:'Recurrentes', value:cliD.segmentos.recurrentes},
                            {name:'Frecuentes',  value:cliD.segmentos.frecuentes},
                            {name:'Inactivos',   value:cliD.segmentos.inactivos},
                          ]} innerRadius={52} outerRadius={78} paddingAngle={5} dataKey="value" stroke="none" animationDuration={1000}>
                            <Cell fill={C.green}/><Cell fill={C.purple}/>
                            <Cell fill={C.gold}/><Cell fill={C.sub}/>
                          </Pie>
                          <Tooltip content={<TT/>}/>
                          <Legend formatter={v=><span style={{fontSize:10,color:C.sub,fontWeight:700}}>{v}</span>}/>
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                  {/* Top clientes */}
                  <Card title="⭐ Top clientes por gasto">
                    {(cliD.topClientes||[]).map((cl,i)=>(
                      <div key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',
                        padding:'8px 0',borderBottom:`1px solid ${C.border}`,fontSize:12}}>
                        <div>
                          <div style={{fontWeight:700,color:C.text}}>{cl.nombre}</div>
                          <div style={{fontSize:10,color:C.sub}}>{fmtN(cl.visitas)} visitas · {fmtN(cl.puntos_actuales)} pts</div>
                        </div>
                        <span style={{fontWeight:900,color:PAL[i%PAL.length],flexShrink:0}}>{fmt(cl.gasto_total)}</span>
                      </div>
                    ))}
                  </Card>
                </div>
                {/* Nuevos por mes */}
                {cliD.nuevosPorMes.length>0&&(
                  <Card title="📅 Clientes nuevos por mes">
                    <div style={{height:180}}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={cliD.nuevosPorMes.map(m=>({name:m.mes?.substring(0,7)||'',nuevos:Number(m.nuevos)}))} barSize={20}>
                          <CartesianGrid strokeDasharray="0" stroke="rgba(255,255,255,0.03)" vertical={false}/>
                          <XAxis dataKey="name" stroke={C.sub} fontSize={10} tickLine={false} axisLine={false}/>
                          <YAxis stroke={C.sub} fontSize={10} tickLine={false} axisLine={false} width={28}/>
                          <Tooltip content={<TT/>}/>
                          <Bar dataKey="nuevos" name="Nuevos" fill={C.teal} radius={[6,6,0,0]} animationDuration={900}/>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                )}
              </div>
            )}

            {/* ══════════════════════════════════════════
                TAB: CITAS
            ══════════════════════════════════════════ */}
            {tab==='citas'&&citD&&(
              <div style={{display:'flex',flexDirection:'column',gap:14}}>
                <motion.div variants={V.list}
                  style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(165px,1fr))',gap:10}}>
                  <KpiCard icon={Calendar}    label="Total citas"      value={fmtN(citD.resumen.total)}       color={C.blue}/>
                  <KpiCard icon={CheckCircle} label="Completadas"      value={fmtN(citD.resumen.completadas)} color={C.green}/>
                  <KpiCard icon={XCircle}     label="Canceladas"       value={fmtN(citD.resumen.canceladas)}  color={C.red}/>
                  <KpiCard icon={Clock}       label="Pendientes"       value={fmtN(citD.resumen.pendientes)}  color={C.gold}/>
                  <KpiCard icon={Users}       label="Con cliente"      value={fmtN(citD.resumen.con_cliente)} color={C.purple}/>
                  <KpiCard icon={Zap}         label="Tasa conversión"
                    value={citD.tasaConversion.citas_completadas>0
                      ? fmtP(citD.tasaConversion.citas_con_venta/citD.tasaConversion.citas_completadas*100)
                      : '0%'}
                    color={C.teal} sub="Citas que generaron venta"/>
                </motion.div>
                {/* Barras por día */}
                <Card title="📅 Citas por día" sub="Completadas vs Canceladas">
                  <div style={{height:240}}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={citD.porDia.map(d=>({name:fmtD(String(d.dia)),Completadas:Number(d.completadas),Canceladas:Number(d.canceladas)}))} barGap={3} barSize={13}>
                        <CartesianGrid strokeDasharray="0" stroke="rgba(255,255,255,0.03)" vertical={false}/>
                        <XAxis dataKey="name" stroke={C.sub} fontSize={10} tickLine={false} axisLine={false}/>
                        <YAxis stroke={C.sub} fontSize={10} tickLine={false} axisLine={false} width={28}/>
                        <Tooltip content={<TT/>}/>
                        <Bar dataKey="Completadas" fill={C.green} radius={[5,5,0,0]} animationDuration={900}/>
                        <Bar dataKey="Canceladas"  fill={C.red}   radius={[5,5,0,0]} animationDuration={1100}/>
                        <Legend formatter={v=><span style={{fontSize:10,color:C.sub,fontWeight:700}}>{v}</span>}/>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
                  {/* Por empleado */}
                  <Card title="👥 Citas por empleado">
                    {citD.porEmpleado.length===0
                      ?<div style={{color:C.sub,textAlign:'center',padding:24,fontSize:12}}>Sin datos</div>
                      :<div style={{height:200}}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={citD.porEmpleado.map(e=>({name:e.empleado.split(' ')[0],total:Number(e.total),comp:Number(e.completadas)}))} barGap={3} barSize={14}>
                            <CartesianGrid strokeDasharray="0" stroke="rgba(255,255,255,0.03)" vertical={false}/>
                            <XAxis dataKey="name" stroke={C.sub} fontSize={10} tickLine={false} axisLine={false}/>
                            <YAxis stroke={C.sub} fontSize={10} tickLine={false} axisLine={false} width={28}/>
                            <Tooltip content={<TT/>}/>
                            <Bar dataKey="total" name="Total" fill={C.blue}  radius={[5,5,0,0]} animationDuration={900}/>
                            <Bar dataKey="comp"  name="Completadas" fill={C.teal} radius={[5,5,0,0]} animationDuration={1100}/>
                            <Legend formatter={v=><span style={{fontSize:10,color:C.sub,fontWeight:700}}>{v}</span>}/>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    }
                  </Card>
                  {/* Donut estados */}
                  <Card title="🔵 Estados de citas">
                    <div style={{height:200}}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={[
                            {name:'Completadas',value:citD.resumen.completadas},
                            {name:'Canceladas', value:citD.resumen.canceladas},
                            {name:'Pendientes', value:citD.resumen.pendientes},
                          ]} innerRadius={52} outerRadius={78} paddingAngle={5} dataKey="value" stroke="none" animationDuration={1000}>
                            <Cell fill={C.green}/><Cell fill={C.red}/><Cell fill={C.gold}/>
                          </Pie>
                          <Tooltip content={<TT/>}/>
                          <Legend formatter={v=><span style={{fontSize:10,color:C.sub,fontWeight:700}}>{v}</span>}/>
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════
                TAB: FINANCIERO (P&L)
            ══════════════════════════════════════════ */}
            {tab==='financiero'&&finD&&(
              <div style={{display:'flex',flexDirection:'column',gap:14}}>
                {/* KPIs P&L */}
                <motion.div variants={V.list}
                  style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(175px,1fr))',gap:10}}>
                  <KpiCard icon={TrendingUp}  label="Ingresos brutos"  value={fmt(finD.ingresos_brutos)}  color={C.teal}/>
                  <KpiCard icon={DollarSign}  label="Ingresos netos"   value={fmt(finD.ingresos_netos)}   color={C.green} sub="Sin IVA"/>
                  <KpiCard icon={FileText}    label="IVA estimado"     value={fmt(finD.iva_estimado)}     color={C.blue}  sub="A declarar Hacienda"/>
                  <KpiCard icon={TrendingDown}label="Total costos"     value={fmt(finD.total_costos)}     color={C.red}/>
                  <KpiCard icon={Star}        label="Utilidad neta"    value={fmt(finD.utilidad_neta)}    color={finD.utilidad_neta>0?C.green:C.red} alert={finD.margen_pct<20}/>
                  <KpiCard icon={BarChart2}   label="Margen neto"      value={fmtP(finD.margen_pct)}      color={finD.margen_pct>=40?C.green:finD.margen_pct>=20?C.gold:C.red} alert={finD.margen_pct<20}/>
                </motion.div>

                {/* Gráfica P&L horizontal */}
                <Card title="📊 Desglose de ingresos vs costos">
                  <div style={{height:220}}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart layout="vertical" barSize={18}
                        data={[
                          {name:'Ingresos brutos',   valor:finD.ingresos_brutos,   tipo:'ingreso'},
                          {name:'Ingresos netos',    valor:finD.ingresos_netos,    tipo:'ingreso'},
                          {name:'Nómina',            valor:finD.nomina_bruta,      tipo:'costo'},
                          {name:'Cargas sociales',   valor:finD.cargas_sociales,   tipo:'costo'},
                          {name:'Gastos operativos', valor:finD.gastos_operativos, tipo:'costo'},
                          {name:'Costo productos',   valor:finD.costo_productos,   tipo:'costo'},
                          {name:'Utilidad neta',     valor:finD.utilidad_neta,     tipo:finD.utilidad_neta>=0?'ingreso':'costo'},
                        ]}>
                        <XAxis type="number" stroke={C.sub} fontSize={9} tickLine={false} axisLine={false} tickFormatter={v=>`$${v}`}/>
                        <YAxis type="category" dataKey="name" stroke={C.sub} fontSize={10} tickLine={false} axisLine={false} width={120}/>
                        <Tooltip content={<TT/>}/>
                        <Bar dataKey="valor" name="Monto $" radius={[0,6,6,0]} animationDuration={1000}>
                          {[
                            {tipo:'ingreso'},{tipo:'ingreso'},{tipo:'costo'},{tipo:'costo'},
                            {tipo:'costo'},{tipo:'costo'},{tipo:finD.utilidad_neta>=0?'ingreso':'costo'},
                          ].map((d,i)=><Cell key={i} fill={d.tipo==='ingreso'?C.teal:C.red}/>)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                {/* Semáforo de utilidad */}
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
                  <Card title="🚦 Semáforo de salud financiera">
                    <motion.div
                      animate={{scale:finD.margen_pct<20?[1,1.02,1]:1,transition:{duration:2,repeat:Infinity}}}
                      style={{padding:'22px',borderRadius:16,textAlign:'center',
                        background:finD.margen_pct>=40?`${C.green}10`:finD.margen_pct>=20?`${C.gold}10`:`${C.red}10`,
                        border:`1px solid ${finD.margen_pct>=40?C.green:finD.margen_pct>=20?C.gold:C.red}44`}}>
                      <div style={{fontSize:40,marginBottom:8}}>
                        {finD.margen_pct>=40?'✅':finD.margen_pct>=20?'⚠️':'🚨'}
                      </div>
                      <div style={{fontSize:36,fontWeight:900,
                        color:finD.margen_pct>=40?C.green:finD.margen_pct>=20?C.gold:C.red}}>
                        {finD.margen_pct}%
                      </div>
                      <div style={{fontSize:12,color:C.sub,marginTop:6}}>
                        {finD.margen_pct>=40?'Margen saludable — El negocio está en positivo':
                         finD.margen_pct>=20?'Margen ajustado — Revisa gastos operativos':
                         'Margen crítico — Los costos superan las ganancias'}
                      </div>
                    </motion.div>
                  </Card>
                  <Card title="💹 Ganancia en productos vendidos">
                    <div style={{display:'flex',flexDirection:'column',gap:8}}>
                      {[
                        {l:'Venta de productos',   v:fmt(finD.ganancia_productos+(finD.costo_productos||0)), c:C.teal},
                        {l:'Costo de productos',   v:fmt(finD.costo_productos), c:C.red},
                        {l:'Ganancia en productos',v:fmt(finD.ganancia_productos), c:C.green},
                      ].map((r,i)=>(
                        <div key={i} style={{display:'flex',justifyContent:'space-between',padding:'9px 12px',
                          borderRadius:9,background:'rgba(255,255,255,0.03)',border:`1px solid ${C.border}`}}>
                          <span style={{fontSize:11,color:C.sub}}>{r.l}</span>
                          <span style={{fontSize:13,fontWeight:900,color:r.c}}>{r.v}</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {/* ══════════════════════════════════════════
                TAB: INSUMOS Y GASTOS
            ══════════════════════════════════════════ */}
            {tab==='insumos'&&insD&&(
              <div style={{display:'flex',flexDirection:'column',gap:14}}>
                <motion.div variants={V.list}
                  style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(165px,1fr))',gap:10}}>
                  <KpiCard icon={Package}      label="Total insumos"    value={fmtN(insD.insumos.length)}          color={C.teal}/>
                  <KpiCard icon={AlertTriangle} label="Stock crítico"   value={fmtN(insD.insumos.filter(i=>i.critico).length)} color={C.red} alert={insD.insumos.some(i=>i.critico)}/>
                  <KpiCard icon={DollarSign}   label="Gastos período"   value={fmt(insD.gastosPeriodo.total_gastos)} color={C.gold} sub={`${fmtN(insD.gastosPeriodo.num_gastos)} registros`}/>
                </motion.div>

                {/* Alertas críticas */}
                {insD.insumos.some(i=>i.critico)&&(
                  <motion.div {...V.alert}
                    style={{padding:'14px 18px',borderRadius:14,background:`${C.red}10`,
                      border:`1px solid ${C.red}44`,display:'flex',alignItems:'center',gap:10}}>
                    <AlertTriangle size={18} color={C.red}/>
                    <div>
                      <div style={{fontWeight:800,color:C.red,fontSize:13}}>
                        Insumos en nivel crítico: {insD.insumos.filter(i=>i.critico).map(i=>i.nombre).join(', ')}
                      </div>
                      <div style={{fontSize:11,color:C.sub}}>Menor al 20% del stock inicial — reabastecer urgente</div>
                    </div>
                  </motion.div>
                )}

                {/* Barras insumos */}
                <Card title="📊 Nivel de stock por insumo" sub="% restante del stock inicial">
                  {insD.insumos.length===0
                    ?<div style={{textAlign:'center',padding:40,color:C.sub}}>Sin insumos registrados</div>
                    :<div style={{height:Math.max(180,insD.insumos.length*32)}}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={insD.insumos.map(i=>({name:i.nombre.substring(0,18),pct:Number(i.pct_restante||0),actual:i.cantidad_actual}))} layout="vertical" barSize={14}>
                          <XAxis type="number" domain={[0,100]} stroke={C.sub} fontSize={9} tickLine={false} axisLine={false} tickFormatter={v=>`${v}%`}/>
                          <YAxis type="category" dataKey="name" stroke={C.sub} fontSize={9} tickLine={false} axisLine={false} width={110}/>
                          <Tooltip content={<TT/>}/>
                          <Bar dataKey="pct" name="% Stock" radius={[0,6,6,0]} animationDuration={1000}>
                            {insD.insumos.map((i,idx)=><Cell key={idx} fill={i.critico?C.red:i.bajo?C.gold:C.green}/>)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  }
                </Card>

                {/* Gastos por categoría */}
                {insD.gastosCat.length>0&&(
                  <Card title="💸 Gastos por categoría" sub="Costos fijos y operativos del período">
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
                      <div style={{height:200}}>
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={insD.gastosCat.map(g=>({name:g.categoria||'Sin categoría',value:Number(g.total)}))}
                              innerRadius={50} outerRadius={76} paddingAngle={4} dataKey="value" stroke="none" animationDuration={1000}>
                              {insD.gastosCat.map((_,i)=><Cell key={i} fill={PAL[(i+3)%PAL.length]}/>)}
                            </Pie>
                            <Tooltip content={<TT/>}/>
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div style={{display:'flex',flexDirection:'column',gap:6,justifyContent:'center'}}>
                        {insD.gastosCat.map((g,i)=>(
                          <div key={i} style={{display:'flex',justifyContent:'space-between',
                            padding:'8px 12px',borderRadius:9,background:'rgba(255,255,255,0.03)',border:`1px solid ${C.border}`}}>
                            <div style={{display:'flex',alignItems:'center',gap:7}}>
                              <div style={{width:8,height:8,borderRadius:'50%',background:PAL[(i+3)%PAL.length]}}/>
                              <span style={{fontSize:11,color:C.sub}}>{g.categoria||'Sin categoría'}</span>
                            </div>
                            <span style={{fontSize:12,fontWeight:900,color:PAL[(i+3)%PAL.length]}}>{fmt(g.total)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </Card>
                )}
              </div>
            )}

            {/* ══════════════════════════════════════════
                TAB: COMPARAR PERÍODOS
            ══════════════════════════════════════════ */}
            {tab==='comparar'&&(
              <div style={{display:'flex',flexDirection:'column',gap:14}}>
                {/* Selectores */}
                <Card title="🗓️ Selecciona los períodos a comparar">
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:14}}>
                    {[
                      {l:'Período A',fi:cIA,setFi:setCIA,ff:cFA,setFf:setCFA,color:C.teal},
                      {l:'Período B',fi:cIB,setFi:setCIB,ff:cFB,setFf:setCFB,color:C.purple},
                    ].map((p,i)=>(
                      <div key={i} style={{padding:'14px',borderRadius:14,
                        background:`${p.color}08`,border:`1px solid ${p.color}33`}}>
                        <div style={{fontSize:11,fontWeight:800,color:p.color,marginBottom:10}}>{p.l}</div>
                        <DatePicker fi={p.fi} ff={p.ff} onFi={p.setFi} onFf={p.setFf}/>
                      </div>
                    ))}
                  </div>
                  <motion.button onClick={()=>cargar()} whileTap={{scale:0.97}}
                    style={{padding:'10px 24px',borderRadius:12,border:'none',
                      background:`linear-gradient(135deg,${C.teal},${C.blue})`,
                      color:'#000',fontWeight:800,fontSize:12,cursor:'pointer',fontFamily:'inherit'}}>
                    ↻ Comparar ahora
                  </motion.button>
                </Card>

                {compD&&(
                  <>
                    {/* Resumen diferencia */}
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12}}>
                      {[compD.periodo_a,compD.periodo_b].map((p,i)=>(
                        <Card key={i}>
                          <div style={{fontSize:10,fontWeight:800,color:[C.teal,C.purple][i],marginBottom:6,textTransform:'uppercase',letterSpacing:0.8}}>
                            {i===0?'Período A':'Período B'}
                          </div>
                          <div style={{fontSize:22,fontWeight:900,color:C.text,marginBottom:2}}>{fmt(p.total)}</div>
                          <div style={{fontSize:11,color:C.sub}}>{fmtN(p.ventas)} ventas · Ticket: {fmt(p.ticket)}</div>
                        </Card>
                      ))}
                      <Card>
                        <div style={{fontSize:10,fontWeight:800,color:C.sub,marginBottom:6,textTransform:'uppercase',letterSpacing:0.8}}>Diferencia</div>
                        <div style={{fontSize:22,fontWeight:900,color:compD.diferencia>=0?C.green:C.red}}>
                          {compD.diferencia>=0?'+':''}{fmt(compD.diferencia)}
                        </div>
                        {compD.crecimiento!=null&&(
                          <div style={{fontSize:13,color:compD.crecimiento>=0?C.green:C.red,fontWeight:700,marginTop:4}}>
                            {compD.crecimiento>=0?'▲':'▼'} {Math.abs(compD.crecimiento)}%
                          </div>
                        )}
                      </Card>
                    </div>

                    {/* Gráfica línea doble */}
                    {compMerged.length>0&&(
                      <Card title="📈 Evolución día a día" sub="Período A (línea sólida) vs Período B (punteada)">
                        <div style={{height:280}}>
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={compMerged}>
                              <CartesianGrid strokeDasharray="0" stroke="rgba(255,255,255,0.03)" vertical={false}/>
                              <XAxis dataKey="dia" stroke={C.sub} fontSize={10} tickLine={false} axisLine={false}/>
                              <YAxis stroke={C.sub} fontSize={10} tickLine={false} axisLine={false} tickFormatter={v=>`$${v}`} width={58}/>
                              <Tooltip content={<TT/>}/>
                              <Line type="monotone" dataKey="Período A" stroke={C.teal}   strokeWidth={3} dot={{r:3,fill:C.teal}}   animationDuration={1000}/>
                              <Line type="monotone" dataKey="Período B" stroke={C.purple} strokeWidth={2} strokeDasharray="5 3" dot={{r:2,fill:C.purple}} opacity={0.8} animationDuration={1200}/>
                              <Legend formatter={v=><span style={{fontSize:10,color:C.sub,fontWeight:700}}>{v}</span>}/>
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </Card>
                    )}
                  </>
                )}
              </div>
            )}

          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </div>
  );
}