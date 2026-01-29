export interface WPPost {
  id: number;
  date: string;
  title: { rendered: string };
  excerpt: { rendered: string };
  content?: { rendered: string };
  link?: string;
}

export async function getPosts(limit = 10, page = 1, search = '', category?: number | null, after?: string | null, before?: string | null): Promise<{ data: WPPost[]; total: number; proxyUrl?: string; proxyIncoming?: string }> {
  try {
    const params = new URLSearchParams();
    params.set('per_page', String(limit));
    params.set('page', String(page));
    if (search && search.length > 0) params.set('search', search);
    if (category) params.set('categories', String(category));
    if (after) params.set('after', String(after));
    if (before) params.set('before', String(before));
    params.set('_fields', 'id,date,title,excerpt,content,link');

    // If running in the browser, try calling the WP API directly (avoids the local proxy which
    // in this dev setup is losing querystring/headers). If CORS blocks this, we should run
    // the app behind a proxy that preserves request data or implement a server-side solution.
    if (typeof window !== 'undefined') {
      // Browser: call local proxy endpoint to avoid CORS and WAF issues.
      const url = `/api/wp-posts?${params.toString()}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Proxy error: ${res.status} ${res.statusText}`);
      const data = (await res.json()) as WPPost[];
      const total = Number(res.headers.get('X-WP-Total') || String(data.length || 0));
      const proxyUrl = res.headers.get('x-proxy-url') || undefined;
      const proxyIncoming = res.headers.get('x-proxy-incoming') || undefined;
      return { data, total, proxyUrl, proxyIncoming };
    }

    // Server-side: call WP directly
    const envNode = typeof process !== 'undefined' && (process as any).env && (process as any).env.WP_API_BASE;
    const base = String(envNode || 'https://muyfadu.com/wp-json/wp/v2');
    const apiBase = String(base).replace(/\/$/, '');
    const url = `${apiBase}/posts?${params.toString()}`;
    const res = await fetch(url, { headers: { 'accept': 'application/json', 'user-agent': 'Mozilla/5.0 (compatible; MuyFaduBot/1.0)' } });
    const contentType = String(res.headers.get('content-type') || '');
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`WP API error: ${res.status} ${res.statusText} - ${txt.slice(0,200)}`);
    }
    if (!contentType.includes('application/json')) {
      const txt = await res.text();
      throw new Error(`WP API returned non-JSON: ${txt.slice(0,300)}`);
    }
    const data = (await res.json()) as WPPost[];
    const total = Number(res.headers.get('X-WP-Total') || '0');
    return { data, total };
  } catch (err) {
    throw err;
  }
}

export async function getPostById(id: number): Promise<WPPost> {
  try {
    const envPublic = typeof import.meta !== 'undefined' && (import.meta as any).env && (import.meta as any).env.PUBLIC_WP_API_BASE;
    const envNode = typeof process !== 'undefined' && (process as any).env && (process as any).env.WP_API_BASE;
    const base = String(envPublic || envNode || 'https://muyfadu.com/wp-json/wp/v2');
    const apiBase = String(base).replace(/\/$/, '');
    const url = `${apiBase}/posts/${id}?_fields=id,date,title,content,excerpt,link`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`WP API error: ${res.status} ${res.statusText}`);
    const data = (await res.json()) as WPPost;
    return data;
  } catch (err) {
    throw err;
  }
}

export async function getCategories(): Promise<Array<{ id: number; name: string; count?: number }>> {
  try {
    // browser: use local proxy
    if (typeof window !== 'undefined') {
      const url = `/api/wp-categories?per_page=100&_fields=id,name,count`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Proxy error: ${res.status} ${res.statusText}`);
      const data = await res.json();
      return data;
    }

    const envNode = typeof process !== 'undefined' && (process as any).env && (process as any).env.WP_API_BASE;
    const base = String(envNode || 'https://muyfadu.com/wp-json/wp/v2');
    const apiBase = String(base).replace(/\/$/, '');
    const url = `${apiBase}/categories?per_page=100&_fields=id,name,count`;
    const res = await fetch(url, { headers: { 'accept': 'application/json', 'user-agent': 'Mozilla/5.0 (compatible; MuyFaduBot/1.0)' } });
    const contentType = String(res.headers.get('content-type') || '');
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`WP API error: ${res.status} ${res.statusText} - ${txt.slice(0,200)}`);
    }
    if (!contentType.includes('application/json')) {
      const txt = await res.text();
      throw new Error(`WP API returned non-JSON: ${txt.slice(0,300)}`);
    }
    const data = await res.json();
    return data;
  } catch (err) {
    throw err;
  }
}
