'use client';
import React, { useState, useEffect, useCallback } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
const tok = () => typeof window==='undefined'?'':localStorage.getItem('token')||'';
const getSid = () => { try { const u=JSON.parse(localStorage.getItem('user')||'{}'); if(u.sucursal_id) return u.sucursal_id; const t=tok(); if(t) return JSON.parse(atob(t.split('.')[1])).sucursal_id||1; } catch{}; return 1; };
const getRol = () => { try { const t=tok(); if(t) return JSON.parse(atob(t.split('.')[1])).rol||'cajero'; } catch{}; return 'cajero'; };
const hdr = () => ({ Authorization:`Bearer ${tok()}`, 'Content-Type':'application/json' });

const C = { bg:'#0a0e1a', panel:'#0f1628', card:'#151d35', border:'#1e2d50', texto:'#e8eaf6', sub:'#4a6080', acc:'#00c9a7', acc2:'#3b82f6', gold:'#f59e0b', rojo:'#ef4444', verde:'#10b981', morado:'#8b5cf6' };
const inp = { width:'100%', padding:'9px 12px', background:'#0a0e1a', border:`1px solid #1e2d50`, borderRadius:8, color:'#e8eaf6', fontSize:13, outline:'none', boxSizing:'border-box' as const };
const lbl = { fontSize:10, color:'#4a6080', fontWeight:700 as const, display:'block' as const, marginBottom:4, textTransform:'uppercase' as const };

const UNIDADES = ['unidad','par','oz','ml','litro','kg','caja','rollo','tubo'];
const CAT_INSUMOS = ['General','Coloración','Uñas','Cabello','Maquillaje','Limpieza','Otros'];
const CAT_HERRAMIENTAS = ['General','Planchas y Secadores','Mobiliario','Uñas','Eléctrico','Otros'];
const ESTADOS_HERR = ['activo','dañado','baja'];

interface Insumo { id:number; nombre:string; descripcion?:string; categoria:string; unidad_medida:string; precio_compra:number; stock:number; stock_minimo:number; proveedor?:string; estado:boolean; stock_bajo?:boolean; }
interface Herramienta { id:number; nombre:string; descripcion?:string; categoria:string; marca?:string; modelo?:string; costo:number; fecha_compra?:string; estado:string; comentario_estado?:string; fecha_ult_mantenimiento?:string; fecha_prox_mantenimiento?:string; }
interface Servicio { id:number; servicio_nombre:string; categoria_nombre?:string; icono?:string; insumos?:{id:number;insumo_id:number;insumo_nombre:string;cantidad:number;unidad:string}[]; }
interface Stats { insumos:{total:number;stock_bajo:number;valor:number}; herramientas:{total:number;activas:number;dañadas:number;valor_total:number}; }

// ── MODAL INSUMO ──────────────────────────────────────────
function ModalInsumo({ insumo, onGuardar, onCerrar }:{ insumo:Insumo|null; onGuardar:(d:Partial<Insumo>)=>void; onCerrar:()=>void; }) {
  const [f,setF] = useState({ nombre:insumo?.nombre||'', descripcion:insumo?.descripcion||'', categoria:insumo?.categoria||'General', unidad_medida:insumo?.unidad_medida||'unidad', precio_compra:String(insumo?.precio_compra||''), stock:String(insumo?.stock||0), stock_minimo:String(insumo?.stock_minimo||0), proveedor:insumo?.proveedor||'' });
  const [err,setErr] = useState('');
  const enviar = () => { if(!f.nombre.trim()) return setErr('Nombre requerido'); setErr(''); onGuardar({ nombre:f.nombre, descripcion:f.descripcion||undefined, categoria:f.categoria, unidad_medida:f.unidad_medida, precio_compra:Number(f.precio_compra)||0, stock:Number(f.stock)||0, stock_minimo:Number(f.stock_minimo)||0, proveedor:f.proveedor||undefined }); };
  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:9999}} onClick={onCerrar}>
      <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:14,width:480,maxHeight:'92vh',overflowY:'auto',padding:24}} onClick={e=>e.stopPropagation()}>
        <div style={{fontWeight:800,fontSize:15,color:C.texto,marginBottom:18}}>{insumo?'✎ Editar insumo':'+ Nuevo insumo'}</div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
          <div style={{gridColumn:'span 2'}}><label style={lbl}>Nombre *</label><input value={f.nombre} onChange={e=>setF(p=>({...p,nombre:e.target.value}))} placeholder='Ej: Keratina brasileña' style={inp}/></div>
          <div><label style={lbl}>Categoría</label><select value={f.categoria} onChange={e=>setF(p=>({...p,categoria:e.target.value}))} style={inp}>{CAT_INSUMOS.map(c=><option key={c} value={c}>{c}</option>)}</select></div>
          <div><label style={lbl}>Unidad de medida</label><select value={f.unidad_medida} onChange={e=>setF(p=>({...p,unidad_medida:e.target.value}))} style={inp}>{UNIDADES.map(u=><option key={u} value={u}>{u}</option>)}</select></div>
          <div><label style={lbl}>Precio de compra $</label><input type='number' step='0.01' min='0' value={f.precio_compra} onChange={e=>setF(p=>({...p,precio_compra:e.target.value}))} placeholder='0.00' style={inp}/></div>
          <div><label style={lbl}>Proveedor</label><input value={f.proveedor} onChange={e=>setF(p=>({...p,proveedor:e.target.value}))} placeholder='Nombre del proveedor' style={inp}/></div>
          <div><label style={lbl}>Stock actual</label><input type='number' min='0' value={f.stock} onChange={e=>setF(p=>({...p,stock:e.target.value}))} style={inp}/></div>
          <div><label style={lbl}>Stock mínimo (alerta)</label><input type='number' min='0' value={f.stock_minimo} onChange={e=>setF(p=>({...p,stock_minimo:e.target.value}))} style={inp}/></div>
          <div style={{gridColumn:'span 2'}}><label style={lbl}>Descripción</label><textarea value={f.descripcion} onChange={e=>setF(p=>({...p,descripcion:e.target.value}))} rows={2} placeholder='Descripción...' style={{...inp,resize:'vertical' as const}}/></div>
        </div>
        {err&&<div style={{marginTop:8,padding:'7px 12px',borderRadius:7,background:`${C.rojo}18`,color:C.rojo,fontSize:12,fontWeight:700}}>{err}</div>}
        <div style={{display:'flex',gap:8,marginTop:16}}>
          <button onClick={onCerrar} style={{flex:1,padding:'10px',borderRadius:9,border:`1px solid ${C.border}`,background:'transparent',color:C.sub,cursor:'pointer',fontWeight:600}}>Cancelar</button>
          <button onClick={enviar} style={{flex:2,padding:'10px',borderRadius:9,border:'none',background:`linear-gradient(135deg,${C.acc},${C.acc2})`,color:'#fff',cursor:'pointer',fontWeight:700}}>{insumo?'✓ Guardar':'✓ Crear'}</button>
        </div>
      </div>
    </div>
  );
}

// ── MODAL HERRAMIENTA ─────────────────────────────────────
function ModalHerramienta({ herr, onGuardar, onCerrar }:{ herr:Herramienta|null; onGuardar:(d:Partial<Herramienta>)=>void; onCerrar:()=>void; }) {
  const [f,setF] = useState({ nombre:herr?.nombre||'', descripcion:herr?.descripcion||'', categoria:herr?.categoria||'General', marca:herr?.marca||'', modelo:herr?.modelo||'', costo:String(herr?.costo||''), fecha_compra:herr?.fecha_compra?.substring(0,10)||'', estado:herr?.estado||'activo', comentario_estado:herr?.comentario_estado||'', fecha_ult_mantenimiento:herr?.fecha_ult_mantenimiento?.substring(0,10)||'', fecha_prox_mantenimiento:herr?.fecha_prox_mantenimiento?.substring(0,10)||'' });
  const [err,setErr] = useState('');
  const enviar = () => { if(!f.nombre.trim()) return setErr('Nombre requerido'); setErr(''); onGuardar({ nombre:f.nombre, descripcion:f.descripcion||undefined, categoria:f.categoria, marca:f.marca||undefined, modelo:f.modelo||undefined, costo:Number(f.costo)||0, fecha_compra:f.fecha_compra||undefined, estado:f.estado, comentario_estado:f.comentario_estado||undefined, fecha_ult_mantenimiento:f.fecha_ult_mantenimiento||undefined, fecha_prox_mantenimiento:f.fecha_prox_mantenimiento||undefined }); };
  const colEstado = (e:string) => e==='activo'?C.verde:e==='dañado'?C.gold:C.rojo;
  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:9999}} onClick={onCerrar}>
      <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:14,width:500,maxHeight:'92vh',overflowY:'auto',padding:24}} onClick={e=>e.stopPropagation()}>
        <div style={{fontWeight:800,fontSize:15,color:C.texto,marginBottom:18}}>{herr?'✎ Editar herramienta':'+ Nueva herramienta'}</div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
          <div style={{gridColumn:'span 2'}}><label style={lbl}>Nombre *</label><input value={f.nombre} onChange={e=>setF(p=>({...p,nombre:e.target.value}))} placeholder='Ej: Plancha GHD Gold' style={inp}/></div>
          <div><label style={lbl}>Categoría</label><select value={f.categoria} onChange={e=>setF(p=>({...p,categoria:e.target.value}))} style={inp}>{CAT_HERRAMIENTAS.map(c=><option key={c} value={c}>{c}</option>)}</select></div>
          <div><label style={lbl}>Estado</label>
            <div style={{display:'flex',gap:6}}>
              {ESTADOS_HERR.map(est=>(
                <button key={est} onClick={()=>setF(p=>({...p,estado:est}))} style={{flex:1,padding:'8px 4px',borderRadius:7,border:`1px solid ${f.estado===est?colEstado(est):C.border}`,background:f.estado===est?`${colEstado(est)}18`:'transparent',color:f.estado===est?colEstado(est):C.sub,cursor:'pointer',fontSize:11,fontWeight:700,textTransform:'capitalize' as const}}>{est}</button>
              ))}
            </div>
          </div>
          {f.estado!=='activo'&&<div style={{gridColumn:'span 2'}}><label style={lbl}>Comentario de estado</label><input value={f.comentario_estado} onChange={e=>setF(p=>({...p,comentario_estado:e.target.value}))} placeholder='Ej: Se quemó el motor...' style={inp}/></div>}
          <div><label style={lbl}>Marca</label><input value={f.marca} onChange={e=>setF(p=>({...p,marca:e.target.value}))} placeholder='GHD, Wella...' style={inp}/></div>
          <div><label style={lbl}>Modelo</label><input value={f.modelo} onChange={e=>setF(p=>({...p,modelo:e.target.value}))} placeholder='Gold Series...' style={inp}/></div>
          <div><label style={lbl}>Costo $</label><input type='number' step='0.01' min='0' value={f.costo} onChange={e=>setF(p=>({...p,costo:e.target.value}))} placeholder='0.00' style={inp}/></div>
          <div><label style={lbl}>Fecha de compra</label><input type='date' value={f.fecha_compra} onChange={e=>setF(p=>({...p,fecha_compra:e.target.value}))} style={inp}/></div>
          <div><label style={lbl}>Último mantenimiento</label><input type='date' value={f.fecha_ult_mantenimiento} onChange={e=>setF(p=>({...p,fecha_ult_mantenimiento:e.target.value}))} style={inp}/></div>
          <div><label style={lbl}>Próximo mantenimiento</label><input type='date' value={f.fecha_prox_mantenimiento} onChange={e=>setF(p=>({...p,fecha_prox_mantenimiento:e.target.value}))} style={inp}/></div>
          <div style={{gridColumn:'span 2'}}><label style={lbl}>Descripción</label><textarea value={f.descripcion} onChange={e=>setF(p=>({...p,descripcion:e.target.value}))} rows={2} placeholder='Descripción...' style={{...inp,resize:'vertical' as const}}/></div>
        </div>
        {err&&<div style={{marginTop:8,padding:'7px 12px',borderRadius:7,background:`${C.rojo}18`,color:C.rojo,fontSize:12,fontWeight:700}}>{err}</div>}
        <div style={{display:'flex',gap:8,marginTop:16}}>
          <button onClick={onCerrar} style={{flex:1,padding:'10px',borderRadius:9,border:`1px solid ${C.border}`,background:'transparent',color:C.sub,cursor:'pointer',fontWeight:600}}>Cancelar</button>
          <button onClick={enviar} style={{flex:2,padding:'10px',borderRadius:9,border:'none',background:`linear-gradient(135deg,${C.acc},${C.acc2})`,color:'#fff',cursor:'pointer',fontWeight:700}}>{herr?'✓ Guardar':'✓ Crear'}</button>
        </div>
      </div>
    </div>
  );
}

// ── MODAL AJUSTE STOCK INSUMO ─────────────────────────────
function ModalStockInsumo({ insumo, onGuardar, onCerrar }:{ insumo:Insumo; onGuardar:(tipo:string,cant:number,motivo:string)=>void; onCerrar:()=>void; }) {
  const [tipo,setTipo] = useState<'entrada'|'salida'>('entrada');
  const [cant,setCant] = useState('');
  const [motivo,setMotivo] = useState('');
  const final = tipo==='entrada'?insumo.stock+(Number(cant)||0):Math.max(0,insumo.stock-(Number(cant)||0));
  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:9999}} onClick={onCerrar}>
      <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:14,width:340,padding:24}} onClick={e=>e.stopPropagation()}>
        <div style={{fontWeight:800,fontSize:15,color:C.texto,marginBottom:4}}>📦 Ajustar stock</div>
        <div style={{fontSize:12,color:C.sub,marginBottom:14}}>{insumo.nombre} · Stock: <strong style={{color:C.acc}}>{insumo.stock} {insumo.unidad_medida}</strong></div>
        <div style={{display:'flex',gap:8,marginBottom:12}}>
          {(['entrada','salida'] as const).map(t=>(
            <button key={t} onClick={()=>setTipo(t)} style={{flex:1,padding:'8px',borderRadius:8,border:`1px solid ${tipo===t?(t==='entrada'?C.verde:C.rojo):C.border}`,background:tipo===t?(t==='entrada'?`${C.verde}18`:`${C.rojo}18`):'transparent',color:tipo===t?(t==='entrada'?C.verde:C.rojo):C.sub,cursor:'pointer',fontWeight:700,fontSize:12}}>
              {t==='entrada'?'↑ Entrada':'↓ Salida'}
            </button>
          ))}
        </div>
        <label style={lbl}>Cantidad ({insumo.unidad_medida})</label>
        <input type='number' min='0.01' step='0.01' value={cant} onChange={e=>setCant(e.target.value)} placeholder='0' style={{...inp,marginBottom:10}}/>
        <label style={lbl}>Motivo</label>
        <input value={motivo} onChange={e=>setMotivo(e.target.value)} placeholder='Ej: Compra a proveedor...' style={{...inp,marginBottom:12}}/>
        {cant&&Number(cant)>0&&<div style={{background:`${C.acc}12`,border:`1px solid ${C.acc}33`,borderRadius:8,padding:'8px 12px',marginBottom:12,fontSize:12,color:C.sub}}>Stock después: <strong style={{color:C.acc}}>{final} {insumo.unidad_medida}</strong></div>}
        <div style={{display:'flex',gap:8}}>
          <button onClick={onCerrar} style={{flex:1,padding:'10px',borderRadius:9,border:`1px solid ${C.border}`,background:'transparent',color:C.sub,cursor:'pointer',fontWeight:600}}>Cancelar</button>
          <button onClick={()=>Number(cant)>0&&onGuardar(tipo,Number(cant),motivo)} disabled={!cant||Number(cant)<=0} style={{flex:2,padding:'10px',borderRadius:9,border:'none',background:Number(cant)>0?`linear-gradient(135deg,${C.acc},${C.acc2})`:C.card,color:Number(cant)>0?'#fff':C.sub,cursor:Number(cant)>0?'pointer':'not-allowed',fontWeight:700}}>✓ Confirmar</button>
        </div>
      </div>
    </div>
  );
}

// ── COMPONENTE PRINCIPAL ──────────────────────────────────
export default function ModuloInventario() {
  const rol         = getRol();
  const esAdmin     = ['admin','superadmin'].includes(rol);
  const puedeEditar = ['admin','superadmin','gerente'].includes(rol);

  const [tab,        setTab]        = useState<'insumos'|'herramientas'|'productos'|'vinculacion'>('insumos');
  const [insumos,    setInsumos]    = useState<Insumo[]>([]);
  const [productos,  setProductos]  = useState<{id:number;nombre:string;categoria_nombre?:string;categoria_icono?:string;precio_venta:number;precio_compra:number;stock:number;stock_minimo:number;estado:boolean}[]>([]);
  const [herramientas,setHerramientas] = useState<Herramienta[]>([]);
  const [servicios,  setServicios]  = useState<Servicio[]>([]);
  const [stats,      setStats]      = useState<Stats|null>(null);
  const [cargando,   setCargando]   = useState(true);
  const [buscar,     setBuscar]     = useState('');
  const [filtCat,    setFiltCat]    = useState('');
  const [filtEstado, setFiltEstado] = useState('');
  const [modalInsumo,setModalInsumo]= useState<Insumo|null|'nuevo'>(null);
  const [modalHerr,  setModalHerr]  = useState<Herramienta|null|'nuevo'>(null);
  const [modalStock, setModalStock] = useState<Insumo|null>(null);
  const [insumoVinc, setInsumoVinc] = useState<number|null>(null);
  const [cantVinc,   setCantVinc]   = useState('1');
  const [srvVinc,    setSrvVinc]    = useState<number|null>(null);
  const [msg,        setMsg]        = useState('');

  const flash = (m:string) => { setMsg(m); setTimeout(()=>setMsg(''),3500); };

  const cargar = useCallback(async()=>{
    setCargando(true);
    try {
      const [rI,rH,rS,rP] = await Promise.all([
        fetch(`${API}/api/inventario/insumos`,{headers:hdr()}),
        fetch(`${API}/api/inventario/herramientas`,{headers:hdr()}),
        fetch(`${API}/api/inventario/stats`,{headers:hdr()}),
        fetch(`${API}/api/productos?todos=true`,{headers:hdr()}),
      ]);
      const [dI,dH,dS,dP] = await Promise.all([rI.json(),rH.json(),rS.json(),rP.json()]);
      if(dI.ok) setInsumos(dI.insumos||[]);
      if(dH.ok) setHerramientas(dH.herramientas||[]);
      if(dS.ok) setStats(dS.stats);
      if(dP.ok) setProductos(dP.productos||[]);
    } catch(e){ console.error(e); }
    setCargando(false);
  },[]);

  const cargarServicios = useCallback(async()=>{
    try {
      const r = await fetch(`${API}/api/inventario/servicios-insumos`,{headers:hdr()});
      const d = await r.json();
      if(d.ok) setServicios(d.servicios||[]);
    } catch(e){ console.error(e); }
  },[]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{ cargar(); },[]);
  useEffect(()=>{ if(tab==='vinculacion') cargarServicios(); },[tab,cargarServicios]);

  const guardarInsumo = async (datos:Partial<Insumo>) => {
    try {
      const esEdit = modalInsumo&&modalInsumo!=='nuevo';
      const url = esEdit?`${API}/api/inventario/insumos/${(modalInsumo as Insumo).id}`:`${API}/api/inventario/insumos`;
      const r = await fetch(url,{method:esEdit?'PUT':'POST',headers:hdr(),body:JSON.stringify(datos)});
      const d = await r.json();
      if(d.ok){ setModalInsumo(null); cargar(); flash('✓ Insumo guardado'); }
      else flash('❌ '+d.msg);
    } catch{ flash('❌ Error'); }
  };

  const guardarHerramienta = async (datos:Partial<Herramienta>) => {
    try {
      const esEdit = modalHerr&&modalHerr!=='nuevo';
      const url = esEdit?`${API}/api/inventario/herramientas/${(modalHerr as Herramienta).id}`:`${API}/api/inventario/herramientas`;
      const r = await fetch(url,{method:esEdit?'PUT':'POST',headers:hdr(),body:JSON.stringify(datos)});
      const d = await r.json();
      if(d.ok){ setModalHerr(null); cargar(); flash('✓ Herramienta guardada'); }
      else flash('❌ '+d.msg);
    } catch{ flash('❌ Error'); }
  };

  const ajustarStock = async (tipo:string, cant:number, motivo:string) => {
    if(!modalStock) return;
    try {
      const r = await fetch(`${API}/api/inventario/insumos/${modalStock.id}/stock`,{method:'POST',headers:hdr(),body:JSON.stringify({tipo,cantidad:cant,motivo})});
      const d = await r.json();
      if(d.ok){ setModalStock(null); cargar(); flash('✓ Stock actualizado'); }
      else flash('❌ '+d.msg);
    } catch{ flash('❌ Error'); }
  };

  const vincular = async (servicio_id:number) => {
    if(!insumoVinc||!cantVinc) return;
    try {
      const r = await fetch(`${API}/api/inventario/vincular`,{method:'POST',headers:hdr(),body:JSON.stringify({servicio_id,insumo_id:insumoVinc,cantidad:Number(cantVinc)})});
      const d = await r.json();
      if(d.ok){ cargarServicios(); flash('✓ Insumo vinculado al servicio'); setInsumoVinc(null); setCantVinc('1'); }
      else flash('❌ '+d.msg);
    } catch{ flash('❌ Error'); }
  };

  const desvincular = async (id:number) => {
    try {
      await fetch(`${API}/api/inventario/vincular/${id}`,{method:'DELETE',headers:hdr()});
      cargarServicios(); flash('✓ Insumo desvinculado');
    } catch{ flash('❌ Error'); }
  };

  const insumosFilt = insumos.filter(i=>{
    if(filtCat&&i.categoria!==filtCat) return false;
    if(buscar&&!i.nombre.toLowerCase().includes(buscar.toLowerCase())) return false;
    return true;
  });

  const herrFilt = herramientas.filter(h=>{
    if(filtEstado&&h.estado!==filtEstado) return false;
    if(filtCat&&h.categoria!==filtCat) return false;
    if(buscar&&!h.nombre.toLowerCase().includes(buscar.toLowerCase())) return false;
    return true;
  });

  const colEstado = (e:string) => e==='activo'?C.verde:e==='dañado'?C.gold:C.rojo;

  return (
    <div style={{display:'flex',flexDirection:'column',height:'calc(100vh - 70px)',background:C.bg,overflow:'hidden'}}>

      {msg&&<div style={{position:'fixed',top:16,right:16,zIndex:9999,padding:'10px 18px',borderRadius:9,background:msg.startsWith('✓')?`${C.verde}22`:`${C.rojo}22`,border:`1px solid ${msg.startsWith('✓')?C.verde:C.rojo}`,color:msg.startsWith('✓')?C.verde:C.rojo,fontSize:13,fontWeight:700,boxShadow:'0 4px 20px rgba(0,0,0,0.3)'}}>{msg}</div>}

      {/* Header */}
      <div style={{padding:'14px 20px',borderBottom:`1px solid ${C.border}`,flexShrink:0}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:10,marginBottom:12}}>
          <div>
            <div style={{fontSize:20,fontWeight:800,color:C.texto}}>📦 Inventario</div>
            <div style={{fontSize:12,color:C.sub}}>Insumos, herramientas y activos del salón</div>
          </div>
          {puedeEditar&&(
            <button onClick={()=>tab==='insumos'?setModalInsumo('nuevo'):tab==='herramientas'?setModalHerr('nuevo'):null}
              style={{background:`linear-gradient(135deg,${C.acc},${C.acc2})`,border:'none',borderRadius:9,padding:'10px 20px',color:'#fff',fontWeight:700,fontSize:13,cursor:'pointer',display:(tab==='vinculacion'||tab==='productos')?'none':'block'}}>
              + {tab==='insumos'?'Nuevo insumo':'Nueva herramienta'}
            </button>
          )}
        </div>

        {/* Stats */}
        {stats&&(
          <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:12}}>
            {[
              {label:'Insumos',       val:stats.insumos.total,                                    color:C.acc2},
              {label:'Stock bajo',    val:stats.insumos.stock_bajo,                               color:Number(stats.insumos.stock_bajo)>0?C.rojo:C.sub},
              {label:'Valor insumos', val:'$'+Number(stats.insumos.valor).toFixed(2),             color:C.gold},
              {label:'Herramientas',  val:stats.herramientas.total,                               color:C.morado},
              {label:'Activas',       val:stats.herramientas.activas,                             color:C.verde},
              {label:'Dañadas',       val:stats.herramientas.dañadas,                             color:Number(stats.herramientas.dañadas)>0?C.gold:C.sub},
              {label:'Valor activos', val:'$'+Number(stats.herramientas.valor_total).toFixed(2),  color:C.gold},
            ].map(s=>(
              <div key={s.label} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:9,padding:'7px 12px',minWidth:100}}>
                <div style={{fontSize:9,color:C.sub,fontWeight:700,textTransform:'uppercase' as const}}>{s.label}</div>
                <div style={{fontSize:16,fontWeight:800,color:s.color,marginTop:1}}>{s.val}</div>
              </div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div style={{display:'flex',borderBottom:`1px solid ${C.border}`}}>
          {([
            {k:'insumos',     label:'🧴 Insumos'},
            {k:'herramientas',label:'🔧 Herramientas'},
            {k:'productos',   label:'📦 Productos'},
            {k:'vinculacion', label:'🔗 Insumos por servicio'},
          ] as const).map(t=>(
            <button key={t.k} onClick={()=>{ setTab(t.k); setBuscar(''); setFiltCat(''); setFiltEstado(''); }}
              style={{padding:'9px 18px',border:'none',borderBottom:`2px solid ${tab===t.k?C.acc:'transparent'}`,background:'transparent',color:tab===t.k?C.acc:C.sub,fontWeight:700,fontSize:12,cursor:'pointer',whiteSpace:'nowrap' as const}}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── TAB INSUMOS ── */}
      {tab==='insumos'&&(
        <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
          <div style={{padding:'9px 14px',borderBottom:`1px solid ${C.border}`,flexShrink:0,display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
            <input value={buscar} onChange={e=>setBuscar(e.target.value)} placeholder='🔍 Buscar insumo...'
              style={{flex:1,minWidth:150,padding:'7px 11px',background:C.card,border:`1px solid ${C.border}`,borderRadius:7,color:C.texto,fontSize:12,outline:'none'}}/>
            <select value={filtCat} onChange={e=>setFiltCat(e.target.value)} style={{padding:'7px 10px',background:C.card,border:`1px solid ${C.border}`,borderRadius:7,color:C.sub,fontSize:12,outline:'none'}}>
              <option value=''>Todas las categorías</option>
              {CAT_INSUMOS.map(c=><option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div style={{flex:1,overflowY:'auto'}}>
            {cargando?<div style={{textAlign:'center',padding:'50px',color:C.sub}}>Cargando...</div>
            :insumosFilt.length===0?<div style={{textAlign:'center',padding:'50px',color:C.sub}}><div style={{fontSize:36,opacity:0.2,marginBottom:8}}>🧴</div><div>No hay insumos</div></div>
            :<table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
              <thead>
                <tr style={{background:C.card,borderBottom:`2px solid ${C.border}`,position:'sticky' as const,top:0,zIndex:1}}>
                  {['Insumo','Categoría','Unidad','P.Compra','Stock','Stock mín.','Proveedor','Estado','Acciones'].map(h=>(
                    <th key={h} style={{padding:'9px 11px',textAlign:'left',color:C.sub,fontWeight:700,fontSize:11,whiteSpace:'nowrap' as const}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {insumosFilt.map((ins,i)=>(
                  <tr key={ins.id} style={{borderBottom:`1px solid ${C.border}`,background:i%2===0?'transparent':`${C.card}44`}}>
                    <td style={{padding:'9px 11px',fontWeight:700,color:C.texto}}>{ins.nombre}</td>
                    <td style={{padding:'9px 11px',color:C.sub}}>{ins.categoria}</td>
                    <td style={{padding:'9px 11px',color:C.sub}}>{ins.unidad_medida}</td>
                    <td style={{padding:'9px 11px',color:C.sub,whiteSpace:'nowrap' as const}}>${Number(ins.precio_compra).toFixed(2)}</td>
                    <td style={{padding:'9px 11px'}}>
                      <span style={{fontWeight:700,color:ins.stock_bajo?C.rojo:C.verde}}>{ins.stock}</span>
                      {ins.stock_bajo&&<span style={{fontSize:9,color:C.rojo,marginLeft:3}}>⚠</span>}
                    </td>
                    <td style={{padding:'9px 11px',color:C.sub}}>{ins.stock_minimo}</td>
                    <td style={{padding:'9px 11px',color:C.sub}}>{ins.proveedor||'—'}</td>
                    <td style={{padding:'9px 11px'}}><span style={{fontSize:10,fontWeight:700,padding:'2px 7px',borderRadius:5,background:ins.estado?`${C.verde}18`:`${C.rojo}18`,color:ins.estado?C.verde:C.rojo}}>{ins.estado?'Activo':'Inactivo'}</span></td>
                    <td style={{padding:'9px 11px'}}>
                      <div style={{display:'flex',gap:4}}>
                        {puedeEditar&&<>
                          <button onClick={()=>setModalInsumo(ins)} style={{background:`${C.acc2}18`,border:`1px solid ${C.acc2}33`,borderRadius:6,padding:'5px 8px',color:C.acc2,cursor:'pointer',fontSize:11,fontWeight:700}}>✎</button>
                          <button onClick={()=>setModalStock(ins)} style={{background:`${C.gold}18`,border:`1px solid ${C.gold}33`,borderRadius:6,padding:'5px 8px',color:C.gold,cursor:'pointer',fontSize:11,fontWeight:700}}>📦</button>
                        </>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>}
          </div>
        </div>
      )}

      {/* ── TAB HERRAMIENTAS ── */}
      {tab==='herramientas'&&(
        <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
          <div style={{padding:'9px 14px',borderBottom:`1px solid ${C.border}`,flexShrink:0,display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
            <input value={buscar} onChange={e=>setBuscar(e.target.value)} placeholder='🔍 Buscar herramienta...'
              style={{flex:1,minWidth:150,padding:'7px 11px',background:C.card,border:`1px solid ${C.border}`,borderRadius:7,color:C.texto,fontSize:12,outline:'none'}}/>
            <select value={filtCat} onChange={e=>setFiltCat(e.target.value)} style={{padding:'7px 10px',background:C.card,border:`1px solid ${C.border}`,borderRadius:7,color:C.sub,fontSize:12,outline:'none'}}>
              <option value=''>Todas las categorías</option>
              {CAT_HERRAMIENTAS.map(c=><option key={c} value={c}>{c}</option>)}
            </select>
            <select value={filtEstado} onChange={e=>setFiltEstado(e.target.value)} style={{padding:'7px 10px',background:C.card,border:`1px solid ${C.border}`,borderRadius:7,color:C.sub,fontSize:12,outline:'none'}}>
              <option value=''>Todos los estados</option>
              {ESTADOS_HERR.map(e=><option key={e} value={e} style={{textTransform:'capitalize'}}>{e}</option>)}
            </select>
          </div>
          <div style={{flex:1,overflowY:'auto'}}>
            {herrFilt.length===0?<div style={{textAlign:'center',padding:'50px',color:C.sub}}><div style={{fontSize:36,opacity:0.2,marginBottom:8}}>🔧</div><div>No hay herramientas</div></div>
            :<table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
              <thead>
                <tr style={{background:C.card,borderBottom:`2px solid ${C.border}`,position:'sticky' as const,top:0,zIndex:1}}>
                  {['Herramienta','Categoría','Marca/Modelo','Costo','F.Compra','Prox.Mant.','Estado','Acciones'].map(h=>(
                    <th key={h} style={{padding:'9px 11px',textAlign:'left',color:C.sub,fontWeight:700,fontSize:11,whiteSpace:'nowrap' as const}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {herrFilt.map((h,i)=>{
                  const proxMant = h.fecha_prox_mantenimiento;
                  const venceMant = proxMant&&new Date(proxMant)<=new Date();
                  return (
                    <tr key={h.id} style={{borderBottom:`1px solid ${C.border}`,background:i%2===0?'transparent':`${C.card}44`}}>
                      <td style={{padding:'9px 11px'}}>
                        <div style={{fontWeight:700,color:C.texto}}>{h.nombre}</div>
                        {h.comentario_estado&&<div style={{fontSize:10,color:C.sub}}>{h.comentario_estado}</div>}
                      </td>
                      <td style={{padding:'9px 11px',color:C.sub}}>{h.categoria}</td>
                      <td style={{padding:'9px 11px',color:C.sub}}>{[h.marca,h.modelo].filter(Boolean).join(' / ')||'—'}</td>
                      <td style={{padding:'9px 11px',color:C.gold,fontWeight:700,whiteSpace:'nowrap' as const}}>${Number(h.costo).toFixed(2)}</td>
                      <td style={{padding:'9px 11px',color:C.sub,fontSize:11}}>{h.fecha_compra?.substring(0,10)||'—'}</td>
                      <td style={{padding:'9px 11px'}}>
                        {proxMant?<span style={{fontSize:11,color:venceMant?C.rojo:C.sub,fontWeight:venceMant?700:400}}>{proxMant.substring(0,10)}{venceMant&&' ⚠'}</span>:<span style={{color:C.sub,fontSize:11}}>—</span>}
                      </td>
                      <td style={{padding:'9px 11px'}}>
                        <span style={{fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:5,background:`${colEstado(h.estado)}18`,color:colEstado(h.estado),textTransform:'capitalize' as const}}>{h.estado}</span>
                      </td>
                      <td style={{padding:'9px 11px'}}>
                        {puedeEditar&&<button onClick={()=>setModalHerr(h)} style={{background:`${C.acc2}18`,border:`1px solid ${C.acc2}33`,borderRadius:6,padding:'5px 8px',color:C.acc2,cursor:'pointer',fontSize:11,fontWeight:700}}>✎</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>}
          </div>
        </div>
      )}


      {/* ── TAB PRODUCTOS (solo lectura para gerente) ── */}
      {tab==='productos'&&(
        <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
          <div style={{padding:'9px 14px',borderBottom:`1px solid ${C.border}`,flexShrink:0,display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
            <input value={buscar} onChange={e=>setBuscar(e.target.value)} placeholder='🔍 Buscar producto...'
              style={{flex:1,minWidth:150,padding:'7px 11px',background:C.card,border:`1px solid ${C.border}`,borderRadius:7,color:C.texto,fontSize:12,outline:'none'}}/>
            <div style={{fontSize:11,color:C.sub,fontStyle:'italic'}}>
              Vista de solo lectura — para crear o editar precios usa el módulo Productos
            </div>
          </div>
          <div style={{flex:1,overflowY:'auto'}}>
            {productos.filter(p=>!buscar||p.nombre.toLowerCase().includes(buscar.toLowerCase())).length===0
              ?<div style={{textAlign:'center',padding:'50px',color:C.sub}}><div style={{fontSize:36,opacity:0.2,marginBottom:8}}>📦</div><div>No hay productos registrados</div></div>
              :<table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                <thead>
                  <tr style={{background:C.card,borderBottom:`2px solid ${C.border}`,position:'sticky' as const,top:0,zIndex:1}}>
                    {['Producto','Categoría','P.Compra','P.Venta','Ganancia','Stock','Stock mín.','Estado'].map(h=>(
                      <th key={h} style={{padding:'9px 11px',textAlign:'left',color:C.sub,fontWeight:700,fontSize:11,whiteSpace:'nowrap' as const}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {productos
                    .filter(p=>!buscar||p.nombre.toLowerCase().includes(buscar.toLowerCase()))
                    .map((p,i)=>{
                      const bajo = p.stock<=p.stock_minimo;
                      const ganancia = Number(p.precio_venta)-Number(p.precio_compra);
                      return (
                        <tr key={p.id} style={{borderBottom:`1px solid ${C.border}`,background:i%2===0?'transparent':`${C.card}44`,opacity:p.estado?1:0.5}}>
                          <td style={{padding:'9px 11px',fontWeight:700,color:C.texto}}>{p.nombre}</td>
                          <td style={{padding:'9px 11px',color:C.sub}}>{p.categoria_icono} {p.categoria_nombre||'Sin categoría'}</td>
                          <td style={{padding:'9px 11px',color:C.sub,whiteSpace:'nowrap' as const}}>${Number(p.precio_compra).toFixed(2)}</td>
                          <td style={{padding:'9px 11px',color:C.acc,fontWeight:700,whiteSpace:'nowrap' as const}}>${Number(p.precio_venta).toFixed(2)}</td>
                          <td style={{padding:'9px 11px',whiteSpace:'nowrap' as const}}>
                            <span style={{color:ganancia>=0?C.verde:C.rojo,fontWeight:700}}>${ganancia.toFixed(2)}</span>
                          </td>
                          <td style={{padding:'9px 11px'}}>
                            <span style={{fontWeight:700,color:bajo?C.rojo:C.verde}}>{p.stock}</span>
                            {bajo&&<span style={{fontSize:9,color:C.rojo,marginLeft:3}}>⚠</span>}
                          </td>
                          <td style={{padding:'9px 11px',color:C.sub}}>{p.stock_minimo}</td>
                          <td style={{padding:'9px 11px'}}>
                            <span style={{fontSize:10,fontWeight:700,padding:'2px 7px',borderRadius:5,background:p.estado?`${C.verde}18`:`${C.rojo}18`,color:p.estado?C.verde:C.rojo}}>
                              {p.estado?'Activo':'Inactivo'}
                            </span>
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

      {/* ── TAB VINCULACIÓN ── */}
      {tab==='vinculacion'&&(
        <div style={{flex:1,overflowY:'auto',padding:'14px'}}>
          <div style={{background:`${C.gold}10`,border:`1px solid ${C.gold}33`,borderRadius:8,padding:'10px 14px',marginBottom:14,fontSize:12,color:C.gold}}>
            ⚙️ Esta pestaña vincula insumos a servicios. Cuando el dueño active el descuento automático desde Configuración, al cobrar un servicio se descontará automáticamente el stock de los insumos vinculados.
          </div>

          {/* Selector para vincular */}
          {esAdmin&&(
            <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:10,padding:'14px',marginBottom:14}}>
              <div style={{fontWeight:700,color:C.texto,marginBottom:10,fontSize:13}}>+ Vincular insumo a servicio</div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr auto auto',gap:8,alignItems:'end'}}>
                <div>
                  <label style={lbl}>Insumo</label>
                  <select value={insumoVinc||''} onChange={e=>setInsumoVinc(Number(e.target.value)||null)} style={inp}>
                    <option value=''>— Seleccionar insumo —</option>
                    {insumos.map(i=><option key={i.id} value={i.id}>{i.nombre} ({i.unidad_medida})</option>)}
                  </select>
                </div>
                <div>
                  <label style={lbl}>Servicio</label>
                  <select value={srvVinc||''} onChange={e=>setSrvVinc(Number(e.target.value)||null)} style={inp}>
                    <option value=''>— Seleccionar servicio —</option>
                    {servicios.map(s=><option key={s.id} value={s.id}>{s.categoria_nombre} › {s.servicio_nombre}</option>)}
                  </select>
                </div>
                <div>
                  <label style={lbl}>Cantidad</label>
                  <input type='number' min='0.01' step='0.01' value={cantVinc} onChange={e=>setCantVinc(e.target.value)} style={{...inp,width:80}}/>
                </div>
                <button onClick={()=>srvVinc&&vincular(srvVinc)} disabled={!insumoVinc||!srvVinc}
                  style={{padding:'9px 14px',borderRadius:8,border:'none',background:insumoVinc&&srvVinc?`linear-gradient(135deg,${C.acc},${C.acc2})`:C.border,color:insumoVinc&&srvVinc?'#fff':C.sub,cursor:insumoVinc&&srvVinc?'pointer':'not-allowed',fontWeight:700,fontSize:12,marginTop:14}}>
                  Vincular
                </button>
              </div>
            </div>
          )}

          {/* Lista servicios con sus insumos */}
          <div style={{display:'flex',flexDirection:'column',gap:8}}>
            {servicios.filter(s=>s.insumos&&s.insumos.length>0).map(srv=>(
              <div key={srv.id} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:10,padding:'12px 14px'}}>
                <div style={{fontWeight:700,color:C.texto,marginBottom:8}}>
                  {srv.icono} {srv.categoria_nombre} › {srv.servicio_nombre}
                </div>
                <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                  {srv.insumos!.map(ins=>(
                    <div key={ins.id} style={{display:'flex',alignItems:'center',gap:6,background:`${C.acc}10`,border:`1px solid ${C.acc}33`,borderRadius:6,padding:'4px 10px',fontSize:11}}>
                      <span style={{color:C.acc,fontWeight:700}}>{ins.cantidad} {ins.unidad}</span>
                      <span style={{color:C.sub}}>{ins.insumo_nombre}</span>
                      {esAdmin&&<button onClick={()=>desvincular(ins.id)} style={{background:'none',border:'none',color:C.rojo,cursor:'pointer',fontSize:12,padding:'0 2px',lineHeight:1}}>✕</button>}
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {servicios.filter(s=>s.insumos&&s.insumos.length>0).length===0&&(
              <div style={{textAlign:'center',padding:'40px',color:C.sub}}>
                <div style={{fontSize:32,opacity:0.2,marginBottom:8}}>🔗</div>
                <div>No hay servicios con insumos vinculados aún</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modales */}
      {modalInsumo&&<ModalInsumo insumo={modalInsumo==='nuevo'?null:modalInsumo as Insumo} onGuardar={guardarInsumo} onCerrar={()=>setModalInsumo(null)}/>}
      {modalHerr&&<ModalHerramienta herr={modalHerr==='nuevo'?null:modalHerr as Herramienta} onGuardar={guardarHerramienta} onCerrar={()=>setModalHerr(null)}/>}
      {modalStock&&<ModalStockInsumo insumo={modalStock} onGuardar={ajustarStock} onCerrar={()=>setModalStock(null)}/>}
    </div>
  );
}