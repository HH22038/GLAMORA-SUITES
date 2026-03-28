'use client';
import React, { useState, useEffect, useCallback } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
const tok = () => typeof window==='undefined'?'':localStorage.getItem('token')||'';
const hdr = () => ({ Authorization:`Bearer ${tok()}`, 'Content-Type':'application/json' });

const C = {
  bg:'#0a0e1a', panel:'#0f1628', card:'#151d35', border:'#1e2d50',
  texto:'#e8eaf6', sub:'#4a6080', acc:'#00c9a7', acc2:'#3b82f6',
  gold:'#f59e0b', rojo:'#ef4444', verde:'#10b981', morado:'#8b5cf6',
};

const DIAS = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];

interface Config {
  nombre_salon?:string; telefono?:string; direccion?:string;
  correo_salon?:string; logo_url?:string; nombre_propietario?:string;
  nit?:string; nrc?:string; giro?:string; departamento?:string; municipio?:string;
  hora_apertura?:string; hora_cierre?:string; dias_laborales?:number[];
  fidelidad_activa?:boolean; puntos_por_servicio?:number;
  valor_punto?:number; puntos_minimo_canje?:number;
  prefijo_factura?:string; iva_porcentaje?:number; regimen_iva?:string;
  notif_citas_email?:boolean; notif_stock_bajo?:boolean; notif_whatsapp?:boolean;
  requiere_pin_anulacion?:boolean; pin_anulacion?:string; max_descuento_cajero?:number;
  descuento_insumos_auto?:boolean;
  comisiones_servicios_activas?:boolean;
  comisiones_productos_activas?:boolean;
  smtp_user?:string; smtp_pass?:string; smtp_host?:string; smtp_port?:number;
}

const inp = {
  width:'100%', padding:'9px 12px', background:'#0a0e1a',
  border:`1px solid #1e2d50`, borderRadius:8, color:'#e8eaf6',
  fontSize:13, outline:'none', boxSizing:'border-box' as const,
};
const lbl = { fontSize:10, color:'#4a6080', fontWeight:700 as const, display:'block' as const, marginBottom:4, textTransform:'uppercase' as const };

function Seccion({ titulo, icono, children }:{ titulo:string; icono:string; children:React.ReactNode }) {
  return (
    <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,overflow:'hidden',marginBottom:16}}>
      <div style={{padding:'12px 18px',borderBottom:`1px solid ${C.border}`,display:'flex',alignItems:'center',gap:10,background:C.panel}}>
        <span style={{fontSize:18}}>{icono}</span>
        <span style={{fontWeight:800,fontSize:14,color:C.texto}}>{titulo}</span>
      </div>
      <div style={{padding:'18px',display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))',gap:14}}>
        {children}
      </div>
    </div>
  );
}

function Campo({ label, children, full }:{ label:string; children:React.ReactNode; full?:boolean }) {
  return (
    <div style={{gridColumn:full?'1/-1':'auto'}}>
      <label style={lbl}>{label}</label>
      {children}
    </div>
  );
}

function Toggle({ checked, onChange, color=C.acc }:{ checked:boolean; onChange:()=>void; color?:string }) {
  return (
    <div onClick={onChange} style={{width:44,height:24,borderRadius:12,background:checked?color:C.border,cursor:'pointer',position:'relative',transition:'background 0.2s',flexShrink:0}}>
      <div style={{position:'absolute',top:2,left:checked?22:2,width:20,height:20,borderRadius:'50%',background:'#fff',transition:'left 0.2s'}}/>
    </div>
  );
}

export default function ModuloConfiguracion() {
  const [cfg,    setCfg]    = useState<Config>({});
  const [saving, setSaving] = useState(false);
  const [msg,    setMsg]    = useState('');
  const [tab,    setTab]    = useState<'salon'|'horario'|'fidelidad'|'facturacion'|'notificaciones'|'seguridad'>('salon');

  const cargar = useCallback(async()=>{
    try {
      const r = await fetch(`${API}/api/configuracion`,{headers:hdr()});
      const d = await r.json();
      if(d.ok) setCfg(d.config||{});
    } catch(e){ console.error(e); }
  },[]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{ cargar(); },[]);

  const set = <K extends keyof Config>(k:K, v:Config[K]) => setCfg(p=>({...p,[k]:v}));

  const guardar = async () => {
    setSaving(true); setMsg('');
    try {
      const r = await fetch(`${API}/api/configuracion`,{method:'PUT',headers:hdr(),body:JSON.stringify(cfg)});
      const d = await r.json();
      setMsg(d.ok?'✓ Configuración guardada':'❌ '+d.msg);
    } catch{ setMsg('❌ Error de conexión'); }
    setSaving(false);
    setTimeout(()=>setMsg(''),4000);
  };

  const diasLab:number[] = Array.isArray(cfg.dias_laborales)?cfg.dias_laborales:[1,2,3,4,5,6];
  const toggleDia = (d:number) => set('dias_laborales', diasLab.includes(d)?diasLab.filter(x=>x!==d):[...diasLab,d].sort());

  const TABS = [
    {k:'salon',          label:'🏪 Salón'},
    {k:'horario',        label:'🕐 Horario'},
    {k:'fidelidad',      label:'⭐ Fidelidad'},
    {k:'facturacion',    label:'📄 Facturación'},
    {k:'notificaciones', label:'🔔 Notificaciones'},
    {k:'seguridad',      label:'🔒 Seguridad'},
  ] as const;

  return (
    <div style={{display:'flex',flexDirection:'column',height:'calc(100vh - 70px)',background:C.bg,overflow:'hidden'}}>

      {/* Header */}
      <div style={{padding:'16px 24px',borderBottom:`1px solid ${C.border}`,flexShrink:0,display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:10}}>
        <div>
          <div style={{fontSize:20,fontWeight:800,color:C.texto}}>⚙️ Configuración</div>
          <div style={{fontSize:12,color:C.sub}}>Ajusta todos los parámetros de tu salón</div>
        </div>
        <button onClick={guardar} disabled={saving}
          style={{background:saving?`${C.acc}44`:`linear-gradient(135deg,${C.acc},${C.acc2})`,border:'none',borderRadius:9,padding:'10px 22px',color:'#fff',fontWeight:700,fontSize:13,cursor:saving?'not-allowed':'pointer'}}>
          {saving?'Guardando...':'💾 Guardar cambios'}
        </button>
      </div>

      {/* Tabs */}
      <div style={{display:'flex',borderBottom:`1px solid ${C.border}`,flexShrink:0,overflowX:'auto'}}>
        {TABS.map(t=>(
          <button key={t.k} onClick={()=>setTab(t.k)}
            style={{padding:'11px 18px',border:'none',borderBottom:`2px solid ${tab===t.k?C.acc:'transparent'}`,background:'transparent',color:tab===t.k?C.acc:C.sub,fontWeight:700,fontSize:12,cursor:'pointer',whiteSpace:'nowrap' as const}}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Mensaje */}
      {msg&&<div style={{margin:'10px 24px 0',padding:'10px 16px',borderRadius:8,background:msg.startsWith('✓')?`${C.verde}18`:`${C.rojo}18`,border:`1px solid ${msg.startsWith('✓')?C.verde:C.rojo}44`,color:msg.startsWith('✓')?C.verde:C.rojo,fontSize:13,fontWeight:700}}>{msg}</div>}

      {/* Contenido */}
      <div style={{flex:1,overflowY:'auto',padding:'20px 24px'}}>

        {/* ── SALÓN ── */}
        {tab==='salon'&&(
          <>
            <Seccion titulo='Información del salón' icono='🏪'>
              <Campo label='Nombre del salón *'>
                <input value={cfg.nombre_salon||''} onChange={e=>set('nombre_salon',e.target.value)} placeholder='Glamora Suites' style={inp}/>
              </Campo>
              <Campo label='Teléfono'>
                <input value={cfg.telefono||''} onChange={e=>set('telefono',e.target.value)} placeholder='(503) 0000-0000' style={inp}/>
              </Campo>
              <Campo label='Correo electrónico'>
                <input type='email' value={cfg.correo_salon||''} onChange={e=>set('correo_salon',e.target.value)} placeholder='contacto@misalon.com' style={inp}/>
              </Campo>
              <Campo label='Dirección' full>
                <input value={cfg.direccion||''} onChange={e=>set('direccion',e.target.value)} placeholder='Dirección completa del salón' style={inp}/>
              </Campo>
              <Campo label='Departamento'>
                <select value={cfg.departamento||''} onChange={e=>set('departamento',e.target.value)} style={inp}>
                  <option value=''>— Seleccionar —</option>
                  {['San Salvador','Santa Ana','San Miguel','La Libertad','Sonsonate','Chalatenango','La Paz','Cuscatlán','La Unión','Morazán','Cabañas','San Vicente','Ahuachapán','Usulután'].map(d=>(
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </Campo>
              <Campo label='Municipio'>
                <input value={cfg.municipio||''} onChange={e=>set('municipio',e.target.value)} placeholder='Municipio' style={inp}/>
              </Campo>
            </Seccion>

            <Seccion titulo='Configuracion de correo saliente' icono='📧'>
              <Campo label='Correo Gmail del salon *'>
                <input type='email' value={cfg.smtp_user||''} onChange={e=>set('smtp_user',e.target.value)}
                  placeholder='misalon@gmail.com' style={inp}/>
                <div style={{fontSize:10,color:'#4a6080',marginTop:4}}>Este correo enviara las confirmaciones de citas y boletas de pago a los clientes</div>
              </Campo>
              <Campo label='Contrasena de aplicacion Gmail'>
                <input type='password' value={cfg.smtp_pass||''} onChange={e=>set('smtp_pass',e.target.value)}
                  placeholder='xxxx xxxx xxxx xxxx' style={inp}/>
                <div style={{fontSize:10,color:'#4a6080',marginTop:4}}>Genera tu App Password en: Google Account → Seguridad → Verificacion en 2 pasos → Contrasenas de aplicaciones</div>
              </Campo>
              <Campo label='Como configurarlo' full>
                <div style={{background:'rgba(59,130,246,0.08)',border:'1px solid rgba(59,130,246,0.3)',borderRadius:8,padding:'12px 14px',fontSize:12,color:'#93bbff',lineHeight:1.7}}>
                  1. Activa la verificacion en 2 pasos en tu cuenta Gmail<br/>
                  2. Ve a: myaccount.google.com → Seguridad → Contrasenas de aplicaciones<br/>
                  3. Crea una contrasena para &quot;Correo&quot; → &quot;Otro dispositivo&quot;<br/>
                  4. Copia los 16 caracteres que genera Google y pegala aqui<br/>
                  5. Guarda y listo — los correos saldran desde tu Gmail del salon
                </div>
              </Campo>
            </Seccion>

            <Seccion titulo='Datos del propietario / fiscal' icono='👤'>
              <Campo label='Nombre del propietario'>
                <input value={cfg.nombre_propietario||''} onChange={e=>set('nombre_propietario',e.target.value)} placeholder='Nombre completo' style={inp}/>
              </Campo>
              <Campo label='NIT'>
                <input value={cfg.nit||''} onChange={e=>set('nit',e.target.value)} placeholder='0000-000000-000-0' style={inp}/>
              </Campo>
              <Campo label='NRC'>
                <input value={cfg.nrc||''} onChange={e=>set('nrc',e.target.value)} placeholder='000000-0' style={inp}/>
              </Campo>
              <Campo label='Giro / Actividad económica' full>
                <input value={cfg.giro||''} onChange={e=>set('giro',e.target.value)} placeholder='Ej: Servicios de salón de belleza y estética' style={inp}/>
              </Campo>
            </Seccion>
          </>
        )}

        {/* ── HORARIO ── */}
        {tab==='horario'&&(
          <Seccion titulo='Horario de atención' icono='🕐'>
            <Campo label='Hora de apertura'>
              <input type='time' value={cfg.hora_apertura||'08:00'} onChange={e=>set('hora_apertura',e.target.value)} style={inp}/>
            </Campo>
            <Campo label='Hora de cierre'>
              <input type='time' value={cfg.hora_cierre||'20:00'} onChange={e=>set('hora_cierre',e.target.value)} style={inp}/>
            </Campo>
            <Campo label='Días laborales' full>
              <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:4}}>
                {DIAS.map((d,i)=>(
                  <button key={i} onClick={()=>toggleDia(i)}
                    style={{padding:'8px 14px',borderRadius:8,border:`1px solid ${diasLab.includes(i)?C.acc:C.border}`,background:diasLab.includes(i)?`${C.acc}18`:'transparent',color:diasLab.includes(i)?C.acc:C.sub,cursor:'pointer',fontWeight:700,fontSize:12}}>
                    {d}
                  </button>
                ))}
              </div>
              <div style={{fontSize:11,color:C.sub,marginTop:8}}>Días habilitados en el módulo de agenda.</div>
            </Campo>
          </Seccion>
        )}

        {/* ── FIDELIDAD ── */}
        {tab==='fidelidad'&&(
          <Seccion titulo='Programa de puntos y fidelidad' icono='⭐'>
            <Campo label='Programa activo' full>
              <div style={{display:'flex',alignItems:'center',gap:12}}>
                <Toggle checked={!!cfg.fidelidad_activa} onChange={()=>set('fidelidad_activa',!cfg.fidelidad_activa)}/>
                <span style={{fontSize:13,color:cfg.fidelidad_activa?C.acc:C.sub}}>
                  {cfg.fidelidad_activa?'Activo — Los clientes acumulan puntos':'Desactivado'}
                </span>
              </div>
            </Campo>
            {cfg.fidelidad_activa&&(
              <>
                <Campo label='Puntos por servicio'>
                  <input type='number' value={cfg.puntos_por_servicio||10} onChange={e=>set('puntos_por_servicio',Number(e.target.value))} min={1} style={inp}/>
                </Campo>
                <Campo label='Valor de cada punto ($)'>
                  <input type='number' value={cfg.valor_punto||0.10} onChange={e=>set('valor_punto',Number(e.target.value))} step='0.01' min={0.01} style={inp}/>
                </Campo>
                <Campo label='Mínimo de puntos para canjear'>
                  <input type='number' value={cfg.puntos_minimo_canje||50} onChange={e=>set('puntos_minimo_canje',Number(e.target.value))} min={1} style={inp}/>
                </Campo>
                <Campo label='Simulación' full>
                  <div style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,padding:'12px 16px',display:'flex',gap:24,flexWrap:'wrap'}}>
                    <div>
                      <div style={{fontSize:10,color:C.sub}}>100 puntos equivalen a:</div>
                      <div style={{fontSize:16,fontWeight:800,color:C.gold}}>${((cfg.valor_punto||0.10)*100).toFixed(2)} de descuento</div>
                    </div>
                    <div>
                      <div style={{fontSize:10,color:C.sub}}>Por cada servicio el cliente gana:</div>
                      <div style={{fontSize:16,fontWeight:800,color:C.acc}}>{cfg.puntos_por_servicio||10} pts = ${((cfg.valor_punto||0.10)*(cfg.puntos_por_servicio||10)).toFixed(2)}</div>
                    </div>
                  </div>
                </Campo>
              </>
            )}
          </Seccion>
        )}

        {/* ── FACTURACIÓN ── */}
        {tab==='facturacion'&&(
          <Seccion titulo='Configuración de facturación' icono='📄'>
            <Campo label='Prefijo de factura'>
              <input value={cfg.prefijo_factura||'FAC'} onChange={e=>set('prefijo_factura',e.target.value)} placeholder='FAC' maxLength={10} style={inp}/>
            </Campo>
            <Campo label='IVA (%)'>
              <input type='number' value={cfg.iva_porcentaje||13} onChange={e=>set('iva_porcentaje',Number(e.target.value))} step='0.01' min={0} max={100} style={inp}/>
            </Campo>
            <Campo label='Régimen IVA'>
              <select value={cfg.regimen_iva||'general'} onChange={e=>set('regimen_iva',e.target.value)} style={inp}>
                <option value='general'>Régimen General</option>
                <option value='simplificado'>Régimen Simplificado</option>
                <option value='exento'>Exento</option>
              </select>
            </Campo>
            <Campo label='Nota' full>
              <div style={{background:`${C.gold}10`,border:`1px solid ${C.gold}33`,borderRadius:8,padding:'12px 14px',fontSize:12,color:C.gold}}>
                ⚠ La facturación electrónica DTE con Hacienda se activará cuando realices el registro como contribuyente. Desde aquí podrás emitir CF y CCF electrónicos.
              </div>
            </Campo>
          </Seccion>
        )}

        {/* ── NOTIFICACIONES ── */}
        {tab==='notificaciones'&&(
          <Seccion titulo='Notificaciones automáticas' icono='🔔'>
            {[
              {k:'notif_citas_email'     as const, label:'Email confirmación de citas',  desc:'El cliente recibe correo al confirmar su cita'},
              {k:'notif_stock_bajo'      as const, label:'Alertas de stock bajo',         desc:'Notificación cuando un producto llega al stock mínimo'},
              {k:'descuento_insumos_auto'      as const, label:'Descuento automático insumos',       desc:'Al cobrar un servicio descuenta el stock de los insumos vinculados'},
              {k:'comisiones_servicios_activas' as const, label:'Comisiones por servicios activas',   desc:'Jala comisiones acumuladas de servicios al generar planilla'},
              {k:'comisiones_productos_activas' as const, label:'Comisiones por productos activas',   desc:'Jala comisiones por ventas de productos al generar planilla'},
              {k:'notif_whatsapp'        as const, label:'WhatsApp (próximamente)',        desc:'Notificaciones via WhatsApp Business API'},
            ].map(n=>(
              <Campo key={n.k} label={n.label} full>
                <div style={{display:'flex',alignItems:'center',gap:12,padding:'8px 0'}}>
                  <Toggle checked={!!cfg[n.k]} onChange={()=>set(n.k,!cfg[n.k])}/>
                  <span style={{fontSize:12,color:C.sub}}>{n.desc}</span>
                </div>
              </Campo>
            ))}
          </Seccion>
        )}

        {/* ── SEGURIDAD ── */}
        {tab==='seguridad'&&(
          <Seccion titulo='Control de acceso y seguridad' icono='🔒'>
            <Campo label='PIN para anulaciones' full>
              <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:10}}>
                <Toggle checked={!!cfg.requiere_pin_anulacion} onChange={()=>set('requiere_pin_anulacion',!cfg.requiere_pin_anulacion)} color={C.rojo}/>
                <span style={{fontSize:13,color:cfg.requiere_pin_anulacion?C.rojo:C.sub}}>
                  {cfg.requiere_pin_anulacion?'Activo — Se requiere PIN para anular ventas':'Desactivado'}
                </span>
              </div>
              {cfg.requiere_pin_anulacion&&(
                <input type='password' value={cfg.pin_anulacion||''} onChange={e=>set('pin_anulacion',e.target.value)}
                  placeholder='PIN de 4-6 dígitos' maxLength={6}
                  style={{...inp,letterSpacing:'0.3em',fontSize:18,textAlign:'center' as const}}/>
              )}
            </Campo>
            <Campo label='Descuento máximo para cajero (%)'>
              <input type='number' value={cfg.max_descuento_cajero||10} onChange={e=>set('max_descuento_cajero',Number(e.target.value))} min={0} max={100} style={inp}/>
              <div style={{fontSize:10,color:C.sub,marginTop:4}}>El cajero no puede aplicar descuentos mayores a este porcentaje. Admin y gerente no tienen límite.</div>
            </Campo>
            <Campo label='Nota de seguridad' full>
              <div style={{background:`${C.rojo}10`,border:`1px solid ${C.rojo}22`,borderRadius:8,padding:'12px 14px',fontSize:12,color:C.sub,lineHeight:1.6}}>
                🔒 Las anulaciones quedan registradas con usuario, fecha y motivo. Solo Admin y Gerente pueden anular. El PIN agrega verificación adicional para evitar anulaciones no autorizadas.
              </div>
            </Campo>
          </Seccion>
        )}
      </div>
    </div>
  );
}