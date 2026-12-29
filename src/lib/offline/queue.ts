"use client";

import { get, set } from "idb-keyval";
import type { SubmitActivityLogInput } from "../actions/activity-log";

type QueuedActivityLogPayload = SubmitActivityLogInput;

const QUEUE_KEY = "pc_offline_activity_logs";
const QUEUE_SCHEMA_VERSION = 2;

export function normalizeStudentCode(code: string): string {
  return code.trim().toUpperCase();
}

export interface QueuedActivityLog extends QueuedActivityLogPayload {
  tempId: string;
  queuedAt: string;
  /** Schema v2: strict owner tag so shared phones/PCs never flush another student's entry. */
  studentCode?: string;
  schemaVersion?: number;
}

async function readRawQueue(): Promise<QueuedActivityLog[]> {
  const data = await get<unknown>(QUEUE_KEY);
  if (!Array.isArray(data)) return [];
  return data.filter((item): item is QueuedActivityLog => !!item && typeof item === "object");
}

/**
 * Returns queued entries belonging STRICTLY to `activeStudentCode`.
 * Legacy entries missing `studentCode` are safely skipped (never attributed to the active student).
 */
export async function getQueuedLogs(activeStudentCode?: string): Promise<QueuedActivityLog[]> {
  const queue = await readRawQueue();
  if (!activeStudentCode) {
    return queue.filter((q) => typeof q.studentCode === "string" && q.studentCode.trim().length > 0);
  }
  const normalized = normalizeStudentCode(activeStudentCode);
  return queue.filter(
    (q) => typeof q.studentCode === "string" && normalizeStudentCode(q.studentCode) === normalized
  );
}

/** Returns count of legacy untagged entries quarantined in IndexedDB (never flushed automatically). */
export async function getLegacyUntaggedCount(): Promise<number> {
  const queue = await readRawQueue();
  return queue.filter((q) => typeof q.studentCode !== "string" || q.studentCode.trim().length === 0).length;
}

export async function enqueueActivityLog(
  log: QueuedActivityLogPayload,
  studentCode: string
): Promise<QueuedActivityLog> {
  const normalized = normalizeStudentCode(studentCode);
  const queue = await readRawQueue();
  const item: QueuedActivityLog = {
    ...log,
    studentCode: normalized,
    schemaVersion: QUEUE_SCHEMA_VERSION,
    tempId: `pending_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    queuedAt: new Date().toISOString(),
  };
  queue.push(item);
  await set(QUEUE_KEY, queue);
  return item;
}

export async function removeQueuedLog(tempId: string): Promise<void> {
  const queue = await readRawQueue();
  await set(
    QUEUE_KEY,
    queue.filter((q) => q.tempId !== tempId)
  );
}

/**
 * Strictly flushes ONLY queued entries whose normalized `studentCode` matches `activeStudentCode`.
 * Legacy entries without `studentCode` and entries belonging to other students are left untouched.
 */
export async function flushQueue(
  activeStudentCode: string,
  syncFn: (log: QueuedActivityLogPayload) => Promise<{ ok: boolean }>
): Promise<{ synced: number; failed: number }> {
  const normalized = normalizeStudentCode(activeStudentCode);
  if (!normalized) return { synced: 0, failed: 0 };

  const queue = await readRawQueue();
  const mine = queue.filter(
    (q) => typeof q.studentCode === "string" && normalizeStudentCode(q.studentCode) === normalized
  );

  let synced = 0;
  let failed = 0;

  for (const item of mine) {
    try {
      const { tempId, queuedAt, studentCode: _owner, schemaVersion: _v, ...log } = item;
      const result = await syncFn(log);
      if (result.ok) {
        await removeQueuedLog(tempId);
        synced++;
      } else {
        failed++;
      }
    } catch {
      failed++;
    }
  }

  return { synced, failed };
}
