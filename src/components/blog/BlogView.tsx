import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { getPosts } from '@/services/blog.service';
import type { WPPost } from '@/services/blog.service';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

export const BlogView: React.FC = () => {
  const [posts, setPosts] = useState<WPPost[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [canLoadMore, setCanLoadMore] = useState(true);
  const [search, setSearch] = useState('');
  const [total, setTotal] = useState(0);

  const limit = 10;

  const fetch = async (reload = false) => {
    if (loading) return;
    try {
      setLoading(true);
      const p = reload ? 1 : page;
      const res = await getPosts(limit, p, search);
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
  }, [search]);

  useEffect(() => {
    if (page === 1) return;
    fetch(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleLoadMore = () => setPage((p) => p + 1);

  return (
    <div className="container mx-auto p-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-4">
          <input
            className="flex-1 input input-bordered"
            placeholder="Buscar publicaciones..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button onClick={() => { setPage(1); setCanLoadMore(true); setPosts([]); fetch(true); }}>
            Buscar
          </Button>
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
