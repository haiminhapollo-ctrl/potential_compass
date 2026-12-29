import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import {
  setDebriefGateRequestSchema,
  type SetDebriefGateResponse,
} from "@/lib/work-samples/contracts";
import { loadActiveExplorationTaskById } from "@/lib/work-samples/loader";

export const dynamic = "force-dynamic";

/**
 * POST /api/teacher/work-samples/debrief-gate
 * Giao vien bat/tat (re-lock) cong mo doi chieu theo (class_id, task_id).
 * Bat buoc da dang nhap vai tro teacher/admin va lop thuoc truong cua giao vien.
 */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "teacher" && session.role !== "admin") || !session.schoolId) {
    return NextResponse.json<SetDebriefGateResponse>(
      { ok: false, error: "unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json<SetDebriefGateResponse>(
      { ok: false, error: "invalid_input" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const parsed = setDebriefGateRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json<SetDebriefGateResponse>(
      { ok: false, error: "invalid_input" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const repo = getRepository();
  const cred = await repo.getTeacherCredentials(session.id);
  if (!cred || cred.sessionVersion !== session.sv) {
    return NextResponse.json<SetDebriefGateResponse>(
      { ok: false, error: "unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const classes = await repo.listClasses(session.schoolId);
  if (!classes.some((c) => c.id === parsed.data.classId)) {
    return NextResponse.json<SetDebriefGateResponse>(
      { ok: false, error: "forbidden_class" },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const task = await loadActiveExplorationTaskById(parsed.data.taskId);
  if (!task) {
    return NextResponse.json<SetDebriefGateResponse>(
      { ok: false, error: "task_not_found" },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const gate = await repo.setDebriefGate({
      classId: parsed.data.classId,
      taskId: task.id,
      isUnlocked: parsed.data.isUnlocked,
      unlockedBy: session.id,
    });
    revalidatePath("/giao-vien/lop-hoc");
    revalidatePath("/hoc-sinh/trai-nghiem");
    revalidatePath(`/hoc-sinh/trai-nghiem/${encodeURIComponent(task.id)}`);
    return NextResponse.json<SetDebriefGateResponse>(
      { ok: true, gate },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[api/teacher/work-samples/debrief-gate] failed:", err);
    return NextResponse.json<SetDebriefGateResponse>(
      { ok: false, error: "server_error" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
