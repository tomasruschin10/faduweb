export interface WPPost {
  id: number;
  date: string;
  title: { rendered: string };
  excerpt: { rendered: string };
  content?: { rendered: string };
  link?: string;
}

export async function getPosts(limit = 10, page = 1, search = '', category?: number | null, after?: string | null, before?: string | null): Promise<{ data: WPPost[]; total: number }> {
  try {
    const params = new URLSearchParams();
    params.set('per_page', String(limit));
    params.set('page', String(page));
    if (search && search.length > 0) params.set('search', search);
    if (category) params.set('categories', String(category));
    if (after) params.set('after', String(after));
    if (before) params.set('before', String(before));
    params.set('_fields', 'id,date,title,excerpt,content,link');

    // If running in the browser, call the local proxy to avoid CORS.
    if (typeof window !== 'undefined') {
      const url = `/api/wp-posts?${params.toString()}`;
      try { console.debug('[blog.service] fetching', url); } catch(e){}
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Proxy error: ${res.status} ${res.statusText}`);
      const data = (await res.json()) as WPPost[];
      const total = Number(res.headers.get('X-WP-Total') || '0');
      return { data, total };
    }

    // Server-side: call WP directly
    const envNode = typeof process !== 'undefined' && (process as any).env && (process as any).env.WP_API_BASE;
    const base = String(envNode || 'https://muyfadu.com/wp-json/wp/v2');
    const apiBase = String(base).replace(/\/$/, '');
    const url = `${apiBase}/posts?${params.toString()}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`WP API error: ${res.status} ${res.statusText}`);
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
      const res = await fetch(`/api/wp-categories?per_page=100&_fields=id,name,count`);
      if (!res.ok) throw new Error(`Proxy error: ${res.status} ${res.statusText}`);
      const data = await res.json();
      return data;
    }

    const envNode = typeof process !== 'undefined' && (process as any).env && (process as any).env.WP_API_BASE;
    const base = String(envNode || 'https://muyfadu.com/wp-json/wp/v2');
    const apiBase = String(base).replace(/\/$/, '');
    const url = `${apiBase}/categories?per_page=100&_fields=id,name,count`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`WP API error: ${res.status} ${res.statusText}`);
    const data = await res.json();
    return data;
  } catch (err) {
    throw err;
  }
}
