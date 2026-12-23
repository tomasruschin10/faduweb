import Api from "./index";

export type HistoriaAdmin = {
  id: number;
  nombre: string;
  carrera: string;
  facultad: string | null;
  email: string;
  historia: string;
  publicar: boolean;
  published: boolean;
  created_at: string;
};

export async function listHistoriasAdmin(
  status: "pending" | "published" | "all" = "all",
): Promise<HistoriaAdmin[]> {
  const res = await Api.get(`/historia/admin/all?status=${status}`);
  return (res.data?.items as HistoriaAdmin[]) ?? [];
}

export async function publishHistoria(id: number): Promise<void> {
  await Api.put(`/historia/admin/${id}/publish`, {});
}

export async function unpublishHistoria(id: number): Promise<void> {
  await Api.put(`/historia/admin/${id}/unpublish`, {});
}

export async function deleteHistoria(id: number): Promise<void> {
  await Api.delete(`/historia/admin/${id}`);
}
