import { NextResponse, after } from "next/server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { AttemptOwnerConflictError } from "@/lib/data/repository";
import { getDomain } from "@/lib/domains";
import { recomputeAndSaveProfile } from "@/lib/profile-service";
import { normalizeStudentCodeServer } from "@/lib/work-samples/debrief-service";
import { pairwiseComparisonPayloadSchema } from "@/lib/work-samples/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "student") {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const parsed = pairwiseComparisonPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const domA = getDomain(parsed.data.domainA);
  const domB = getDomain(parsed.data.domainB);
  if (!domA || !domB || domA.code === domB.code) {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  const repo = getRepository();
  const student = await repo.getStudent(session.id);
  if (!student) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  if (normalizeStudentCodeServer(parsed.data.studentCode) !== normalizeStudentCodeServer(student.studentCode)) {
    return NextResponse.json({ ok: false, error: "student_code_mismatch" }, { status: 403 });
  }

  try {
    await repo.savePairwiseComparison({
      comparisonId: parsed.data.comparisonId,
      userId: student.id,
      domainA: domA.code,
      domainB: domB.code,
      taskAId: parsed.data.taskAId,
      taskBId: parsed.data.taskBId,
      choice: parsed.data.choice,
      decisionMs: parsed.data.decisionMs,
      createdAt: new Date().toISOString(),
    });

    after(async () => {
      try {
        await recomputeAndSaveProfile(student.id, "event", undefined, undefined, {
          deferInsight: true,
        });
      } catch (err) {
        console.warn("[api/work-samples/pairwise] recomputeAndSaveProfile failed:", err);
      }
    });

    revalidatePath("/hoc-sinh/trai-nghiem");
    revalidatePath("/hoc-sinh/ho-so");

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    if (err instanceof AttemptOwnerConflictError) {
      return NextResponse.json({ ok: false, error: "conflict" }, { status: 409 });
    }
    console.error("[api/work-samples/pairwise] failed:", err);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
