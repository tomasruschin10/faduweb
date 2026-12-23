import type { APIRoute } from "astro";
import { PUBLIC_API_BASE } from "@/lib/ssr-api";

export const prerender = false;

// Pasarela al backend fadu-api. El backend maneja persistencia, moderación y mails.
export const POST: APIRoute = async ({ request }) => {
  try {
    const data = await request.json();
    const { nombre, carrera, facultad, email, historia, publicar } = data || {};
    if (!nombre || !carrera || !email || !historia) {
      return new Response(JSON.stringify({ error: "faltan campos" }), { status: 400 });
    }
    const r = await fetch(`${PUBLIC_API_BASE}/historia`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombre, carrera, facultad, email, historia, publicar }),
    });
    if (!r.ok) {
      const errBody = await r.text().catch(() => "");
      console.error("[historia] backend error", r.status, errBody);
      return new Response(JSON.stringify({ error: "backend" }), { status: 502 });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (e) {
    console.error("[historia] fetch error", e);
    return new Response(JSON.stringify({ error: "invalid" }), { status: 400 });
  }
};
