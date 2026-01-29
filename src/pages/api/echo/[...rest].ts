import type { APIRoute } from 'astro';

async function parseBody(request: Request) {
  const txt = await request.text();
  if (!txt) return { raw: '', parsed: null };
  try {
    return { raw: txt, parsed: JSON.parse(txt) };
  } catch (e) {
    try {
      const urlp = new URLSearchParams(txt);
      return { raw: txt, parsed: Object.fromEntries(urlp.entries()) };
    } catch (e) {
      return { raw: txt, parsed: null };
    }
  }
}

export const GET: APIRoute = async ({ request }) => {
  try {
    const reqUrl = new URL(request.url);
    const headers = Object.fromEntries(Array.from(request.headers.entries()));
    const body = await parseBody(request);
    const payload = {
      method: 'GET',
      requestUrl: String(request.url),
      pathname: reqUrl.pathname,
      search: reqUrl.search || '',
      headers,
      body,
    };
    return new Response(JSON.stringify(payload, null, 2), { headers: { 'content-type': 'application/json' } });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const reqUrl = new URL(request.url);
    const headers = Object.fromEntries(Array.from(request.headers.entries()));
    const body = await parseBody(request);
    const payload = {
      method: 'POST',
      requestUrl: String(request.url),
      pathname: reqUrl.pathname,
      search: reqUrl.search || '',
      headers,
      body,
    };
    return new Response(JSON.stringify(payload, null, 2), { headers: { 'content-type': 'application/json' } });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
};
