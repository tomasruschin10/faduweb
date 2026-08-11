/**
 * Career planner — pure, dependency-free, fully testable.
 *
 * Internally schedules by global semester (1 = year 1 Q1, 2 = year 1 Q2,
 * 3 = year 2 Q1, …) so that two prerequisites in the same curriculum year
 * can occupy Q1 and Q2 of that year rather than being pushed to different
 * calendar years.
 *
 * Input : flat subject array from GET /subject/career-public/:id
 *         + already-approved subject IDs
 *         + desired number of years to finish
 * Output: year-by-year grid split into quarters (or "infeasible" with
 *         minimum year count)
 */

// ── Input types (match API shape) ─────────────────────────────────────────────

export type ApiSubject = {
  id: number;
  name: string;
  subjectCategory: { year: string | null } | null;
  subjectParent: Array<{
    subject_parent_id: number;
    /** IDs of alternative subjects that satisfy the same requirement (any one suffices). */
    orCorrelative: string[] | null;
  }>;
};

// ── Output types ──────────────────────────────────────────────────────────────

export type PlannedSubject = {
  id: number;
  name: string;
  /** Year from curriculum data (1-based; 0 treated as 1). */
  suggestedYear: number;
  /** Earliest global semester the subject can be taken given prerequisites. */
  earliestSemester: number;
};

export type PlannedQuarter = {
  /** 1 = first semester, 2 = second semester of the year. */
  quarter: 1 | 2;
  subjects: PlannedSubject[];
};

export type PlannedYear = {
  year: number;
  quarters: PlannedQuarter[];
};

export type PlanResult =
  | {
      feasible: true;
      minYears: number;
      targetYears: number;
      totalSubjects: number;
      plan: PlannedYear[];
      disclaimer: string;
    }
  | {
      feasible: false;
      minYears: number;
      targetYears: number;
      message: string;
    };

// ── Constants ─────────────────────────────────────────────────────────────────

export const PLAN_DISCLAIMER =
  'La distribución por cuatrimestre es una sugerencia basada en correlativas. ' +
  'Algunas materias pueden dictarse solo en uno de los dos cuatrimestres. ' +
  'Este plan es orientativo y no reemplaza el plan de estudios oficial.';

// ── Internal helpers ──────────────────────────────────────────────────────────

/** year string → 1-based integer; '0' and null → 1 */
function parseSuggestedYear(s: ApiSubject): number {
  const raw = s.subjectCategory?.year ?? null;
  if (raw === null) return 1;
  const n = parseInt(raw, 10);
  return isNaN(n) || n <= 0 ? 1 : n;
}

/** 1-based curriculum year → first global semester of that year (1-based). */
function yearToFirstSem(year: number): number {
  return (year - 1) * 2 + 1;
}

/**
 * Convert subjectParent rows into deduplicated OR-groups.
 *
 * Each row `{ subject_parent_id: A, orCorrelative: [B, C] }` means
 * "A OR B OR C must be approved" — one AND requirement expressed as an OR set.
 *
 * Two rows that produce the same OR set are collapsed into one group.
 */
function buildOrGroups(parents: ApiSubject['subjectParent']): number[][] {
  const seen = new Set<string>();
  const groups: number[][] = [];

  for (const sp of parents) {
    const ids = [
      sp.subject_parent_id,
      ...(sp.orCorrelative ?? []).map(Number),
    ];
    const unique = [...new Set(ids)].sort((a, b) => a - b);
    const key = unique.join(',');
    if (!seen.has(key)) {
      seen.add(key);
      groups.push(unique);
    }
  }

  return groups;
}

// ── Core ──────────────────────────────────────────────────────────────────────

export function buildPlan(
  subjects: ApiSubject[],
  approvedIds: number[],
  targetYears: number,
): PlanResult {
  const approvedSet = new Set(approvedIds);
  const byId = new Map(subjects.map((s) => [s.id, s]));

  // Pre-compute OR groups for every subject
  const orGroupsById = new Map<number, number[][]>(
    subjects.map((s) => [s.id, buildOrGroups(s.subjectParent)]),
  );

  // ── Earliest-semester via memoised DFS ────────────────────────────────────
  //
  // earliestSem(id) =
  //   0                                             if already approved
  //   0                                             if id not in list
  //   max(yearToFirstSem(suggestedYear),
  //       max over AND-groups of
  //         (min over OR-group of earliestSem(id)) + 1)
  //
  // Using global semesters means two subjects in the same curriculum year
  // can be scheduled in Q1 and Q2 of that year (semesters 2k-1 and 2k)
  // instead of being forced into different calendar years.
  //
  const memo = new Map<number, number>();
  const onStack = new Set<number>(); // cycle guard

  function earliestSem(id: number): number {
    if (approvedSet.has(id)) return 0;
    if (memo.has(id)) return memo.get(id)!;
    if (onStack.has(id)) return 1; // cycle fallback

    onStack.add(id);

    const subject = byId.get(id);
    if (!subject) {
      // External prereq not in this career's list
      onStack.delete(id);
      memo.set(id, 0);
      return 0;
    }

    const suggestedSem = yearToFirstSem(parseSuggestedYear(subject));
    const groups = orGroupsById.get(id) ?? [];

    let fromPrereqs = 0;
    for (const group of groups) {
      const minInGroup = Math.min(...group.map(earliestSem));
      fromPrereqs = Math.max(fromPrereqs, minInGroup + 1);
    }

    const result = Math.max(suggestedSem, fromPrereqs);
    onStack.delete(id);
    memo.set(id, result);
    return result;
  }

  // Compute for every non-approved subject
  const pending: PlannedSubject[] = [];
  for (const s of subjects) {
    if (approvedSet.has(s.id)) continue;
    pending.push({
      id: s.id,
      name: s.name,
      suggestedYear: parseSuggestedYear(s),
      earliestSemester: earliestSem(s.id),
    });
  }

  if (pending.length === 0) {
    return {
      feasible: true,
      minYears: 0,
      targetYears,
      totalSubjects: 0,
      plan: [],
      disclaimer: PLAN_DISCLAIMER,
    };
  }

  // ── Normalize earliestSemester to the student's current position ──────────
  //
  // earliestSemester values are absolute (e.g. DG IV = sem 9 in the full
  // curriculum). But targetYears is relative ("I want to finish in 4 more
  // years from now"). When subjects are approved, the earliest pending
  // semester may start at 3, 5, etc. Shift everything so that the minimum
  // pending earliestSemester becomes 1 — this makes year 1 of the output
  // mean "the student's next year", not "year 1 of the full curriculum".
  //
  const minPendingEs = Math.min(...pending.map((s) => s.earliestSemester));
  const semOffset = Math.max(0, minPendingEs - 1);
  if (semOffset > 0) {
    for (const s of pending) {
      s.earliestSemester = Math.max(1, s.earliestSemester - semOffset);
    }
  }

  const maxEarliestSem = Math.max(...pending.map((s) => s.earliestSemester));
  const minYears = Math.ceil(maxEarliestSem / 2);

  if (targetYears < minYears) {
    return {
      feasible: false,
      minYears,
      targetYears,
      message: `No es posible terminar en ${targetYears} ${targetYears === 1 ? 'año' : 'años'}. El mínimo con estas correlativas es ${minYears} años.`,
    };
  }

  // ── Distribute across semesters ───────────────────────────────────────────
  //
  // Strategy: greedy load-balancing at semester granularity.
  // - targetSemesters = targetYears * 2
  // - Budget per semester = ceil(total / targetSemesters)
  // - Sort by (earliestSemester, suggestedSemester) — constrained first.
  // - Assign each subject to the first semester s >= earliestSemester with room.
  // - Overflow goes to the last semester.
  //
  const targetSemesters = targetYears * 2;
  const budget = Math.ceil(pending.length / targetSemesters);

  // buckets[1..targetSemesters] (index 0 unused)
  const buckets: PlannedSubject[][] = Array.from(
    { length: targetSemesters + 1 },
    () => [],
  );

  const sorted = [...pending].sort(
    (a, b) =>
      a.earliestSemester - b.earliestSemester ||
      yearToFirstSem(a.suggestedYear) - yearToFirstSem(b.suggestedYear),
  );

  for (const s of sorted) {
    let placed = false;
    for (let sem = Math.max(1, s.earliestSemester); sem <= targetSemesters; sem++) {
      if (buckets[sem].length < budget) {
        buckets[sem].push(s);
        placed = true;
        break;
      }
    }
    if (!placed) {
      buckets[targetSemesters].push(s); // safety overflow
    }
  }

  // ── Build output ──────────────────────────────────────────────────────────

  const plan: PlannedYear[] = [];
  for (let y = 1; y <= targetYears; y++) {
    const quarters: PlannedQuarter[] = [];
    for (const q of [1, 2] as const) {
      const sem = (y - 1) * 2 + q;
      if (buckets[sem].length > 0) {
        quarters.push({ quarter: q, subjects: buckets[sem] });
      }
    }
    if (quarters.length > 0) {
      plan.push({ year: y, quarters });
    }
  }

  return {
    feasible: true,
    minYears,
    targetYears,
    totalSubjects: pending.length,
    plan,
    disclaimer: PLAN_DISCLAIMER,
  };
}
