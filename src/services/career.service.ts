import type { Career } from "@/interfaces/Career";
import Api from "@/services";

export async function getAllCareers() {
  try {
    const careers = await Api.get<Career[]>('/career/all/web')
    return careers;
  } catch (error) {
    throw error
  }
}

export async function getCareersByFaculty(facultyId: number): Promise<Career[]> {
  const careers = await Api.get<Career[]>(`/career/all?faculty_id=${facultyId}`);
  return careers;
}