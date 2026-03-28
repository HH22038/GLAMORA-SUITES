'use client';
import React, { useState, useEffect, useCallback } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
const tok = () => typeof window==='undefined'?'':localStorage.getItem('token')||'';
const hdr = () => ({ Authorization:`Bearer ${tok()}`, 'Content-Type':'application/json' });
const fmt  = (n:number|string) => '$'+Number(n||0).toFixed(2);
const fmtF = (f:string) => { try { return new Date(f+'T00:00:00').toLocaleDateString('es-SV',{weekday:'long',day:'2-digit',month:'long',year:'numeric'}); } catch { return f; } };
const fmtFCorto = (f:string) => { try { return new Date(f+'T00:00:00').toLocaleDateString('es-SV',{day:'2-digit',month:'short',year:'numeric'}); } catch { return f; } };

const C = {
  bg:'#060b14', panel:'#0c1322', card:'#101825', border:'rgba(255,255,255,0.07)',
  texto:'#f0f4ff', sub:'#5a7090', acc:'#00d4a8', acc2:'#4f8ef7',
  gold:'#f5b942', rojo:'#f05252', verde:'#22c87a', morado:'#a78bfa',
};
const inp:React.CSSProperties = { width:'100%', padding:'10px 13px', background:'#060b14', border:'1px solid rgba(255,255,255,0.1)', borderRadius:9, color:'#f0f4ff', fontSize:13, outline:'none', boxSizing:'border-box' };
const lbl:React.CSSProperties = { fontSize:9, color:'#5a7090', fontWeight:700, display:'block', marginBottom:5, textTransform:'uppercase', letterSpacing:0.8 };

interface Empleado { id:number; nombre:string; cargo?:string; }
interface Apertura { id:number; fondo:number; empleado_nombre?:string; hora:string; }
interface ResumenDia {
  fecha:string; num_ventas:number; total_ventas:number;
  ventas_netas:number; total_iva:number;
  total_cf:number; neto_cf:number; iva_cf:number;
  total_ccf:number; neto_ccf:number; iva_ccf:number;
  total_real_cobrado?:number;
  efectivo_sistema:number; tarjeta_sistema:number; transferencia_sistema:number;
  total_descuentos:number; num_descuentos:number; descuentos_autorizados:number;
  puntos_canjeados:number; puntos_ganados:number;
  num_servicios:number; total_servicios:number;
  num_productos:number; total_productos:number;
}
interface Cierre {
  id:number; fecha:string; nombre_responsable:string; empleado_nombre?:string;
  hora_cierre?:string; fondo_apertura:number;
  efectivo:number; tarjeta:number; transferencia:number;
  total_efectivo_sistema:number; total_tarjeta_sistema:number; total_transf_sistema:number;
  total:number; total_ventas:number; ventas_netas?:number; total_iva?:number;
  total_cf?:number; neto_cf?:number; iva_cf?:number;
  total_ccf?:number; neto_ccf?:number; iva_ccf?:number;
  total_real_cobrado?:number;
  total_servicios:number; total_productos:number;
  num_ventas:number; num_servicios:number; num_productos:number;
  total_descuentos:number; descuentos_autorizados:number; puntos_canjeados:number;
  diferencia_efectivo:number; diferencia_tarjeta:number; diferencia_transf:number; diferencia_total:number;
  comentario?:string; tipo_corte?:string;
  salon_nombre?:string; salon_direccion?:string; salon_telefono?:string;
}

// ── Generar PDF ───────────────────────────────────────────
function generarPDF(c:Cierre) {
  const win = window.open('','_blank','width=800,height=900');
  if(!win) return;
  const colDif = (n:number) => n===0?'#22c87a':n>0?'#f5b942':'#f05252';
  win.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">
  <title>Cierre ${c.fecha}</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:'Segoe UI',Arial,sans-serif;background:#f8fafc;color:#1a2540;padding:30px}
    .page{max-width:650px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 8px 40px rgba(0,0,0,0.12)}
    .header{background:linear-gradient(135deg,#0c1322,#1a2e4a);padding:32px 36px;color:#fff}
    .header h1{font-size:22px;font-weight:800}
    .header .sub{font-size:12px;color:#7a9abf;margin-top:4px}
    .badge{display:inline-block;background:rgba(0,212,168,0.15);border:1px solid rgba(0,212,168,0.4);border-radius:20px;padding:4px 14px;font-size:11px;color:#00d4a8;font-weight:700;margin-top:10px}
    .body{padding:28px 36px}
    .seccion{margin-bottom:22px}
    .seccion h3{font-size:10px;font-weight:800;color:#8a9abf;text-transform:uppercase;letter-spacing:1.2px;border-bottom:1px solid #eef0f5;padding-bottom:6px;margin-bottom:12px}
    .row{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #f5f7fa;font-size:13px}
    .row .label{color:#5a6a8a}.row .val{font-weight:700;color:#1a2540}
    .verde{color:#16a34a}.rojo{color:#dc2626}.gold{color:#d97706}.blue{color:#2563eb}
    .metodos{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:16px}
    .metodo-card{background:#f8fafc;border:1px solid #e8ecf5;border-radius:10px;padding:14px;text-align:center}
    .metodo-card .icon{font-size:22px;margin-bottom:6px}
    .metodo-card .name{font-size:10px;color:#8a9abf;font-weight:700;text-transform:uppercase;margin-bottom:8px}
    .metodo-card .sis{font-size:11px;color:#8a9abf;margin-bottom:3px}
    .metodo-card .dec{font-size:16px;font-weight:900;color:#1a2540}
    .metodo-card .dif{font-size:11px;font-weight:700;margin-top:6px;padding:3px 8px;border-radius:10px}
    .fondo-row{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px}
    .fondo-box{background:#f8fafc;border-radius:10px;padding:14px;text-align:center;border:1px solid #e8ecf5}
    .neto{background:linear-gradient(135deg,#f0fdf8,#dcfce7);border:1px solid #86efac;border-radius:12px;padding:18px 24px;display:flex;justify-content:space-between;align-items:center;margin:14px 0}
    .dif-total{border-radius:10px;padding:14px 20px;display:flex;justify-content:space-between;align-items:center}
    .firma{margin-top:36px;display:flex;justify-content:space-between;border-top:1px dashed #d0d8e8;padding-top:20px}
    .firma-box{text-align:center;min-width:160px}
    .firma-line{border-bottom:1px solid #8a9abf;margin-bottom:8px;padding-bottom:28px}
    @media print{body{padding:0}.page{box-shadow:none;border-radius:0}}
  </style></head><body>
  <div class="page">
    <div class="header">
      <div style="font-size:12px;color:#7a9abf;margin-bottom:2px">${c.salon_nombre||'Glamora Suites'}</div>
      ${c.salon_direccion?`<div style="font-size:11px;color:#5a7a9f">${c.salon_direccion}</div>`:''}
      <h1>CIERRE DE CAJA</h1>
      <div class="sub">${fmtF(c.fecha)} · ${c.hora_cierre||''}</div>
      <div class="badge">${c.tipo_corte==='corte_x'?'✂️ CORTE X':c.tipo_corte==='corte_y'?'✂️ CORTE Y':'🔒 CIERRE DEL DÍA'}</div>
    </div>
    <div class="body">
      <div class="seccion">
        <h3>Información general</h3>
        <div class="row"><span class="label">Responsable</span><span class="val">${c.nombre_responsable}</span></div>
        <div class="row"><span class="label">Hora de cierre</span><span class="val">${c.hora_cierre||'—'}</span></div>
      </div>
      <div class="fondo-row">
        <div class="fondo-box">
          <div style="font-size:10px;color:#8a9abf;font-weight:700;margin-bottom:6px">FONDO APERTURA</div>
          <div style="font-size:20px;font-weight:900;color:#1a2540">${fmt(c.fondo_apertura)}</div>
          <div style="font-size:10px;color:#8a9abf;margin-top:3px">No es venta</div>
        </div>
        <div class="fondo-box" style="border-color:#86efac;background:#f0fdf8">
          <div style="font-size:10px;color:#8a9abf;font-weight:700;margin-bottom:6px">VENTAS NETAS</div>
          <div style="font-size:20px;font-weight:900;color:#16a34a">${fmt(c.ventas_netas||c.total_ventas)}</div>
          <div style="font-size:10px;color:#8a9abf;margin-top:3px">Sin IVA</div>
        </div>
      </div>
      <div class="seccion">
        <h3>Ventas del día (${c.num_ventas} transacciones)</h3>
        <div class="row"><span class="label">Total cobrado</span><span class="val verde">${fmt(c.total_ventas)}</span></div>
        <div class="row"><span class="label">✂️ Servicios (${c.num_servicios})</span><span class="val">${fmt(c.total_servicios)}</span></div>
        <div class="row"><span class="label">📦 Productos (${c.num_productos})</span><span class="val">${fmt(c.total_productos)}</span></div>
      </div>
      <div class="seccion">
        <h3>Desglose fiscal — IVA 13%</h3>
        ${Number(c.total_cf||0)>0?`
        <div class="row"><span class="label">CF — Consumidor Final</span><span class="val">${fmt(c.total_cf||0)}</span></div>
        <div class="row" style="padding-left:14px"><span class="label" style="color:#aaa">Neto sin IVA</span><span class="val verde">${fmt(c.neto_cf||0)}</span></div>
        <div class="row" style="padding-left:14px"><span class="label" style="color:#aaa">IVA incluido</span><span class="val gold">${fmt(c.iva_cf||0)}</span></div>`:''}
        ${Number(c.neto_ccf||0)>0?`
        <div class="row"><span class="label">CCF — Crédito Fiscal (base)</span><span class="val blue">${fmt(c.neto_ccf||0)}</span></div>
        <div class="row" style="padding-left:14px"><span class="label" style="color:#aaa">IVA aparte 13%</span><span class="val gold">${fmt(c.iva_ccf||0)}</span></div>
        <div class="row" style="padding-left:14px"><span class="label" style="color:#aaa">Total facturado cliente</span><span class="val">${fmt(c.total_ccf||0)}</span></div>`:''}
        <div class="row" style="border-top:2px solid #eef0f5;margin-top:6px;padding-top:8px">
          <span class="label" style="color:#1a2540;font-weight:800;font-size:13px">Ventas netas (excl. IVA)</span>
          <span class="val verde" style="font-size:15px">${fmt(c.ventas_netas||c.total_ventas)}</span>
        </div>
        <div class="row">
          <span class="label">IVA total a declarar (Hacienda)</span>
          <span class="val gold">${fmt(c.total_iva||0)}</span>
        </div>
      </div>
      <div class="seccion">
        <h3>Métodos de pago — Sistema vs Declarado</h3>
        <div class="metodos">
          ${[
            {icon:'💵',name:'Efectivo',   sis:c.total_efectivo_sistema, dec:c.efectivo,     dif:c.diferencia_efectivo},
            {icon:'💳',name:'Tarjeta',    sis:c.total_tarjeta_sistema,  dec:c.tarjeta,      dif:c.diferencia_tarjeta},
            {icon:'📱',name:'Transfer.', sis:c.total_transf_sistema,   dec:c.transferencia, dif:c.diferencia_transf},
          ].map(m=>`
            <div class="metodo-card">
              <div class="icon">${m.icon}</div>
              <div class="name">${m.name}</div>
              <div class="sis">Sistema: ${fmt(m.sis)}</div>
              <div class="dec">${fmt(m.dec)}</div>
              <div class="dif" style="background:${Number(m.dif)===0?'#dcfce7':Number(m.dif)>0?'#fef9c3':'#fee2e2'};color:${colDif(Number(m.dif))}">
                ${Number(m.dif)>=0?'+':''}${fmt(m.dif)}
              </div>
            </div>`).join('')}
        </div>
      </div>
      <div class="neto">
        <span style="font-size:15px;font-weight:800;color:#1a2540">TOTAL DECLARADO</span>
        <span style="font-size:26px;font-weight:900;color:#16a34a">${fmt(c.total)}</span>
      </div>
      <div class="dif-total" style="background:${colDif(Number(c.diferencia_total))==='#22c87a'?'#f0fdf8':Number(c.diferencia_total)>0?'#fefce8':'#fef2f2'};border:1px solid ${colDif(Number(c.diferencia_total))==='#22c87a'?'#86efac':Number(c.diferencia_total)>0?'#fde047':'#fca5a5'}">
        <span style="font-weight:800;font-size:14px;color:#1a2540">
          ${Number(c.diferencia_total)===0?'✓ Cuadre exacto':Number(c.diferencia_total)>0?'▲ Sobrante':'▼ Faltante en caja'}
        </span>
        <span style="font-size:20px;font-weight:900;color:${colDif(Number(c.diferencia_total))}">
          ${Number(c.diferencia_total)>=0?'+':''}${fmt(c.diferencia_total)}
        </span>
      </div>
      ${c.comentario?`<div style="margin-top:14px;background:#f8fafc;border-radius:10px;padding:14px;font-size:12px;color:#5a6a8a"><strong>Notas:</strong> ${c.comentario}</div>`:''}
      <div class="firma">
        <div class="firma-box">
          <div class="firma-line"></div>
          <div style="font-weight:700;font-size:12px">${c.nombre_responsable}</div>
          <div style="font-size:10px;color:#8a9abf">Responsable del cierre</div>
        </div>
        <div class="firma-box">
          <div class="firma-line"></div>
          <div style="font-weight:700;font-size:12px">${c.salon_nombre||'Glamora Suites'}</div>
          <div style="font-size:10px;color:#8a9abf">Sello del establecimiento</div>
        </div>
      </div>
    </div>
  </div>
  <script>window.onload=()=>window.print();</script>
  </body></html>`);
  win.document.close();
}

export default function ModuloCierres() {
  const [tab,         setTab]         = useState<'nuevo'|'historial'>('nuevo');
  const [horaActual,  setHoraActual]  = useState('');
  const [fechaActual, setFechaActual] = useState('');
  const [apertura,    setApertura]    = useState<Apertura|null>(null);
  const [resumen,     setResumen]     = useState<ResumenDia|null>(null);
  const [empleados,   setEmpleados]   = useState<Empleado[]>([]);
  const [cierres,     setCierres]     = useState<Cierre[]>([]);
  const [detalle,     setDetalle]     = useState<Cierre|null>(null);
  const [cargando,    setCargando]    = useState(true);
  const [cargandoRes, setCargandoRes] = useState(false);
  const [guardando,   setGuardando]   = useState(false);
  const [yaHayCierre, setYaHayCierre] = useState(false);
  const [pendientes,  setPendientes]  = useState<{fecha:string;fondo:number;empleado_nombre?:string}[]>([]);
  const [estadoDia,   setEstadoDia]   = useState<{tieneX:boolean;tieneY:boolean;tieneCierreDia:boolean;proximoCorte:string}>({tieneX:false,tieneY:false,tieneCierreDia:false,proximoCorte:'cierre_dia'});
  const [tipoCierre,  setTipoCierre]  = useState<'cierre_dia'|'corte_x'|'corte_y'>('cierre_dia');
  const [configPuntos,setConfigPuntos]= useState({puntos_por_servicio:100,valor_punto:0.10});
  const [msg,         setMsg]         = useState('');
  const [msgTipo,     setMsgTipo]     = useState<'ok'|'err'>('ok');

  // Form cierre
  const [empCierre,      setEmpCierre]      = useState('');
  const [buscarEmpCierre,setBuscarEmpCierre] = useState('');
  const [efectivoDec,    setEfectivoDec]    = useState('');
  const [tarjetaDec,     setTarjetaDec]     = useState('');
  const [transfDec,      setTransfDec]      = useState('');
  const [comentario,     setComentario]     = useState('');
  const [horaDesde,      setHoraDesde]      = useState('');
  const [horaHasta,      setHoraHasta]      = useState('');

  // Filtros historial
  const [filtFechaIni,  setFiltFechaIni]  = useState('');
  const [filtFechaFin,  setFiltFechaFin]  = useState('');
  const [filtEmpId,     setFiltEmpId]     = useState('');

  // Reloj en tiempo real
  useEffect(()=>{
    const upd = () => {
      const a = new Date();
      setFechaActual(a.toLocaleDateString('es-SV',{weekday:'long',day:'2-digit',month:'long',year:'numeric'}));
      setHoraActual(a.toLocaleTimeString('es-SV',{hour:'2-digit',minute:'2-digit',second:'2-digit'}));
    };
    upd();
    const t = setInterval(upd,1000);
    return ()=>clearInterval(t);
  },[]);

  const flash = (m:string,tipo:'ok'|'err'='ok') => { setMsg(m); setMsgTipo(tipo); setTimeout(()=>setMsg(''),4000); };

  const cargar = useCallback(async()=>{
    setCargando(true);
    try {
      const [rA,rE,rC] = await Promise.all([
        fetch(`${API}/api/cierres/apertura`,{headers:hdr()}),
        fetch(`${API}/api/cierres/empleados`,{headers:hdr()}),
        fetch(`${API}/api/cierres`,{headers:hdr()}),
      ]);
      const [dA,dE,dC] = await Promise.all([rA.json(),rE.json(),rC.json()]);

      // Apertura — solo mostrar si NO está bloqueada
      if(dA.ok && dA.apertura && !dA.bloqueada) setApertura(dA.apertura);
      else setApertura(null);

      if(dE.ok) setEmpleados(dE.empleados||[]);
      if(dC.ok) setCierres(dC.cierres||[]);

      // Estado del día
      const rE2 = await fetch(`${API}/api/cierres/estado-dia`,{headers:hdr()});
      const dE2 = await rE2.json();
      if(dE2.ok) {
        setEstadoDia({tieneX:dE2.tieneX||false,tieneY:dE2.tieneY||false,tieneCierreDia:dE2.tieneCierreDia||false,proximoCorte:dE2.proximoCorte||'cierre_dia'});
        setYaHayCierre(dE2.tieneCierreDia||false);
        if(!dE2.tieneX) setTipoCierre('cierre_dia');
        else if(dE2.tieneX && !dE2.tieneY) setTipoCierre('corte_y');
      }

      // Pendientes
      const rP = await fetch(`${API}/api/cierres/pendientes`,{headers:hdr()});
      const dP = await rP.json();
      if(dP.ok) setPendientes(dP.pendientes||[]);

      // Config puntos
      const rCfg = await fetch(`${API}/api/configuracion`,{headers:hdr()});
      const dCfg = await rCfg.json();
      if(dCfg.ok && dCfg.config) setConfigPuntos({puntos_por_servicio:Number(dCfg.config.puntos_por_servicio)||100,valor_punto:Number(dCfg.config.valor_punto)||0.10});

    } catch(e){ console.error(e); }
    setCargando(false);
  },[]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{ cargar(); },[]);

  const actualizarVentas = async () => {
    setCargandoRes(true);
    try {
      const r = await fetch(`${API}/api/cierres/resumen-dia`,{headers:hdr()});
      const d = await r.json();
      if(d.ok){ setResumen(d.resumen); flash('✓ Ventas actualizadas'); }
      else flash('Error: '+d.msg,'err');
    } catch{ flash('Error de conexión','err'); }
    setCargandoRes(false);
  };

  const procesarCierre = async () => {
    const emp = empleados.find(e=>String(e.id)===empCierre);
    if(!emp) return flash('Selecciona el empleado responsable','err');
    if(!resumen) return flash('Presiona "Actualizar ventas" primero','err');
    setGuardando(true);
    try {
      const r = await fetch(`${API}/api/cierres`,{method:'POST',headers:hdr(),body:JSON.stringify({
        nombre_responsable:      emp.nombre,
        empleado_id:             emp.id,
        fondo_apertura:          Number(apertura?.fondo)||0,
        efectivo_declarado:      Number(efectivoDec)||0,
        tarjeta_declarada:       Number(tarjetaDec)||0,
        transferencia_declarada: Number(transfDec)||0,
        comentario,
        tipo_corte:  tipoCierre,
        hora_desde:  horaDesde||undefined,
        hora_hasta:  horaHasta||undefined,
      })});
      const d = await r.json();
      if(d.ok){ cargar(); setTab('historial'); flash('✓ Cierre procesado correctamente'); }
      else flash('Error: '+d.msg,'err');
    } catch{ flash('Error al procesar','err'); }
    setGuardando(false);
  };

  const verDetalle = async (id:number) => {
    try {
      const r = await fetch(`${API}/api/cierres/${id}`,{headers:hdr()});
      const d = await r.json();
      if(d.ok) setDetalle(d.cierre);
    } catch{}
  };

  const buscarHistorial = async () => {
    try {
      const p = new URLSearchParams();
      if(filtFechaIni) p.append('fechaIni',filtFechaIni);
      if(filtFechaFin) p.append('fechaFin',filtFechaFin);
      if(filtEmpId)    p.append('empleado_id',filtEmpId);
      const r = await fetch(`${API}/api/cierres?${p}`,{headers:hdr()});
      const d = await r.json();
      if(d.ok) setCierres(d.cierres||[]);
    } catch{}
  };

  const efec = Number(efectivoDec||0);
  const tarj = Number(tarjetaDec||0);
  const tran = Number(transfDec||0);
  const totalDec = efec+tarj+tran;
  const difTot   = totalDec - Number(resumen?.total_ventas||0);
  const colDif   = difTot===0?C.verde:difTot>0?C.gold:C.rojo;

  return (
    <div style={{display:'flex',flexDirection:'column',height:'calc(100vh - 70px)',background:C.bg,overflow:'hidden'}}>

      {msg&&<div style={{position:'fixed',top:16,right:16,zIndex:9999,padding:'12px 20px',borderRadius:10,background:msgTipo==='ok'?`${C.verde}18`:`${C.rojo}18`,border:`1px solid ${msgTipo==='ok'?C.verde:C.rojo}`,color:msgTipo==='ok'?C.verde:C.rojo,fontSize:13,fontWeight:700,boxShadow:'0 4px 20px rgba(0,0,0,0.4)',maxWidth:360}}>{msg}</div>}

      {/* Header */}
      <div style={{padding:'14px 20px 0',borderBottom:`1px solid ${C.border}`,flexShrink:0,background:`linear-gradient(180deg,${C.panel},${C.bg})`}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10,flexWrap:'wrap',gap:8}}>
          <div style={{display:'flex',alignItems:'center',gap:12}}>
            <div style={{width:40,height:40,borderRadius:12,background:`linear-gradient(135deg,${C.acc},${C.acc2})`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:20}}>🧾</div>
            <div>
              <div style={{fontSize:18,fontWeight:900,color:C.texto,letterSpacing:-0.5}}>Cierres de Caja</div>
              <div style={{fontSize:11,color:C.sub}}>Cuadre diario de ventas e ingresos</div>
            </div>
          </div>
          <div style={{textAlign:'right'}}>
            <div style={{fontSize:22,fontWeight:900,color:C.acc}}>{horaActual}</div>
            <div style={{fontSize:11,color:C.sub}}>{fechaActual}</div>
          </div>
        </div>
        <div style={{display:'flex'}}>
          {([{k:'nuevo',l:'+ Nuevo cierre'},{k:'historial',l:'📋 Historial'}] as const).map(t=>(
            <button key={t.k} onClick={()=>setTab(t.k)}
              style={{padding:'9px 20px',border:'none',borderBottom:`2px solid ${tab===t.k?C.acc:'transparent'}`,background:'transparent',color:tab===t.k?C.acc:C.sub,fontWeight:700,fontSize:12,cursor:'pointer'}}>
              {t.l}
            </button>
          ))}
        </div>
      </div>

      {/* ══ NUEVO CIERRE ══ */}
      {tab==='nuevo'&&(
        <div style={{flex:1,overflowY:'auto',padding:'16px 20px'}}>

          {/* Pendientes */}
          {pendientes.length>0&&(
            <div style={{background:`${C.rojo}12`,border:`1px solid ${C.rojo}44`,borderRadius:12,padding:'14px 18px',marginBottom:14}}>
              <div style={{fontWeight:800,color:C.rojo,fontSize:13,marginBottom:8}}>
                ⚠️ {pendientes.length} cierre{pendientes.length>1?'s':''} pendiente{pendientes.length>1?'s':''} de días anteriores
              </div>
              {pendientes.map((p,i)=>(
                <div key={i} style={{display:'flex',justifyContent:'space-between',background:`${C.rojo}08`,borderRadius:8,padding:'8px 12px',fontSize:12,marginBottom:4}}>
                  <div>
                    <div style={{color:C.texto,fontWeight:600}}>{new Date(p.fecha+'T00:00:00').toLocaleDateString('es-SV',{weekday:'long',day:'2-digit',month:'long',year:'numeric'})}</div>
                    {p.empleado_nombre&&<div style={{color:C.sub,fontSize:10}}>Apertura: {p.empleado_nombre} · Fondo: {fmt(p.fondo)}</div>}
                  </div>
                  <span style={{fontSize:10,fontWeight:700,color:C.rojo,background:`${C.rojo}18`,padding:'3px 8px',borderRadius:6}}>Sin cierre</span>
                </div>
              ))}
            </div>
          )}

          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>

            {/* COLUMNA IZQUIERDA */}
            <div style={{display:'flex',flexDirection:'column',gap:12}}>

              {/* Apertura */}
              <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:'18px'}}>
                <div style={{fontWeight:800,color:C.texto,fontSize:14,marginBottom:12,display:'flex',alignItems:'center',gap:8}}>
                  <span>🔓</span> Apertura de caja
                </div>
                {apertura?(
                  <div style={{background:`${C.verde}10`,border:`1px solid ${C.verde}33`,borderRadius:10,padding:'14px 16px'}}>
                    <div style={{fontSize:10,color:C.sub,marginBottom:4,fontWeight:700,textTransform:'uppercase',letterSpacing:0.5}}>Fondo registrado</div>
                    <div style={{fontSize:28,fontWeight:900,color:C.verde}}>{fmt(apertura.fondo)}</div>
                    {apertura.empleado_nombre&&<div style={{fontSize:11,color:C.sub,marginTop:4}}>Por: {apertura.empleado_nombre}</div>}
                    <div style={{marginTop:8,fontSize:11,color:C.sub}}>💡 Fondo separado de las ventas</div>
                  </div>
                ):(
                  <div style={{fontSize:12,padding:'8px 0',display:'flex',alignItems:'center',gap:6,color:yaHayCierre?C.gold:C.rojo}}>
                    <span>{yaHayCierre?'🔒':'⚠'}</span>
                    {yaHayCierre?'Cierre del día registrado — nueva apertura mañana desde Cobrar':'Sin apertura — abre primero desde el módulo Cobrar'}
                  </div>
                )}
              </div>

              {/* Cierre completado o formulario */}
              {yaHayCierre?(
                <div style={{background:`${C.gold}12`,border:`1px solid ${C.gold}44`,borderRadius:14,padding:'28px 20px',textAlign:'center'}}>
                  <div style={{fontSize:32,marginBottom:10}}>🔒</div>
                  <div style={{fontWeight:800,color:C.gold,fontSize:16,marginBottom:8}}>Cierre del día completado</div>
                  <div style={{fontSize:12,color:C.sub}}>El sistema se desbloqueará mañana para una nueva apertura de caja</div>
                </div>
              ):(
                <>
                  {/* Tipo de cierre */}
                  <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:'18px'}}>
                    <div style={{fontWeight:800,color:C.texto,fontSize:14,marginBottom:14,display:'flex',alignItems:'center',gap:8}}>
                      <span>🔖</span> Tipo de cierre
                    </div>
                    <div style={{display:'flex',gap:8,marginBottom:14}}>
                      {([
                        {tipo:'corte_x'   as const,label:'Corte X',   icon:'🔁',desc:'Cierre parcial',disabled:estadoDia.tieneX},
                        {tipo:'corte_y'   as const,label:'Corte Y',   icon:'🔂',desc:'Segundo turno', disabled:!estadoDia.tieneX||estadoDia.tieneY},
                        {tipo:'cierre_dia'as const,label:'Cierre día', icon:'🔒',desc:'Un solo turno', disabled:estadoDia.tieneX},
                      ]).map(op=>(
                        <button key={op.tipo}
                          onClick={()=>{ if(!op.disabled) setTipoCierre(op.tipo); }}
                          disabled={op.disabled}
                          style={{flex:1,padding:'10px 6px',borderRadius:10,border:`1px solid ${tipoCierre===op.tipo?C.acc:C.border}`,background:tipoCierre===op.tipo?`${C.acc}18`:'transparent',color:op.disabled?C.sub:tipoCierre===op.tipo?C.acc:C.texto,cursor:op.disabled?'not-allowed':'pointer',textAlign:'center',opacity:op.disabled?0.5:1}}>
                          <div style={{fontSize:18,marginBottom:4}}>{op.icon}</div>
                          <div style={{fontWeight:700,fontSize:11}}>{op.label}</div>
                          <div style={{fontSize:9,color:C.sub,marginTop:2}}>{op.desc}</div>
                        </button>
                      ))}
                    </div>
                    <div style={{display:'flex',gap:6}}>
                      {[{l:'Corte X',done:estadoDia.tieneX},{l:'Corte Y',done:estadoDia.tieneY},{l:'Cierre día',done:estadoDia.tieneCierreDia}].map(s=>(
                        <div key={s.l} style={{fontSize:10,fontWeight:700,padding:'3px 10px',borderRadius:20,background:s.done?`${C.verde}18`:C.border,color:s.done?C.verde:C.sub,border:`1px solid ${s.done?C.verde:C.border}`}}>
                          {s.done?'✓':''} {s.l}
                        </div>
                      ))}
                    </div>
                    {(tipoCierre==='corte_x'||tipoCierre==='corte_y')&&(
                      <div style={{marginTop:12,display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
                        <div><label style={lbl}>Hora inicio turno</label><input type='time' value={horaDesde} onChange={e=>setHoraDesde(e.target.value)} style={inp}/></div>
                        <div><label style={lbl}>Hora fin turno</label><input type='time' value={horaHasta} onChange={e=>setHoraHasta(e.target.value)} style={inp}/></div>
                      </div>
                    )}
                  </div>

                  {/* Responsable */}
                  <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:'18px'}}>
                    <div style={{fontWeight:800,color:C.texto,fontSize:14,marginBottom:14,display:'flex',alignItems:'center',gap:8}}><span>👤</span> Responsable del cierre</div>
                    <label style={lbl}>Buscar empleado *</label>
                    <input value={buscarEmpCierre} onChange={e=>{setBuscarEmpCierre(e.target.value);setEmpCierre('');}} placeholder='Escribe nombre...' style={inp}/>
                    {buscarEmpCierre&&!empCierre&&(
                      <div style={{background:'#060b14',border:`1px solid ${C.border}`,borderRadius:8,marginTop:4,maxHeight:160,overflowY:'auto'}}>
                        {empleados.filter(e=>e.nombre.toLowerCase().includes(buscarEmpCierre.toLowerCase())).length===0
                          ?<div style={{padding:'10px 14px',fontSize:12,color:C.sub}}>Sin resultados</div>
                          :empleados.filter(e=>e.nombre.toLowerCase().includes(buscarEmpCierre.toLowerCase())).map(e=>(
                            <div key={e.id} onClick={()=>{setEmpCierre(String(e.id));setBuscarEmpCierre(e.nombre);}}
                              style={{padding:'10px 14px',cursor:'pointer',borderBottom:`1px solid ${C.border}`,display:'flex',justifyContent:'space-between'}}>
                              <div>
                                <div style={{fontSize:13,fontWeight:600,color:C.texto}}>{e.nombre}</div>
                                {e.cargo&&<div style={{fontSize:10,color:C.sub}}>{e.cargo}</div>}
                              </div>
                              <span style={{fontSize:10,color:C.acc,fontWeight:700}}>Seleccionar</span>
                            </div>
                          ))
                        }
                      </div>
                    )}
                    {empCierre&&<div style={{marginTop:5,fontSize:11,color:C.verde,fontWeight:600}}>✓ Empleado seleccionado</div>}
                  </div>

                  {/* Declaración */}
                  <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:'18px'}}>
                    <div style={{fontWeight:800,color:C.texto,fontSize:14,marginBottom:6,display:'flex',alignItems:'center',gap:8}}><span>💰</span> Declarar cobros físicos</div>
                    <div style={{fontSize:11,color:C.sub,marginBottom:14}}>Ingresa el monto que tienes físicamente</div>
                    <div style={{display:'flex',flexDirection:'column',gap:12}}>
                      {[
                        {k:'ef',l:'Efectivo en caja',  icon:'💵',val:efectivoDec, set:setEfectivoDec, sis:resumen?.efectivo_sistema||0},
                        {k:'ta',l:'Cobros con tarjeta', icon:'💳',val:tarjetaDec,  set:setTarjetaDec,  sis:resumen?.tarjeta_sistema||0},
                        {k:'tr',l:'Transferencias',     icon:'📱',val:transfDec,   set:setTransfDec,   sis:resumen?.transferencia_sistema||0},
                      ].map(m=>(
                        <div key={m.k}>
                          <div style={{display:'flex',justifyContent:'space-between',marginBottom:5}}>
                            <label style={{...lbl,marginBottom:0}}>{m.icon} {m.l}</label>
                            {resumen&&<span style={{fontSize:10,color:C.sub}}>Sistema: <strong style={{color:C.acc}}>{fmt(m.sis)}</strong></span>}
                          </div>
                          <input type='number' step='0.01' min='0' value={m.val} onChange={e=>m.set(e.target.value)} placeholder='0.00' style={inp}/>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Notas */}
                  <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:'18px'}}>
                    <label style={lbl}>📝 Notas / observaciones</label>
                    <textarea value={comentario} onChange={e=>setComentario(e.target.value)} placeholder='Observaciones...' rows={3} style={{...inp,resize:'vertical'}}/>
                  </div>

                  {/* Resumen + botón */}
                  <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:'18px'}}>
                    <div style={{display:'flex',justifyContent:'space-between',marginBottom:8,fontSize:13}}>
                      <span style={{color:C.sub}}>Total declarado</span>
                      <span style={{fontWeight:800,color:C.texto}}>{fmt(totalDec)}</span>
                    </div>
                    <div style={{display:'flex',justifyContent:'space-between',marginBottom:14,fontSize:13}}>
                      <span style={{color:C.sub}}>Total ventas sistema</span>
                      <span style={{fontWeight:800,color:C.acc}}>{fmt(resumen?.total_ventas||0)}</span>
                    </div>
                    {resumen&&(
                      <div style={{background:`${colDif}12`,border:`1px solid ${colDif}33`,borderRadius:10,padding:'12px 16px',display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14}}>
                        <span style={{fontWeight:700,color:colDif,fontSize:13}}>{difTot===0?'✓ Cuadre exacto':difTot>0?'▲ Sobrante':'▼ Faltante'}</span>
                        <span style={{fontWeight:900,fontSize:20,color:colDif}}>{difTot>=0?'+':''}{fmt(difTot)}</span>
                      </div>
                    )}
                    <button onClick={procesarCierre} disabled={guardando||!resumen}
                      style={{width:'100%',padding:'14px',borderRadius:11,border:'none',background:resumen?`linear-gradient(135deg,${C.acc},${C.acc2})`:C.border,color:resumen?'#fff':C.sub,fontWeight:800,fontSize:14,cursor:resumen?'pointer':'not-allowed'}}>
                      {guardando?'Procesando...':tipoCierre==='corte_x'?'✂️ Registrar Corte X':tipoCierre==='corte_y'?'✂️ Registrar Corte Y':'🔒 Cerrar caja del día'}
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* COLUMNA DERECHA */}
            <div style={{display:'flex',flexDirection:'column',gap:12}}>
              <div style={{display:'flex',gap:10,alignItems:'center',justifyContent:'space-between'}}>
                <div>
                  <div style={{fontWeight:800,color:C.texto,fontSize:14}}>📊 Resumen del sistema</div>
                  <div style={{fontSize:11,color:C.sub,marginTop:2}}>Ventas registradas hoy en cobrar</div>
                </div>
                <button onClick={actualizarVentas} disabled={cargandoRes}
                  style={{padding:'10px 18px',borderRadius:10,border:`1px solid ${C.acc}44`,background:`${C.acc}18`,color:C.acc,fontWeight:700,fontSize:12,cursor:'pointer',whiteSpace:'nowrap',flexShrink:0}}>
                  {cargandoRes?'⏳ Cargando...':'↻ Actualizar ventas'}
                </button>
              </div>

              {!resumen?(
                <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:'40px',textAlign:'center',color:C.sub}}>
                  <div style={{fontSize:40,opacity:0.15,marginBottom:8}}>📊</div>
                  <div style={{fontSize:13}}>Presiona el botón para cargar las ventas del día</div>
                </div>
              ):(
                <>
                  {/* Fondo vs ventas */}
                  {apertura&&(
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
                      <div style={{background:`${C.verde}10`,border:`1px solid ${C.verde}33`,borderRadius:10,padding:'12px',textAlign:'center'}}>
                        <div style={{fontSize:9,color:C.sub,fontWeight:700,textTransform:'uppercase',letterSpacing:0.5,marginBottom:4}}>Fondo apertura</div>
                        <div style={{fontSize:20,fontWeight:900,color:C.verde}}>{fmt(apertura.fondo)}</div>
                        <div style={{fontSize:9,color:C.sub,marginTop:2}}>No es venta</div>
                      </div>
                      <div style={{background:`${C.acc}10`,border:`1px solid ${C.acc}33`,borderRadius:10,padding:'12px',textAlign:'center'}}>
                        <div style={{fontSize:9,color:C.sub,fontWeight:700,textTransform:'uppercase',letterSpacing:0.5,marginBottom:4}}>Total + fondo</div>
                        <div style={{fontSize:20,fontWeight:900,color:C.acc}}>{fmt((apertura.fondo||0)+(resumen.total_ventas||0))}</div>
                        <div style={{fontSize:9,color:C.sub,marginTop:2}}>Lo que hay en caja</div>
                      </div>
                    </div>
                  )}

                  {/* Total cobrado */}
                  <div style={{background:`linear-gradient(135deg,${C.card},${C.panel})`,border:`1px solid ${C.acc}33`,borderRadius:14,padding:'18px'}}>
                    <div style={{textAlign:'center',marginBottom:12}}>
                      <div style={{fontSize:10,color:C.sub,fontWeight:700,textTransform:'uppercase',letterSpacing:1,marginBottom:4}}>Total cobrado del día</div>
                      <div style={{fontSize:30,fontWeight:900,color:C.acc}}>{fmt(resumen.total_ventas)}</div>
                      <div style={{fontSize:11,color:C.sub,marginTop:2}}>{resumen.num_ventas} transacciones</div>
                    </div>
                    {/* Desglose fiscal */}
                    <div style={{borderTop:`1px solid ${C.border}`,paddingTop:10,display:'flex',flexDirection:'column',gap:5}}>
                      <div style={{fontSize:9,color:C.sub,fontWeight:700,textTransform:'uppercase',letterSpacing:0.8,marginBottom:2}}>Desglose fiscal</div>
                      {resumen.total_cf>0&&(
                        <div style={{background:`${C.verde}08`,borderRadius:7,padding:'7px 10px'}}>
                          <div style={{display:'flex',justifyContent:'space-between',fontSize:11,marginBottom:2}}>
                            <span style={{color:C.sub,fontWeight:700}}>CF — Consumidor Final</span>
                            <span style={{color:C.verde,fontWeight:800}}>{fmt(resumen.total_cf)}</span>
                          </div>
                          <div style={{display:'flex',justifyContent:'space-between',fontSize:10,color:C.sub}}>
                            <span>Neto sin IVA: {fmt(resumen.neto_cf)}</span>
                            <span>IVA incluido: {fmt(resumen.iva_cf)}</span>
                          </div>
                        </div>
                      )}
                      {resumen.neto_ccf>0&&(
                        <div style={{background:`${C.acc2}08`,borderRadius:7,padding:'7px 10px'}}>
                          <div style={{display:'flex',justifyContent:'space-between',fontSize:11,marginBottom:2}}>
                            <span style={{color:C.sub,fontWeight:700}}>CCF — Crédito Fiscal</span>
                            <span style={{color:C.acc2,fontWeight:800}}>Base: {fmt(resumen.neto_ccf)}</span>
                          </div>
                          <div style={{display:'flex',justifyContent:'space-between',fontSize:10,color:C.sub}}>
                            <span>IVA aparte: {fmt(resumen.iva_ccf)}</span>
                            <span>Facturado: {fmt(resumen.total_ccf)}</span>
                          </div>
                        </div>
                      )}
                      <div style={{borderTop:`1px solid ${C.border}`,paddingTop:6,display:'flex',justifyContent:'space-between',fontSize:11}}>
                        <span style={{color:C.sub}}>Ventas netas (excl. IVA)</span>
                        <span style={{fontWeight:800,color:C.verde}}>{fmt(resumen.ventas_netas)}</span>
                      </div>
                      <div style={{display:'flex',justifyContent:'space-between',fontSize:11}}>
                        <span style={{color:C.sub}}>IVA total a declarar Hacienda</span>
                        <span style={{fontWeight:700,color:C.gold}}>{fmt(resumen.total_iva)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Tarjetas métodos */}
                  {[
                    {icon:'💵',label:'Efectivo',      sistema:resumen.efectivo_sistema,      declarado:efec, color:C.verde},
                    {icon:'💳',label:'Tarjeta',       sistema:resumen.tarjeta_sistema,       declarado:tarj, color:C.acc2},
                    {icon:'📱',label:'Transferencia', sistema:resumen.transferencia_sistema, declarado:tran, color:C.morado},
                  ].map(m=>{
                    const dif = m.declarado - m.sistema;
                    const cd  = dif===0?C.verde:dif>0?C.gold:C.rojo;
                    return (
                      <div key={m.label} style={{background:C.card,border:`1px solid ${m.color}33`,borderRadius:14,padding:'16px'}}>
                        <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:12}}>
                          <div style={{width:32,height:32,borderRadius:8,background:`${m.color}18`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:16}}>{m.icon}</div>
                          <div style={{fontWeight:700,color:C.texto,fontSize:13}}>{m.label}</div>
                        </div>
                        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:10}}>
                          <div style={{background:'#060b14',borderRadius:8,padding:'8px'}}>
                            <div style={{fontSize:9,color:C.sub,fontWeight:700,textTransform:'uppercase',marginBottom:3}}>Sistema</div>
                            <div style={{fontSize:16,fontWeight:900,color:m.color}}>{fmt(m.sistema)}</div>
                          </div>
                          <div style={{background:'#060b14',borderRadius:8,padding:'8px'}}>
                            <div style={{fontSize:9,color:C.sub,fontWeight:700,textTransform:'uppercase',marginBottom:3}}>Declarado</div>
                            <div style={{fontSize:16,fontWeight:900,color:C.texto}}>{fmt(m.declarado)}</div>
                          </div>
                        </div>
                        <div style={{background:`${cd}12`,border:`1px solid ${cd}33`,borderRadius:8,padding:'7px 12px',display:'flex',justifyContent:'space-between'}}>
                          <span style={{fontSize:11,color:cd,fontWeight:700}}>{dif===0?'✓ Cuadrado':dif>0?'▲ Sobrante':'▼ Faltante'}</span>
                          <span style={{fontSize:13,fontWeight:900,color:cd}}>{dif>=0?'+':''}{fmt(dif)}</span>
                        </div>
                      </div>
                    );
                  })}

                  {/* Resumen operaciones */}
                  <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:'16px'}}>
                    <div style={{fontWeight:800,color:C.texto,fontSize:13,marginBottom:12}}>📋 Resumen de operaciones</div>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'7px 0',borderBottom:`1px solid ${C.border}`,fontSize:12}}>
                      <span style={{color:C.sub}}>✂️ Servicios realizados</span>
                      <div style={{textAlign:'right'}}>
                        <div style={{fontWeight:700,color:C.acc}}>{resumen.num_servicios} servicios</div>
                        <div style={{fontSize:10,color:C.sub}}>{fmt(resumen.total_servicios)}</div>
                      </div>
                    </div>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'7px 0',borderBottom:`1px solid ${C.border}`,fontSize:12}}>
                      <span style={{color:C.sub}}>📦 Productos vendidos</span>
                      <div style={{textAlign:'right'}}>
                        <div style={{fontWeight:700,color:C.morado}}>{resumen.num_productos} productos</div>
                        <div style={{fontSize:10,color:C.sub}}>{fmt(resumen.total_productos)}</div>
                      </div>
                    </div>
                    {resumen.total_descuentos>0&&(
                      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'7px 0',borderBottom:`1px solid ${C.border}`,fontSize:12}}>
                        <span style={{color:C.sub}}>🏷️ Descuentos aplicados</span>
                        <div style={{textAlign:'right'}}>
                          <div style={{fontWeight:700,color:C.rojo}}>-{fmt(resumen.total_descuentos)}</div>
                          {resumen.descuentos_autorizados>0&&<div style={{fontSize:10,color:C.gold}}>{resumen.descuentos_autorizados} con PIN</div>}
                        </div>
                      </div>
                    )}
                    {resumen.puntos_canjeados>0&&(
                      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'7px 0',fontSize:12}}>
                        <span style={{color:C.sub}}>⭐ Puntos canjeados</span>
                        <div style={{textAlign:'right'}}>
                          <div style={{fontWeight:700,color:C.gold}}>{Number(resumen.puntos_canjeados).toLocaleString('es-SV')} pts</div>
                          <div style={{fontSize:10,color:C.sub}}>≈ {Math.floor(resumen.puntos_canjeados/configPuntos.puntos_por_servicio)} clientes</div>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══ HISTORIAL ══ */}
      {tab==='historial'&&(
        <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
          <div style={{padding:'12px 18px',borderBottom:`1px solid ${C.border}`,background:C.panel,flexShrink:0}}>
            <div style={{display:'flex',gap:10,flexWrap:'wrap',alignItems:'end'}}>
              <div>
                <label style={lbl}>Empleado</label>
                <select value={filtEmpId} onChange={e=>setFiltEmpId(e.target.value)} style={{...inp,width:180}}>
                  <option value=''>Todos</option>
                  {empleados.map(e=><option key={e.id} value={e.id}>{e.nombre}</option>)}
                </select>
              </div>
              <div><label style={lbl}>Desde</label><input type='date' value={filtFechaIni} onChange={e=>setFiltFechaIni(e.target.value)} style={{...inp,width:130}}/></div>
              <div><label style={lbl}>Hasta</label><input type='date' value={filtFechaFin} onChange={e=>setFiltFechaFin(e.target.value)} style={{...inp,width:130}}/></div>
              <button onClick={buscarHistorial} style={{padding:'10px 20px',borderRadius:9,border:'none',background:`linear-gradient(135deg,${C.acc},${C.acc2})`,color:'#fff',fontWeight:700,fontSize:12,cursor:'pointer'}}>🔍 Buscar</button>
              {(filtFechaIni||filtFechaFin||filtEmpId)&&(
                <button onClick={()=>{setFiltFechaIni('');setFiltFechaFin('');setFiltEmpId('');cargar();}} style={{padding:'10px 14px',borderRadius:9,border:`1px solid ${C.border}`,background:'transparent',color:C.sub,fontWeight:700,fontSize:12,cursor:'pointer'}}>Limpiar</button>
              )}
              <div style={{marginLeft:'auto',fontSize:11,color:C.sub}}>{cierres.length} cierre{cierres.length!==1?'s':''}</div>
            </div>
          </div>
          <div style={{flex:1,overflowY:'auto'}}>
            {cierres.length===0
              ?<div style={{textAlign:'center',padding:'60px',color:C.sub}}><div style={{fontSize:40,opacity:0.1,marginBottom:8}}>🧾</div><div>No hay cierres registrados</div></div>
              :<table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                <thead>
                  <tr style={{background:C.card,borderBottom:`2px solid ${C.border}`,position:'sticky',top:0,zIndex:1}}>
                    {['Fecha','Responsable','Fondo','Ventas','Declarado','Dif. ef.','Dif. ta.','Dif. total','Acciones'].map(h=>(
                      <th key={h} style={{padding:'10px 12px',textAlign:'left',color:C.sub,fontWeight:700,fontSize:10,whiteSpace:'nowrap'}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cierres.map((c,i)=>{
                    const dif = Number(c.diferencia_total);
                    const col = dif===0?C.verde:dif>0?C.gold:C.rojo;
                    return (
                      <tr key={c.id} style={{borderBottom:`1px solid ${C.border}`,background:i%2===0?'transparent':`${C.card}44`}}>
                        <td style={{padding:'10px 12px',color:C.texto,fontWeight:600,whiteSpace:'nowrap'}}>
                          {fmtFCorto(c.fecha)}
                          <div style={{fontSize:9,fontWeight:700,marginTop:2,color:c.tipo_corte==='corte_x'?C.gold:c.tipo_corte==='corte_y'?C.morado:C.acc}}>
                            {c.tipo_corte==='corte_x'?'✂️ Corte X':c.tipo_corte==='corte_y'?'✂️ Corte Y':'🔒 Cierre día'}
                          </div>
                          {c.hora_cierre&&<div style={{fontSize:9,color:C.sub}}>{c.hora_cierre}</div>}
                        </td>
                        <td style={{padding:'10px 12px',color:C.sub}}>{c.nombre_responsable}</td>
                        <td style={{padding:'10px 12px',color:C.sub}}>{fmt(c.fondo_apertura)}</td>
                        <td style={{padding:'10px 12px',color:C.acc,fontWeight:700}}>{fmt(c.total_ventas)}</td>
                        <td style={{padding:'10px 12px',color:C.texto,fontWeight:700}}>{fmt(c.total)}</td>
                        <td style={{padding:'10px 12px',fontWeight:700,color:Number(c.diferencia_efectivo)===0?C.verde:Number(c.diferencia_efectivo)>0?C.gold:C.rojo}}>
                          {Number(c.diferencia_efectivo)>=0?'+':''}{fmt(c.diferencia_efectivo)}
                        </td>
                        <td style={{padding:'10px 12px',fontWeight:700,color:Number(c.diferencia_tarjeta)===0?C.verde:Number(c.diferencia_tarjeta)>0?C.gold:C.rojo}}>
                          {Number(c.diferencia_tarjeta)>=0?'+':''}{fmt(c.diferencia_tarjeta)}
                        </td>
                        <td style={{padding:'10px 12px'}}>
                          <span style={{fontWeight:800,color:col,background:`${col}15`,padding:'3px 8px',borderRadius:6,fontSize:11}}>
                            {dif>=0?'+':''}{fmt(dif)}
                          </span>
                        </td>
                        <td style={{padding:'10px 12px'}}>
                          <div style={{display:'flex',gap:5}}>
                            <button onClick={()=>verDetalle(c.id)} style={{background:`${C.acc2}18`,border:`1px solid ${C.acc2}33`,borderRadius:7,padding:'5px 10px',color:C.acc2,cursor:'pointer',fontSize:11,fontWeight:700}}>Ver</button>
                            <button onClick={()=>generarPDF(c)} style={{background:`${C.morado}18`,border:`1px solid ${C.morado}33`,borderRadius:7,padding:'5px 10px',color:C.morado,cursor:'pointer',fontSize:11,fontWeight:700}}>PDF</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            }
          </div>
        </div>
      )}

      {/* ══ MODAL DETALLE ══ */}
      {detalle&&(
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.8)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:999}} onClick={()=>setDetalle(null)}>
          <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:16,width:620,maxHeight:'92vh',overflowY:'auto'}} onClick={e=>e.stopPropagation()}>
            <div style={{background:'linear-gradient(135deg,#0c1322,#1a2e4a)',padding:'20px 24px',borderRadius:'16px 16px 0 0'}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'start'}}>
                <div>
                  <div style={{fontSize:11,color:'#7a9abf',marginBottom:3}}>{detalle.salon_nombre||'Glamora Suites'}</div>
                  <div style={{fontSize:16,fontWeight:800,color:'#fff'}}>Cierre — {fmtF(detalle.fecha)}</div>
                  <div style={{fontSize:11,color:'#5a7a9f',marginTop:3}}>Responsable: {detalle.nombre_responsable}</div>
                </div>
                <div style={{display:'flex',gap:8}}>
                  <button onClick={()=>generarPDF(detalle)} style={{padding:'8px 14px',borderRadius:8,border:`1px solid ${C.acc}44`,background:`${C.acc}15`,color:C.acc,cursor:'pointer',fontWeight:700,fontSize:11}}>📄 PDF</button>
                  <button onClick={()=>setDetalle(null)} style={{background:'none',border:'none',color:'#5a7a9f',cursor:'pointer',fontSize:22,lineHeight:'1'}}>×</button>
                </div>
              </div>
            </div>
            <div style={{padding:'20px 24px',display:'flex',flexDirection:'column',gap:12}}>
              <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:'14px 16px'}}>
                <div style={{fontSize:10,color:C.sub,fontWeight:700,textTransform:'uppercase',letterSpacing:1,marginBottom:8}}>Apertura de caja</div>
                <div style={{display:'flex',justifyContent:'space-between',fontSize:13}}>
                  <span style={{color:C.sub}}>Fondo inicial</span>
                  <span style={{fontWeight:700,color:C.verde}}>{fmt(detalle.fondo_apertura)}</span>
                </div>
              </div>
              <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:'14px 16px'}}>
                <div style={{fontSize:10,color:C.sub,fontWeight:700,textTransform:'uppercase',letterSpacing:1,marginBottom:8}}>Ventas del día</div>
                {[
                  {l:`Total (${detalle.num_ventas} transacciones)`,v:detalle.total_ventas,c:C.acc},
                  {l:`Servicios (${detalle.num_servicios})`,v:detalle.total_servicios,c:C.verde},
                  {l:`Productos (${detalle.num_productos})`,v:detalle.total_productos,c:C.morado},
                ].filter(r=>Number(r.v)>0).map((r,i)=>(
                  <div key={i} style={{display:'flex',justifyContent:'space-between',padding:'6px 0',borderBottom:`1px solid ${C.border}`,fontSize:13}}>
                    <span style={{color:C.sub}}>{r.l}</span>
                    <span style={{fontWeight:700,color:r.c}}>{fmt(r.v)}</span>
                  </div>
                ))}
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8}}>
                {[
                  {icon:'💵',l:'Efectivo',   sis:detalle.total_efectivo_sistema,dec:detalle.efectivo,    dif:detalle.diferencia_efectivo,c:C.verde},
                  {icon:'💳',l:'Tarjeta',    sis:detalle.total_tarjeta_sistema, dec:detalle.tarjeta,     dif:detalle.diferencia_tarjeta, c:C.acc2},
                  {icon:'📱',l:'Transfer.',  sis:detalle.total_transf_sistema,  dec:detalle.transferencia,dif:detalle.diferencia_transf, c:C.morado},
                ].map((m,i)=>{
                  const dc=Number(m.dif)===0?C.verde:Number(m.dif)>0?C.gold:C.rojo;
                  return (
                    <div key={i} style={{background:'#060b14',border:`1px solid ${m.c}22`,borderRadius:10,padding:'12px',textAlign:'center'}}>
                      <div style={{fontSize:18,marginBottom:4}}>{m.icon}</div>
                      <div style={{fontSize:9,color:C.sub,fontWeight:700,marginBottom:6}}>{m.l}</div>
                      <div style={{fontSize:10,color:C.sub,marginBottom:2}}>Sis: {fmt(m.sis)}</div>
                      <div style={{fontSize:14,fontWeight:900,color:C.texto,marginBottom:5}}>{fmt(m.dec)}</div>
                      <div style={{fontSize:10,fontWeight:700,color:dc,background:`${dc}15`,borderRadius:6,padding:'2px 5px'}}>{Number(m.dif)>=0?'+':''}{fmt(m.dif)}</div>
                    </div>
                  );
                })}
              </div>
              <div style={{background:`${C.acc}10`,border:`1px solid ${C.acc}33`,borderRadius:12,padding:'14px 20px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <span style={{fontWeight:800,fontSize:14,color:C.texto}}>Total declarado</span>
                <span style={{fontWeight:900,fontSize:20,color:C.acc}}>{fmt(detalle.total)}</span>
              </div>
              {(()=>{const dif=Number(detalle.diferencia_total);const col=dif===0?C.verde:dif>0?C.gold:C.rojo;return(
                <div style={{background:`${col}10`,border:`1px solid ${col}33`,borderRadius:12,padding:'12px 18px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                  <span style={{fontWeight:700,color:col}}>{dif===0?'✓ Cuadre exacto':dif>0?'▲ Sobrante':'▼ Faltante'}</span>
                  <span style={{fontWeight:900,fontSize:18,color:col}}>{dif>=0?'+':''}{fmt(dif)}</span>
                </div>
              );})()}
              {detalle.comentario&&(
                <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:10,padding:'12px 16px',fontSize:12,color:C.sub}}>
                  <span style={{fontWeight:700,color:C.texto,marginRight:8}}>Notas:</span>{detalle.comentario}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}