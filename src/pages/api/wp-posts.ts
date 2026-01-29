import type { APIRoute } from 'astro';

export const GET: APIRoute = async ({ request, url }) => {
  try {
    const reqUrl = new URL(request.url);
    const id = reqUrl.searchParams.get('id');
    const per_page = reqUrl.searchParams.get('per_page') || '10';
    const page = reqUrl.searchParams.get('page') || '1';
    const search = reqUrl.searchParams.get('search') || '';
    const fields = reqUrl.searchParams.get('_fields') || 'id,date,title,excerpt,content,link';
    const categories = reqUrl.searchParams.get('categories') || '';
    const after = reqUrl.searchParams.get('after') || '';
    const before = reqUrl.searchParams.get('before') || '';

    const base = process.env.WP_API_BASE || 'https://muyfadu.com/wp-json/wp/v2';
    const apiBase = String(base).replace(/\/$/, '');

    let wpUrl: string;
    // Rebuild WP URL using the original incoming query to avoid param encoding/duplication issues
    if (id) {
      // remove id from the search params to avoid duplicate id in querystring
      const qp = new URLSearchParams(reqUrl.searchParams);
      qp.delete('id');
      const qs = qp.toString();
      wpUrl = `${apiBase}/posts/${encodeURIComponent(id)}${qs ? `?${qs}` : ''}`;
    } else {
      // rebuild querystring from searchParams to ensure params are forwarded
      const qs = String(Array.from(reqUrl.searchParams).length ? reqUrl.searchParams.toString() : '');
      wpUrl = `${apiBase}/posts${qs ? `?${qs}` : ''}`;
    }

    console.log('[api/wp-posts] incoming request url:', String(reqUrl));
    console.log('[api/wp-posts] requested params:', { id, per_page, page, search, categories, after, before, fields, rawSearch: reqUrl.search });
    console.log('[api/wp-posts] fetching WP url:', wpUrl);
    const res = await fetch(wpUrl);
    const body = await res.text();
    console.log('[api/wp-posts] WP response status:', res.status, 'content-type:', res.headers.get('content-type'), 'x-wp-total:', res.headers.get('x-wp-total'), 'bodyLen:', body.length);

    const headers = new Headers();
    // Forward WP total header if present
    const total = res.headers.get('X-WP-Total');
    if (total) headers.set('X-WP-Total', total);
    headers.set('content-type', res.headers.get('content-type') || 'application/json');
    // Add proxy debug headers so curl/browser can inspect what was forwarded
    try {
      headers.set('x-proxy-url', wpUrl);
      headers.set('x-proxy-incoming', reqUrl.search || '');
      try { headers.set('x-request-url', String(request.url)); } catch (e) {}
      try { headers.set('x-ast-url', String(url?.toString() || '')); } catch (e) {}
    } catch (e) {
      // ignore header set errors
    }

    return new Response(body, { status: res.status, headers });
  } catch (err) {
    const errHeaders: Record<string,string> = { 'content-type': 'application/json' };
    try {
      if (typeof wpUrl !== 'undefined') errHeaders['x-proxy-url'] = String(wpUrl);
      errHeaders['x-proxy-incoming'] = String(url?.search || '');
    } catch (e) {}
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: errHeaders });
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    // read both URL search params and JSON body; body values override URL params
    const reqUrl = new URL(request.url);
    // attempt to read raw body text and parse as JSON or urlencoded fallback
    let payload: Record<string, any> = {};
    try {
      const txt = await request.text();
      if (txt && txt.length > 0) {
        try {
          payload = JSON.parse(txt);
        } catch (e) {
          // try urlencoded parse
          const urlp = new URLSearchParams(txt);
          payload = Object.fromEntries(urlp.entries());
        }
      }
    } catch (e) {
      payload = {};
    }
    const params = new URLSearchParams();
    // start with URL search params
    try {
      for (const [k, v] of Array.from(reqUrl.searchParams.entries())) params.set(k, v);
    } catch (e) {}
    // next, copy headers with x-wp- prefix (headers win over URL params)
    try {
      for (const [hk, hv] of Array.from(request.headers.entries())) {
        if (!hk.startsWith('x-wp-')) continue;
        const key = hk.slice('x-wp-'.length);
        if (!key) continue;
        // normalize header key dashes to underscores for WP param names
        const normalized = key.replace(/-/g, '_');
        params.set(normalized, String(hv));
      }
    } catch (e) {}
    // finally override with JSON payload (highest priority)
    for (const [k, v] of Object.entries(payload || {})) {
      if (v === undefined || v === null) continue;
      params.set(k, String(v));
    }

    const id = params.get('id');
    const base = process.env.WP_API_BASE || 'https://muyfadu.com/wp-json/wp/v2';
    const apiBase = String(base).replace(/\/$/, '');

    let wpUrl: string;
    if (id) {
      params.delete('id');
      const qs = params.toString();
      wpUrl = `${apiBase}/posts/${encodeURIComponent(id)}${qs ? `?${qs}` : ''}`;
    } else {
      const qs = params.toString();
      wpUrl = `${apiBase}/posts${qs ? `?${qs}` : ''}`;
    }

    console.log('[api/wp-posts][POST] payload:', payload, 'mergedQS:', params.toString());
    console.log('[api/wp-posts][POST] fetching WP url:', wpUrl);
    const res = await fetch(wpUrl);
    const body = await res.text();

    const headers = new Headers();
    const total = res.headers.get('X-WP-Total');
    if (total) headers.set('X-WP-Total', total);
    headers.set('content-type', res.headers.get('content-type') || 'application/json');
    try {
      headers.set('x-proxy-url', wpUrl);
      headers.set('x-proxy-incoming', params.toString() || '');
    } catch (e) {}

    return new Response(body, { status: res.status, headers });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
};
