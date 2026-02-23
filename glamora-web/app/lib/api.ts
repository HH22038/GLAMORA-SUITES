// app/lib/api.ts

const BASE_URL = "http://localhost:3000"; // ← conexión directa al backend

export const API = {
  async post(path: string, body: Record<string, unknown>, token?: string) {
    const url = `${BASE_URL}${path}`;

    console.log("🌐 POST →", url); // ← para verificar a dónde está pegando

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify(body),
    });

    const text = await res.text(); // ← primero leemos como texto

    try {
      const json = JSON.parse(text);
      return { status: res.status, ok: res.ok, data: json };
    } catch {
      console.error("❌ NO ES JSON, RESPUESTA:", text);
      return { status: 500, ok: false, data: { msg: "Respuesta no es JSON" } };
    }
  },

  async get(path: string, token?: string) {
    const url = `${BASE_URL}${path}`;

    console.log("🌐 GET →", url);

    const res = await fetch(url, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
    });

    const text = await res.text();

    try {
      const json = JSON.parse(text);
      return { status: res.status, ok: res.ok, data: json };
    } catch {
      console.error("❌ NO ES JSON, RESPUESTA:", text);
      return { status: 500, ok: false, data: { msg: "Respuesta no es JSON" } };
    }
  }
};










































































































































































































/*export const API = {
  base: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000",

  async post(path: string, body: Record<string, unknown>, token?: string) {
    const res = await fetch(`${this.base}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify(body),
    });

    const json = await res.json().catch(() => ({
      ok: false,
      msg: "Respuesta no es JSON"
    }));

    return { status: res.status, ok: res.ok, data: json };
  },

  async get(path: string, token?: string) {
    const res = await fetch(`${this.base}${path}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
    });

    const json = await res.json().catch(() => ({
      ok: false,
      msg: "Respuesta no es JSON"
    }));

    return { status: res.status, ok: res.ok, data: json };
  }
}; /*


































































































/*export const API = {
  base: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000",

  async post(path: string, body: Record<string, unknown>, token?: string) {
    const res = await fetch(`${this.base}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify(body),
    });

    const json = await res.json().catch(() => ({ ok: false, msg: "invalid json" }));
    return { status: res.status, ok: res.ok, data: json };
  },

  async get(path: string, token?: string) {
    const res = await fetch(`${this.base}${path}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
    });

    const json = await res.json().catch(() => ({ ok: false, msg: "invalid json" }));
    return { status: res.status, ok: res.ok, data: json };
  }
};
*/























































































// app/lib/api.ts
/*export const API = {
  base: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000",

  // Método POST
  async post(path: string, body: Record<string, unknown>, token?: string) {
    const res = await fetch(`${this.base}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify(body),
    });

    const json = await res.json().catch(() => ({ ok: false, msg: "invalid json" }));
    return { status: res.status, ok: res.ok, data: json };
  },

  // Método GET
  async get(path: string, token?: string) {
    const res = await fetch(`${this.base}${path}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
    });

    const json = await res.json().catch(() => ({ ok: false, msg: "invalid json" }));
    return { status: res.status, ok: res.ok, data: json };
  }
};

*/