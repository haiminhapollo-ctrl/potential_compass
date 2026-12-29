import type { TaskAttempt } from "./types";

// ============================================================================
// OFFLINE DRAFT & SYNC (localStorage) — Exploration Spec v2.0
// ----------------------------------------------------------------------------
// - Luu nhap tu dong `TaskAttempt` dang lam vao `localStorage`, phan tach theo
//   `userId` de tranh lan bai khi nhieu hoc sinh dung chung dien thoai/may tinh.
// - Khi hoc sinh nop hoac bo do luc mat mang, ban ghi giu `syncedAt = null`
//   trong `localStorage` va tu dong dong bo len server khi co mang tro lai
//   (`flushPendingTaskAttempts`).
// - Ho tro inject `StorageLike` de kiem thu don vi thuan trong Node.js.
// ============================================================================

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const DRAFT_KEY_PREFIX = "pc_ws_draft_v2";
const PENDING_QUEUE_KEY_PREFIX = "pc_ws_pending_v2";

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) return storage;
  if (typeof globalThis !== "undefined" && "localStorage" in globalThis) {
    try {
      return globalThis.localStorage;
    } catch {
      return null;
    }
  }
  return null;
}

export function draftStorageKey(userId: string, taskId: string, taskVersion: number): string {
  return `${DRAFT_KEY_PREFIX}:${userId}:${taskId}:v${taskVersion}`;
}

export function pendingQueueStorageKey(userId: string): string {
  return `${PENDING_QUEUE_KEY_PREFIX}:${userId}`;
}

export function createInitialAttemptDraft(params: {
  attemptId: string;
  userId: string;
  taskId: string;
  taskVersion: number;
}): TaskAttempt {
  return {
    attemptId: params.attemptId,
    userId: params.userId,
    taskId: params.taskId,
    taskVersion: params.taskVersion,
    status: "in_progress",
    abandonedAtStepId: null,
    abandonReason: null,
    stepResponses: {},
    usedHintStepIds: [],
    timeSpentPerStepSec: {},
    totalActiveSec: 0,
    rubricCheckResults: {},
    calibrationResults: {},
    reflection: null,
    selectedMicroNextStep: false,
    syncedAt: null,
  };
}

/** Luu nhap luot lam dang do vao localStorage (an toan khi quota day/private mode). */
export function saveAttemptDraft(
  attempt: TaskAttempt,
  storage?: StorageLike | null
): boolean {
  const store = resolveStorage(storage);
  if (!store) return false;
  try {
    const key = draftStorageKey(attempt.userId, attempt.taskId, attempt.taskVersion);
    store.setItem(key, JSON.stringify({ ...attempt, syncedAt: null }));
    return true;
  } catch {
    return false;
  }
}

/** Doc nhap luot lam dang do tu localStorage. */
export function loadAttemptDraft(
  userId: string,
  taskId: string,
  taskVersion: number,
  storage?: StorageLike | null
): TaskAttempt | null {
  const store = resolveStorage(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(draftStorageKey(userId, taskId, taskVersion));
    if (!raw) return null;
    return JSON.parse(raw) as TaskAttempt;
  } catch {
    return null;
  }
}

export function clearAttemptDraft(
  userId: string,
  taskId: string,
  taskVersion: number,
  storage?: StorageLike | null
): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.removeItem(draftStorageKey(userId, taskId, taskVersion));
  } catch {
    // ignore storage errors
  }
}

/** Doc danh sach cac TaskAttempt (completed/abandoned) dang cho dong bo len server. */
export function listPendingTaskAttempts(
  userId: string,
  storage?: StorageLike | null
): TaskAttempt[] {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(pendingQueueStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TaskAttempt[]) : [];
  } catch {
    return [];
  }
}

/**
 * Day 1 TaskAttempt vao hang doi cho dong bo (idempotent theo `attemptId`)
 * va xoa nhap dang do cua task do neu da ket thuc (`completed` / `abandoned`).
 */
export function enqueuePendingTaskAttempt(
  attempt: TaskAttempt,
  storage?: StorageLike | null
): boolean {
  const store = resolveStorage(storage);
  if (!store) return false;
  try {
    const queue = listPendingTaskAttempts(attempt.userId, store);
    const normalized: TaskAttempt = { ...attempt, syncedAt: null };
    const idx = queue.findIndex((item) => item.attemptId === attempt.attemptId);
    if (idx >= 0) queue[idx] = normalized;
    else queue.push(normalized);
    store.setItem(pendingQueueStorageKey(attempt.userId), JSON.stringify(queue));
    if (attempt.status !== "in_progress") {
      clearAttemptDraft(attempt.userId, attempt.taskId, attempt.taskVersion, store);
    }
    return true;
  } catch {
    return false;
  }
}

export interface FlushPendingResult {
  synced: TaskAttempt[];
  failed: TaskAttempt[];
}

/**
 * Dong bo tuan tu cac TaskAttempt dang cho len server khi co mang tro lai.
 * Loi 1 item KHONG lam dung ca hang doi; item thanh cong duoc gan `syncedAt`
 * va xoa khoi hang doi localStorage.
 */
export async function flushPendingTaskAttempts(
  userId: string,
  syncFn: (attempt: TaskAttempt) => Promise<{ ok: boolean; syncedAt?: string }>,
  storage?: StorageLike | null
): Promise<FlushPendingResult> {
  const store = resolveStorage(storage);
  if (!store) return { synced: [], failed: [] };

  const queue = listPendingTaskAttempts(userId, store);
  const synced: TaskAttempt[] = [];
  const remaining: TaskAttempt[] = [];

  for (const item of queue) {
    try {
      const res = await syncFn(item);
      if (res.ok) {
        synced.push({ ...item, syncedAt: res.syncedAt ?? new Date().toISOString() });
      } else {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }

  try {
    if (remaining.length === 0) {
      store.removeItem(pendingQueueStorageKey(userId));
    } else {
      store.setItem(pendingQueueStorageKey(userId), JSON.stringify(remaining));
    }
  } catch {
    // ignore storage errors
  }

  return { synced, failed: remaining };
}
