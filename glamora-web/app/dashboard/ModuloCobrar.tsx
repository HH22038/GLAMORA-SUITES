'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

const C = {
  bg:      '#0a0e1a',
  panel:   '#0f1628',
  card:    '#151d35',
  border:  '#1e2d50',
  acc:     '#00c9a7',
  acc2:    '#3b82f6',
  gold:    '#f59e0b',
  rojo:    '#ef4444',
  morado:  '#8b5cf6',
  texto:   '#e8edf5',
  sub:     '#6b7fa3',
};

// ── Interfaces globales ───────────────────────────────────
interface ItemPOS {
  uid: string; tipo_item: 'servicio'|'producto';
  item_id: number; nombre: string; precio: number;
  cantidad: number; descuento: number;
  empleado_id?: number; empleado_nombre?: string; comision: number;
}
interface Pago { metodo: string; monto: number; referencia?: string; }
interface Cliente {
  id: number; nombre: string; telefono?: string; correo?: string;
  tipo_cliente: string; puntos_fidelidad: number;
  descuento_porcentaje: number; membresia_activa: boolean;
}
interface Servicio  { id:number; nombre:string; precio:number; categoria_id:number; }
interface Producto  { id:number; nombre:string; precio:number; stock:number; categoria_id?:number; categoria_nombre?:string; categoria_icono?:string; }
interface Empleado  { id:number; nombre:string; cargo:string; comision_servicio:number; comision_producto:number; }
interface Categoria { id:number; nombre:string; icono?:string; }
interface Cita      { id:number; hora_cita:string; cliente_nombre:string; cliente_id:number; servicio_nombre:string; servicio_precio:number; empleado_nombre?:string; empleado_id?:number; adelanto?:number; estado_pago?:string; tipo_pago?:string; }
interface VentaCompleta { id:number; numero_factura:string; fecha:string; tipo_factura:string; subtotal:number; descuento:number; impuesto:number; total:number; puntos_ganados:number; cliente_nombre?:string; cajero_nombre?:string; estado?:string; }
interface DetalleItem   { nombre:string; precio:number; descuento:number; empleado_nombre?:string; }
interface PagoItem      { metodo:string; monto:number; }
interface VentaDia      { id:number; numero_factura:string; fecha:string; tipo_factura:string; total:number; subtotal?:number; descuento?:number; impuesto?:number; cliente_nombre?:string; cajero_nombre?:string; empleado_nombre?:string; num_items:number; pagos?:{metodo:string;monto:number}[]; estado?:string; }
interface StatsDia      { total_ventas:number; total_dia:number; cf:number; ccf:number; }
interface ConfigPOS     { valor_punto?:string; puntos_por_servicio?:string; [key:string]:string|undefined; }

// Cuenta simultánea
interface Cuenta {
  id: string; label: string;
  cliente: Cliente|null; buscarCli: string;
  items: ItemPOS[]; descGlobal: string;
  notas: string; citaCargada: number|null;
  adelantoCita?: number;
}

const tok  = () => typeof window==='undefined'?'':localStorage.getItem('token')||'';
const uid  = () => Math.random().toString(36).slice(2,9);
const METODOS = [
  {k:'efectivo',label:'Efectivo',icon:'💵'},
  {k:'tarjeta',label:'Tarjeta',icon:'💳'},
  {k:'transferencia',label:'Transferencia',icon:'🏦'},
  {k:'puntos',label:'Puntos',icon:'⭐'},
];

const nuevaCuenta = (n:number): Cuenta => ({
  id: uid(), label:`Cuenta ${n}`,
  cliente:null, buscarCli:'',
  items:[], descGlobal:'', notas:'', citaCargada:null,
});
// ════════════════════════════════════════════════════════
// MODAL PAGO
// ════════════════════════════════════════════════════════
function ModalPago({ total, puntosDisponibles, valorPunto, onConfirmar, onCerrar }:{
  total:number; puntosDisponibles:number; valorPunto:number;
  onConfirmar:(pagos:Pago[],tipo:string,puntosUsados:number)=>void;
  onCerrar:()=>void;
}) {
  const [tipo,setPagosArr] = useState('');
  const [pagos,setPagos]   = useState<{metodo:string;monto:string;ref:string}[]>([{metodo:'efectivo',monto:total.toFixed(2),ref:''}]);
  const [puntosUsar,setPU] = useState(0);

  const valorPts   = puntosUsar * valorPunto;
  const totalPagos = pagos.reduce((s,p)=>s+parseFloat(p.monto||'0'),0);
  const restante   = Math.max(0, total - valorPts - totalPagos);
  const cambio     = Math.max(0, totalPagos + valorPts - total);
  const listo      = !!tipo && (totalPagos + valorPts >= total);

  return (
    <div style={{position:'fixed',inset:0,zIndex:900,background:'rgba(0,0,0,0.85)',display:'flex',alignItems:'center',justifyContent:'center',backdropFilter:'blur(6px)'}}>
      <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:20,width:'clamp(360px,40vw,500px)',maxHeight:'92vh',overflowY:'auto',boxShadow:`0 32px 80px rgba(0,0,0,0.6),0 0 0 1px ${C.acc}22`}}>
        <div style={{padding:'18px 22px',borderBottom:`1px solid ${C.border}`,display:'flex',justifyContent:'space-between',alignItems:'center',background:`${C.acc}08`}}>
          <div>
            <div style={{fontSize:10,color:C.sub,letterSpacing:2,textTransform:'uppercase'}}>Confirmar Cobro</div>
            <div style={{fontSize:26,fontWeight:900,color:C.acc,fontFamily:'monospace'}}>${(total-valorPts).toFixed(2)}</div>
          </div>
          <button onClick={onCerrar} style={{background:`${C.border}`,border:'none',borderRadius:9,width:34,height:34,color:C.sub,cursor:'pointer',fontSize:16}}>✕</button>
        </div>
        <div style={{padding:'18px 22px',display:'flex',flexDirection:'column',gap:14}}>
          {/* Tipo doc */}
          <div>
            <div style={{fontSize:10,color:C.sub,fontWeight:700,letterSpacing:1.5,textTransform:'uppercase',marginBottom:8}}>Tipo de documento *</div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
              {[{k:'consumidor_final',label:'Consumidor Final',icon:'🧾',desc:'Sin NIT requerido'},{k:'ccf',label:'Crédito Fiscal',icon:'📋',desc:'Requiere NIT empresa'}].map(op=>(
                <div key={op.k} onClick={()=>setPagosArr(op.k)} style={{padding:'12px',borderRadius:11,cursor:'pointer',border:`2px solid ${tipo===op.k?C.acc:C.border}`,background:tipo===op.k?`${C.acc}14`:C.card,transition:'all 0.14s'}}>
                  <div style={{fontSize:20,marginBottom:3}}>{op.icon}</div>
                  <div style={{fontSize:12,fontWeight:700,color:tipo===op.k?C.acc:C.texto}}>{op.label}</div>
                  <div style={{fontSize:10,color:C.sub,marginTop:1}}>{op.desc}</div>
                </div>
              ))}
            </div>
          </div>
          {/* Puntos */}
          {puntosDisponibles>0&&(
            <div style={{background:C.card,borderRadius:10,padding:'10px 12px',border:`1px solid ${C.gold}33`}}>
              <div style={{display:'flex',justifyContent:'space-between',marginBottom:6,fontSize:11}}>
                <span style={{color:C.gold,fontWeight:700}}>⭐ Puntos: {puntosDisponibles}</span>
                <span style={{color:C.sub}}>= ${(puntosDisponibles*valorPunto).toFixed(2)}</span>
              </div>
              <input type='number' value={puntosUsar||''} onChange={e=>setPU(Math.min(puntosDisponibles,parseInt(e.target.value)||0))}
                placeholder='¿Cuántos usar?' min='0' max={puntosDisponibles}
                style={{width:'100%',padding:'7px 10px',background:'rgba(255,255,255,0.06)',border:`1px solid ${C.gold}44`,borderRadius:7,color:C.texto,fontSize:12,outline:'none',boxSizing:'border-box'}}/>
              {valorPts>0&&<div style={{fontSize:12,color:C.gold,fontWeight:700,marginTop:4}}>Descuento: -${valorPts.toFixed(2)}</div>}
            </div>
          )}
          {/* Pagos */}
          <div>
            <div style={{fontSize:10,color:C.sub,fontWeight:700,letterSpacing:1.5,textTransform:'uppercase',marginBottom:8}}>Método(s) de pago</div>
            <div style={{display:'flex',flexDirection:'column',gap:6}}>
              {pagos.map((p,i)=>(
                <div key={i} style={{display:'flex',gap:6,alignItems:'center',background:C.card,borderRadius:9,padding:'8px 10px',border:`1px solid ${C.border}`}}>
                  <select value={p.metodo} onChange={e=>setPagos(prev=>prev.map((x,j)=>j===i?{...x,metodo:e.target.value}:x))}
                    style={{background:C.bg,border:'none',color:C.texto,fontSize:12,fontWeight:600,outline:'none',cursor:'pointer'}}>
                    {METODOS.filter(m=>m.k!=='puntos').map(m=><option key={m.k} value={m.k} style={{background:C.bg}}>{m.icon} {m.label}</option>)}
                  </select>
                  <span style={{color:C.sub,fontSize:12}}>$</span>
                  <input type='number' value={p.monto} onChange={e=>setPagos(prev=>prev.map((x,j)=>j===i?{...x,monto:e.target.value}:x))}
                    min='0' step='0.01'
                    style={{flex:1,padding:'4px 6px',background:'rgba(255,255,255,0.06)',border:`1px solid ${C.border}`,borderRadius:6,color:C.acc,fontSize:13,fontWeight:800,outline:'none',textAlign:'right'}}/>
                  {(p.metodo==='tarjeta'||p.metodo==='transferencia')&&(
                    <input value={p.ref} onChange={e=>setPagos(prev=>prev.map((x,j)=>j===i?{...x,ref:e.target.value}:x))}
                      placeholder='Ref.' style={{width:80,padding:'4px 7px',background:'rgba(255,255,255,0.04)',border:`1px solid ${C.border}`,borderRadius:6,color:C.sub,fontSize:11,outline:'none'}}/>
                  )}
                  {pagos.length>1&&<button onClick={()=>setPagos(prev=>prev.filter((_,j)=>j!==i))} style={{background:`${C.rojo}18`,border:'none',borderRadius:6,width:24,height:24,color:C.rojo,cursor:'pointer',fontSize:12}}>✕</button>}
                </div>
              ))}
              <button onClick={()=>setPagos(p=>[...p,{metodo:'tarjeta',monto:restante.toFixed(2),ref:''}])}
                style={{background:'transparent',border:`1px dashed ${C.acc2}55`,borderRadius:8,padding:'7px',color:C.acc2,fontSize:11,fontWeight:700,cursor:'pointer'}}>
                + Agregar método de pago
              </button>
            </div>
          </div>
          {/* Resumen */}
          <div style={{background:C.bg,borderRadius:10,padding:'10px 14px',border:`1px solid ${C.border}`,display:'flex',flexDirection:'column',gap:4}}>
            {valorPts>0&&<div style={{display:'flex',justifyContent:'space-between',fontSize:11}}><span style={{color:C.sub}}>Puntos</span><span style={{color:C.gold,fontWeight:700}}>-${valorPts.toFixed(2)}</span></div>}
            <div style={{display:'flex',justifyContent:'space-between',fontSize:11}}><span style={{color:C.sub}}>Recibido</span><span style={{color:C.texto,fontWeight:700}}>${(totalPagos+valorPts).toFixed(2)}</span></div>
            {cambio>0&&<div style={{display:'flex',justifyContent:'space-between',fontSize:15,borderTop:`1px solid ${C.border}`,paddingTop:6,marginTop:2}}><span style={{color:C.acc,fontWeight:700}}>Cambio</span><span style={{color:C.acc,fontWeight:900}}>${cambio.toFixed(2)}</span></div>}
            {restante>0&&<div style={{display:'flex',justifyContent:'space-between',fontSize:12}}><span style={{color:C.rojo}}>Falta</span><span style={{color:C.rojo,fontWeight:700}}>${restante.toFixed(2)}</span></div>}
          </div>
          <button onClick={()=>{if(!listo)return;onConfirmar(pagos.map(p=>({metodo:p.metodo,monto:parseFloat(p.monto)||0,referencia:p.ref||undefined})),tipo,puntosUsar);}}
            disabled={!listo}
            style={{background:listo?`linear-gradient(135deg,${C.acc},${C.acc2})`:`${C.border}`,border:'none',borderRadius:11,padding:'14px',fontSize:15,fontWeight:900,color:'#fff',cursor:listo?'pointer':'not-allowed',opacity:listo?1:0.5,boxShadow:listo?`0 8px 24px ${C.acc}44`:'none',letterSpacing:1}}>
            {listo?`✓ COBRAR $${(total-valorPts).toFixed(2)}`:'Completa el pago'}
          </button>
        </div>
      </div>
    </div>
  );
}
// ════════════════════════════════════════════════════════
// MODAL CITAS
// ════════════════════════════════════════════════════════
function ModalCitas({ citas, onSeleccionar, onCerrar }:{
  citas:Cita[]; onSeleccionar:(c:Cita)=>void; onCerrar:()=>void;
}) {
  return (
    <div style={{position:'fixed',inset:0,zIndex:900,background:'rgba(0,0,0,0.8)',display:'flex',alignItems:'center',justifyContent:'center',backdropFilter:'blur(4px)'}}>
      <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:18,width:'clamp(340px,48vw,580px)',maxHeight:'80vh',overflow:'hidden',display:'flex',flexDirection:'column'}}>
        <div style={{padding:'16px 20px',borderBottom:`1px solid ${C.border}`,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <div><div style={{fontSize:15,fontWeight:800,color:C.texto}}>📅 Citas de hoy</div><div style={{fontSize:11,color:C.sub,marginTop:1}}>Selecciona para cargar en el cobro</div></div>
          <button onClick={onCerrar} style={{background:C.card,border:'none',borderRadius:8,width:30,height:30,color:C.sub,cursor:'pointer'}}>✕</button>
        </div>
        <div style={{overflowY:'auto',padding:'10px 14px',display:'flex',flexDirection:'column',gap:7}}>
          {citas.length===0?(
            <div style={{textAlign:'center',padding:'28px',color:C.sub}}><div style={{fontSize:30,opacity:0.2,marginBottom:8}}>📅</div><div>No hay citas pendientes hoy</div></div>
          ):citas.map(c=>(
            <div key={c.id} onClick={()=>onSeleccionar(c)}
              style={{display:'flex',alignItems:'center',gap:12,padding:'11px 13px',borderRadius:10,border:`1px solid ${C.border}`,background:C.card,cursor:'pointer',transition:'border-color 0.12s'}}
              onMouseEnter={e=>(e.currentTarget.style.borderColor=C.acc)}
              onMouseLeave={e=>(e.currentTarget.style.borderColor=C.border)}>
              <div style={{width:42,height:42,borderRadius:9,background:`${C.acc}18`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:800,color:C.acc,flexShrink:0}}>{c.hora_cita?.substring(0,5)}</div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontWeight:700,fontSize:13,color:C.texto}}>{c.cliente_nombre}</div>
                <div style={{fontSize:11,color:C.sub,marginTop:1}}>{c.servicio_nombre}{c.empleado_nombre&&` · ${c.empleado_nombre}`}</div>
              </div>
              <div style={{textAlign:'right',flexShrink:0}}>
                <div style={{fontSize:14,fontWeight:800,color:C.acc}}>${Number(c.servicio_precio||0).toFixed(2)}</div>
                {Number(c.adelanto||0)>0&&<div style={{fontSize:10,color:C.gold,marginTop:1}}>Adelanto: ${Number(c.adelanto).toFixed(2)}</div>}
                {Number(c.adelanto||0)>0&&<div style={{fontSize:10,color:C.acc2,marginTop:1}}>Pendiente: ${(Number(c.servicio_precio||0)-Number(c.adelanto||0)).toFixed(2)}</div>}
                {!Number(c.adelanto||0)&&<div style={{fontSize:10,color:C.sub,marginTop:1}}>Cargar →</div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════
// TICKET VENTA
// ════════════════════════════════════════════════════════
function TicketVenta({ venta, detalle, pagos, onCerrar }:{
  venta:VentaCompleta; detalle:DetalleItem[]; pagos:PagoItem[]; onCerrar:()=>void;
}) {
  return (
    <div style={{position:'fixed',inset:0,zIndex:950,background:'rgba(0,0,0,0.88)',display:'flex',alignItems:'center',justifyContent:'center',backdropFilter:'blur(8px)'}}>
      <div style={{background:'#fff',borderRadius:14,width:340,maxHeight:'90vh',overflowY:'auto',color:'#111',padding:22,boxShadow:'0 32px 80px rgba(0,0,0,0.5)'}}>
        <div style={{textAlign:'center',marginBottom:14}}>
          <div style={{fontSize:18,fontWeight:900,letterSpacing:2}}>GLAMORA SUITES</div>
          <div style={{fontSize:10,color:'#666',marginTop:2}}>Salón de Belleza</div>
          <div style={{fontSize:10,color:'#999',marginTop:3}}>{new Date(venta.fecha).toLocaleString('es-SV')}</div>
          <div style={{fontFamily:'monospace',fontSize:12,fontWeight:700,color:'#333',marginTop:3}}>{venta.numero_factura}</div>
          <div style={{fontSize:10,color:'#555',marginTop:2,fontWeight:600}}>{venta.tipo_factura==='ccf'?'CRÉDITO FISCAL':'CONSUMIDOR FINAL'}</div>
        </div>
        {venta.cliente_nombre&&(
          <div style={{background:'#f6f6f6',borderRadius:7,padding:'7px 9px',marginBottom:10,fontSize:11}}>
            <div style={{fontWeight:700}}>Cliente: {venta.cliente_nombre}</div>
          </div>
        )}
        <div style={{borderTop:'1px dashed #ddd',borderBottom:'1px dashed #ddd',padding:'9px 0',marginBottom:10}}>
          {detalle.map((d,i)=>(
            <div key={i} style={{display:'flex',justifyContent:'space-between',fontSize:11,marginBottom:4}}>
              <div style={{flex:1}}><div style={{fontWeight:600}}>{d.nombre}</div></div>
              <div style={{textAlign:'right',flexShrink:0,marginLeft:8}}>
                <div>${Number(d.precio).toFixed(2)}</div>
                {d.descuento>0&&<div style={{fontSize:10,color:'#e74c3c'}}>-${Number(d.descuento).toFixed(2)}</div>}
              </div>
            </div>
          ))}
        </div>
        <div style={{fontSize:11,marginBottom:3,display:'flex',justifyContent:'space-between'}}><span>Subtotal</span><span>${Number(venta.subtotal||venta.total).toFixed(2)}</span></div>
        {Number(venta.descuento)>0&&<div style={{fontSize:11,marginBottom:3,display:'flex',justifyContent:'space-between',color:'#e74c3c'}}><span>Descuento</span><span>-${Number(venta.descuento).toFixed(2)}</span></div>}
        {Number(venta.impuesto)>0&&<div style={{fontSize:11,marginBottom:3,display:'flex',justifyContent:'space-between'}}><span>IVA 13%</span><span>${Number(venta.impuesto).toFixed(2)}</span></div>}
        <div style={{display:'flex',justifyContent:'space-between',fontWeight:900,fontSize:15,borderTop:'2px solid #111',paddingTop:7,marginTop:4}}><span>TOTAL</span><span>${Number(venta.total).toFixed(2)}</span></div>
        <div style={{marginTop:10,fontSize:11,color:'#555'}}>
          {pagos.map((p,i)=><div key={i} style={{display:'flex',justifyContent:'space-between'}}><span style={{textTransform:'capitalize'}}>{p.metodo}</span><span>${Number(p.monto).toFixed(2)}</span></div>)}
        </div>
        {venta.puntos_ganados>0&&<div style={{marginTop:10,textAlign:'center',fontSize:11,color:'#f39c12',background:'#fff9e6',borderRadius:7,padding:'5px 8px'}}>⭐ Ganaste {venta.puntos_ganados} puntos</div>}
        <div style={{textAlign:'center',marginTop:14,fontSize:10,color:'#999'}}>Cajero: {venta.cajero_nombre||'—'}<br/>¡Gracias por tu visita!</div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginTop:14}}>
          <button onClick={()=>window.print()} style={{background:'#f4f4f4',border:'1px solid #ddd',borderRadius:9,padding:'10px',fontSize:12,fontWeight:700,cursor:'pointer'}}>🖨 Imprimir</button>
          <button onClick={onCerrar} style={{background:`linear-gradient(135deg,${C.acc},${C.acc2})`,border:'none',borderRadius:9,padding:'10px',fontSize:12,fontWeight:700,color:'#fff',cursor:'pointer'}}>✓ Cerrar</button>
        </div>
      </div>
    </div>
  );
}
// ════════════════════════════════════════════════════════
// GENERADOR FACTURA HTML FORMATO SV
// ════════════════════════════════════════════════════════
function generarHTMLFactura(venta:VentaCompleta, detalle:DetalleItem[], pagos:PagoItem[]) {
  const fecha = new Date(venta.fecha).toLocaleString('es-SV',{day:'2-digit',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'});
  const tipo  = venta.tipo_factura==='ccf'?'CREDITO FISCAL':'CONSUMIDOR FINAL';
  const rows  = detalle.map(d=>`
    <tr>
      <td style="padding:6px 8px;border-bottom:1px solid #eee">${d.nombre}</td>
      <td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right">$${Number(d.precio).toFixed(2)}</td>
      <td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right;color:#c00">${Number(d.descuento||0)>0?'-$'+Number(d.descuento).toFixed(2):''}</td>
      <td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right;font-weight:700">$${(Number(d.precio)-Number(d.descuento||0)).toFixed(2)}</td>
    </tr>`).join('');
  const pagosHTML = pagos.map(p=>`${p.metodo.charAt(0).toUpperCase()+p.metodo.slice(1)}: $${Number(p.monto).toFixed(2)}`).join(' &nbsp;|&nbsp; ');
  return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">
<title>${tipo} ${venta.numero_factura}</title>
<style>
body{font-family:Arial,sans-serif;color:#111;margin:0;padding:24px;font-size:13px;max-width:700px;margin:auto}
.header{text-align:center;padding-bottom:16px;border-bottom:2px solid #111;margin-bottom:16px}
.salon-nombre{font-size:22px;font-weight:900;letter-spacing:2px}
.salon-sub{font-size:11px;color:#555;line-height:1.7;margin-top:4px}
.doc-tipo{display:inline-block;background:#111;color:#fff;padding:4px 16px;border-radius:3px;font-weight:700;font-size:12px;margin:8px 0 4px}
.doc-num{font-family:monospace;font-size:15px;font-weight:700}
.info{display:flex;gap:16px;margin:14px 0;font-size:12px}
.info-box{flex:1;background:#f7f7f7;padding:8px 10px;border-radius:4px}
.lbl{font-size:10px;color:#888;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:2px}
table{width:100%;border-collapse:collapse;font-size:12px;margin:14px 0}
thead th{background:#111;color:#fff;padding:7px 8px;font-size:11px;text-align:left}
.tot{margin-left:auto;width:220px;font-size:12px;border-collapse:collapse}
.tot td{padding:3px 6px}
.tot-final td{font-size:15px;font-weight:900;border-top:2px solid #111;padding-top:8px}
.footer{text-align:center;margin-top:20px;padding-top:12px;border-top:1px dashed #ccc;font-size:11px;color:#888}
@media print{body{padding:8px}}
</style></head><body>
<div class="header">
  <div class="salon-nombre">GLAMORA SUITES</div>
  <div class="salon-sub">Salon de Belleza &amp; Spa &nbsp;|&nbsp; San Salvador, El Salvador<br>Tel: (503) 0000-0000 &nbsp;|&nbsp; contacto@glamorasuites.com</div>
  <div class="doc-tipo">${tipo}</div><br>
  <div class="doc-num">${venta.numero_factura}</div>
</div>
<div class="info">
  <div class="info-box"><div class="lbl">Fecha</div><div>${fecha}</div></div>
  <div class="info-box"><div class="lbl">Cliente</div><div>${venta.cliente_nombre||'Consumidor Final'}</div></div>
  <div class="info-box"><div class="lbl">Documento</div><div>${tipo}</div></div>
</div>
<table>
  <thead><tr><th>Descripcion</th><th style="text-align:right">Precio</th><th style="text-align:right">Descuento</th><th style="text-align:right">Total</th></tr></thead>
  <tbody>${rows}</tbody>
</table>
<table class="tot">
  <tr><td>Subtotal</td><td style="text-align:right">$${Number(venta.subtotal||venta.total).toFixed(2)}</td></tr>
  ${Number(venta.descuento||0)>0?`<tr><td style="color:#c00">Descuento</td><td style="text-align:right;color:#c00">-$${Number(venta.descuento).toFixed(2)}</td></tr>`:''}
  ${Number(venta.impuesto||0)>0?`<tr><td>IVA 13%</td><td style="text-align:right">$${Number(venta.impuesto).toFixed(2)}</td></tr>`:''}
  <tr class="tot-final"><td><strong>TOTAL</strong></td><td style="text-align:right"><strong>$${Number(venta.total).toFixed(2)}</strong></td></tr>
</table>
<div style="font-size:12px;margin-top:8px"><strong>Forma de pago:</strong> ${pagosHTML}</div>
<div class="footer">Este documento es comprobante de su transaccion.<br>Gracias por su visita a Glamora Suites!</div>
<script>window.onload=()=>window.print();</script>
</body></html>`;
}

// ════════════════════════════════════════════════════════
// PESTAÑA ANULACIONES
// ════════════════════════════════════════════════════════
function TabAnulaciones() {
  const [data,     setData]     = useState<{id:number;numero_factura_ref:string;motivo:string;fecha:string;usuario_nombre?:string;venta_total?:number}[]>([]);
  const [cargando, setCargando] = useState(true);
  const [filtFecha,setFiltFecha]= useState('');

  const cargar = useCallback(async()=>{
    setCargando(true);
    try {
      const params = new URLSearchParams();
      if(filtFecha) params.set('fecha',filtFecha);
      const r = await fetch(`${API}/api/ventas/anulaciones?${params}`,{headers:{Authorization:`Bearer ${tok()}`}});
      const d = await r.json();
      if(d.ok) setData(d.anulaciones||[]);
    } catch(e){console.error(e);}
    setCargando(false);
  },[filtFecha]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{cargar();},[]);

  return (
    <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
      <div style={{padding:'10px 16px',borderBottom:`1px solid ${C.border}`,flexShrink:0,display:'flex',gap:8,alignItems:'center'}}>
        <div style={{fontSize:13,fontWeight:700,color:C.rojo}}>🚫 Registro de Anulaciones / Notas de Crédito</div>
        <input type='date' value={filtFecha} onChange={e=>setFiltFecha(e.target.value)}
          style={{padding:'6px 10px',background:C.card,border:`1px solid ${C.border}`,borderRadius:7,color:C.texto,fontSize:12,outline:'none',marginLeft:'auto'}}/>
        <button onClick={cargar} style={{background:`${C.rojo}18`,border:`1px solid ${C.rojo}33`,borderRadius:7,padding:'6px 13px',color:C.rojo,fontSize:11,fontWeight:700,cursor:'pointer'}}>↻</button>
      </div>
      <div style={{flex:1,overflowY:'auto',padding:'10px 14px',display:'flex',flexDirection:'column',gap:7}}>
        {cargando?<div style={{textAlign:'center',padding:'40px',color:C.sub}}>Cargando...</div>
        :data.length===0?(
          <div style={{textAlign:'center',padding:'40px',color:C.sub}}>
            <div style={{fontSize:36,opacity:0.2,marginBottom:10}}>🚫</div>
            <div>No hay anulaciones registradas</div>
          </div>
        ):data.map(a=>(
          <div key={a.id} style={{background:C.card,border:`1px solid ${C.rojo}33`,borderRadius:11,padding:'12px 16px',display:'flex',alignItems:'center',gap:14}}>
            <div style={{width:42,height:42,borderRadius:9,background:`${C.rojo}18`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:16,flexShrink:0}}>🚫</div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{display:'flex',gap:10,alignItems:'center',marginBottom:4}}>
                <span style={{fontFamily:'monospace',fontSize:12,fontWeight:700,color:C.morado,background:`${C.morado}14`,padding:'2px 8px',borderRadius:5}}>{a.numero_factura_ref}</span>
                <span style={{fontSize:10,color:C.sub}}>{new Date(a.fecha).toLocaleString('es-SV',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</span>
              </div>
              <div style={{fontSize:12,color:C.texto,marginBottom:2}}><strong>Motivo:</strong> {a.motivo}</div>
              {a.usuario_nombre&&<div style={{fontSize:11,color:C.sub}}>Autorizado por: {a.usuario_nombre}</div>}
            </div>
            {a.venta_total&&<div style={{textAlign:'right',flexShrink:0}}>
              <div style={{fontSize:14,fontWeight:800,color:C.rojo}}>-${Number(a.venta_total).toFixed(2)}</div>
              <div style={{fontSize:10,color:C.sub,marginTop:1}}>Nota de Crédito</div>
            </div>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════
// MODAL DETALLE VENTA (click en venta para ver + anular)
// ════════════════════════════════════════════════════════
function ModalDetalleVenta({ ventaId, onCerrar, onAnulada, rol }:{
  ventaId:number; onCerrar:()=>void; onAnulada:()=>void; rol:string;
}) {
  const [data,     setData]     = useState<{venta:VentaCompleta;detalle:DetalleItem[];pagos:PagoItem[]}|null>(null);
  const [cargando, setCargando] = useState(true);
  const [modalAnu, setModalAnu] = useState(false);
  const [motivoAnu,setMotivoAnu]= useState('');
  const [procesando,setProcesando]=useState(false);
  const [msgAnu,   setMsgAnu]   = useState('');

  useEffect(()=>{
    fetch(`${API}/api/ventas/${ventaId}`,{headers:{Authorization:`Bearer ${tok()}`}})
      .then(r=>r.json()).then(d=>{ if(d.ok) setData({venta:d.venta,detalle:d.detalle||[],pagos:d.pagos||[]}); })
      .finally(()=>setCargando(false));
  },[ventaId]);

  const puedeAnular = (rol==='admin'||rol==='gerente'||rol==='superadmin') && data?.venta?.estado!=='anulada';

  const anular = async () => {
    if(!motivoAnu.trim()){setMsgAnu('Ingresa el motivo de anulación');return;}
    setProcesando(true);
    try {
      const r = await fetch(`${API}/api/ventas/${ventaId}/anular`,{
        method:'POST', headers:{Authorization:`Bearer ${tok()}`,'Content-Type':'application/json'},
        body: JSON.stringify({motivo:motivoAnu}),
      });
      const d = await r.json();
      if(d.ok){ onAnulada(); onCerrar(); }
      else setMsgAnu(d.msg||'Error al anular');
    } catch { setMsgAnu('Error de conexión'); }
    setProcesando(false);
  };

  return (
    <div style={{position:'fixed',inset:0,zIndex:920,background:'rgba(0,0,0,0.85)',display:'flex',alignItems:'center',justifyContent:'center',backdropFilter:'blur(6px)'}}>
      <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:18,width:'clamp(360px,54vw,680px)',maxHeight:'92vh',overflowY:'auto',boxShadow:`0 32px 80px rgba(0,0,0,0.6)`}}>
        {/* Header */}
        <div style={{padding:'16px 20px',borderBottom:`1px solid ${C.border}`,display:'flex',justifyContent:'space-between',alignItems:'center',background:`${C.acc2}08`}}>
          <div>
            <div style={{fontSize:10,color:C.sub,letterSpacing:2,textTransform:'uppercase'}}>Detalle de venta</div>
            <div style={{fontSize:16,fontWeight:800,color:C.texto,fontFamily:'monospace'}}>{data?.venta?.numero_factura||'...'}</div>
          </div>
          <div style={{display:'flex',gap:8,alignItems:'center'}}>
            {data?.venta?.estado==='anulada'&&<span style={{fontSize:11,background:`${C.rojo}22`,color:C.rojo,padding:'3px 10px',borderRadius:6,fontWeight:700}}>ANULADA</span>}
            {data?.venta&&(
              <button onClick={()=>{
                const w = window.open('','_blank');
                if(w) {
                  w.document.write(generarHTMLFactura(data.venta, data.detalle, data.pagos));
                  w.document.close();
                  w.print();
                }
              }} style={{background:`${C.acc2}18`,border:`1px solid ${C.acc2}44`,borderRadius:8,padding:'6px 13px',color:C.acc2,fontSize:11,fontWeight:700,cursor:'pointer'}}>
                ⬇ Descargar PDF
              </button>
            )}
            {puedeAnular&&!modalAnu&&(
              <button onClick={()=>setModalAnu(true)} style={{background:`${C.rojo}18`,border:`1px solid ${C.rojo}44`,borderRadius:8,padding:'6px 13px',color:C.rojo,fontSize:11,fontWeight:700,cursor:'pointer'}}>
                ⚠ Anular
              </button>
            )}
            <button onClick={onCerrar} style={{background:C.card,border:'none',borderRadius:8,width:30,height:30,color:C.sub,cursor:'pointer'}}>✕</button>
          </div>
        </div>

        {cargando?(
          <div style={{padding:'40px',textAlign:'center',color:C.sub}}>Cargando...</div>
        ):data?(
          <div style={{padding:'18px 20px',display:'flex',flexDirection:'column',gap:14}}>
            {/* Info general */}
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(140px,1fr))',gap:8}}>
              {[
                {label:'Fecha',    val:new Date(data.venta.fecha).toLocaleString('es-SV',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})},
                {label:'Tipo',     val:data.venta.tipo_factura==='ccf'?'Crédito Fiscal':'Consumidor Final'},
                {label:'Cliente',  val:data.venta.cliente_nombre||'Sin registro'},
                {label:'Cajero',   val:data.venta.cajero_nombre||'—'},
              ].map(x=>(
                <div key={x.label} style={{background:C.card,borderRadius:9,padding:'9px 11px',border:`1px solid ${C.border}`}}>
                  <div style={{fontSize:9,color:C.sub,textTransform:'uppercase',letterSpacing:1,marginBottom:2}}>{x.label}</div>
                  <div style={{fontSize:12,fontWeight:700,color:C.texto}}>{x.val}</div>
                </div>
              ))}
            </div>

            {/* Detalle items */}
            <div>
              <div style={{fontSize:10,color:C.sub,fontWeight:700,letterSpacing:1.5,textTransform:'uppercase',marginBottom:7}}>Servicios / Productos</div>
              <div style={{display:'flex',flexDirection:'column',gap:5}}>
                {data.detalle.map((d,i)=>(
                  <div key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'8px 11px',background:C.card,borderRadius:8,border:`1px solid ${C.border}`}}>
                    <div>
                      <div style={{fontSize:12,fontWeight:600,color:C.texto}}>{d.nombre}</div>
                      {d.empleado_nombre&&<div style={{fontSize:10,color:C.sub,marginTop:1}}>👤 {d.empleado_nombre} <span style={{color:C.sub,fontSize:9}}>(interno)</span></div>}
                    </div>
                    <div style={{textAlign:'right'}}>
                      <div style={{fontSize:13,fontWeight:800,color:C.acc}}>${Number(d.precio).toFixed(2)}</div>
                      {d.descuento>0&&<div style={{fontSize:10,color:C.gold}}>-${Number(d.descuento).toFixed(2)}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Totales */}
            <div style={{background:C.bg,borderRadius:10,padding:'11px 14px',border:`1px solid ${C.border}`,display:'flex',flexDirection:'column',gap:4}}>
              <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:C.sub}}><span>Subtotal</span><span style={{color:C.texto}}>${Number(data.venta.subtotal||data.venta.total).toFixed(2)}</span></div>
              {Number(data.venta.descuento)>0&&<div style={{display:'flex',justifyContent:'space-between',fontSize:11}}><span style={{color:C.gold}}>Descuento</span><span style={{color:C.gold}}>-${Number(data.venta.descuento).toFixed(2)}</span></div>}
              {Number(data.venta.impuesto)>0&&<div style={{display:'flex',justifyContent:'space-between',fontSize:11}}><span style={{color:C.sub}}>IVA 13%</span><span style={{color:C.texto}}>${Number(data.venta.impuesto).toFixed(2)}</span></div>}
              <div style={{display:'flex',justifyContent:'space-between',fontSize:16,fontWeight:900,borderTop:`1px solid ${C.border}`,paddingTop:7,marginTop:3}}><span style={{color:C.texto}}>TOTAL</span><span style={{color:C.acc}}>${Number(data.venta.total).toFixed(2)}</span></div>
            </div>

            {/* Pagos */}
            <div>
              <div style={{fontSize:10,color:C.sub,fontWeight:700,letterSpacing:1.5,textTransform:'uppercase',marginBottom:7}}>Métodos de pago</div>
              <div style={{display:'flex',gap:7,flexWrap:'wrap'}}>
                {data.pagos.map((p,i)=>(
                  <div key={i} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:8,padding:'7px 12px',fontSize:12,fontWeight:700}}>
                    <span style={{color:C.sub,textTransform:'capitalize'}}>{p.metodo}</span>
                    <span style={{color:C.acc,marginLeft:8}}>${Number(p.monto).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Anulación */}
            {modalAnu&&(
              <div style={{background:`${C.rojo}0d`,border:`1px solid ${C.rojo}44`,borderRadius:12,padding:'14px 16px',display:'flex',flexDirection:'column',gap:10}}>
                <div style={{fontSize:13,fontWeight:800,color:C.rojo}}>⚠ Anulación de documento</div>
                <div style={{fontSize:11,color:C.sub}}>Esta acción generará una Nota de Crédito (DTE tipo 06) y quedará registrada. Solo admin/gerente puede realizarla.</div>
                <textarea value={motivoAnu} onChange={e=>setMotivoAnu(e.target.value)}
                  placeholder='Motivo de anulación (requerido)...' rows={2}
                  style={{padding:'8px 10px',background:'rgba(255,255,255,0.05)',border:`1px solid ${C.rojo}44`,borderRadius:8,color:C.texto,fontSize:12,outline:'none',resize:'none'}}/>
                {msgAnu&&<div style={{fontSize:11,color:C.rojo,fontWeight:600}}>{msgAnu}</div>}
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
                  <button onClick={()=>{setModalAnu(false);setMotivoAnu('');setMsgAnu('');}} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:8,padding:'9px',fontSize:12,fontWeight:700,color:C.sub,cursor:'pointer'}}>Cancelar</button>
                  <button onClick={anular} disabled={procesando} style={{background:procesando?C.border:`linear-gradient(135deg,${C.rojo},#c0392b)`,border:'none',borderRadius:8,padding:'9px',fontSize:12,fontWeight:700,color:'#fff',cursor:procesando?'not-allowed':'pointer',opacity:procesando?0.6:1}}>
                    {procesando?'Procesando...':'Confirmar anulación'}
                  </button>
                </div>
              </div>
            )}
          </div>
        ):null}
      </div>
    </div>
  );
}
// ════════════════════════════════════════════════════════
// PANEL POS - cuenta individual
// ════════════════════════════════════════════════════════

// ── Botón item (servicio o producto) ─────────────────────
function ItemBtn({ item, onAdd }:{ item:{id:number;nombre:string;precio:number;stock?:number;_tipo:'servicio'|'producto';categoria_id?:number}; onAdd:()=>void }) {
  const sinStock = item._tipo==='producto' && item.stock<=0;
  return (
    <button
      disabled={sinStock}
      onClick={()=>{ if(sinStock){ alert('Sin stock disponible para este producto'); return; } onAdd(); }}
      title={sinStock?'Sin stock disponible':item.nombre}
      style={{background:sinStock?`${C.border}44`:C.card,border:`1px solid ${sinStock?C.rojo+'44':C.border}`,borderRadius:10,padding:'12px 10px',textAlign:'left' as const,cursor:sinStock?'not-allowed':'pointer',transition:'border-color 0.12s',display:'flex',flexDirection:'column',gap:4,opacity:sinStock?0.5:1,position:'relative' as const}}
      onMouseEnter={e=>{ if(!sinStock) e.currentTarget.style.borderColor=item._tipo==='producto'?C.morado:C.acc; }}
      onMouseLeave={e=>{ e.currentTarget.style.borderColor=sinStock?`${C.rojo}44`:C.border; }}>
      {sinStock&&<div style={{position:'absolute' as const,top:4,right:6,fontSize:9,fontWeight:800,color:C.rojo}}>SIN STOCK</div>}
      <div style={{fontSize:12,fontWeight:700,color:sinStock?C.sub:C.texto,lineHeight:1.3}}>{item.nombre}</div>
      <div style={{fontSize:14,fontWeight:900,color:sinStock?C.sub:item._tipo==='producto'?C.morado:C.acc}}>${Number(item.precio).toFixed(2)}</div>
      {item._tipo==='producto'&&item.stock!==undefined&&(
        <div style={{fontSize:10,color:sinStock?C.rojo:C.sub,fontWeight:sinStock?700:400}}>Stock: {item.stock}</div>
      )}
    </button>
  );
}

function PanelCuenta({ cuenta, onChange, onCobrar, empleados, categorias, servicios, productos, clientes, citasDia, onCargarCita, valorPunto, puntoPorServicio }:{
  cuenta:Cuenta; onChange:(c:Cuenta)=>void; onCobrar:(c:Cuenta)=>void;
  empleados:Empleado[]; categorias:Categoria[]; servicios:Servicio[];
  productos:Producto[]; clientes:Cliente[]; citasDia:Cita[];
  onCargarCita:(cita:Cita,cuentaId:string)=>void;
  valorPunto:number; puntoPorServicio:number;
}) {
  const [catSel,    setCatSel]    = useState<number|null>(null);
  const [subcatProd,setSubcatProd] = useState<number|null>(null);
  const [busq,      setBusq]      = useState(cuenta.buscarCli);
  const [showDrop,  setShowDrop]  = useState(false);
  const [showCitas, setShowCitas] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  const sf = (k:keyof Cuenta, v:Cuenta[keyof Cuenta]) => onChange({...cuenta,[k]:v});
  const cliFilt = busq.length>=1 ? clientes.filter(c=>c.nombre.toLowerCase().includes(busq.toLowerCase())||c.telefono?.includes(busq)) : [];
  const srvFilt = catSel ? servicios.filter(s=>s.categoria_id===catSel) : servicios;
  const subtotal = cuenta.items.reduce((s,i)=>s+(i.precio*i.cantidad-i.descuento),0);
  const desc     = parseFloat(cuenta.descGlobal)||0;
  const total    = Math.max(0,subtotal-desc);
  const ptsGanar = Math.floor(cuenta.items.filter(i=>i.tipo_item==='servicio').length*puntoPorServicio);

  const addServicio = (s:Servicio) => {
    const emp = empleados[0];
    sf('items',[...cuenta.items,{uid:uid(),tipo_item:'servicio',item_id:s.id,nombre:s.nombre,precio:s.precio,cantidad:1,descuento:0,empleado_id:emp?.id,empleado_nombre:emp?.nombre,comision:emp?.comision_servicio||0}]);
  };
  const addProducto = (p:Producto) => {
    sf('items',[...cuenta.items,{uid:uid(),tipo_item:'producto',item_id:p.id,nombre:p.nombre,precio:p.precio,cantidad:1,descuento:0,comision:0}]);
  };
  const updItem = (uid:string,k:keyof ItemPOS,v:string|number|boolean|undefined) =>
    sf('items',cuenta.items.map(i=>i.uid===uid?{...i,[k]:v}:i));
  const delItem = (uid:string) => sf('items',cuenta.items.filter(i=>i.uid!==uid));

  return (
    <div style={{display:'grid',gridTemplateColumns:'1fr 360px',height:'100%',overflow:'hidden'}}>
      {/* ── Izquierda: catálogo ── */}
      <div style={{display:'flex',flexDirection:'column',borderRight:`1px solid ${C.border}`,overflow:'hidden'}}>
        {/* Cliente */}
        <div style={{padding:'10px 14px',borderBottom:`1px solid ${C.border}`,background:C.panel,flexShrink:0}}>
          <div style={{display:'flex',gap:8,marginBottom:cuenta.cliente?6:0}}>
            <div style={{position:'relative',flex:1}} ref={dropRef}>
              <input value={busq}
                onChange={e=>{setBusq(e.target.value);setShowDrop(true);if(!e.target.value){sf('cliente',null);sf('buscarCli','');}}}
                onFocus={()=>{if(busq&&!cuenta.cliente)setShowDrop(true);}}
                onBlur={()=>setTimeout(()=>setShowDrop(false),150)}
                placeholder='🔍 Buscar cliente o "De paso"...'
                style={{width:'100%',padding:'8px 10px',boxSizing:'border-box',background:cuenta.cliente?`${C.acc}10`:C.card,border:`1px solid ${cuenta.cliente?C.acc:C.border}`,borderRadius:8,color:C.texto,fontSize:12,outline:'none'}}/>
              {showDrop&&busq&&!cuenta.cliente&&cliFilt.length>0&&busq!==cuenta.buscarCli&&(
                <div style={{position:'absolute',top:'100%',left:0,right:0,background:C.panel,border:`1px solid ${C.border}`,borderRadius:9,zIndex:99,marginTop:3,maxHeight:170,overflowY:'auto',boxShadow:`0 8px 24px rgba(0,0,0,0.5)`}}>
                  <div onClick={()=>{sf('cliente',null);sf('buscarCli','De paso');setBusq('De paso');setShowDrop(false);}}
                    style={{padding:'9px 12px',cursor:'pointer',borderBottom:`1px solid ${C.border}`,display:'flex',alignItems:'center',gap:8,fontSize:12,color:C.sub,fontStyle:'italic'}}
                    onMouseEnter={e=>e.currentTarget.style.background=`${C.border}55`}
                    onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                    🚶 Cliente de paso (sin registro)
                  </div>
                  {cliFilt.map(c=>(
                    <div key={c.id} onClick={()=>{sf('cliente',c);sf('buscarCli',c.nombre);setBusq(c.nombre);setShowDrop(false);(document.activeElement as HTMLElement)?.blur();}}
                      style={{padding:'8px 12px',cursor:'pointer',display:'flex',alignItems:'center',gap:9,borderBottom:`1px solid ${C.border}`}}
                      onMouseEnter={e=>e.currentTarget.style.background=`${C.acc}0d`}
                      onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                      <div style={{width:30,height:30,borderRadius:7,background:`${C.acc}20`,display:'flex',alignItems:'center',justifyContent:'center',fontWeight:800,color:C.acc,fontSize:12,flexShrink:0}}>{c.nombre.charAt(0)}</div>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontSize:12,fontWeight:600,color:C.texto}}>{c.nombre}</div>
                        <div style={{fontSize:10,color:C.sub}}>{c.telefono} · ⭐{c.puntos_fidelidad}pts</div>
                      </div>
                      {c.descuento_porcentaje>0&&<span style={{fontSize:10,color:C.gold,fontWeight:700}}>{c.descuento_porcentaje}%</span>}
                    </div>
                  ))}
                </div>
              )}
              {cuenta.cliente&&<button onClick={()=>{sf('cliente',null);sf('buscarCli','');setBusq('');setShowDrop(false);}} style={{position:'absolute',right:8,top:'50%',transform:'translateY(-50%)',background:'none',border:'none',color:C.sub,cursor:'pointer',fontSize:14}}>✕</button>}
            </div>
            <button onClick={()=>setShowCitas(true)} style={{background:`${C.acc2}18`,border:`1px solid ${C.acc2}44`,borderRadius:8,padding:'0 11px',color:C.acc2,fontSize:11,fontWeight:700,cursor:'pointer',whiteSpace:'nowrap',flexShrink:0}}>
              📅 Cita ({citasDia.length})
            </button>
          </div>
          {cuenta.cliente&&(
            <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
              <span style={{fontSize:10,background:`${C.acc}18`,color:C.acc,padding:'2px 7px',borderRadius:5,fontWeight:600}}>✓ {cuenta.cliente.nombre}</span>
              {cuenta.cliente.puntos_fidelidad>0&&<span style={{fontSize:10,background:`${C.gold}18`,color:C.gold,padding:'2px 7px',borderRadius:5,fontWeight:600}}>⭐{cuenta.cliente.puntos_fidelidad}pts</span>}
              {cuenta.cliente.membresia_activa&&<span style={{fontSize:10,background:`${C.gold}18`,color:C.gold,padding:'2px 7px',borderRadius:5,fontWeight:600}}>👑VIP</span>}
              {(cuenta.adelantoCita||0)>0&&<span style={{fontSize:10,background:`${C.gold}22`,color:C.gold,padding:'2px 7px',borderRadius:5,fontWeight:700}}>💰 Adelanto: ${Number(cuenta.adelantoCita).toFixed(2)}</span>}
              {(cuenta.adelantoCita||0)>0&&<span style={{fontSize:10,background:`${C.acc2}18`,color:C.acc2,padding:'2px 7px',borderRadius:5,fontWeight:700}}>Pendiente: ${(subtotal - (cuenta.adelantoCita||0)).toFixed(2)}</span>}
            </div>
          )}
        </div>


        {/* Categorías */}
        <div style={{padding:'8px 12px',borderBottom:`1px solid ${C.border}`,flexShrink:0,display:'flex',gap:5,flexWrap:'wrap'}}>
          {[{id:null as number|null,nombre:'Todos',icono:''},...categorias,{id:-1 as number|null,nombre:'Productos',icono:'🛍️'}].map(cat=>(
            <button key={String(cat.id)} onClick={()=>{setCatSel(cat.id);setSubcatProd(null);}}
              style={{background:catSel===cat.id?`linear-gradient(135deg,${C.acc},${C.acc2})`:C.card,border:`1px solid ${catSel===cat.id?'transparent':C.border}`,borderRadius:8,padding:'5px 12px',color:catSel===cat.id?'#fff':C.sub,fontSize:11,fontWeight:700,cursor:'pointer',transition:'all 0.13s'}}>
              {cat.icono} {cat.nombre}
            </button>
          ))}
        </div>

        {/* Subcategorías cuando está en Productos */}
        {catSel===-1&&(
          <div style={{padding:'5px 12px',borderBottom:`1px solid ${C.border}`,flexShrink:0,display:'flex',gap:4,flexWrap:'wrap',background:`${C.morado}08`}}>
            <button onClick={()=>setSubcatProd(null)}
              style={{padding:'3px 10px',borderRadius:6,border:`1px solid ${subcatProd===null?C.morado:C.border}`,background:subcatProd===null?`${C.morado}22`:'transparent',color:subcatProd===null?C.morado:C.sub,fontSize:10,fontWeight:700,cursor:'pointer'}}>
              Todos
            </button>
            {Array.from(new Set(productos.filter(p=>p.categoria_id).map(p=>p.categoria_id))).map(cid=>{
              const prod = productos.find(p=>p.categoria_id===cid);
              return prod?(
                <button key={cid} onClick={()=>setSubcatProd(cid as number)}
                  style={{padding:'3px 10px',borderRadius:6,border:`1px solid ${subcatProd===cid?C.morado:C.border}`,background:subcatProd===cid?`${C.morado}22`:'transparent',color:subcatProd===cid?C.morado:C.sub,fontSize:10,fontWeight:700,cursor:'pointer'}}>
                  {prod.categoria_icono||'📦'} {prod.categoria_nombre||'Sin categoría'}
                </button>
              ):null;
            })}
          </div>
        )}

        {/* Grid servicios/productos */}
        <div style={{flex:1,overflowY:'auto',padding:'10px 12px'}}>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(148px,1fr))',gap:7}}>
            {(catSel===-1
              ? productos.filter(p=>subcatProd===null||p.categoria_id===subcatProd).map(p=>({...p,_tipo:'producto' as const, stock:p.stock}))
              : srvFilt.map(s=>({...s,_tipo:'servicio' as const, stock:undefined}))
            ).map(item=>(
              <ItemBtn key={`${item._tipo}-${item.id}`} item={item} onAdd={()=>item._tipo==='producto'?addProducto(item as Producto):addServicio(item as Servicio)}/>
            ))}
          </div>
        </div>
      </div>

      {/* ── Derecha: cuenta ── */}
      <div style={{display:'flex',flexDirection:'column',overflow:'hidden'}}>
        <div style={{flex:1,overflowY:'auto',padding:'8px 10px',display:'flex',flexDirection:'column',gap:5}}>
          {cuenta.items.length===0?(
            <div style={{textAlign:'center',padding:'28px 14px',color:C.sub,opacity:0.5}}>
              <div style={{fontSize:28,marginBottom:6}}>🛒</div><div style={{fontSize:11}}>Agrega servicios o productos</div>
            </div>
          ):cuenta.items.map(item=>(
            <div key={item.uid} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:9,padding:'9px 10px'}}>
              <div style={{display:'flex',justifyContent:'space-between',marginBottom:5}}>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:11,fontWeight:700,color:C.texto}}>{item.nombre}</div>
                  <div style={{fontSize:9,color:item.tipo_item==='servicio'?C.acc:C.morado}}>{item.tipo_item==='servicio'?'Servicio':'Producto'}</div>
                </div>
                <button onClick={()=>delItem(item.uid)} style={{background:`${C.rojo}18`,border:'none',borderRadius:5,width:20,height:20,color:C.rojo,cursor:'pointer',fontSize:10,flexShrink:0}}>✕</button>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 80px 80px',gap:5}}>
                <div>
                  <div style={{fontSize:8,color:C.sub,marginBottom:1}}>Precio</div>
                  <div style={{position:'relative'}}>
                    <span style={{position:'absolute',left:5,top:'50%',transform:'translateY(-50%)',color:C.sub,fontSize:10}}>$</span>
                    <input type='number' value={item.precio} onChange={e=>updItem(item.uid,'precio',parseFloat(e.target.value)||0)}
                      style={{width:'100%',padding:'3px 3px 3px 14px',background:'rgba(255,255,255,0.05)',border:`1px solid ${C.border}`,borderRadius:5,color:C.acc,fontSize:12,fontWeight:800,outline:'none',boxSizing:'border-box'}}/>
                  </div>
                </div>
                <div>
                  <div style={{fontSize:8,color:C.sub,marginBottom:1}}>Cant.</div>
                  <div style={{display:'flex',gap:2}}>
                    <button onClick={()=>updItem(item.uid,'cantidad',Math.max(1,item.cantidad-1))} style={{background:C.border,border:'none',borderRadius:4,width:20,height:24,color:C.sub,cursor:'pointer',fontSize:12}}>-</button>
                    <input type='number' value={item.cantidad} onChange={e=>updItem(item.uid,'cantidad',Math.max(1,parseInt(e.target.value)||1))}
                      style={{width:28,padding:'2px',background:'rgba(255,255,255,0.05)',border:`1px solid ${C.border}`,borderRadius:5,color:C.texto,fontSize:11,outline:'none',textAlign:'center'}}/>
                    <button onClick={()=>updItem(item.uid,'cantidad',item.cantidad+1)} style={{background:C.acc,border:'none',borderRadius:4,width:20,height:24,color:C.bg,cursor:'pointer',fontSize:12,fontWeight:800}}>+</button>
                  </div>
                </div>
                <div>
                  <div style={{fontSize:8,color:C.sub,marginBottom:1}}>Dto.$</div>
                  <div style={{position:'relative'}}>
                    <span style={{position:'absolute',left:5,top:'50%',transform:'translateY(-50%)',color:C.sub,fontSize:10}}>$</span>
                    <input type='number' value={item.descuento||''} onChange={e=>updItem(item.uid,'descuento',parseFloat(e.target.value)||0)}
                      placeholder='0' min='0'
                      style={{width:'100%',padding:'3px 3px 3px 14px',background:'rgba(255,255,255,0.05)',border:`1px solid ${C.border}`,borderRadius:5,color:C.gold,fontSize:11,outline:'none',boxSizing:'border-box'}}/>
                  </div>
                </div>
              </div>
              {item.tipo_item==='servicio'&&empleados.length>0&&(
                <select value={item.empleado_id||''} onChange={e=>{
                  const emp=empleados.find(x=>x.id===parseInt(e.target.value));
                  updItem(item.uid,'empleado_id',emp?.id);
                  updItem(item.uid,'empleado_nombre',emp?.nombre||'');
                  updItem(item.uid,'comision',emp?.comision_servicio||0);
                }} style={{width:'100%',padding:'4px 7px',background:'rgba(255,255,255,0.04)',border:`1px solid ${C.border}`,borderRadius:6,color:C.sub,fontSize:10,outline:'none',marginTop:5}}>
                  <option value='' style={{background:C.bg}}>— Sin empleado —</option>
                  {empleados.map(e=><option key={e.id} value={e.id} style={{background:C.bg}}>{e.nombre} · {e.cargo}</option>)}
                </select>
              )}
              <div style={{textAlign:'right',marginTop:4,fontSize:12,fontWeight:800,color:C.texto}}>${((item.precio*item.cantidad)-(item.descuento||0)).toFixed(2)}</div>
            </div>
          ))}
        </div>

        {/* Totales + Cobrar */}
        {cuenta.items.length>0&&(
          <div style={{padding:'10px 11px',borderTop:`1px solid ${C.border}`,flexShrink:0,display:'flex',flexDirection:'column',gap:7}}>
            <div style={{display:'flex',alignItems:'center',gap:7}}>
              <span style={{fontSize:10,color:C.sub,flex:1}}>Descuento global</span>
              <div style={{position:'relative',width:90}}>
                <span style={{position:'absolute',left:6,top:'50%',transform:'translateY(-50%)',color:C.sub,fontSize:10}}>$</span>
                <input type='number' value={cuenta.descGlobal} onChange={e=>sf('descGlobal',e.target.value)}
                  placeholder='0.00' min='0' step='0.01'
                  style={{width:'100%',padding:'4px 4px 4px 16px',background:'rgba(255,255,255,0.05)',border:`1px solid ${C.border}`,borderRadius:6,color:C.gold,fontSize:11,outline:'none',boxSizing:'border-box'}}/>
              </div>
            </div>
            <div style={{background:C.bg,borderRadius:8,padding:'8px 11px',display:'flex',flexDirection:'column',gap:3}}>
              <div style={{display:'flex',justifyContent:'space-between',fontSize:10,color:C.sub}}><span>Subtotal</span><span style={{color:C.texto}}>${subtotal.toFixed(2)}</span></div>
              {desc>0&&<div style={{display:'flex',justifyContent:'space-between',fontSize:10}}><span style={{color:C.gold}}>Descuento</span><span style={{color:C.gold}}>-${desc.toFixed(2)}</span></div>}
              {ptsGanar>0&&cuenta.cliente&&<div style={{display:'flex',justifyContent:'space-between',fontSize:10}}><span style={{color:C.gold}}>⭐ Ganar</span><span style={{color:C.gold}}>+{ptsGanar}pts</span></div>}
              <div style={{display:'flex',justifyContent:'space-between',fontSize:15,fontWeight:900,borderTop:`1px solid ${C.border}`,paddingTop:5,marginTop:2}}>
                <span style={{color:C.texto}}>TOTAL</span><span style={{color:C.acc}}>${total.toFixed(2)}</span>
              </div>
            </div>
            <textarea value={cuenta.notas} onChange={e=>sf('notas',e.target.value)}
              placeholder='Notas...' rows={1}
              style={{padding:'6px 9px',background:'rgba(255,255,255,0.03)',border:`1px solid ${C.border}`,borderRadius:7,color:C.sub,fontSize:10,outline:'none',resize:'none'}}/>
            <button onClick={()=>onCobrar(cuenta)} style={{background:`linear-gradient(135deg,${C.acc},${C.acc2})`,border:'none',borderRadius:10,padding:'12px',fontSize:14,fontWeight:900,color:'#fff',cursor:'pointer',letterSpacing:0.5,boxShadow:`0 6px 20px ${C.acc}44`}}>
              💳 COBRAR ${total.toFixed(2)}
            </button>
          </div>
        )}
      </div>

      {showCitas&&<ModalCitas citas={citasDia} onSeleccionar={c=>{onCargarCita(c,cuenta.id);setShowCitas(false);}} onCerrar={()=>setShowCitas(false)}/>}
    </div>
  );
}
// ════════════════════════════════════════════════════════
// PESTAÑA VENTAS DEL DÍA
// ════════════════════════════════════════════════════════
function TabVentas({ rol }:{ rol:string }) {
  const [ventas,    setVentas]    = useState<VentaDia[]>([]);
  const [stats,     setStats]     = useState<StatsDia>({total_ventas:0,total_dia:0,cf:0,ccf:0});
  const [cargando,  setCargando]  = useState(true);
  const [filtFecha, setFiltFecha] = useState(new Date().toISOString().split('T')[0]);
  const [filtCli,   setFiltCli]   = useState('');
  const [filtEmp,   setFiltEmp]   = useState('');
  const [ventaDetId,setVentaDetId]= useState<number|null>(null);

  const cargar = useCallback(async()=>{
    setCargando(true);
    try {
      const params = new URLSearchParams();
      if(filtFecha) params.set('fecha',filtFecha);
      const r = await fetch(`${API}/api/ventas?${params}`,{headers:{Authorization:`Bearer ${tok()}`}});
      const d = await r.json();
      if(d.ok){ setVentas(d.ventas||[]); setStats(d.stats||{total_ventas:0,total_dia:0,cf:0,ccf:0}); }
    } catch(e){console.error(e);}
    setCargando(false);
  },[filtFecha]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{cargar();},[]);

  const ventasFilt = ventas.filter(v=>{
    const okCli = !filtCli || (v.cliente_nombre||'').toLowerCase().includes(filtCli.toLowerCase());
    const okEmp = !filtEmp || (v.empleado_nombre||v.cajero_nombre||'').toLowerCase().includes(filtEmp.toLowerCase());
    return okCli && okEmp;
  });

  return (
    <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
      {/* Stats */}
      <div style={{padding:'10px 16px',borderBottom:`1px solid ${C.border}`,flexShrink:0}}>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:8,marginBottom:10}}>
          {[
            {label:'Total ventas',    val:stats.total_ventas,     color:C.acc},
            {label:'Recaudado',       val:`$${Number(stats.total_dia||0).toFixed(2)}`, color:C.gold},
            {label:'Consumidor Final',val:stats.cf,               color:C.acc2},
            {label:'Crédito Fiscal',  val:stats.ccf,              color:C.morado},
          ].map(s=>(
            <div key={s.label} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:10,padding:'10px 12px'}}>
              <div style={{fontSize:9,color:C.sub,textTransform:'uppercase',letterSpacing:1,marginBottom:3}}>{s.label}</div>
              <div style={{fontSize:18,fontWeight:900,color:s.color}}>{s.val}</div>
            </div>
          ))}
        </div>
        {/* Filtros */}
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          <input type='date' value={filtFecha} onChange={e=>setFiltFecha(e.target.value)}
            style={{padding:'6px 10px',background:C.card,border:`1px solid ${C.border}`,borderRadius:7,color:C.texto,fontSize:12,outline:'none'}}/>
          <input value={filtCli} onChange={e=>setFiltCli(e.target.value)} placeholder='Buscar cliente...'
            style={{flex:1,minWidth:130,padding:'6px 10px',background:C.card,border:`1px solid ${C.border}`,borderRadius:7,color:C.texto,fontSize:12,outline:'none'}}/>
          <input value={filtEmp} onChange={e=>setFiltEmp(e.target.value)} placeholder='Empleado / cajero...'
            style={{flex:1,minWidth:130,padding:'6px 10px',background:C.card,border:`1px solid ${C.border}`,borderRadius:7,color:C.texto,fontSize:12,outline:'none'}}/>
          <button onClick={cargar} style={{background:`${C.acc}18`,border:`1px solid ${C.acc}33`,borderRadius:7,padding:'6px 13px',color:C.acc,fontSize:11,fontWeight:700,cursor:'pointer'}}>↻ Actualizar</button>
        </div>
      </div>

      {/* Lista ventas */}
      <div style={{flex:1,overflowY:'auto',padding:'10px 14px',display:'flex',flexDirection:'column',gap:6}}>
        {cargando?(
          <div style={{textAlign:'center',padding:'40px',color:C.sub}}>Cargando...</div>
        ):ventasFilt.length===0?(
          <div style={{textAlign:'center',padding:'40px',color:C.sub}}>
            <div style={{fontSize:36,opacity:0.2,marginBottom:10}}>📊</div>
            <div>No hay ventas para este filtro</div>
          </div>
        ):ventasFilt.map(v=>(
          <div key={v.id} onClick={()=>setVentaDetId(v.id)}
            style={{background:C.card,border:`1px solid ${v.estado==='anulada'?C.rojo+'44':C.border}`,borderRadius:11,padding:'11px 14px',cursor:'pointer',transition:'border-color 0.12s',opacity:v.estado==='anulada'?0.65:1}}
            onMouseEnter={e=>e.currentTarget.style.borderColor=v.estado==='anulada'?C.rojo:C.acc}
            onMouseLeave={e=>e.currentTarget.style.borderColor=v.estado==='anulada'?`${C.rojo}44`:C.border}>
            <div style={{display:'flex',alignItems:'center',gap:12}}>
              {/* Nro factura */}
              <div style={{fontFamily:'monospace',fontSize:11,fontWeight:700,color:C.morado,background:`${C.morado}14`,padding:'3px 8px',borderRadius:6,flexShrink:0}}>{v.numero_factura}</div>
              {/* Info */}
              <div style={{flex:1,minWidth:0}}>
                <div style={{display:'flex',alignItems:'center',gap:7,flexWrap:'wrap'}}>
                  <span style={{fontWeight:700,fontSize:13,color:C.texto}}>{v.cliente_nombre||'Sin registro'}</span>
                  {v.estado==='anulada'&&<span style={{fontSize:9,background:`${C.rojo}22`,color:C.rojo,padding:'1px 6px',borderRadius:4,fontWeight:700}}>ANULADA</span>}
                </div>
                <div style={{fontSize:10,color:C.sub,marginTop:2,display:'flex',gap:10,flexWrap:'wrap'}}>
                  <span>🕐 {new Date(v.fecha).toLocaleTimeString('es-SV',{hour:'2-digit',minute:'2-digit'})}</span>
                  <span>👤 Cajero: {v.cajero_nombre||'—'}</span>
                  {v.empleado_nombre&&<span>✂ {v.empleado_nombre}</span>}
                  <span>📦 {v.num_items} items</span>
                </div>
              </div>
              {/* Total y tipo */}
              <div style={{textAlign:'right',flexShrink:0}}>
                <div style={{fontSize:15,fontWeight:900,color:v.estado==='anulada'?C.sub:C.acc}}>${Number(v.total).toFixed(2)}</div>
                <div style={{fontSize:10,color:C.sub,marginTop:1,textTransform:'capitalize'}}>{v.tipo_factura?.replace('_',' ')}</div>
              </div>
              {/* Métodos pago */}
              <div style={{display:'flex',gap:4,flexShrink:0,flexWrap:'wrap'}}>
                {(v.pagos||[]).map((p,i)=>(
                  <span key={i} style={{fontSize:9,background:`${C.acc2}18`,color:C.acc2,padding:'2px 6px',borderRadius:4,textTransform:'capitalize'}}>{p.metodo}</span>
                ))}
              </div>
              <div style={{fontSize:11,color:C.sub,flexShrink:0}}>Ver →</div>
            </div>
          </div>
        ))}
      </div>

      {ventaDetId&&(
        <ModalDetalleVenta
          ventaId={ventaDetId}
          rol={rol}
          onCerrar={()=>setVentaDetId(null)}
          onAnulada={()=>{setVentaDetId(null);cargar();}}
        />
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════
// PESTAÑA CITAS FACTURADAS
// ════════════════════════════════════════════════════════
function TabCitas() {
  const [citas,    setCitas]    = useState<{id:number;hora_cita:string;fecha_cita:string;estado:string;cliente_nombre:string;servicio_nombre:string;empleado_nombre?:string;servicio_precio?:number;adelanto?:number;estado_pago?:string}[]>([]);
  const [cargando, setCargando] = useState(true);
  const [filtFecha,setFiltFecha]= useState(()=>{
    // Fecha hoy en zona El Salvador UTC-6
    const d = new Date();
    const sv = new Date(d.getTime() - 6*60*60*1000);
    return sv.toISOString().split('T')[0];
  });
  const [filtEst,  setFiltEst]  = useState('todos');

  const cargar = useCallback(async()=>{
    setCargando(true);
    try {
      // Usar /api/citas para ver TODAS incluidas completadas/facturadas
      const params = new URLSearchParams();
      if(filtFecha) params.set('fecha_cita', filtFecha);
      try{
        const tk=localStorage.getItem('token');
        if(tk){const p=JSON.parse(atob(tk.split('.')[1]));if(p.sucursal_id)params.set('sucursal_id',String(p.sucursal_id));}
      }catch{}
      const r = await fetch(`${API}/api/citas?${params}`,{headers:{Authorization:`Bearer ${tok()}`}});
      const d = await r.json();
      if(d.ok) setCitas(d.citas||[]);
    } catch(e){console.error('TabCitas:', e);}
    setCargando(false);
  },[filtFecha]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{cargar();},[filtFecha]);

  const citasFilt = filtEst==='todos' ? citas : citas.filter(ci=>ci.estado===filtEst);
  const colEst = (e:string) => e==='completada'?C.acc:e==='cancelada'?C.rojo:e==='pendiente'?C.gold:C.morado;

  return (
    <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
      <div style={{padding:'10px 16px',borderBottom:`1px solid ${C.border}`,flexShrink:0,display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
        <input type='date' value={filtFecha} onChange={e=>setFiltFecha(e.target.value)}
          style={{padding:'6px 10px',background:C.card,border:`1px solid ${C.border}`,borderRadius:7,color:C.texto,fontSize:12,outline:'none'}}/>
        <div style={{display:'flex',gap:5}}>
          {(['todos','pendiente','completada','cancelada'] as const).map(est=>(
            <button key={est} onClick={()=>setFiltEst(est)} style={{background:filtEst===est?`${colEst(est)}22`:C.card,border:`1px solid ${filtEst===est?colEst(est):C.border}`,borderRadius:7,padding:'5px 11px',color:filtEst===est?colEst(est):C.sub,fontSize:11,fontWeight:700,cursor:'pointer',textTransform:'capitalize'}}>
              {est==='todos'?'Todas':est==='completada'?'Completada/Facturada':est}
            </button>
          ))}
        </div>
        <button onClick={cargar} style={{background:`${C.acc}18`,border:`1px solid ${C.acc}33`,borderRadius:7,padding:'6px 13px',color:C.acc,fontSize:11,fontWeight:700,cursor:'pointer'}}>&#x21bb;</button>
      </div>
      <div style={{flex:1,overflowY:'auto'}}>
        {cargando
          ? <div style={{textAlign:'center',padding:'40px',color:C.sub}}>Cargando...</div>
          : citasFilt.length===0
            ? <div style={{textAlign:'center',padding:'40px',color:C.sub}}><div style={{fontSize:32,opacity:0.2,marginBottom:8}}>&#128197;</div><div>Sin citas</div></div>
            : (
              <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
                <thead>
                  <tr style={{background:C.card,borderBottom:`2px solid ${C.border}`,position:'sticky' as const,top:0,zIndex:1}}>
                    {['Hora','Cliente','Servicio','Empleado','Precio','Adelanto','Pendiente','Estado','Pago'].map(h=>(
                      <th key={h} style={{padding:'9px 12px',textAlign:'left',color:C.sub,fontWeight:700,fontSize:11,whiteSpace:'nowrap' as const}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {citasFilt.map((ci,idx)=>{
                    const precio  = Number(ci.servicio_precio||0);
                    const adelanto= Number(ci.adelanto||0);
                    const pendiente = precio - adelanto;
                    return (
                      <tr key={ci.id} style={{borderBottom:`1px solid ${C.border}`,background:idx%2===0?'transparent':`${C.card}66`}}>
                        <td style={{padding:'9px 12px',color:C.acc,fontWeight:800,whiteSpace:'nowrap' as const}}>{ci.hora_cita?.substring(0,5)}</td>
                        <td style={{padding:'9px 12px',color:C.texto,fontWeight:600}}>{ci.cliente_nombre||'Sin registro'}</td>
                        <td style={{padding:'9px 12px',color:C.sub}}>{ci.servicio_nombre||'N/A'}</td>
                        <td style={{padding:'9px 12px',color:C.sub}}>{ci.empleado_nombre||'N/A'}</td>
                        <td style={{padding:'9px 12px',color:C.acc,fontWeight:700,whiteSpace:'nowrap' as const}}>{'$'+precio.toFixed(2)}</td>
                        <td style={{padding:'9px 12px',color:C.gold,whiteSpace:'nowrap' as const}}>{adelanto>0?('$'+adelanto.toFixed(2)):'N/A'}</td>
                        <td style={{padding:'9px 12px',color:C.acc2,whiteSpace:'nowrap' as const}}>{adelanto>0?('$'+pendiente.toFixed(2)):'N/A'}</td>
                        <td style={{padding:'9px 12px'}}>
                          <span style={{fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:5,background:`${colEst(ci.estado)}18`,color:colEst(ci.estado),textTransform:'capitalize' as const,whiteSpace:'nowrap' as const}}>
                            {ci.estado}
                          </span>
                        </td>
                        <td style={{padding:'9px 12px'}}>
                          <span style={{fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:5,background:`${C.morado}18`,color:C.morado,textTransform:'capitalize' as const,whiteSpace:'nowrap' as const}}>
                            {ci.estado_pago||'N/A'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )
        }
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════
// PESTAÑA CATEGORÍAS DEL DÍA
// ════════════════════════════════════════════════════════
function TabCategorias() {
  const [data,     setData]     = useState<{categoria:string;servicio_nombre:string;total_servicios:number;total_monto:number;empleados:{nombre:string;cantidad:number}[]}[]>([]);
  const [cargando, setCargando] = useState(true);
  const [filtFecha,setFiltFecha]= useState(new Date().toISOString().split('T')[0]);

  const cargar = useCallback(async()=>{
    setCargando(true);
    try {
      const params = new URLSearchParams({fecha:filtFecha});
      const r = await fetch(`${API}/api/ventas/categorias-dia?${params}`,{headers:{Authorization:`Bearer ${tok()}`}});
      const d = await r.json();
      if(d.ok) setData(d.categorias||[]);
    } catch(e){console.error(e);}
    setCargando(false);
  },[filtFecha]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{cargar();},[]);

  const totalServ  = data.reduce((s,c)=>s+c.total_servicios,0);
  const totalMonto = data.reduce((s,c)=>s+c.total_monto,0);

  return (
    <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
      <div style={{padding:'10px 16px',borderBottom:`1px solid ${C.border}`,flexShrink:0,display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
        <input type='date' value={filtFecha} onChange={e=>setFiltFecha(e.target.value)}
          style={{padding:'6px 10px',background:C.card,border:`1px solid ${C.border}`,borderRadius:7,color:C.texto,fontSize:12,outline:'none'}}/>
        <div style={{display:'flex',gap:10,marginLeft:4}}>
          <div style={{fontSize:12,color:C.sub}}>Total servicios: <span style={{color:C.acc,fontWeight:800}}>{totalServ}</span></div>
          <div style={{fontSize:12,color:C.sub}}>Recaudado: <span style={{color:C.gold,fontWeight:800}}>${totalMonto.toFixed(2)}</span></div>
        </div>
        <button onClick={cargar} style={{background:`${C.acc}18`,border:`1px solid ${C.acc}33`,borderRadius:7,padding:'6px 13px',color:C.acc,fontSize:11,fontWeight:700,cursor:'pointer',marginLeft:'auto'}}>↻</button>
      </div>
      <div style={{flex:1,overflowY:'auto',padding:'12px 16px',display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(240px,1fr))',gap:10,alignContent:'start'}}>
        {cargando?<div style={{textAlign:'center',padding:'40px',color:C.sub,gridColumn:'1/-1'}}>Cargando...</div>
        :data.length===0?<div style={{textAlign:'center',padding:'40px',color:C.sub,gridColumn:'1/-1'}}><div style={{fontSize:32,opacity:0.2,marginBottom:8}}>📈</div><div>Sin datos</div></div>
        :data.map((cat,i)=>{
          const pct = totalMonto>0 ? (cat.total_monto/totalMonto*100) : 0;
          const colores = [C.acc,C.acc2,C.gold,C.morado,C.rojo];
          const col = colores[i%colores.length];
          return (
            <div key={cat.categoria} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:'14px 16px'}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:6}}>
                <div>
                  <div style={{fontSize:11,color:C.sub,marginBottom:2}}>{cat.categoria}</div>
                  <div style={{fontSize:13,fontWeight:800,color:C.texto}}>{cat.servicio_nombre}</div>
                </div>
                <div style={{fontSize:11,fontWeight:700,color:col}}>{cat.total_servicios}x</div>
              </div>
              <div style={{fontSize:20,fontWeight:900,color:col,marginBottom:8}}>${cat.total_monto.toFixed(2)}</div>
              <div style={{height:4,background:C.border,borderRadius:2,marginBottom:10,overflow:'hidden'}}>
                <div style={{height:'100%',width:`${pct}%`,background:col,borderRadius:2,transition:'width 0.5s'}}/>
              </div>
              {cat.empleados.length>0&&(
                <div style={{display:'flex',flexDirection:'column',gap:3}}>
                  {cat.empleados.map(e=>(
                    <div key={e.nombre} style={{display:'flex',justifyContent:'space-between',fontSize:10,color:C.sub}}>
                      <span>✂ {e.nombre}</span><span style={{color:C.texto,fontWeight:600}}>{e.cantidad}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
// ════════════════════════════════════════════════════════
// COMPONENTE PRINCIPAL
// ════════════════════════════════════════════════════════
export default function ModuloCobrar({ t }: { t: Record<string,string> }) {
  // Data
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [servicios,  setServicios]  = useState<Servicio[]>([]);
  const [productos,  setProductos]  = useState<Producto[]>([]);
  const [empleados,  setEmpleados]  = useState<Empleado[]>([]);
  const [clientes,   setClientes]   = useState<Cliente[]>([]);
  const [citasDia,   setCitasDia]   = useState<Cita[]>([]);
  const [config,     setConfig]     = useState<ConfigPOS>({});
  const [statsHoy,   setStatsHoy]   = useState<StatsDia>({total_ventas:0,total_dia:0,cf:0,ccf:0});

  // Tab principal
  const [tab, setTab] = useState<'pos'|'ventas'|'citas'|'categorias'|'anulaciones'>('pos');

  // Múltiples cuentas
  const [cuentas,      setCuentas]      = useState<Cuenta[]>([nuevaCuenta(1)]);
  const [cuentaActiva, setCuentaActiva] = useState<string>(()=>nuevaCuenta(1).id);
  const contadorRef = useRef(1);

  // Modal pago
  const [cuentaCobrar, setCuentaCobrar] = useState<Cuenta|null>(null);
  const [ticketData,   setTicketData]   = useState<{venta:VentaCompleta;detalle:DetalleItem[];pagos:PagoItem[]}|null>(null);
  const [procesando,   setProcesando]   = useState(false);
  const [msgError,     setMsgError]     = useState('');

  // Rol del usuario (del token)
  const [rol, setRol] = useState('cajero');
  useEffect(()=>{
    try {
      const tk = tok();
      if(tk) {
        const b64 = tk.split('.')[1];
        if(b64) {
          const payload = JSON.parse(Buffer.from(b64, 'base64').toString('utf-8'));
          setRol(payload.rol || 'cajero');
        }
      }
    } catch { /* token inválido */ }
  },[]);

  // ── Apertura de caja ─────────────────────────────────────
  const [apertura,      setApertura]      = useState<{id:number;fondo:number;empleado_nombre?:string;hora:string}|null>(null);
  const [cargandoAp,    setCargandoAp]    = useState(true);
  const [empleadosAp,   setEmpleadosAp]   = useState<{id:number;nombre:string;cargo?:string}[]>([]);
  const [empSelAp,      setEmpSelAp]      = useState('');
  const [buscarEmpAp,   setBuscarEmpAp]   = useState('');
  const [fondoAp,       setFondoAp]       = useState('');
  const [registrandoAp, setRegistrandoAp] = useState(false);
  const [errorAp,       setErrorAp]       = useState('');

  useEffect(()=>{
    const verificarApertura = async () => {
      setCargandoAp(true);
      try {
        const [rA, rE] = await Promise.all([
          fetch(`${API}/api/cierres/apertura`,{headers:{Authorization:`Bearer ${tok()}`}}),
          fetch(`${API}/api/cierres/empleados`,{headers:{Authorization:`Bearer ${tok()}`}}),
        ]);
        const [dA, dE] = await Promise.all([rA.json(), rE.json()]);
        // La apertura viene de la BD — persiste aunque cierres sesión
        // Solo se bloquea si hay Corte X sin Y, o cierre de día sin nueva apertura
        if(dA.ok && dA.apertura && !dA.bloqueada) {
          setApertura(dA.apertura);
        }
        // Si está bloqueada por corte X/cierre día → apertura null → muestra pantalla
        if(dE.ok) setEmpleadosAp(dE.empleados||[]);
      } catch(e){ console.error(e); }
      setCargandoAp(false);
    };
    verificarApertura();
  },[]);

  const registrarApertura = async () => {
    if(!empSelAp)  return setErrorAp('Selecciona el empleado que abre caja');
    if(!fondoAp)   return setErrorAp('Ingresa el fondo inicial');
    setRegistrandoAp(true); setErrorAp('');
    try {
      const r = await fetch(`${API}/api/cierres/apertura`,{
        method:'POST', headers:{Authorization:`Bearer ${tok()}`,'Content-Type':'application/json'},
        body: JSON.stringify({ fondo:Number(fondoAp), empleado_id:empSelAp }),
      });
      const d = await r.json();
      if(d.ok) {
        setApertura(d.apertura);
      }
      else setErrorAp(d.msg||'Error al registrar');
    } catch{ setErrorAp('Error de conexión'); }
    setRegistrandoAp(false);
  };

  const empsFiltrados = empleadosAp.filter(e=>
    !buscarEmpAp || e.nombre.toLowerCase().includes(buscarEmpAp.toLowerCase())
  );

  const [horaActual, setHoraActual] = useState('');
  const [fechaActual, setFechaActual] = useState('');
  useEffect(()=>{
    const actualizar = () => {
      const ahora = new Date();
      setFechaActual(ahora.toLocaleDateString('es-SV',{weekday:'long',day:'2-digit',month:'long',year:'numeric'}));
      setHoraActual(ahora.toLocaleTimeString('es-SV',{hour:'2-digit',minute:'2-digit',second:'2-digit'}));
    };
    actualizar();
    const t = setInterval(actualizar, 1000);
    return () => clearInterval(t);
  },[]);
  const fechaHoy = fechaActual;
  const horaHoy  = horaActual;

  const valorPunto       = parseFloat(config?.valor_punto||'0.10');
  const puntoPorServicio = parseInt(config?.puntos_por_servicio||'1');

  // Cargar datos
  const cargar = useCallback(async()=>{
    try {
      const [sdRes, ventasRes] = await Promise.all([
        fetch(`${API}/api/ventas/select-data`,{headers:{Authorization:`Bearer ${tok()}`}}),
        fetch(`${API}/api/ventas`,{headers:{Authorization:`Bearer ${tok()}`}}),
      ]);
      const sd = await sdRes.json();
      const vd = await ventasRes.json();
      if(sd.ok){ setCategorias(sd.categorias||[]); setServicios(sd.servicios||[]); setProductos(sd.productos||[]); setEmpleados(sd.empleados||[]); setClientes(sd.clientes||[]); setConfig(sd.config||{}); }
      if(vd.ok) setStatsHoy(vd.stats||{total_ventas:0,total_dia:0,cf:0,ccf:0});
    } catch(e){ console.error(e); }
  },[]);

  const cargarCitasDia = useCallback(async()=>{
    try {
      // Sin fecha — el servidor usa su propia timezone (America/El_Salvador)
      const r = await fetch(`${API}/api/citas/dia`,{headers:{Authorization:`Bearer ${tok()}`}});
      const d = await r.json();
      if(d.ok) setCitasDia(d.citas||[]);
      else console.warn('citas/dia error:', d.msg);
    } catch(e){ console.error('cargarCitasDia:', e); }
  },[]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{ cargar(); cargarCitasDia(); },[]);

  // Recargar citas cada 2 min automáticamente
  useEffect(()=>{ const t=setInterval(cargarCitasDia,120000); return ()=>clearInterval(t); },[cargarCitasDia]);

  // Gestión cuentas
  const agregarCuenta = () => {
    contadorRef.current += 1;
    const nueva = nuevaCuenta(contadorRef.current);
    setCuentas(p=>[...p,nueva]);
    setCuentaActiva(nueva.id);
  };
  const cerrarCuenta = (id:string) => {
    if(cuentas.length===1){ setCuentas([nuevaCuenta(1)]); return; }
    const nuevas = cuentas.filter(c=>c.id!==id);
    setCuentas(nuevas);
    if(cuentaActiva===id) setCuentaActiva(nuevas[nuevas.length-1].id);
  };
  const actualizarCuenta = (c:Cuenta) => setCuentas(p=>p.map(x=>x.id===c.id?c:x));

  const cargarCitaEnCuenta = (cita:Cita, cuentaId:string) => {
    const cliente = clientes.find(x=>x.id===cita.cliente_id)||null;
    const emp     = empleados.find(e=>e.id===cita.empleado_id);
    const srvId   = servicios.find(s=>s.nombre===cita.servicio_nombre)?.id||0;
    const adelanto = Number(cita.adelanto||0);
    setCuentas(p=>p.map(cc=>cc.id!==cuentaId?cc:{
      ...cc,
      cliente, buscarCli: cliente?.nombre||cita.cliente_nombre,
      citaCargada: cita.id,
      adelantoCita: adelanto,
      items: [{uid:uid(),tipo_item:'servicio',item_id:srvId,nombre:cita.servicio_nombre,precio:cita.servicio_precio,cantidad:1,descuento:adelanto,empleado_id:cita.empleado_id,empleado_nombre:cita.empleado_nombre,comision:emp?.comision_servicio||0}],
    }));
  };

  // COBRAR
  const cobrar = async (pagos:Pago[], tipoFactura:string, puntosUsados:number) => {
    if(!cuentaCobrar) return;
    setProcesando(true); setMsgError('');
    try {
      const puntosGanados = Math.floor(cuentaCobrar.items.filter(i=>i.tipo_item==='servicio').length*puntoPorServicio);
      const body = {
        cliente_id:       cuentaCobrar.cliente?.id||null,
        tipo_factura:     tipoFactura,
        items:            cuentaCobrar.items.map(i=>({tipo_item:i.tipo_item,item_id:i.item_id,nombre:i.nombre,precio:i.precio,cantidad:i.cantidad,descuento:i.descuento,empleado_id:i.empleado_id||null,comision:i.comision})),
        pagos,
        descuento_global: parseFloat(cuentaCobrar.descGlobal)||0,
        puntos_usados:    puntosUsados,
        puntos_ganados:   puntosGanados,
        notas:            cuentaCobrar.notas,
        cita_id:          cuentaCobrar.citaCargada,
      };
      const r = await fetch(`${API}/api/ventas`,{method:'POST',headers:{Authorization:`Bearer ${tok()}`,'Content-Type':'application/json'},body:JSON.stringify(body)});
      const d = await r.json();
      if(d.ok){
        cerrarCuenta(cuentaCobrar.id);
        setCuentaCobrar(null);
        // Ticket
        const vr = await fetch(`${API}/api/ventas/${d.venta.id}`,{headers:{Authorization:`Bearer ${tok()}`}});
        const vd = await vr.json();
        if(vd.ok) setTicketData({venta:vd.venta,detalle:vd.detalle||[],pagos:vd.pagos||[]});
        cargar();
      } else {
        setMsgError(d.msg||'Error al cobrar');
        setCuentaCobrar(null);
      }
    } catch { setMsgError('Error de conexión'); setCuentaCobrar(null); }
    setProcesando(false);
  };

  const cuentaAct = cuentas.find(c=>c.id===cuentaActiva)||cuentas[0];
  const totalCuentaAct = cuentaAct ? cuentaAct.items.reduce((s,i)=>s+(i.precio*i.cantidad-i.descuento),0)-(parseFloat(cuentaAct.descGlobal)||0) : 0;

  // ── RENDER ──────────────────────────────────────────────
  // ── Pantalla de bloqueo si no hay apertura ───────────────
  if(cargandoAp) return (
    <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'calc(100vh - 90px)',background:'#060b14',borderRadius:14}}>
      <div style={{textAlign:'center',color:'#5a7090'}}>
        <div style={{fontSize:32,marginBottom:8,animation:'spin 1s linear infinite'}}>⏳</div>
        <div style={{fontSize:13}}>Verificando apertura de caja...</div>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    </div>
  );

  if(!apertura) return (
    <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'calc(100vh - 90px)',background:'#060b14',borderRadius:14,border:'1px solid rgba(255,255,255,0.06)'}}>
      <div style={{width:'100%',maxWidth:440,padding:'0 20px'}}>
        {/* Header bloqueo */}
        <div style={{textAlign:'center',marginBottom:28}}>
          <div style={{fontSize:48,marginBottom:10}}>🔐</div>
          <div style={{fontSize:22,fontWeight:900,color:'#f0f4ff',letterSpacing:-0.5}}>Apertura de caja</div>
          <div style={{fontSize:13,color:'#5a7090',marginTop:6}}>{fechaHoy}</div>
          <div style={{fontSize:28,fontWeight:900,color:'#00d4a8',marginTop:4}}>{horaHoy}</div>
          <div style={{fontSize:12,color:'#5a7090',marginTop:6}}>Registra el fondo para comenzar o continuar el turno</div>
        </div>

        {/* Card formulario */}
        <div style={{background:'#0c1322',border:'1px solid rgba(255,255,255,0.08)',borderRadius:16,padding:'24px'}}>
          {/* Buscador empleado */}
          <div style={{marginBottom:16}}>
            <label style={{fontSize:9,color:'#5a7090',fontWeight:700,display:'block',marginBottom:6,textTransform:'uppercase',letterSpacing:0.8}}>
              👤 Empleado que abre caja *
            </label>
            <input value={buscarEmpAp} onChange={e=>{setBuscarEmpAp(e.target.value);setEmpSelAp('');}}
              placeholder='Buscar por nombre...'
              style={{width:'100%',padding:'11px 14px',background:'#060b14',border:'1px solid rgba(255,255,255,0.1)',borderRadius:9,color:'#f0f4ff',fontSize:13,outline:'none',boxSizing:'border-box'}}/>
            {buscarEmpAp && !empSelAp && (
              <div style={{background:'#060b14',border:'1px solid rgba(255,255,255,0.1)',borderRadius:9,marginTop:4,maxHeight:160,overflowY:'auto'}}>
                {empsFiltrados.length===0
                  ?<div style={{padding:'10px 14px',fontSize:12,color:'#5a7090'}}>Sin resultados</div>
                  :empsFiltrados.map(e=>(
                    <div key={e.id} onClick={()=>{setEmpSelAp(String(e.id));setBuscarEmpAp(e.nombre);}}
                      style={{padding:'10px 14px',cursor:'pointer',borderBottom:'1px solid rgba(255,255,255,0.05)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                      <div>
                        <div style={{fontSize:13,fontWeight:600,color:'#f0f4ff'}}>{e.nombre}</div>
                        {e.cargo&&<div style={{fontSize:10,color:'#5a7090'}}>{e.cargo}</div>}
                      </div>
                      <span style={{fontSize:10,color:'#00d4a8',fontWeight:700}}>Seleccionar</span>
                    </div>
                  ))
                }
              </div>
            )}
            {empSelAp&&<div style={{marginTop:5,fontSize:11,color:'#22c87a',fontWeight:600}}>✓ Empleado seleccionado</div>}
          </div>

          {/* Fondo inicial */}
          <div style={{marginBottom:20}}>
            <label style={{fontSize:9,color:'#5a7090',fontWeight:700,display:'block',marginBottom:6,textTransform:'uppercase',letterSpacing:0.8}}>
              💵 Fondo inicial de caja ($) *
            </label>
            <input type='number' step='0.01' min='0' value={fondoAp}
              onChange={e=>setFondoAp(e.target.value)}
              placeholder='0.00'
              style={{width:'100%',padding:'11px 14px',background:'#060b14',border:'1px solid rgba(255,255,255,0.1)',borderRadius:9,color:'#f0f4ff',fontSize:20,fontWeight:700,outline:'none',boxSizing:'border-box',textAlign:'center'}}/>
          </div>

          {/* Error */}
          {errorAp&&<div style={{background:'rgba(240,82,82,0.12)',border:'1px solid rgba(240,82,82,0.3)',borderRadius:8,padding:'10px 14px',fontSize:12,color:'#f05252',marginBottom:14,fontWeight:600}}>{errorAp}</div>}

          {/* Botón */}
          <button onClick={registrarApertura} disabled={registrandoAp}
            style={{width:'100%',padding:'14px',borderRadius:11,border:'none',background:'linear-gradient(135deg,#00d4a8,#4f8ef7)',color:'#fff',fontWeight:800,fontSize:15,cursor:'pointer',letterSpacing:0.3}}>
            {registrandoAp?'Registrando...':'🔓 Abrir caja y comenzar'}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{display:'flex',flexDirection:'column',height:'calc(100vh - 90px)',background:C.bg,borderRadius:14,overflow:'hidden',border:`1px solid ${C.border}`}}>

      {/* HEADER */}
      <div style={{display:'flex',alignItems:'center',gap:10,padding:'10px 16px',borderBottom:`1px solid ${C.border}`,background:C.panel,flexShrink:0}}>
        {/* Tabs principales */}
        <div style={{display:'flex',gap:3,background:C.bg,borderRadius:9,padding:3}}>
          {([
            {k:'pos',       label:'🛒 Cobrar'},
            {k:'ventas',    label:'📊 Ventas'},
            {k:'citas',     label:'📅 Citas'},
            {k:'categorias',label:'📈 Categorías'},
            {k:'anulaciones',label:'🚫 Anulaciones'},
          ] as const).map(tb=>(
            <button key={tb.k} onClick={()=>setTab(tb.k)}
              style={{background:tab===tb.k?`linear-gradient(135deg,${C.acc},${C.acc2})`:'transparent',border:'none',borderRadius:7,padding:'6px 13px',color:tab===tb.k?'#fff':C.sub,fontSize:11,fontWeight:700,cursor:'pointer',transition:'all 0.14s'}}>
              {tb.label}
            </button>
          ))}
        </div>

        {/* Stats rápidos */}
        <div style={{flex:1,display:'flex',gap:14,justifyContent:'flex-end'}}>
          <div style={{textAlign:'right'}}>
            <div style={{fontSize:9,color:C.sub,textTransform:'uppercase',letterSpacing:1}}>Ventas hoy</div>
            <div style={{fontSize:15,fontWeight:900,color:C.acc}}>{statsHoy.total_ventas}</div>
          </div>
          <div style={{textAlign:'right'}}>
            <div style={{fontSize:9,color:C.sub,textTransform:'uppercase',letterSpacing:1}}>Total hoy</div>
            <div style={{fontSize:15,fontWeight:900,color:C.gold}}>${Number(statsHoy.total_dia||0).toFixed(2)}</div>
          </div>
        </div>
      </div>

      {/* ── TAB POS ── */}
      {tab==='pos'&&(
        <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
          {/* Barra de cuentas */}
          <div style={{display:'flex',alignItems:'center',gap:0,borderBottom:`1px solid ${C.border}`,background:C.panel,flexShrink:0,overflowX:'auto',paddingRight:8}}>
            <div style={{display:'flex',minWidth:0}}>
              {cuentas.map(c=>(
                <div key={c.id} onClick={()=>setCuentaActiva(c.id)}
                  style={{display:'flex',alignItems:'center',gap:6,padding:'8px 14px',cursor:'pointer',borderRight:`1px solid ${C.border}`,borderBottom:`2px solid ${cuentaActiva===c.id?C.acc:'transparent'}`,background:cuentaActiva===c.id?`${C.acc}0a`:'transparent',transition:'all 0.12s',flexShrink:0,minWidth:0}}>
                  <div style={{fontSize:12,fontWeight:cuentaActiva===c.id?700:400,color:cuentaActiva===c.id?C.acc:C.sub,whiteSpace:'nowrap'}}>
                    {c.cliente?.nombre||c.buscarCli||c.label}
                  </div>
                  {c.items.length>0&&<span style={{fontSize:9,background:`${C.acc}22`,color:C.acc,padding:'1px 5px',borderRadius:4,fontWeight:700}}>{c.items.length}</span>}
                  <button onClick={e=>{e.stopPropagation();cerrarCuenta(c.id);}}
                    style={{background:'none',border:'none',color:C.sub,cursor:'pointer',fontSize:12,padding:'0 2px',lineHeight:1,flexShrink:0}}
                    onMouseEnter={e=>e.currentTarget.style.color=C.rojo}
                    onMouseLeave={e=>e.currentTarget.style.color=C.sub}>✕</button>
                </div>
              ))}
            </div>
            <button onClick={agregarCuenta}
              style={{background:'transparent',border:'none',padding:'8px 14px',color:C.acc2,fontSize:18,fontWeight:700,cursor:'pointer',flexShrink:0}}
              title='Nueva cuenta'>+</button>
          </div>

          {/* Panel cuenta activa */}
          <div style={{flex:1,overflow:'hidden'}}>
            {cuentaAct&&(
              <PanelCuenta
                cuenta={cuentaAct}
                onChange={actualizarCuenta}
                onCobrar={c=>setCuentaCobrar(c)}
                empleados={empleados}
                categorias={categorias}
                servicios={servicios}
                productos={productos}
                clientes={clientes}
                citasDia={citasDia}
                onCargarCita={cargarCitaEnCuenta}
                valorPunto={valorPunto}
                puntoPorServicio={puntoPorServicio}
              />
            )}
          </div>
        </div>
      )}

      {tab==='ventas'&&<TabVentas rol={rol}/>}
      {tab==='citas'&&<TabCitas/>}
      {tab==='categorias'&&<TabCategorias/>}
      {tab==='anulaciones'&&<TabAnulaciones/>}

      {/* Modal pago */}
      {cuentaCobrar&&(
        <ModalPago
          total={Math.max(0,cuentaCobrar.items.reduce((s,i)=>s+(i.precio*i.cantidad-i.descuento),0)-(parseFloat(cuentaCobrar.descGlobal)||0))}
          puntosDisponibles={cuentaCobrar.cliente?.puntos_fidelidad||0}
          valorPunto={valorPunto}
          onConfirmar={cobrar}
          onCerrar={()=>setCuentaCobrar(null)}
        />
      )}

      {/* Ticket */}
      {ticketData&&(
        <TicketVenta
          venta={ticketData.venta}
          detalle={ticketData.detalle}
          pagos={ticketData.pagos}
          onCerrar={()=>setTicketData(null)}
        />
      )}

      {msgError&&(
        <div style={{position:'fixed',bottom:24,right:24,background:`${C.rojo}ee`,borderRadius:10,padding:'12px 18px',color:'#fff',fontSize:13,fontWeight:700,zIndex:999,boxShadow:`0 8px 24px rgba(0,0,0,0.4)`}}>
          ⚠ {msgError}
          <button onClick={()=>setMsgError('')} style={{background:'none',border:'none',color:'rgba(255,255,255,0.7)',cursor:'pointer',marginLeft:10,fontSize:14}}>✕</button>
        </div>
      )}

      <style>{`
        ::-webkit-scrollbar{width:3px;height:3px}
        ::-webkit-scrollbar-thumb{background:rgba(0,201,167,0.25);border-radius:3px}
      `}</style>
    </div>
  );
}