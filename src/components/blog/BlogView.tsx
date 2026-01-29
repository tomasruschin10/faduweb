import React, { useEffect, useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { getPosts, getCategories } from '@/services/blog.service';
import type { WPPost } from '@/services/blog.service';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

export const BlogView: React.FC<{ initialPosts?: WPPost[]; initialTotal?: number; initialCategories?: Array<{id:number;name:string}> }> = ({ initialPosts, initialTotal, initialCategories }) => {
  const [posts, setPosts] = useState<WPPost[]>(initialPosts || []);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [canLoadMore, setCanLoadMore] = useState(true);
  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState<Array<{id:number;name:string}>>(initialCategories || []);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [dateFilter, setDateFilter] = useState<'all'|'30'|'90'|'365'>('all');
  const [total, setTotal] = useState(0);
  const initializedFromServer = useRef<boolean>(Boolean(initialPosts && initialPosts.length > 0));
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lastRequestUrl, setLastRequestUrl] = useState<string | null>(null);
  const [lastProxyUrl, setLastProxyUrl] = useState<string | null>(null);
  const [lastProxyIncoming, setLastProxyIncoming] = useState<string | null>(null);

  const limit = 10;

  const fetch = async (reload = false) => {
    if (loading) return;
    try {
      setLoading(true);
      setFetchError(null);
      const p = reload ? 1 : page;
      let after: string | null = null;
      if (dateFilter !== 'all') {
        const days = Number(dateFilter);
        const d = new Date();
        d.setDate(d.getDate() - days);
        after = d.toISOString();
      }
      const res = await getPosts(limit, p, search, selectedCategory || undefined, after || undefined);
      if (res.data.length < limit) setCanLoadMore(false);
      setPosts((prev) => (reload ? res.data : [...prev, ...res.data]));
      setTotal(res.total);
    } catch (err) {
      console.error('Error fetching posts', err);
      try { setFetchError(String((err as any).message || err)); } catch (e) { setFetchError('Unknown error'); }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // initial load: if server provided initial posts, skip the first automatic fetch.
    if (initializedFromServer.current) {
      initializedFromServer.current = false;
      setPage(1);
      setCanLoadMore(true);
      setTotal(initialTotal || (initialPosts ? initialPosts.length : 0));
      // if server provided no posts, trigger client fetch (will use local proxy)
      if (!initialPosts || initialPosts.length === 0) {
        fetch(true);
      }
      return;
    }
    setPage(1);
    setCanLoadMore(true);
    setPosts([]);
    fetch(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, selectedCategory, dateFilter]);

  useEffect(() => {
    if (page === 1) return;
    fetch(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  // categories are provided server-side to avoid client proxy issues

  // initialize filters from URL (so server-rendered pages preserve UI state)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const u = new URL(window.location.href);
      const s = u.searchParams.get('search') || '';
      const c = u.searchParams.get('categories') || '';
      const after = u.searchParams.get('after') || '';
      if (s) setSearch(s);
      if (c) setSelectedCategory(c ? Number(c) : null);
      if (after) {
        // keep dateFilter as 'all' since server applied the after filter
      }
    } catch (e) {}
  }, []);

  const handleLoadMore = () => {
    // navigate to next page so server returns paginated results (avoids client fetch proxy/CORS)
    const qp = new URLSearchParams();
    qp.set('per_page', String(limit));
    qp.set('page', String(page + 1));
    if (search) qp.set('search', search);
    if (selectedCategory) qp.set('categories', String(selectedCategory));
    if (dateFilter !== 'all') {
      const days = Number(dateFilter);
      const d = new Date();
      d.setDate(d.getDate() - days);
      qp.set('after', d.toISOString());
    }
    window.location.href = `/blog?${qp.toString()}`;
  };

  return (
    <div className="container mx-auto p-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex flex-col md:flex-row items-center gap-3 mb-4">
          <div className="flex-1 w-full md:w-auto">
            <input
              className="w-full input input-bordered"
              placeholder="Buscar publicaciones..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2 items-center">
            <select className="select select-bordered" value={selectedCategory ?? ''} onChange={(e)=>{ setSelectedCategory(e.target.value ? Number(e.target.value) : null ); }}>
              <option value="">Todas las categorías</option>
              {categories.map(c=> (<option key={c.id} value={c.id}>{c.name}</option>))}
            </select>
            <select className="select select-bordered" value={dateFilter} onChange={(e)=> setDateFilter(e.target.value as any)}>
              <option value="all">Todas las fechas</option>
              <option value="30">Últimos 30 días</option>
              <option value="90">Últimos 90 días</option>
              <option value="365">Último año</option>
            </select>
            <Button onClick={() => {
              // navigate to server-rendered blog with querystring so SSR returns filtered posts
              const qp = new URLSearchParams();
              qp.set('per_page', String(limit));
              qp.set('page', '1');
              if (search) qp.set('search', search);
              if (selectedCategory) qp.set('categories', String(selectedCategory));
              if (dateFilter !== 'all') {
                const days = Number(dateFilter);
                const d = new Date();
                d.setDate(d.getDate() - days);
                qp.set('after', d.toISOString());
              }
              window.location.href = `/blog?${qp.toString()}`;
            }}>
              Filtrar
            </Button>
            <Button variant="ghost" onClick={() => { setSearch(''); setSelectedCategory(null); setDateFilter('all'); setPage(1); setCanLoadMore(true); setPosts([]); fetch(true); }}>
              Limpiar
            </Button>
          </div>
        </div>

        <p className="text-sm text-muted-foreground mb-4 text-center">Total de resultados: {total}</p>

        {fetchError ? (
          <div className="mb-4 p-3 bg-red-50 text-red-800 rounded text-sm">
            Error cargando publicaciones: {fetchError}
          </div>
        ) : null}

          {lastRequestUrl || lastProxyUrl ? (
            <div className="mb-4 text-xs text-muted-foreground">
              {lastRequestUrl ? <div>Request: <code className="break-all">{lastRequestUrl}</code></div> : null}
              {lastProxyUrl ? <div>Proxy forwarded: <code className="break-all">{lastProxyUrl}</code></div> : null}
              {lastProxyIncoming ? <div>Proxy incoming QS/body: <code className="break-all">{lastProxyIncoming}</code></div> : null}
              <div>Returned: <strong>{posts.length}</strong> items (total header: {total})</div>
            </div>
          ) : null}

        <div className="grid grid-cols-1 gap-6">
          {posts.map((post) => (
            <Card key={post.id}>
              <CardHeader>
                <CardTitle dangerouslySetInnerHTML={{ __html: post.title.rendered }} />
                <CardDescription>{new Date(post.date).toLocaleDateString()}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground" dangerouslySetInnerHTML={{ __html: post.excerpt.rendered }} />
                <div className="mt-4">
                  <a href={`/blog/post?id=${post.id}`} className="text-primary underline">Leer más</a>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {canLoadMore ? (
          <div className="mt-8 flex justify-center">
            <Button onClick={handleLoadMore} disabled={loading} variant="secondary">
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Cargando...
                </>
              ) : (
                'Cargar más'
              )}
            </Button>
          </div>
        ) : (
          posts.length > 0 ? (
            <p className="text-center mt-8 text-muted-foreground">No hay más publicaciones.</p>
          ) : (
            <p className="text-center mt-8 text-muted-foreground">No se encontraron publicaciones.</p>
          )
        )}
      </div>
    </div>
  );
};

export default BlogView;
