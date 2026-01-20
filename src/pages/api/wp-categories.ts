import type { APIRoute } from 'astro';

export const GET: APIRoute = async ({ request, url }) => {
  try {
    const per_page = url.searchParams.get('per_page') || '100';
    const fields = url.searchParams.get('_fields') || 'id,name,count';

    const base = process.env.WP_API_BASE || 'https://muyfadu.com/wp-json/wp/v2';
    const apiBase = String(base).replace(/\/$/, '');

    const params = new URLSearchParams();
    params.set('per_page', per_page);
    params.set('_fields', fields);

    const wpUrl = `${apiBase}/categories?${params.toString()}`;

    const res = await fetch(wpUrl);
    const body = await res.text();

    const headers = new Headers();
    headers.set('content-type', res.headers.get('content-type') || 'application/json');

    return new Response(body, { status: res.status, headers });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
};
