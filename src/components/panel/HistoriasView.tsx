import React, { useEffect, useState } from "react";
import { Check, X, Trash2, RefreshCw, Loader2 } from "lucide-react";
import {
  listHistoriasAdmin,
  publishHistoria,
  unpublishHistoria,
  deleteHistoria,
  type HistoriaAdmin,
} from "@/services/historia.service";
import { toast } from "sonner";

export default function HistoriasView() {
  const [status, setStatus] = useState<"pending" | "published" | "all">("pending");
  const [items, setItems] = useState<HistoriaAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<number | null>(null);

  async function load() {
    setLoading(true);
    try {
      const rows = await listHistoriasAdmin(status);
      setItems(rows);
    } catch (e) {
      toast.error("Error al cargar historias");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  async function act(id: number, kind: "publish" | "unpublish" | "delete") {
    setActingId(id);
    try {
      if (kind === "publish") {
        await publishHistoria(id);
        toast.success("Historia publicada");
      } else if (kind === "unpublish") {
        await unpublishHistoria(id);
        toast.success("Historia despublicada");
      } else if (kind === "delete") {
        if (!confirm("¿Borrar esta historia definitivamente? No se puede deshacer.")) {
          setActingId(null);
          return;
        }
        await deleteHistoria(id);
        toast.success("Historia borrada");
      }
      await load();
    } catch (e) {
      toast.error("Ocurrió un error");
    } finally {
      setActingId(null);
    }
  }

  const counts = {
    pending: items.filter((i) => !i.published).length,
    published: items.filter((i) => i.published).length,
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setStatus("pending")}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${status === "pending" ? "bg-[#EB5E29] text-white" : "border border-neutral-200 text-neutral-700 hover:bg-neutral-50"}`}
          >
            Pendientes
          </button>
          <button
            onClick={() => setStatus("published")}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${status === "published" ? "bg-[#EB5E29] text-white" : "border border-neutral-200 text-neutral-700 hover:bg-neutral-50"}`}
          >
            Publicadas
          </button>
          <button
            onClick={() => setStatus("all")}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${status === "all" ? "bg-[#EB5E29] text-white" : "border border-neutral-200 text-neutral-700 hover:bg-neutral-50"}`}
          >
            Todas
          </button>
        </div>
        <button
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-50"
        >
          <RefreshCw size={14} /> Refrescar
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-neutral-500"><Loader2 className="animate-spin" size={16} /> Cargando...</div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50 p-8 text-center text-sm text-neutral-600">
          No hay historias en esta vista.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((h) => (
            <article key={h.id} className="rounded-xl border border-neutral-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <strong className="text-neutral-900">{h.nombre}</strong>
                    <span className="text-xs text-neutral-500">· {h.carrera}</span>
                    {h.facultad && <span className="text-xs text-neutral-500">· {h.facultad}</span>}
                  </div>
                  <div className="text-xs text-neutral-500 mt-1">
                    {h.email} · {new Date(h.created_at).toLocaleDateString("es-AR")}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {h.published ? (
                    <span className="rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold px-2 py-1">Publicada</span>
                  ) : (
                    <span className="rounded-full bg-amber-100 text-amber-800 text-xs font-semibold px-2 py-1">Pendiente</span>
                  )}
                  {!h.publicar && (
                    <span className="rounded-full bg-neutral-100 text-neutral-700 text-xs font-semibold px-2 py-1">Sin autorización</span>
                  )}
                </div>
              </div>
              <p className="mt-3 text-sm text-neutral-700 whitespace-pre-wrap">{h.historia}</p>
              <div className="mt-4 flex items-center gap-2">
                {h.published ? (
                  <button
                    disabled={actingId === h.id}
                    onClick={() => void act(h.id, "unpublish")}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 text-amber-700 px-3 py-1.5 text-sm font-medium hover:bg-amber-50 disabled:opacity-50"
                  >
                    <X size={14} /> Despublicar
                  </button>
                ) : (
                  <button
                    disabled={actingId === h.id || !h.publicar}
                    onClick={() => void act(h.id, "publish")}
                    title={!h.publicar ? "El autor no autorizó publicación" : "Publicar"}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white px-3 py-1.5 text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Check size={14} /> Publicar
                  </button>
                )}
                <button
                  disabled={actingId === h.id}
                  onClick={() => void act(h.id, "delete")}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 text-red-700 px-3 py-1.5 text-sm font-medium hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 size={14} /> Borrar
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
