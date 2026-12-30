import { isInRange, todayISOVN, weekRangeVN } from "./date";
import type { ActivityLog } from "./types";
import type { TaskAttempt } from "./work-samples/types";

// ============================================================================
// BANG XEP HANG HOAT DONG (logic thuan, khong "server-only")
// ----------------------------------------------------------------------------
// Cong ca:
//  - Hoat dong hang ngay (3-5 phut): moi ban ghi trong `activity_logs`
//  - Bai trai nghiem nghe sau da nop: moi ban ghi trong `task_attempts` co
//    status === "completed" (loai bo "in_progress" va "abandoned")
//
// Phan loai "tuan nay" dung gio Viet Nam (weekRangeVN) de khop voi tong ket tuan.
// Voi `task_attempts`, uu tien `createdAt` (thoi diem nop/tao ban ghi) thay vi
// `updatedAt` de tranh viec cham lai rubric ve sau day bai tuan cu sang tuan nay.
// ============================================================================

export type LeaderboardPeriod = "all" | "week";

export interface LeaderboardStudentInput {
  id: string;
  displayName: string;
  className?: string;
}

export interface LeaderboardRow {
  /** Hang canh tranh chuan (1, 2, 2, 4). 0 = chua co hoat dong nao (chi dung cho currentStudentRow). */
  rank: number;
  displayName: string;
  className?: string;
  dailyCount: number;
  workSampleCount: number;
  totalCount: number;
  isCurrentStudent?: boolean;
  /** Chi gan cho giao vien de mo ho so hoc sinh; trang hoc sinh KHONG bao gio gui id/href cua ban khac. */
  href?: string;
}

export interface LeaderboardData {
  entries: LeaderboardRow[];
  /** Tong so hoc sinh co it nhat 1 hoat dong trong pham vi dang xet. */
  totalActive: number;
  /** Thong tin cua chinh hoc sinh dang xem (neu co truyen currentStudentId). */
  currentStudentRow: LeaderboardRow | null;
}

export interface LeaderboardBundle {
  all: LeaderboardData;
  week: LeaderboardData;
  weekStartDate: string;
}

export const DEFAULT_LEADERBOARD_LIMIT = 10;

export function taskAttemptDateISOVN(
  attempt: Pick<TaskAttempt, "createdAt" | "syncedAt" | "updatedAt">
): string | null {
  const raw = attempt.createdAt ?? attempt.syncedAt ?? attempt.updatedAt;
  if (!raw) return null;
  const ms = Date.parse(raw);
  if (Number.isNaN(ms)) return null;
  return todayISOVN(new Date(ms));
}

export interface ComputeLeaderboardOptions {
  students: LeaderboardStudentInput[];
  logs: Pick<ActivityLog, "studentId" | "date">[];
  taskAttempts: Pick<TaskAttempt, "attemptId" | "userId" | "status" | "createdAt" | "syncedAt" | "updatedAt">[];
  period: LeaderboardPeriod;
  weekRange?: { start: string; end: string };
  limit?: number;
  currentStudentId?: string;
  includeHref?: boolean;
}

export function computeActivityLeaderboard(options: ComputeLeaderboardOptions): LeaderboardData {
  const {
    students,
    logs,
    taskAttempts,
    period,
    weekRange = weekRangeVN(),
    limit = DEFAULT_LEADERBOARD_LIMIT,
    currentStudentId,
    includeHref = false,
  } = options;

  const studentIds = new Set(students.map((s) => s.id));
  const dailyByStudent = new Map<string, number>();
  const workSampleByStudent = new Map<string, number>();

  for (const log of logs) {
    if (!studentIds.has(log.studentId)) continue;
    if (period === "week" && !isInRange(log.date, weekRange)) continue;
    dailyByStudent.set(log.studentId, (dailyByStudent.get(log.studentId) ?? 0) + 1);
  }

  const seenAttemptIds = new Set<string>();
  for (const attempt of taskAttempts) {
    if (attempt.status !== "completed") continue;
    if (!studentIds.has(attempt.userId)) continue;
    if (seenAttemptIds.has(attempt.attemptId)) continue;
    seenAttemptIds.add(attempt.attemptId);

    if (period === "week") {
      const dateISO = taskAttemptDateISOVN(attempt);
      if (!dateISO || !isInRange(dateISO, weekRange)) continue;
    }
    workSampleByStudent.set(attempt.userId, (workSampleByStudent.get(attempt.userId) ?? 0) + 1);
  }

  const combined = students.map((student) => {
    const dailyCount = dailyByStudent.get(student.id) ?? 0;
    const workSampleCount = workSampleByStudent.get(student.id) ?? 0;
    return {
      student,
      dailyCount,
      workSampleCount,
      totalCount: dailyCount + workSampleCount,
    };
  });

  const active = combined
    .filter((item) => item.totalCount > 0)
    .sort((a, b) => {
      if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
      return a.student.displayName.localeCompare(b.student.displayName, "vi");
    });

  let prevTotal: number | null = null;
  let prevRank = 0;
  const ranked = active.map((item, idx) => {
    const rank = prevTotal !== null && item.totalCount === prevTotal ? prevRank : idx + 1;
    prevTotal = item.totalCount;
    prevRank = rank;
    const row: LeaderboardRow = {
      rank,
      displayName: item.student.displayName,
      dailyCount: item.dailyCount,
      workSampleCount: item.workSampleCount,
      totalCount: item.totalCount,
    };
    if (item.student.className) row.className = item.student.className;
    if (currentStudentId && item.student.id === currentStudentId) row.isCurrentStudent = true;
    if (includeHref) row.href = `/giao-vien/lop-hoc/hoc-sinh/${item.student.id}`;
    return { id: item.student.id, row };
  });

  let currentStudentRow: LeaderboardRow | null = null;
  if (currentStudentId) {
    const found = ranked.find((r) => r.id === currentStudentId);
    if (found) {
      currentStudentRow = found.row;
    } else {
      const target = students.find((s) => s.id === currentStudentId);
      if (target) {
        currentStudentRow = {
          rank: 0,
          displayName: target.displayName,
          dailyCount: 0,
          workSampleCount: 0,
          totalCount: 0,
          isCurrentStudent: true,
          ...(target.className ? { className: target.className } : {}),
          ...(includeHref ? { href: `/giao-vien/lop-hoc/hoc-sinh/${target.id}` } : {}),
        };
      }
    }
  }

  return {
    entries: ranked.slice(0, limit).map((r) => r.row),
    totalActive: ranked.length,
    currentStudentRow,
  };
}

export interface BuildLeaderboardBundleOptions {
  students: LeaderboardStudentInput[];
  logs: Pick<ActivityLog, "studentId" | "date">[];
  taskAttempts: Pick<TaskAttempt, "attemptId" | "userId" | "status" | "createdAt" | "syncedAt" | "updatedAt">[];
  now?: Date;
  limit?: number;
  currentStudentId?: string;
  includeHref?: boolean;
}

export function buildLeaderboardBundle(options: BuildLeaderboardBundleOptions): LeaderboardBundle {
  const weekRange = weekRangeVN(options.now);
  return {
    all: computeActivityLeaderboard({ ...options, period: "all", weekRange }),
    week: computeActivityLeaderboard({ ...options, period: "week", weekRange }),
    weekStartDate: weekRange.start,
  };
}
