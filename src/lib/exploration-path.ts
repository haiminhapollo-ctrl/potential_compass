import { CURRICULUM_TERMS, TERM_INFO, forTerm } from "./curriculum";
import { DOMAINS } from "./domains";
import { seededIndex } from "./recommendation/daily-pick";
import type { Activity, ActivityLog, CurriculumTerm, DomainCode } from "./types";

// ============================================================================
// HANH TRINH KHAM PHA (lay cam hung tu Deep-Path, toi gian cho hoc sinh vung cao)
// ----------------------------------------------------------------------------
// Gom tien do theo 8 nhom linh vuc va hoc ky hien tai (curriculum_term).
// Logic THUAN (khong "server-only") - dung cho Server Component va check-logic.ts.
// ============================================================================

export interface ExplorationDomainStep {
  code: DomainCode;
  name: string;
  icon: string;
  colorHex: string;
  /** Tong so luot hoat dong da hoan thanh thuoc nhom nay (ke ca ky truoc / bai da ngung mo). */
  completedCount: number;
  /** So hoat dong dang mo cua hoc ky hien tai da tung lam it nhat 1 lan trong nhom nay. */
  completedTermCount: number;
  /** Tong so hoat dong dang mo cua hoc ky hien tai trong nhom nay. */
  totalTermCount: number;
  explored: boolean;
  isCurrent: boolean;
  suggestedActivityId: string | null;
  suggestedActivityTitle: string | null;
}

export interface ExplorationNextAction {
  href: string;
  label: string;
}

export interface ExplorationPathSummary {
  term: CurriculumTerm;
  termLabel: string;
  termFocus: string;
  termStepIndex: number;
  totalTerms: number;
  exploredDomainsCount: number;
  totalDomains: number;
  completedTermActivitiesCount: number;
  totalTermActivitiesCount: number;
  steps: ExplorationDomainStep[];
  nextAction: ExplorationNextAction | null;
}

export function buildExplorationPath(params: {
  allActivities: Activity[];
  logs: ActivityLog[];
  term: CurriculumTerm;
  studentId: string;
  todayISO: string;
  currentDomain?: DomainCode | null;
  nextAction?: ExplorationNextAction | null;
  allowDomainJump?: boolean;
}): ExplorationPathSummary {
  const {
    allActivities,
    logs,
    term,
    studentId,
    todayISO,
    currentDomain = null,
    nextAction = null,
    allowDomainJump = false,
  } = params;

  // Anh xa moi activityId (ke ca bai ky truoc / bai da ngung mo) -> nhom linh vuc
  // de hoc sinh khong bao gio bi mat tien do kham pha nhom.
  const domainOfActivity = new Map<string, DomainCode>(allActivities.map((a) => [a.id, a.domain] as const));
  const completedCountByDomain = new Map<DomainCode, number>();
  for (const log of logs) {
    const domain = domainOfActivity.get(log.activityId);
    if (!domain) continue;
    completedCountByDomain.set(domain, (completedCountByDomain.get(domain) ?? 0) + 1);
  }

  const termActivities = forTerm(allActivities, term).filter((a) => a.active);
  const doneEver = new Set(logs.map((l) => l.activityId));
  const doneToday = new Set(logs.filter((l) => l.date === todayISO).map((l) => l.activityId));

  const steps: ExplorationDomainStep[] = DOMAINS.map((d) => {
    const domainTermActivities = termActivities.filter((a) => a.domain === d.code);
    const completedTermCount = domainTermActivities.filter((a) => doneEver.has(a.id)).length;
    const completedCount = completedCountByDomain.get(d.code) ?? 0;

    let suggested: Activity | null = null;
    if (allowDomainJump) {
      const candidates = domainTermActivities
        .filter((a) => !doneToday.has(a.id))
        .sort(
          (a, b) =>
            Number(doneEver.has(a.id)) - Number(doneEver.has(b.id)) ||
            seededIndex(studentId + todayISO + a.id, 1_000_000) - seededIndex(studentId + todayISO + b.id, 1_000_000)
        );
      suggested = candidates[0] ?? null;
    }

    return {
      code: d.code,
      name: d.name,
      icon: d.icon,
      colorHex: d.colorHex,
      completedCount,
      completedTermCount,
      totalTermCount: domainTermActivities.length,
      explored: completedCount > 0,
      isCurrent: currentDomain === d.code,
      suggestedActivityId: suggested?.id ?? null,
      suggestedActivityTitle: suggested?.title ?? null,
    };
  });

  const info = TERM_INFO[term];
  return {
    term,
    termLabel: info.label,
    termFocus: info.focus,
    termStepIndex: CURRICULUM_TERMS.indexOf(term) + 1,
    totalTerms: CURRICULUM_TERMS.length,
    exploredDomainsCount: steps.filter((s) => s.explored).length,
    totalDomains: DOMAINS.length,
    completedTermActivitiesCount: steps.reduce((sum, s) => sum + s.completedTermCount, 0),
    totalTermActivitiesCount: termActivities.length,
    steps,
    nextAction,
  };
}
