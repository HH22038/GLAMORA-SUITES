// app/lib/auth.ts
import { API } from "./api";

export async function loginRequest(usuarioOrCorreo: string, password: string) {
  // Ajusta la ruta del backend si tu endpoint espera 'usuario' o 'correo'
  // Aquí enviamos como campo 'usuario', tu backend puede usar 'usuario' o 'email'
  const body = { usuario: usuarioOrCorreo, password };
  return await API.post("/api/auth/login", body);
}

export async function registerRequest(payload: { nombre?: string, usuario?: string, correo?: string, contraseña?: string, password?: string }) {
  // Si tu backend tiene endpoint de registro, ajusta la ruta.
  // Este ejemplo asume POST /api/auth/register
  return await API.post("/api/auth/register", payload);
}

