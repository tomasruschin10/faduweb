import type { Opinion, OpinionPayload } from "@/interfaces/Opinion";
import type { PaginatedEp } from "@/interfaces/Response";
import Api from "@/services";
import { trackOpinionSent } from "@/lib/conversions";
import { unlockOpinions } from "@/lib/opinion-test";

export async  function getOpinions(limit: number, page: number, search:string, faculty_id: null | number, career_id?:number, subject_id?:number): Promise<PaginatedEp<Opinion[]>> {
  try {
    const params: any = { limit, page, search };
    if (faculty_id && faculty_id > 0) params.faculty_id = faculty_id;
    if (career_id && career_id > 0) params.career_id = career_id;
    if (subject_id && subject_id > 0) params.subject_id = subject_id;
    const response = await Api.get<PaginatedEp<Opinion[]>>('/opinion/all/web', { params });
    return response;
  } catch (error) {
    throw error;
  }
}

export async function getOpinionsByStudent(studentId: number): Promise<Opinion[]> {
  try {
    const opinions = await Api.get<Opinion[]>(`opinion/all?offset=0&student_id=${studentId}`);
    return opinions;
  } catch (error) {
    throw error;
  }
}

export async function getOpinionById(id: number): Promise<Opinion> {
  try {
    const opinion = await Api.get<Opinion>(`/opinion/${id}/web`);
    return opinion;
  } catch (error) {
    throw error;
  }
}

export async function createOpinion(opinion: OpinionPayload): Promise<Opinion> {
  try {
    const createdOpinion = await Api.post<Opinion>('/opinion/create', opinion);
    unlockOpinions();
    trackOpinionSent(opinion.subject_id, true);
    return createdOpinion;
  } catch (error) {
    throw error;
  }
}