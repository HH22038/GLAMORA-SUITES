// app/lib/api.ts
export const API = {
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
