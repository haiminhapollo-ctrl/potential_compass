import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { suggestCalibrationFromRubric } from "@/lib/work-samples/engine";
import { loadActiveExplorationTaskById } from "@/lib/work-samples/loader";
import type { CalibrationOutcome } from "@/lib/work-samples/types";

export const dynamic = "force-dynamic";

const rubricBodySchema = z.object({
  attemptId: z.string().uuid(),
  taskId: z.string().min(1),
  stepId: z.string().min(1),
  checks: z.record(z.string(), z.boolean()),
});

/**
 * POST /api/work-samples/rubric
 * Luu ket qua tu kiem rubric cho buoc mo (vd step_4_alert_msg) SAU KHI
 * giao vien da mo cong doi chieu cua lop. KHONG sua `stepResponses`.
 */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "student") {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const parsed = rubricBodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const repo = getRepository();
  const student = await repo.getStudent(session.id);
  if (!student) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const task = await loadActiveExplorationTaskById(parsed.data.taskId);
  if (!task) {
    return NextResponse.json({ ok: false, error: "task_not_found" }, { status: 404 });
  }

  const gate = await repo.getDebriefGate(student.classId, task.id).catch(() => null);
  if (!gate?.isUnlocked) {
    return NextResponse.json({ ok: false, error: "debrief_locked" }, { status: 403 });
  }

  const step = task.steps.find((s) => s.id === parsed.data.stepId);
  if (!step || !step.modelAnswer.rubricChecks || step.modelAnswer.rubricChecks.length === 0) {
    return NextResponse.json({ ok: false, error: "invalid_step" }, { status: 400 });
  }

  const attempt = await repo.getTaskAttemptById(parsed.data.attemptId);
  if (!attempt || attempt.userId !== student.id || attempt.taskId !== task.id) {
    return NextResponse.json({ ok: false, error: "attempt_not_found" }, { status: 404 });
  }

  const sanitizedChecks: Record<string, boolean> = {};
  for (const rc of step.modelAnswer.rubricChecks) {
    if (typeof parsed.data.checks[rc.id] === "boolean") {
      sanitizedChecks[rc.id] = parsed.data.checks[rc.id]!;
    }
  }

  const suggestion = suggestCalibrationFromRubric(step.modelAnswer.rubricChecks, sanitizedChecks);
  const nextRubricResults = {
    ...attempt.rubricCheckResults,
    [step.id]: sanitizedChecks,
  };
  const nextCalibration: Record<string, CalibrationOutcome> = {
    ...attempt.calibrationResults,
  };
  if (suggestion.complete && suggestion.suggested) {
    nextCalibration[step.id] = suggestion.suggested;
  } else {
    delete nextCalibration[step.id];
  }

  await repo.updateTaskAttemptRubric({
    attemptId: attempt.attemptId,
    userId: student.id,
    rubricCheckResults: nextRubricResults,
    calibrationResults: nextCalibration,
  });

  return NextResponse.json(
    {
      ok: true,
      suggested: suggestion.suggested,
      complete: suggestion.complete,
      checks: sanitizedChecks,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
