"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { taskAttemptSchema, type TaskAttempt } from "@/lib/work-samples/types";

export type SubmitTaskAttemptError = "unauthorized" | "invalid_input" | "server_error";

export interface SubmitTaskAttemptResult {
  ok: boolean;
  syncedAt?: string;
  error?: SubmitTaskAttemptError;
  /** Neu true, client giu ban ghi trong hang doi localStorage de dong bo lai sau. */
  retryable?: boolean;
}

/**
 * Luu 1 TaskAttempt (`completed` hoac `abandoned`) len repository.
 * - Luon lay `userId` tu phien dang nhap server (`session.id`), KHONG tin `userId` client gui.
 * - Hoan toan tach biet voi bang `activity_logs` va KHONG goi `recomputeProfile`
 *   o giai doan Pilot de tranh gay nhieu tin hieu scoring hien tai.
 */
export async function submitTaskAttemptAction(
  rawAttempt: TaskAttempt
): Promise<SubmitTaskAttemptResult> {
  const session = await getSession();
  if (!session || session.role !== "student") {
    return { ok: false, error: "unauthorized", retryable: true };
  }

  const parsed = taskAttemptSchema.safeParse({
    ...rawAttempt,
    userId: session.id,
  });

  if (!parsed.success) {
    return { ok: false, error: "invalid_input", retryable: false };
  }

  const now = new Date().toISOString();
  try {
    const saved = await getRepository().saveTaskAttempt({
      ...parsed.data,
      userId: session.id,
      syncedAt: now,
    });
    revalidatePath("/hoc-sinh/trai-nghiem");
    revalidatePath(`/hoc-sinh/trai-nghiem/${encodeURIComponent(parsed.data.taskId)}`);
    return { ok: true, syncedAt: saved.syncedAt ?? now };
  } catch (err) {
    console.error("[work-samples] submitTaskAttemptAction failed:", err);
    return { ok: false, error: "server_error", retryable: true };
  }
}
