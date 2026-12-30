"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import { AttemptOwnerConflictError } from "@/lib/data/repository";
import { getRepository } from "@/lib/data";
import {
  workSampleAttemptPayloadSchema,
  type DebriefComparisonPayload,
  type WorkSampleSubmitError,
} from "@/lib/work-samples/contracts";
import {
  buildDebriefComparisonPayload,
  gradeAttemptOnServer,
  normalizeStudentCodeServer,
} from "@/lib/work-samples/debrief-service";
import { loadActiveExplorationTaskById } from "@/lib/work-samples/loader";
import { after } from "next/server";
import { recomputeAndSaveProfile } from "@/lib/profile-service";
import {
  pairwiseComparisonPayloadSchema,
  type PairwiseComparison,
  type TaskAttempt,
  type TaskInteractionEvent,
} from "@/lib/work-samples/types";
import { getDomain } from "@/lib/domains";

export interface SubmitTaskAttemptResult {
  ok: boolean;
  attemptId?: string;
  syncedAt?: string;
  alreadySubmitted?: boolean;
  debriefGateUnlocked?: boolean;
  debrief?: DebriefComparisonPayload | null;
  error?: WorkSampleSubmitError;
  retryable?: boolean;
}

export async function submitTaskAttemptAction(
  rawAttempt: TaskAttempt & {
    studentCode?: string;
    interactionEvents?: Omit<TaskInteractionEvent, "userId" | "syncedAt">[];
  }
): Promise<SubmitTaskAttemptResult> {
  const session = await getSession();
  if (!session || session.role !== "student") {
    return { ok: false, error: "unauthorized", retryable: true };
  }

  const repo = getRepository();
  const student = await repo.getStudent(session.id);
  if (!student) {
    return { ok: false, error: "unauthorized", retryable: true };
  }

  const incomingCode = rawAttempt.studentCode ?? "";
  if (
    incomingCode &&
    normalizeStudentCodeServer(incomingCode) !== normalizeStudentCodeServer(student.studentCode)
  ) {
    return { ok: false, error: "student_code_mismatch", retryable: false };
  }

  const parsed = workSampleAttemptPayloadSchema.safeParse({
    attemptId: rawAttempt.attemptId,
    studentCode: incomingCode || student.studentCode,
    taskId: rawAttempt.taskId,
    taskVersion: rawAttempt.taskVersion,
    status: rawAttempt.status === "completed" ? "completed" : "abandoned",
    abandonedAtStepId: rawAttempt.abandonedAtStepId,
    abandonReason: rawAttempt.abandonReason,
    stepResponses: rawAttempt.stepResponses,
    usedHintStepIds: rawAttempt.usedHintStepIds,
    timeSpentPerStepSec: rawAttempt.timeSpentPerStepSec,
    totalActiveSec: rawAttempt.totalActiveSec,
    rubricCheckResults: rawAttempt.rubricCheckResults,
    reflection: rawAttempt.reflection,
    selectedMicroNextStep: rawAttempt.selectedMicroNextStep,
    stepDurationsMs: rawAttempt.stepDurationsMs,
    hintClicksPerStep: rawAttempt.hintClicksPerStep,
    hintTimeToClickMs: rawAttempt.hintTimeToClickMs,
    revisionCount: rawAttempt.revisionCount,
    dropoffStep: rawAttempt.dropoffStep,
    offlineEventCount: rawAttempt.offlineEventCount,
    visibilityHiddenCount: rawAttempt.visibilityHiddenCount,
    abandonLocalHour: rawAttempt.abandonLocalHour,
    recPolicy: rawAttempt.recPolicy,
    recPropensity: rawAttempt.recPropensity,
    nextStepChoice: rawAttempt.nextStepChoice ?? null,
    exitReason: rawAttempt.exitReason ?? null,
    frictionPolarChoice: rawAttempt.frictionPolarChoice ?? null,
    openedExtraExample: Boolean(rawAttempt.openedExtraExample),
    consequenceDwellSec: Math.max(0, Math.round(rawAttempt.consequenceDwellSec ?? 0)),
    interactionEvents: rawAttempt.interactionEvents,
  });

  if (!parsed.success) {
    return { ok: false, error: "invalid_input", retryable: false };
  }

  const task = await loadActiveExplorationTaskById(parsed.data.taskId);
  if (!task || task.version !== parsed.data.taskVersion) {
    return { ok: false, error: "task_not_found", retryable: false };
  }

  try {
    const existing = await repo.getTaskAttemptById(parsed.data.attemptId);
    if (existing && existing.userId !== student.id) {
      return { ok: false, error: "attempt_owner_conflict", retryable: false };
    }

    let saved = existing;
    let alreadySubmitted = false;
    if (existing && existing.status === "completed") {
      alreadySubmitted = true;
    } else {
      const priorAttempts = await repo.listTaskAttemptsByUser(student.id);
      const graded = gradeAttemptOnServer(task, parsed.data, student.id, priorAttempts);
      if (!graded.ok) {
        return { ok: false, error: "anti_spam_rejected", retryable: false };
      }
      saved = await repo.saveTaskAttempt(graded.attempt);
    }

    // Luu nhat ky su kien chi tiet (gan userId tu phien server, idempotent theo eventId)
    if (parsed.data.interactionEvents && parsed.data.interactionEvents.length > 0 && saved) {
      const stamped: TaskInteractionEvent[] = parsed.data.interactionEvents
        .filter((e) => e.attemptId === saved!.attemptId)
        .map((e) => ({ ...e, userId: student.id }));
      if (stamped.length > 0) {
        await repo.saveTaskInteractionEvents(stamped).catch((err) => {
          console.warn("[work-samples] saveTaskInteractionEvents failed (non-fatal):", err);
        });
      }
    }

    if (!alreadySubmitted) {
      after(async () => {
        try {
          await recomputeAndSaveProfile(student.id, "event", undefined, undefined, {
            deferInsight: true,
          });
        } catch (err) {
          console.warn("[work-samples] recomputeAndSaveProfile failed:", err);
        }
      });
    }

    const gate =
      task.format === "deep"
        ? await repo.getDebriefGate(student.classId, task.id).catch(() => null)
        : null;
    const debriefGateUnlocked = Boolean(gate?.isUnlocked && gate.unlockedAt);
    const debrief =
      task.format === "deep" &&
      debriefGateUnlocked &&
      saved &&
      saved.status === "completed" &&
      gate?.unlockedAt
        ? buildDebriefComparisonPayload(task, saved, student.studentCode, gate.unlockedAt)
        : null;

    revalidatePath("/hoc-sinh/trai-nghiem");
    revalidatePath(`/hoc-sinh/trai-nghiem/${encodeURIComponent(task.id)}`);
    revalidatePath("/hoc-sinh/ho-so");

    return {
      ok: true,
      attemptId: saved?.attemptId ?? parsed.data.attemptId,
      syncedAt: saved?.syncedAt ?? new Date().toISOString(),
      alreadySubmitted,
      debriefGateUnlocked,
      debrief,
    };
  } catch (err) {
    if (err instanceof AttemptOwnerConflictError) {
      return { ok: false, error: "attempt_owner_conflict", retryable: false };
    }
    console.error("[work-samples] submitTaskAttemptAction failed:", err);
    return { ok: false, error: "server_error", retryable: true };
  }
}

export async function submitPairwiseComparisonAction(raw: {
  comparisonId: string;
  studentCode: string;
  domainA: string;
  domainB: string;
  taskAId: string | null;
  taskBId: string | null;
  choice: "a" | "b" | "unclear";
  decisionMs: number | null;
}): Promise<{ ok: boolean; error?: string }> {
  const session = await getSession();
  if (!session || session.role !== "student") return { ok: false, error: "unauthorized" };

  const parsed = pairwiseComparisonPayloadSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid_input" };

  const domA = getDomain(parsed.data.domainA);
  const domB = getDomain(parsed.data.domainB);
  if (!domA || !domB || domA.code === domB.code) return { ok: false, error: "invalid_input" };

  const repo = getRepository();
  const student = await repo.getStudent(session.id);
  if (!student) return { ok: false, error: "unauthorized" };
  if (normalizeStudentCodeServer(parsed.data.studentCode) !== normalizeStudentCodeServer(student.studentCode)) {
    return { ok: false, error: "student_code_mismatch" };
  }

  try {
    const record: PairwiseComparison = {
      comparisonId: parsed.data.comparisonId,
      userId: student.id,
      domainA: domA.code,
      domainB: domB.code,
      taskAId: parsed.data.taskAId,
      taskBId: parsed.data.taskBId,
      choice: parsed.data.choice,
      decisionMs: parsed.data.decisionMs,
      createdAt: new Date().toISOString(),
    };
    await repo.savePairwiseComparison(record);

    after(async () => {
      try {
        await recomputeAndSaveProfile(student.id, "event", undefined, undefined, {
          deferInsight: true,
        });
      } catch (err) {
        console.warn("[work-samples] pairwise recomputeAndSaveProfile failed:", err);
      }
    });

    revalidatePath("/hoc-sinh/trai-nghiem");
    revalidatePath("/hoc-sinh/ho-so");
    return { ok: true };
  } catch (err) {
    console.error("[work-samples] submitPairwiseComparisonAction failed:", err);
    return { ok: false, error: "server_error" };
  }
}
