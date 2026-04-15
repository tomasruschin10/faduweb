import type { APIRoute } from "astro";

export const prerender = false;

const RAW_BASE =
  import.meta.env.PUBLIC_API_URL || "https://api.masfadu.com/";
const API_BASE = RAW_BASE.endsWith("/") ? RAW_BASE.slice(0, -1) : RAW_BASE;

/**
 * Server-side proxy so the waitlist form never exposes the backend URL
 * and we can validate/normalize on our side. Idempotent — same email
 * twice still returns 200.
 */
export const POST: APIRoute = async ({ request }) => {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return new Response(
      JSON.stringify({ error: "invalid_payload" }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }
  const email = String(body?.email ?? "").trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return new Response(
      JSON.stringify({ error: "invalid_email" }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  try {
    const res = await fetch(`${API_BASE}/android-waitlist`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ email }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok && res.status !== 200 && res.status !== 201) {
      return new Response(
        JSON.stringify({ error: "upstream_error" }),
        { status: 502, headers: { "Content-Type": "application/json" } },
      );
    }
    const data = (await res.json()) as any;
    return new Response(
      JSON.stringify({ ok: true, created: !!data?.created }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (e) {
    return new Response(
      JSON.stringify({ error: "network_error" }),
      { status: 502, headers: { "Content-Type": "application/json" } },
    );
  }
};
