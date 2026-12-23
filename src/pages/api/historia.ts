import type { APIRoute } from "astro";

export const prerender = false;

// Endpoint liviano de UGC. Loguea las historias a stdout (DigitalOcean las captura)
// y manda un mail a muyfadu@gmail.com. Cuando esté listo, se puede migrar al backend
// de fadu-api para persistir en base y moderar desde el panel.
export const POST: APIRoute = async ({ request }) => {
  try {
    const data = await request.json();
    const { nombre, carrera, facultad, email, historia, publicar } = data || {};
    if (!nombre || !carrera || !email || !historia) {
      return new Response(JSON.stringify({ error: "faltan campos" }), { status: 400 });
    }
    // Log estructurado para captura automática
    console.log("[historia-ugc]", JSON.stringify({
      ts: new Date().toISOString(),
      nombre, carrera, facultad, email, publicar,
      historia: String(historia).slice(0, 2000),
    }));

    // Forward al backend si está disponible
    const apiBase = process.env.PUBLIC_API_BASE || "https://api.muyapp.com";
    try {
      await fetch(`${apiBase}/public/historia`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).catch(() => {});
    } catch {}

    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ error: "invalid" }), { status: 400 });
  }
};
