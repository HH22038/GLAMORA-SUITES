'use client';
import React, { useState, useEffect, useCallback } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
const tok = () => typeof window==='undefined'?'':localStorage.getItem('token')||'';
const getSid = () => { try { const u=JSON.parse(localStorage.getItem('user')||'{}'); if(u.sucursal_id) return u.sucursal_id; const t=tok(); if(t){const p=JSON.parse(atob(t.split('.')[1]));return p.sucursal_id||1;} } catch{}; return 1; };
const getRol = () => { try { const t=tok(); if(t) return JSON.parse(atob(t.split('.')[1])).rol||'cajero'; } catch{}; return 'cajero'; };
const hdr = () => ({ Authorization:`Bearer ${tok()}`, 'Content-Type':'application/json' });

const C = { bg:'#0a0e1a', panel:'#0f1628', card:'#151d35', border:'#1e2d50', texto:'#e8eaf6', sub:'#4a6080', acc:'#00c9a7', acc2:'#3b82f6', gold:'#f59e0b', rojo:'#ef4444', verde:'#10b981', morado:'#8b5cf6' };

interface Categoria  { id:number; nombre:string; icono:string; estado:boolean; total_productos?:number; }
interface Producto   { id:number; nombre:string; descripcion?:string; categoria_id?:number; categoria_nombre?:string; categoria_icono?:string; precio_compra:number; precio_venta:number; margen_pct?:number; ganancia_unitaria?:number; stock:number; stock_minimo:number; proveedor?:string; fecha_vencimiento?:string; fecha_salida?:string; dias_para_vencer?:number; estado:boolean; }
interface Movimiento { id:number; tipo:string; cantidad:number; stock_antes:number; stock_despues:number; motivo?:string; usuario_nombre?:string; producto_nombre?:string; fecha:string; }
interface Stats      { total:number; activos:number; stock_bajo:number; por_vencer:number; valor_inventario:number; ganancia_potencial:number; }

const inp = { width:'100%', padding:'9px 12px', background:'#0a0e1a', border:`1px solid #1e2d50`, borderRadius:8, color:'#e8eaf6', fontSize:13, outline:'none', boxSizing:'border-box' as const };
const lbl = { fontSize:10, color:'#4a6080', fontWeight:700 as const, display:'block' as const, marginBottom:4, textTransform:'uppercase' as const, letterSpacing:'0.5px' as const };

// ── MODAL PRODUCTO ────────────────────────────────────────
function ModalProducto({ prod, categorias, onGuardar, onCerrar }:{
  prod:Producto|null; categorias:Categoria[];
  onGuardar:(d:Partial<Producto>)=>void; onCerrar:()=>void;
}) {
  const [f, setF] = useState({
    nombre:            prod?.nombre||'',
    descripcion:       prod?.descripcion||'',
    categoria_id:      prod?.categoria_id?String(prod.categoria_id):'',
    precio_compra:     prod?.precio_compra?String(prod.precio_compra):'',
    precio_venta:      prod?.precio_venta?String(prod.precio_venta):'',
    stock:             String(prod?.stock||0),
    stock_minimo:      String(prod?.stock_minimo||0),
    proveedor:         prod?.proveedor||'',
    fecha_vencimiento: prod?.fecha_vencimiento?prod.fecha_vencimiento.substring(0,10):'',
  });
  const [err, setErr] = useState('');
  const pc = Number(f.precio_compra)||0;
  const pv = Number(f.precio_venta)||0;
  const ganancia = pv - pc;
  const margen   = pc>0?((ganancia/pc)*100).toFixed(1):'0';

  const enviar = () => {
    if(!f.nombre.trim())  return setErr('El nombre es obligatorio');
    if(!f.categoria_id)   return setErr('Selecciona una categoría');
    if(!f.precio_venta)   return setErr('El precio de venta es obligatorio');
    if(pv<pc)             return setErr('⚠ El precio de venta no puede ser menor al costo');
    setErr('');
    onGuardar({
      nombre:f.nombre, descripcion:f.descripcion||undefined,
      categoria_id:Number(f.categoria_id),
      precio_compra:pc, precio_venta:pv,
      stock:Number(f.stock)||0, stock_minimo:Number(f.stock_minimo)||0,
      proveedor:f.proveedor||undefined,
      fecha_vencimiento:f.fecha_vencimiento||undefined,
    });
  };

  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:9999}} onClick={onCerrar}>
      <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:14,width:520,maxHeight:'92vh',overflowY:'auto',padding:24}} onClick={e=>e.stopPropagation()}>
        <div style={{fontWeight:800,fontSize:16,color:C.texto,marginBottom:20}}>{prod?'✎ Editar producto':'+ Nuevo producto'}</div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>

          <div style={{gridColumn:'span 2'}}><label style={lbl}>Nombre *</label><input value={f.nombre} onChange={e=>setF(p=>({...p,nombre:e.target.value}))} placeholder='Ej: Shampoo Firenze Coco 500ml' style={inp}/></div>
          <div style={{gridColumn:'span 2'}}><label style={lbl}>Categoría *</label>
            <select value={f.categoria_id} onChange={e=>setF(p=>({...p,categoria_id:e.target.value}))} style={inp}>
              <option value=''>— Seleccionar —</option>
              {categorias.map(c=><option key={c.id} value={c.id}>{c.icono} {c.nombre}</option>)}
            </select>
          </div>

          <div><label style={lbl}>Precio de compra $</label><input type='number' step='0.01' min='0' value={f.precio_compra} onChange={e=>setF(p=>({...p,precio_compra:e.target.value}))} placeholder='0.00' style={inp}/></div>
          <div><label style={lbl}>Precio de venta $</label><input type='number' step='0.01' min='0' value={f.precio_venta} onChange={e=>setF(p=>({...p,precio_venta:e.target.value}))} placeholder='0.00' style={inp}/></div>

          {pv>0&&(
            <div style={{gridColumn:'span 2',background:ganancia>=0?`${C.verde}12`:`${C.rojo}12`,border:`1px solid ${ganancia>=0?C.verde:C.rojo}33`,borderRadius:8,padding:'10px 14px',display:'flex',gap:24,flexWrap:'wrap',alignItems:'center'}}>
              <div><div style={{fontSize:10,color:C.sub}}>GANANCIA/UNIDAD</div><div style={{fontSize:16,fontWeight:800,color:ganancia>=0?C.verde:C.rojo}}>${ganancia.toFixed(2)}</div></div>
              <div><div style={{fontSize:10,color:C.sub}}>MARGEN</div><div style={{fontSize:16,fontWeight:800,color:ganancia>=0?C.verde:C.rojo}}>{margen}%</div></div>
              {ganancia<0&&<span style={{fontSize:11,color:C.rojo,fontWeight:700}}>⚠ Vendiendo por debajo del costo</span>}
            </div>
          )}

          <div><label style={lbl}>Stock actual</label><input type='number' min='0' value={f.stock} onChange={e=>setF(p=>({...p,stock:e.target.value}))} style={inp}/></div>
          <div><label style={lbl}>Stock mínimo (alerta)</label><input type='number' min='0' value={f.stock_minimo} onChange={e=>setF(p=>({...p,stock_minimo:e.target.value}))} style={inp}/></div>
          <div><label style={lbl}>Proveedor (opcional)</label><input value={f.proveedor} onChange={e=>setF(p=>({...p,proveedor:e.target.value}))} placeholder='Nombre del proveedor' style={inp}/></div>
          <div>
            <label style={lbl}>Fecha de vencimiento (opcional)</label>
            <input type='date' value={f.fecha_vencimiento} onChange={e=>setF(p=>({...p,fecha_vencimiento:e.target.value}))} style={inp}/>
          </div>
          <div style={{gridColumn:'span 2'}}><label style={lbl}>Descripción (opcional)</label><textarea value={f.descripcion} onChange={e=>setF(p=>({...p,descripcion:e.target.value}))} placeholder='Descripción...' rows={2} style={{...inp,resize:'vertical' as const}}/></div>
        </div>

        {err&&<div style={{marginTop:10,padding:'8px 12px',borderRadius:7,background:`${C.rojo}18`,color:C.rojo,fontSize:12,fontWeight:700}}>{err}</div>}
        <div style={{display:'flex',gap:8,marginTop:18}}>
          <button onClick={onCerrar} style={{flex:1,padding:'10px',borderRadius:9,border:`1px solid ${C.border}`,background:'transparent',color:C.sub,cursor:'pointer',fontWeight:600}}>Cancelar</button>
          <button onClick={enviar} style={{flex:2,padding:'10px',borderRadius:9,border:'none',background:`linear-gradient(135deg,${C.acc},${C.acc2})`,color:'#fff',cursor:'pointer',fontWeight:700,fontSize:13}}>{prod?'✓ Guardar cambios':'✓ Crear producto'}</button>
        </div>
      </div>
    </div>
  );
}

// ── MODAL STOCK ───────────────────────────────────────────
function ModalStock({ prod, onGuardar, onCerrar }:{ prod:Producto; onGuardar:(tipo:string,cant:number,motivo:string)=>void; onCerrar:()=>void; }) {
  const [tipo,   setTipo]   = useState<'entrada'|'salida'>('entrada');
  const [cant,   setCant]   = useState('');
  const [motivo, setMotivo] = useState('');
  const final = tipo==='entrada' ? prod.stock+(Number(cant)||0) : Math.max(0,prod.stock-(Number(cant)||0));
  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:9999}} onClick={onCerrar}>
      <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:14,width:340,padding:24}} onClick={e=>e.stopPropagation()}>
        <div style={{fontWeight:800,fontSize:15,color:C.texto,marginBottom:4}}>📦 Ajustar stock</div>
        <div style={{fontSize:12,color:C.sub,marginBottom:14}}>{prod.nombre} · Stock actual: <strong style={{color:C.acc}}>{prod.stock}</strong></div>
        <div style={{display:'flex',gap:8,marginBottom:14}}>
          {(['entrada','salida'] as const).map(t=>(
            <button key={t} onClick={()=>setTipo(t)} style={{flex:1,padding:'9px',borderRadius:8,border:`1px solid ${tipo===t?(t==='entrada'?C.verde:C.rojo):C.border}`,background:tipo===t?(t==='entrada'?`${C.verde}18`:`${C.rojo}18`):'transparent',color:tipo===t?(t==='entrada'?C.verde:C.rojo):C.sub,cursor:'pointer',fontWeight:700,fontSize:12}}>
              {t==='entrada'?'↑ Entrada':'↓ Salida'}
            </button>
          ))}
        </div>
        <label style={lbl}>Cantidad</label>
        <input type='number' min='1' value={cant} onChange={e=>setCant(e.target.value)} placeholder='0' style={{...inp,marginBottom:10}}/>
        <label style={lbl}>Motivo</label>
        <input value={motivo} onChange={e=>setMotivo(e.target.value)} placeholder='Ej: Compra a proveedor, ajuste...' style={{...inp,marginBottom:12}}/>
        {cant&&Number(cant)>0&&(
          <div style={{background:`${C.acc}12`,border:`1px solid ${C.acc}33`,borderRadius:8,padding:'8px 12px',marginBottom:14,fontSize:12,color:C.sub}}>
            Stock después: <strong style={{color:C.acc,fontSize:15}}>{final}</strong>
          </div>
        )}
        <div style={{display:'flex',gap:8}}>
          <button onClick={onCerrar} style={{flex:1,padding:'10px',borderRadius:9,border:`1px solid ${C.border}`,background:'transparent',color:C.sub,cursor:'pointer',fontWeight:600}}>Cancelar</button>
          <button onClick={()=>Number(cant)>0&&onGuardar(tipo,Number(cant),motivo)} disabled={!cant||Number(cant)<=0}
            style={{flex:2,padding:'10px',borderRadius:9,border:'none',background:Number(cant)>0?`linear-gradient(135deg,${C.acc},${C.acc2})`:C.card,color:Number(cant)>0?'#fff':C.sub,cursor:Number(cant)>0?'pointer':'not-allowed',fontWeight:700}}>
            ✓ Confirmar
          </button>
        </div>
      </div>
    </div>
  );
}

// ── COMPONENTE PRINCIPAL ─────────────────────────────────
export default function ModuloProductos() {
  const rol         = getRol();
  const esAdmin     = ['admin','superadmin'].includes(rol);
  const puedeEditar = ['admin','superadmin','gerente'].includes(rol);

  const [tab,        setTab]        = useState<'productos'|'movimientos'|'alertas'>('productos');
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [productos,  setProductos]  = useState<Producto[]>([]);
  const [movs,       setMovs]       = useState<Movimiento[]>([]);
  const [alertasList,setAlertasList]= useState<Producto[]>([]);
  const [stats,      setStats]      = useState<Stats|null>(null);
  const [catSel,     setCatSel]     = useState<number|'todos'>('todos');
  const [catEditando,setCatEditando] = useState<Categoria|null>(null);
  const [verInactivas,setVerInactivas] = useState(false);
  const [buscar,     setBuscar]     = useState('');
  const [verTodos,   setVerTodos]   = useState(false);
  const [filtFecha,  setFiltFecha]  = useState('');
  const [cargando,   setCargando]   = useState(true);
  const [modalProd,  setModalProd]  = useState<Producto|null|'nuevo'>(null);
  const [modalStock, setModalStock] = useState<Producto|null>(null);
  const [msg,        setMsg]        = useState('');

  const flash = (m:string) => { setMsg(m); setTimeout(()=>setMsg(''),3500); };

  const cargar = useCallback(async()=>{
    setCargando(true);
    try {
      const [rC,rP,rS,rA] = await Promise.all([
        fetch(`${API}/api/productos/categorias`,{headers:hdr()}),
        fetch(`${API}/api/productos?todos=true`,{headers:hdr()}),
        fetch(`${API}/api/productos/stats`,{headers:hdr()}),
        fetch(`${API}/api/productos/alertas`,{headers:hdr()}),
      ]);
      const [dC,dP,dS,dA] = await Promise.all([rC.json(),rP.json(),rS.json(),rA.json()]);
      if(dC.ok) setCategorias(dC.categorias||[]);
      if(dP.ok) setProductos(dP.productos||[]);
      if(dS.ok) setStats(dS.stats);
      if(dA.ok) setAlertasList(dA.alertas||[]);
    } catch(e){ console.error(e); }
    setCargando(false);
  },[]);

  const cargarMovs = useCallback(async()=>{
    try {
      const params = filtFecha?`?fecha=${filtFecha}`:'';
      const r = await fetch(`${API}/api/productos/movimientos${params}`,{headers:hdr()});
      const d = await r.json();
      if(d.ok) setMovs(d.movimientos||[]);
    } catch(e){ console.error(e); }
  },[filtFecha]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{ cargar(); },[]);
  useEffect(()=>{ if(tab==='movimientos') cargarMovs(); },[tab,filtFecha,cargarMovs]);

  const guardar = async (datos:Partial<Producto>) => {
    try {
      const esEdit = modalProd&&modalProd!=='nuevo';
      const url    = esEdit?`${API}/api/productos/${(modalProd as Producto).id}`:`${API}/api/productos`;
      const r = await fetch(url,{method:esEdit?'PUT':'POST',headers:hdr(),body:JSON.stringify(datos)});
      const d = await r.json();
      if(d.ok){ setModalProd(null); cargar(); flash('✓ Producto guardado'); }
      else flash('❌ '+d.msg);
    } catch{ flash('❌ Error de conexión'); }
  };

  const ajustarStock = async (tipo:string, cant:number, motivo:string) => {
    if(!modalStock) return;
    try {
      const r = await fetch(`${API}/api/productos/${modalStock.id}/stock`,{method:'POST',headers:hdr(),body:JSON.stringify({tipo,cantidad:cant,motivo})});
      const d = await r.json();
      if(d.ok){ setModalStock(null); cargar(); flash('✓ Stock actualizado'); }
      else flash('❌ '+d.msg);
    } catch{ flash('❌ Error'); }
  };

  const toggleActivo = async (p:Producto) => {
    await fetch(`${API}/api/productos/${p.id}`,{method:'PUT',headers:hdr(),body:JSON.stringify({estado:!p.estado})});
    cargar();
  };

  const prodFilt = productos.filter(p=>{
    if(!verTodos&&!p.estado) return false;
    if(catSel!=='todos'&&p.categoria_id!==catSel) return false;
    if(buscar&&!p.nombre.toLowerCase().includes(buscar.toLowerCase())) return false;
    return true;
  });

  const colTipo = (t:string) => t==='entrada'?C.verde:t==='salida'?C.rojo:C.gold;

  return (
    <div style={{display:'flex',flexDirection:'column',height:'calc(100vh - 70px)',background:C.bg,overflow:'hidden'}}>

      {msg&&<div style={{position:'fixed',top:16,right:16,zIndex:9999,padding:'10px 18px',borderRadius:9,background:msg.startsWith('✓')?`${C.verde}22`:`${C.rojo}22`,border:`1px solid ${msg.startsWith('✓')?C.verde:C.rojo}`,color:msg.startsWith('✓')?C.verde:C.rojo,fontSize:13,fontWeight:700,boxShadow:'0 4px 20px rgba(0,0,0,0.3)'}}>{msg}</div>}

      {/* Header */}
      <div style={{padding:'14px 20px',borderBottom:`1px solid ${C.border}`,flexShrink:0}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:10,marginBottom:12}}>
          <div>
            <div style={{fontSize:20,fontWeight:800,color:C.texto}}>🛍️ Productos</div>
            <div style={{fontSize:12,color:C.sub}}>Inventario y catálogo de productos del salón</div>
          </div>
          {puedeEditar&&tab==='productos'&&(
            <button onClick={()=>setModalProd('nuevo')} style={{background:`linear-gradient(135deg,${C.acc},${C.acc2})`,border:'none',borderRadius:9,padding:'10px 20px',color:'#fff',fontWeight:700,fontSize:13,cursor:'pointer'}}>+ Nuevo producto</button>
          )}
        </div>

        {/* Stats */}
        {stats&&(
          <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
            {[
              {label:'Total',             val:stats.total,                                       color:C.acc2},
              {label:'Activos',           val:stats.activos,                                     color:C.verde},
              {label:'Stock bajo',        val:stats.stock_bajo,                                  color:Number(stats.stock_bajo)>0?C.rojo:C.sub},
              {label:'Por vencer',        val:stats.por_vencer,                                  color:Number(stats.por_vencer)>0?C.gold:C.sub},
              {label:'Valor inventario',  val:'$'+Number(stats.valor_inventario).toFixed(2),     color:C.gold},
              {label:'Ganancia potencial',val:'$'+Number(stats.ganancia_potencial).toFixed(2),   color:C.verde},
            ].map(s=>(
              <div key={s.label} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:9,padding:'7px 12px',minWidth:110}}>
                <div style={{fontSize:9,color:C.sub,fontWeight:700,textTransform:'uppercase'}}>{s.label}</div>
                <div style={{fontSize:16,fontWeight:800,color:s.color,marginTop:1}}>{s.val}</div>
              </div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div style={{display:'flex',gap:0,marginTop:12,borderBottom:`1px solid ${C.border}`}}>
          {([
            {k:'productos',   label:'📦 Productos'},
            {k:'movimientos', label:`📋 Movimientos`},
            {k:'alertas',     label:`⚠ Alertas ${alertasList.length>0?`(${alertasList.length})`:''}`},
          ] as const).map(t=>(
            <button key={t.k} onClick={()=>setTab(t.k)}
              style={{padding:'9px 18px',border:'none',borderBottom:`2px solid ${tab===t.k?C.acc:'transparent'}`,background:'transparent',color:tab===t.k?C.acc:C.sub,fontWeight:700,fontSize:12,cursor:'pointer',whiteSpace:'nowrap'}}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── TAB PRODUCTOS ── */}
      {tab==='productos'&&(
        <div style={{display:'flex',flex:1,overflow:'hidden'}}>

          {/* Sidebar */}
          <div style={{width:190,flexShrink:0,borderRight:`1px solid ${C.border}`,overflowY:'auto',padding:'8px 6px'}}>
            <div style={{fontSize:10,color:C.sub,fontWeight:700,padding:'4px 8px',marginBottom:4,textTransform:'uppercase'}}>Categorías</div>
            <button onClick={()=>setCatSel('todos')} style={{display:'flex',alignItems:'center',gap:8,width:'100%',padding:'7px 9px',borderRadius:7,border:'none',background:catSel==='todos'?`${C.acc}18`:'transparent',color:catSel==='todos'?C.acc:C.sub,cursor:'pointer',fontSize:12,fontWeight:catSel==='todos'?700:400,textAlign:'left',marginBottom:2}}>
              <span>📋</span><span style={{flex:1}}>Todos</span>
              <span style={{fontSize:10}}>{productos.filter(p=>p.estado).length}</span>
            </button>
            <div style={{height:1,background:C.border,margin:'5px 0'}}/>
            {/* Toggle ver inactivas */}
          <button onClick={()=>setVerInactivas(v=>!v)}
            style={{width:'100%',padding:'5px 9px',borderRadius:7,border:`1px solid ${verInactivas?C.rojo:C.border}`,background:verInactivas?`${C.rojo}18`:'transparent',color:verInactivas?C.rojo:C.sub,cursor:'pointer',fontSize:10,fontWeight:700,marginBottom:6}}>
            {verInactivas?'▲ Ocultar inactivas':'▼ Ver inactivas'}
          </button>

          {categorias.filter(cat=>verInactivas?!cat.estado:cat.estado).map(cat=>(

              <div key={cat.id} style={{display:'flex',alignItems:'center',gap:3,marginBottom:2}}>
                <button onClick={()=>setCatSel(cat.id)} style={{display:'flex',alignItems:'center',gap:7,flex:1,padding:'7px 9px',borderRadius:7,border:'none',background:catSel===cat.id?`${C.acc}18`:'transparent',color:catSel===cat.id?C.acc:C.sub,cursor:'pointer',fontSize:12,fontWeight:catSel===cat.id?700:400,textAlign:'left'}}>
                  <span>{cat.icono}</span><span style={{flex:1}}>{cat.nombre}</span>
                  <span style={{fontSize:10,color:C.sub}}>{cat.total_productos||0}</span>
                </button>
                {esAdmin&&(
                  <div style={{display:'flex',gap:2}}>
                    <button onClick={()=>setCatEditando(cat)}
                      title='Editar' style={{background:'none',border:'none',cursor:'pointer',fontSize:10,color:C.acc2,padding:'3px',flexShrink:0}}>✎</button>
                    <button onClick={async()=>{ await fetch(`${API}/api/productos/categorias/${cat.id}`,{method:'PATCH',headers:hdr()}); cargar(); }}
                      title={cat.estado?'Desactivar':'Activar'} style={{background:'none',border:'none',cursor:'pointer',fontSize:10,color:cat.estado?C.verde:C.rojo,padding:'3px',flexShrink:0}}>
                      {cat.estado?'●':'○'}
                    </button>
                  </div>
                )}
              </div>
            ))}
            {esAdmin&&(
              <>
                <div style={{height:1,background:C.border,margin:'6px 0'}}/>
                <button onClick={async()=>{
                  const nom=window.prompt('Nombre de la categoría:');
                  if(!nom?.trim()) return;
                  const ico=window.prompt('Icono (emoji):','📦')||'📦';
                  const r=await fetch(`${API}/api/productos/categorias`,{method:'POST',headers:hdr(),body:JSON.stringify({nombre:nom,icono:ico})});
                  const d=await r.json();
                  if(d.ok) cargar(); else flash('❌ '+d.msg);
                }} style={{width:'100%',padding:'6px 9px',borderRadius:7,border:`1px dashed ${C.border}`,background:'transparent',color:C.sub,cursor:'pointer',fontSize:11,fontWeight:600}}>
                  + Nueva categoría
                </button>
              </>
            )}
          </div>

          {/* Lista */}
          <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
            <div style={{padding:'9px 12px',borderBottom:`1px solid ${C.border}`,flexShrink:0,display:'flex',gap:8,alignItems:'center'}}>
              <input value={buscar} onChange={e=>setBuscar(e.target.value)} placeholder='🔍 Buscar producto...'
                style={{flex:1,padding:'7px 11px',background:C.card,border:`1px solid ${C.border}`,borderRadius:7,color:C.texto,fontSize:12,outline:'none'}}/>
              <button onClick={()=>setVerTodos(!verTodos)} style={{padding:'7px 12px',borderRadius:7,border:`1px solid ${verTodos?C.acc:C.border}`,background:verTodos?`${C.acc}18`:'transparent',color:verTodos?C.acc:C.sub,cursor:'pointer',fontSize:11,fontWeight:700,whiteSpace:'nowrap'}}>
                {verTodos?'Ver activos':'Ver todos'}
              </button>
            </div>
            <div style={{flex:1,overflowY:'auto'}}>
              {cargando
                ?<div style={{textAlign:'center',padding:'50px',color:C.sub}}>Cargando...</div>
                :prodFilt.length===0
                  ?<div style={{textAlign:'center',padding:'50px',color:C.sub}}>
                    <div style={{fontSize:40,opacity:0.2,marginBottom:8}}>🛍️</div>
                    <div>No hay productos{buscar?` para "${buscar}"`:''}</div>
                    {puedeEditar&&<button onClick={()=>setModalProd('nuevo')} style={{marginTop:12,padding:'8px 18px',borderRadius:8,border:`1px solid ${C.acc}`,background:`${C.acc}18`,color:C.acc,cursor:'pointer',fontWeight:700,fontSize:12}}>+ Agregar producto</button>}
                  </div>
                  :<table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                    <thead>
                      <tr style={{background:C.card,borderBottom:`2px solid ${C.border}`,position:'sticky' as const,top:0,zIndex:1}}>
                        {['Producto','Categoría','P.Compra','P.Venta','Ganancia','Margen','Stock','Vencimiento','Estado','Acciones'].map(h=>(
                          <th key={h} style={{padding:'9px 11px',textAlign:'left',color:C.sub,fontWeight:700,fontSize:11,whiteSpace:'nowrap' as const}}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {prodFilt.map((p,i)=>{
                        const bajo    = p.stock<=p.stock_minimo;
                        const vencer  = p.dias_para_vencer!=null&&p.dias_para_vencer<=30;
                        const ganancia= Number(p.ganancia_unitaria||0);
                        const margen  = Number(p.margen_pct||0);
                        return (
                          <tr key={p.id} style={{borderBottom:`1px solid ${C.border}`,background:i%2===0?'transparent':`${C.card}44`,opacity:p.estado?1:0.5}}>
                            <td style={{padding:'9px 11px'}}>
                              <div style={{fontWeight:700,color:C.texto}}>{p.nombre}</div>
                              {p.proveedor&&<div style={{fontSize:10,color:C.sub}}>{p.proveedor}</div>}
                            </td>
                            <td style={{padding:'9px 11px',color:C.sub,whiteSpace:'nowrap' as const}}>{p.categoria_icono} {p.categoria_nombre||'—'}</td>
                            <td style={{padding:'9px 11px',color:C.sub,whiteSpace:'nowrap' as const}}>${Number(p.precio_compra).toFixed(2)}</td>
                            <td style={{padding:'9px 11px',color:C.acc,fontWeight:700,whiteSpace:'nowrap' as const}}>${Number(p.precio_venta).toFixed(2)}</td>
                            <td style={{padding:'9px 11px',whiteSpace:'nowrap' as const}}><span style={{color:ganancia>=0?C.verde:C.rojo,fontWeight:700}}>${ganancia.toFixed(2)}</span></td>
                            <td style={{padding:'9px 11px',whiteSpace:'nowrap' as const}}><span style={{color:margen>=0?C.verde:C.rojo,fontWeight:700}}>{margen.toFixed(1)}%</span></td>
                            <td style={{padding:'9px 11px'}}>
                              <span style={{fontWeight:700,color:bajo?C.rojo:C.verde}}>{p.stock}</span>
                              {bajo&&<span style={{fontSize:9,color:C.rojo,marginLeft:3}}>⚠</span>}
                              <div style={{fontSize:10,color:C.sub}}>mín:{p.stock_minimo}</div>
                            </td>
                            <td style={{padding:'9px 11px',whiteSpace:'nowrap' as const}}>
                              {p.fecha_vencimiento
                                ?<span style={{color:vencer?C.rojo:C.sub,fontWeight:vencer?700:400,fontSize:11}}>
                                  {p.fecha_vencimiento.substring(0,10)}
                                  {vencer&&<span style={{marginLeft:4}}>⚠</span>}
                                </span>
                                :<span style={{color:C.sub,fontSize:11}}>—</span>
                              }
                            </td>
                            <td style={{padding:'9px 11px'}}>
                              <span style={{fontSize:10,fontWeight:700,padding:'2px 7px',borderRadius:5,background:p.estado?`${C.verde}18`:`${C.rojo}18`,color:p.estado?C.verde:C.rojo}}>
                                {p.estado?'Activo':'Inactivo'}
                              </span>
                            </td>
                            <td style={{padding:'9px 11px'}}>
                              <div style={{display:'flex',gap:4}}>
                                {puedeEditar&&<>
                                  <button onClick={()=>setModalProd(p)} style={{background:`${C.acc2}18`,border:`1px solid ${C.acc2}33`,borderRadius:6,padding:'5px 8px',color:C.acc2,cursor:'pointer',fontSize:11,fontWeight:700}}>✎</button>
                                  <button onClick={()=>setModalStock(p)} style={{background:`${C.gold}18`,border:`1px solid ${C.gold}33`,borderRadius:6,padding:'5px 8px',color:C.gold,cursor:'pointer',fontSize:11,fontWeight:700}}>📦</button>
                                </>}
                                {esAdmin&&<button onClick={()=>toggleActivo(p)} style={{background:p.estado?`${C.rojo}18`:`${C.verde}18`,border:`1px solid ${p.estado?C.rojo:C.verde}33`,borderRadius:6,padding:'5px 8px',color:p.estado?C.rojo:C.verde,cursor:'pointer',fontSize:11,fontWeight:700}}>{p.estado?'✕':'✓'}</button>}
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
        </div>
      )}

      {/* ── TAB MOVIMIENTOS ── */}
      {tab==='movimientos'&&(
        <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
          <div style={{padding:'9px 14px',borderBottom:`1px solid ${C.border}`,flexShrink:0,display:'flex',gap:8,alignItems:'center'}}>
            <span style={{fontSize:12,color:C.sub,fontWeight:700}}>Filtrar por fecha:</span>
            <input type='date' value={filtFecha} onChange={e=>setFiltFecha(e.target.value)}
              style={{padding:'6px 10px',background:C.card,border:`1px solid ${C.border}`,borderRadius:7,color:C.texto,fontSize:12,outline:'none'}}/>
            {filtFecha&&<button onClick={()=>setFiltFecha('')} style={{background:'none',border:'none',color:C.sub,cursor:'pointer',fontSize:12}}>✕ Limpiar</button>}
            <button onClick={cargarMovs} style={{background:`${C.acc}18`,border:`1px solid ${C.acc}33`,borderRadius:7,padding:'6px 12px',color:C.acc,fontSize:11,fontWeight:700,cursor:'pointer'}}>↻</button>
          </div>
          <div style={{flex:1,overflowY:'auto'}}>
            {movs.length===0
              ?<div style={{textAlign:'center',padding:'50px',color:C.sub}}><div style={{fontSize:36,opacity:0.2,marginBottom:8}}>📋</div><div>Sin movimientos registrados</div></div>
              :<table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                <thead>
                  <tr style={{background:C.card,borderBottom:`2px solid ${C.border}`,position:'sticky' as const,top:0,zIndex:1}}>
                    {['Fecha','Producto','Tipo','Cantidad','Stock antes','Stock después','Motivo','Usuario'].map(h=>(
                      <th key={h} style={{padding:'9px 11px',textAlign:'left',color:C.sub,fontWeight:700,fontSize:11,whiteSpace:'nowrap' as const}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {movs.map((m,i)=>(
                    <tr key={m.id} style={{borderBottom:`1px solid ${C.border}`,background:i%2===0?'transparent':`${C.card}44`}}>
                      <td style={{padding:'9px 11px',color:C.sub,whiteSpace:'nowrap' as const,fontSize:11}}>{new Date(m.fecha).toLocaleString('es-SV',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</td>
                      <td style={{padding:'9px 11px',color:C.texto,fontWeight:600}}>{m.producto_nombre||'—'}</td>
                      <td style={{padding:'9px 11px'}}>
                        <span style={{fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:5,background:`${colTipo(m.tipo)}18`,color:colTipo(m.tipo),textTransform:'capitalize' as const}}>{m.tipo}</span>
                      </td>
                      <td style={{padding:'9px 11px',fontWeight:700,color:colTipo(m.tipo)}}>{m.tipo==='entrada'?'+':'-'}{m.cantidad}</td>
                      <td style={{padding:'9px 11px',color:C.sub}}>{m.stock_antes}</td>
                      <td style={{padding:'9px 11px',color:C.acc,fontWeight:700}}>{m.stock_despues}</td>
                      <td style={{padding:'9px 11px',color:C.sub}}>{m.motivo||'—'}</td>
                      <td style={{padding:'9px 11px',color:C.sub}}>{m.usuario_nombre||'Sistema'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
          </div>
        </div>
      )}

      {/* ── TAB ALERTAS ── */}
      {tab==='alertas'&&(
        <div style={{flex:1,overflowY:'auto',padding:'14px'}}>
          {alertasList.length===0
            ?<div style={{textAlign:'center',padding:'50px',color:C.sub}}><div style={{fontSize:36,opacity:0.2,marginBottom:8}}>✅</div><div>Sin alertas — todo el inventario está en orden</div></div>
            :<div style={{display:'flex',flexDirection:'column',gap:8}}>
              {alertasList.map(p=>{
                const bajo   = p.stock<=p.stock_minimo;
                const vencer = p.dias_para_vencer!=null&&p.dias_para_vencer<=30;
                return (
                  <div key={p.id} style={{background:C.card,border:`1px solid ${bajo?C.rojo:C.gold}33`,borderRadius:10,padding:'12px 16px',display:'flex',alignItems:'center',gap:14}}>
                    <div style={{width:40,height:40,borderRadius:9,background:bajo?`${C.rojo}18`:`${C.gold}18`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,flexShrink:0}}>
                      {bajo?'⚠':'📅'}
                    </div>
                    <div style={{flex:1}}>
                      <div style={{fontWeight:700,color:C.texto}}>{p.nombre}</div>
                      <div style={{fontSize:11,color:C.sub}}>{p.categoria_icono} {p.categoria_nombre}</div>
                    </div>
                    <div style={{textAlign:'right',flexShrink:0}}>
                      {bajo&&<div style={{fontSize:12,color:C.rojo,fontWeight:700}}>Stock: {p.stock} / mín: {p.stock_minimo}</div>}
                      {vencer&&<div style={{fontSize:12,color:C.gold,fontWeight:700}}>Vence en {p.dias_para_vencer} días</div>}
                      {p.fecha_vencimiento&&<div style={{fontSize:10,color:C.sub}}>{p.fecha_vencimiento.substring(0,10)}</div>}
                    </div>
                    {puedeEditar&&(
                      <button onClick={()=>setModalStock(p)} style={{background:`${C.acc}18`,border:`1px solid ${C.acc}33`,borderRadius:7,padding:'6px 10px',color:C.acc,cursor:'pointer',fontSize:11,fontWeight:700,flexShrink:0}}>
                        + Stock
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          }
        </div>
      )}

      {/* Modales */}
      {catEditando&&(
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:9999}} onClick={()=>setCatEditando(null)}>
          <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:14,width:340,padding:24}} onClick={e=>e.stopPropagation()}>
            <div style={{fontWeight:800,fontSize:15,color:C.texto,marginBottom:16}}>✎ Editar categoría</div>
            <label style={lbl}>Icono (emoji)</label>
            <input defaultValue={catEditando.icono} id='cat-icono' style={{...inp,marginBottom:10,fontSize:20,textAlign:'center' as const}}/>
            <label style={lbl}>Nombre</label>
            <input defaultValue={catEditando.nombre} id='cat-nombre' style={{...inp,marginBottom:16}}/>
            <div style={{display:'flex',gap:8}}>
              <button onClick={()=>setCatEditando(null)} style={{flex:1,padding:'10px',borderRadius:9,border:`1px solid ${C.border}`,background:'transparent',color:C.sub,cursor:'pointer',fontWeight:600}}>Cancelar</button>
              <button onClick={async()=>{
                const nom=(document.getElementById('cat-nombre') as HTMLInputElement)?.value;
                const ico=(document.getElementById('cat-icono') as HTMLInputElement)?.value;
                if(!nom?.trim()) return;
                const r=await fetch(`${API}/api/productos/categorias/${catEditando.id}`,{method:'PUT',headers:hdr(),body:JSON.stringify({nombre:nom,icono:ico||'📦'})});
                const d=await r.json();
                if(d.ok){ setCatEditando(null); cargar(); flash('✓ Categoría actualizada'); }
                else flash('❌ '+d.msg);
              }} style={{flex:2,padding:'10px',borderRadius:9,border:'none',background:`linear-gradient(135deg,${C.acc},${C.acc2})`,color:'#fff',cursor:'pointer',fontWeight:700}}>
                ✓ Guardar
              </button>
            </div>
          </div>
        </div>
      )}
      {modalProd&&<ModalProducto prod={modalProd==='nuevo'?null:modalProd as Producto} categorias={categorias} onGuardar={guardar} onCerrar={()=>setModalProd(null)}/>}
      {modalStock&&<ModalStock prod={modalStock} onGuardar={ajustarStock} onCerrar={()=>setModalStock(null)}/>}
    </div>
  );
}