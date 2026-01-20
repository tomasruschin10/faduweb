import type { APIRoute } from 'astro';

export const GET: APIRoute = async ({ request, url }) => {
  try {
    const id = url.searchParams.get('id');
    const per_page = url.searchParams.get('per_page') || '10';
    const page = url.searchParams.get('page') || '1';
    const search = url.searchParams.get('search') || '';
    const fields = url.searchParams.get('_fields') || 'id,date,title,excerpt,content,link';
    const categories = url.searchParams.get('categories') || '';
    const after = url.searchParams.get('after') || '';
    const before = url.searchParams.get('before') || '';

    const base = process.env.WP_API_BASE || 'https://muyfadu.com/wp-json/wp/v2';
    const apiBase = String(base).replace(/\/$/, '');

    let wpUrl: string;
    if (id) {
      // single post
      wpUrl = `${apiBase}/posts/${encodeURIComponent(id)}?_fields=${encodeURIComponent(fields)}`;
    } else {
      const params = new URLSearchParams();
      params.set('per_page', per_page);
      params.set('page', page);
      if (search) params.set('search', search);
      if (categories) params.set('categories', categories);
      if (after) params.set('after', after);
      if (before) params.set('before', before);
      params.set('_fields', fields);
      wpUrl = `${apiBase}/posts?${params.toString()}`;
    }

    console.log('[api/wp-posts] requested params:', { id, per_page, page, search, categories, after, before, fields });
    console.log('[api/wp-posts] fetching WP url:', wpUrl);
    const res = await fetch(wpUrl);
    const body = await res.text();

    const headers = new Headers();
    // Forward WP total header if present
    const total = res.headers.get('X-WP-Total');
    if (total) headers.set('X-WP-Total', total);
    headers.set('content-type', res.headers.get('content-type') || 'application/json');

    return new Response(body, { status: res.status, headers });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
};
