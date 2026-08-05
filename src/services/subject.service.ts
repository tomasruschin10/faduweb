import type { Subject } from "@/interfaces/Subject";
import Api from "@/services";

export async function getSubjects() {
  try {
    const subjects = await Api.get<Subject[]>('/subject/all/web');
    return subjects;
  } catch (error) {
    throw error;
  }
}

export async function getSubjectsByCareer(careerId: number) {
  try {
    const subjects = await Api.get<Subject[]>(`/subject/career/${careerId}`);
    return subjects;
  } catch (error) {
    throw error;
  }
}

export async function getUserSubjectCategories(careerId: number): Promise<UserSubjectCategory[]> {
  try {
    const res = await Api.get<{ limits: unknown; data: UserSubjectCategory[] }>(
      `/subject-category/all/${careerId}`
    );
    return res.data ?? [];
  } catch (error) {
    throw error;
  }
}

export type UserSubjectEntry = {
  id: number;
  user_id: number;
  subject_id: number;
  score: number;
  finish: number;
  status: "in_progress" | "approved" | string;
  chair: string;
  extra_score: unknown[];
};

export type SubjectWithUserData = {
  id: number;
  name: string;
  userSubject: UserSubjectEntry | null;
};

export type UserSubjectCategory = {
  id: number;
  name: string;
  subject: SubjectWithUserData[];
};

export async function createUserSubject(
  userId: number,
  subjectId: number,
): Promise<UserSubjectEntry> {
  try {
    return await Api.post<UserSubjectEntry>('/user-subject/create', {
      user_id: userId,
      subject_id: subjectId,
      score: null,
      finish: 0,
      status: 'in_progress',
      chair: '',
      requirement: 0,
      qualityOfTeachers: 0,
      practicalJobs: 0,
      cost: 0,
    });
  } catch (error) {
    throw error;
  }
}

export async function deleteUserSubject(userSubjectId: number): Promise<void> {
  try {
    await Api.delete(`/user-subject/delete/${userSubjectId}`);
  } catch (error) {
    throw error;
  }
}

export async function updateUserSubjectScore(
  userSubjectId: number,
  score: number,
): Promise<void> {
  try {
    await Api.put(`/user-subject/update/${userSubjectId}`, { score });
  } catch (error) {
    throw error;
  }
}

export async function updateUserSubjectStatus(
  userSubjectId: number,
  status: 'in_progress' | 'regular',
): Promise<void> {
  try {
    await Api.put(`/user-subject/update/${userSubjectId}`, { status });
  } catch (error) {
    throw error;
  }
}

export async function updateUserSubjectChair(
  userSubjectId: number,
  chair: string,
): Promise<void> {
  try {
    await Api.put(`/user-subject/update/${userSubjectId}`, { chair });
  } catch (error) {
    throw error;
  }
}