import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { getPosts, getCategories } from '@/services/blog.service';
import type { WPPost } from '@/services/blog.service';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

export const BlogView: React.FC = () => {
  const [posts, setPosts] = useState<WPPost[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [canLoadMore, setCanLoadMore] = useState(true);
  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState<Array<{id:number;name:string}>>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [dateFilter, setDateFilter] = useState<'all'|'30'|'90'|'365'>('all');
  const [total, setTotal] = useState(0);

  const limit = 10;

  const fetch = async (reload = false) => {
    if (loading) return;
    try {
      setLoading(true);
      const p = reload ? 1 : page;
      // compute 'after' date based on dateFilter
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
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // initial load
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

  useEffect(() => {
    // fetch categories for selector
    let mounted = true;
    (async () => {
      try {
        const cats = await getCategories();
        if (!mounted) return;
        setCategories(cats || []);
      } catch (e) {
        console.warn('Could not load categories', e);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const handleLoadMore = () => setPage((p) => p + 1);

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
            <Button onClick={() => { setPage(1); setCanLoadMore(true); setPosts([]); fetch(true); }}>
              Filtrar
            </Button>
            <Button variant="ghost" onClick={() => { setSearch(''); setSelectedCategory(null); setDateFilter('all'); setPage(1); setCanLoadMore(true); setPosts([]); fetch(true); }}>
              Limpiar
            </Button>
          </div>
        </div>

        <p className="text-sm text-muted-foreground mb-4 text-center">Total de resultados: {total}</p>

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
