import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { normalizeStudentCodeServer } from "@/lib/work-samples/debrief-service";
import { taskInteractionEventSchema } from "@/lib/work-samples/types";

export const dynamic = "force-dynamic";

const batchEventsSchema = z.object({
  studentCode: z.string().min(1),
  events: z.array(taskInteractionEventSchema).min(1).max(30),
});

/**
 * POST /api/work-samples/events
 * Ghi nhan su kien hanh vi bo sung (vi du: mo the kham pha tu nguyen `voluntary_pull_opened`
 * sau khi da nop bai) vao bang append-only `task_interaction_events` (idempotent theo event_id).
 */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "student") {
    return NextResponse.json(
      { ok: false, error: "unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "invalid_input" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const parsed = batchEventsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "invalid_input" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const repo = getRepository();
  const student = await repo.getStudent(session.id);
  if (!student) {
    return NextResponse.json(
      { ok: false, error: "unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (
    normalizeStudentCodeServer(parsed.data.studentCode) !==
    normalizeStudentCodeServer(student.studentCode)
  ) {
    return NextResponse.json(
      { ok: false, error: "student_code_mismatch" },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    // Chi chap nhan event thuoc attempt ma hoc sinh dang so huu
    const verifiedAttemptIds = new Set<string>();
    const uniqueIds = Array.from(new Set(parsed.data.events.map((e) => e.attemptId)));
    for (const aid of uniqueIds) {
      const existing = await repo.getTaskAttemptById(aid);
      if (existing && existing.userId === student.id) {
        verifiedAttemptIds.add(aid);
      }
    }

    const toSave = parsed.data.events
      .filter((e) => verifiedAttemptIds.has(e.attemptId))
      .map((e) => ({
        ...e,
        userId: student.id,
        syncedAt: new Date().toISOString(),
      }));

    if (toSave.length > 0) {
      await repo.saveTaskInteractionEvents(toSave);
    }

    return NextResponse.json(
      { ok: true, savedCount: toSave.length },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.warn("[api/work-samples/events] save failed:", err);
    return NextResponse.json(
      { ok: false, error: "server_error" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
