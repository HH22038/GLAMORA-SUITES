"use client";
import Link from "next/link";
import { useAuth } from "../providers/AuthProvider";

export default function Header() {
  const { user, logout } = useAuth();

  return (
    <header style={{ padding: 12, borderBottom: "1px solid #eee", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <Link href="/"><strong>Glamora Suites</strong></Link>
        <Link href="/auth/login">Login</Link>
        <Link href="/auth/register">Register</Link>
      </div>

      <div>
        {user ? (
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span>{user.usuario || "Usuario"}</span>
            <button onClick={logout} style={{ padding: "6px 10px" }}>Salir</button>
          </div>
        ) : (
          <span>Invitado</span>
        )}
      </div>
    </header>
  );
}
