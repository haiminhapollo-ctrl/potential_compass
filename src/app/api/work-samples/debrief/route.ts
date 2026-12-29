import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { resolveStudentDebriefStatus } from "@/lib/work-samples/debrief-service";
import type { DebriefStatusResponse } from "@/lib/work-samples/contracts";

export const dynamic = "force-dynamic";

/**
 * GET /api/work-samples/debrief?taskId=<id>
 * Bao mat: TUYET DOI KHONG nhan `classId` hay `studentCode` tu query param.
 * Server tu tra `student.classId` tu `session.id` va xac minh da nop bai xong.
 */
export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "student") {
    return NextResponse.json<DebriefStatusResponse>(
      { ok: false, error: "unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const url = new URL(request.url);
  const taskId = url.searchParams.get("taskId")?.trim() ?? "";
  if (!taskId) {
    return NextResponse.json<DebriefStatusResponse>(
      { ok: false, error: "task_not_found" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const result = await resolveStudentDebriefStatus(session.id, taskId);
  const statusCode = result.ok
    ? 200
    : result.error === "unauthorized"
      ? 401
      : result.error === "task_not_found"
        ? 404
        : 500;

  return NextResponse.json<DebriefStatusResponse>(result, {
    status: statusCode,
    headers: { "Cache-Control": "no-store" },
  });
}
