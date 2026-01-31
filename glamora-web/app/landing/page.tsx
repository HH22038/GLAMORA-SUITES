export default function LandingPage() {
  return (
    <main style={{padding:'48px',textAlign:'center'}}>
      <h1 style={{fontSize:34, marginBottom:12}}>Bienvenido a Glamora Suites ✨</h1>
      <p style={{maxWidth:800, margin:'0 auto 24px', color:'#444'}}>
        Transforma tu salón. Gestiona tus servicios, agenda citas y lleva el control de ventas e insumos desde un mismo lugar.
      </p>

      <div style={{display:'flex',justifyContent:'center',gap:16,marginTop:24}}>
        <a href="/auth/register" style={{padding:'12px 18px',background:'#111827',color:'#fff',borderRadius:8,textDecoration:'none'}}>Comenzar - Regístrate</a>
        <a href="/auth/login" style={{padding:'12px 18px',border:'1px solid #111827',borderRadius:8,textDecoration:'none'}}>Iniciar sesión</a>
      </div>

      <section style={{marginTop:40,display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:20}}>
        <div style={{padding:20,boxShadow:'0 6px 18px rgba(0,0,0,0.06)',borderRadius:8}}>
          <h3>Agenda y Citas</h3>
          <p>Administra horarios y notificaciones a clientes y empleados.</p>
        </div>
        <div style={{padding:20,boxShadow:'0 6px 18px rgba(0,0,0,0.06)',borderRadius:8}}>
          <h3>Ventas & Facturación</h3>
          <p>Facturas electrónicas, envíos por correo y PDF listo para WhatsApp.</p>
        </div>
        <div style={{padding:20,boxShadow:'0 6px 18px rgba(0,0,0,0.06)',borderRadius:8}}>
          <h3>Inventarios & Insumos</h3>
          <p>Control de insumos y costos mensuales.</p>
        </div>
      </section>
    </main>
  );
}
