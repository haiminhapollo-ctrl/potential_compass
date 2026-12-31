import { NextResponse, after } from "next/server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import { AttemptOwnerConflictError } from "@/lib/data/repository";
import { getRepository } from "@/lib/data";
import { recomputeAndSaveProfile } from "@/lib/profile-service";
import {
  workSampleAttemptPayloadSchema,
  type WorkSampleSubmitResponse,
} from "@/lib/work-samples/contracts";
import {
  buildDebriefComparisonPayload,
  gradeAttemptOnServer,
  normalizeStudentCodeServer,
} from "@/lib/work-samples/debrief-service";
import { loadActiveExplorationTaskById } from "@/lib/work-samples/loader";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "student") {
    return NextResponse.json<WorkSampleSubmitResponse>(
      { ok: false, error: "unauthorized", retryable: true },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<WorkSampleSubmitResponse>(
      { ok: false, error: "invalid_input", retryable: false },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const parsed = workSampleAttemptPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json<WorkSampleSubmitResponse>(
      { ok: false, error: "invalid_input", retryable: false },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const repo = getRepository();
  const student = await repo.getStudent(session.id);
  if (!student) {
    return NextResponse.json<WorkSampleSubmitResponse>(
      { ok: false, error: "unauthorized", retryable: true },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  // Khoa bao mat: KHONG cho phep day hang doi cua ma hoc sinh A vao phien dang nhap cua B
  if (normalizeStudentCodeServer(parsed.data.studentCode) !== normalizeStudentCodeServer(student.studentCode)) {
    return NextResponse.json<WorkSampleSubmitResponse>(
      { ok: false, error: "student_code_mismatch", retryable: false },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const task = await loadActiveExplorationTaskById(parsed.data.taskId);
  if (!task || task.version !== parsed.data.taskVersion) {
    return NextResponse.json<WorkSampleSubmitResponse>(
      { ok: false, error: "task_not_found", retryable: false },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    // Kiem tra idempotency va quyen so huu attemptId TRUOC khi ghi
    const existing = await repo.getTaskAttemptById(parsed.data.attemptId);
    if (existing && existing.userId !== student.id) {
      return NextResponse.json<WorkSampleSubmitResponse>(
        { ok: false, error: "attempt_owner_conflict", retryable: false },
        { status: 409, headers: { "Cache-Control": "no-store" } }
      );
    }

    let saved = existing;
    let alreadySubmitted = false;

    if (existing && existing.status === "completed") {
      // Idempotent replay: KHONG sua bai da nop, KHONG bao loi khoa gia
      alreadySubmitted = true;
    } else {
      const priorAttempts = await repo.listTaskAttemptsByUser(student.id);
      const graded = gradeAttemptOnServer(task, parsed.data, student.id, priorAttempts);
      if (!graded.ok) {
        return NextResponse.json<WorkSampleSubmitResponse>(
          { ok: false, error: "anti_spam_rejected", retryable: false },
          { status: 422, headers: { "Cache-Control": "no-store" } }
        );
      }
      saved = await repo.saveTaskAttempt(graded.attempt);
    }

    // Luu nhat ky su kien chi tiet (gan userId tu phien server)
    if (parsed.data.interactionEvents && parsed.data.interactionEvents.length > 0 && saved) {
      const stamped = parsed.data.interactionEvents
        .filter((e) => e.attemptId === saved!.attemptId)
        .map((e) => ({ ...e, userId: student.id }));
      if (stamped.length > 0) {
        await repo.saveTaskInteractionEvents(stamped).catch((err) => {
          console.warn("[api/work-samples/attempts] saveTaskInteractionEvents failed:", err);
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
          console.warn("[api/work-samples/attempts] recomputeAndSaveProfile failed:", err);
        }
      });
    }

    // Kiem tra trang thai cong doi chieu cua lop (chi voi bai `deep`)
    let gate = null;
    if (task.format === "deep") {
      try {
        gate = await repo.getDebriefGate(student.classId, task.id);
      } catch {
        gate = null; // fail-closed
      }
    }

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

    return NextResponse.json<WorkSampleSubmitResponse>(
      {
        ok: true,
        attemptId: saved?.attemptId ?? parsed.data.attemptId,
        syncedAt: saved?.syncedAt ?? new Date().toISOString(),
        alreadySubmitted,
        debriefGateUnlocked,
        debrief,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof AttemptOwnerConflictError) {
      return NextResponse.json<WorkSampleSubmitResponse>(
        { ok: false, error: "attempt_owner_conflict", retryable: false },
        { status: 409, headers: { "Cache-Control": "no-store" } }
      );
    }
    console.error("[api/work-samples/attempts] failed:", err);
    return NextResponse.json<WorkSampleSubmitResponse>(
      { ok: false, error: "server_error", retryable: true },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
