import { getPostById } from '@/services/blog.service';

import type { APIRoute } from 'astro';

export const GET: APIRoute = async ({ request, url }) => {
  try {
    try { console.log('API wp-post-html url =', String(url)); } catch(e){}
    const id = url.searchParams.get('id');
    if (!id) return new Response('Missing id', { status: 400 });

    const post = await getPostById(Number(id));
    const title = (post.title && post.title.rendered) || 'Publicación';
    const date = post.date ? new Date(post.date).toLocaleDateString() : '';
    const content = (post.content && post.content.rendered) || (post.excerpt && post.excerpt.rendered) || '';

    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body><main style="max-width:780px;margin:40px auto;font-family:Inter,system-ui,Arial,sans-serif;padding:0 16px"><div style="margin-bottom:20px"><a href="/blog">← Volver al blog</a></div><article><header><h1>${title}</h1><p style="color:#6b7280">${date}</p></header><div>${content}</div></article></main></body></html>`;

    return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  } catch (err: any) {
    return new Response(String(err || 'error'), { status: 500 });
  }
};
