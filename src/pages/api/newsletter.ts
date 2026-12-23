import type { APIRoute } from "astro";
import { PUBLIC_API_BASE } from "@/lib/ssr-api";

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const data = await request.json();
    const { email, source, path } = data || {};
    if (!email || !/^.+@.+\..+$/.test(email)) {
      return new Response(JSON.stringify({ error: "email invalido" }), { status: 400 });
    }
    const r = await fetch(`${PUBLIC_API_BASE}/newsletter`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, source, path }),
    });
    if (!r.ok) {
      const t = await r.text().catch(() => "");
      console.error("[newsletter] backend", r.status, t);
      return new Response(JSON.stringify({ error: "backend" }), { status: 502 });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (e) {
    console.error("[newsletter] error", e);
    return new Response(JSON.stringify({ error: "invalid" }), { status: 400 });
  }
};
