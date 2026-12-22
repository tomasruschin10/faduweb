import type { APIRoute } from "astro";

// Endpoint que recibe signups de waitlist por universidad.
// Por ahora logea a stdout (visible en DigitalOcean logs). Cuando conectemos
// un mail provider o DB, acá se guarda real.

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const uni = typeof body.uni === "string" ? body.uni.trim() : "unknown";

    if (!email || !email.includes("@")) {
      return new Response(JSON.stringify({ ok: false, error: "invalid_email" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Log estructurado para extraer con grep desde DigitalOcean.
    // Formato: WAITLIST | <email> | <universidad> | <timestamp ISO>
    console.log(`WAITLIST | ${email} | ${uni} | ${new Date().toISOString()}`);

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: "internal" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};

export const prerender = false;
