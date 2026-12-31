import Api from '@/services';

export type PendingOpinion = {
  id: number;
  professor: string;
  description: string;
  source: string | null;
  created_at: string;
  subject_name: string;
  career_name: string | null;
};

export const sendGuestOpinion = (body: {
  subject_id: number;
  professor: string;
  description: string;
  source: string;
  website: string;
}) => Api.post<{ ok: true }>('guest-opinion', body);

export type OpinionTotals = { pending: number; approved: number; rejected: number };
export const getOpinionTotals = () => Api.get<OpinionTotals>('guest-opinion/totals');
export const getPendingOpinions = () => Api.get<PendingOpinion[]>('guest-opinion/pending');
export const approveOpinion = (id: number) => Api.post(`guest-opinion/${id}/approve`);
export const rejectOpinion = (id: number) => Api.post(`guest-opinion/${id}/reject`);
