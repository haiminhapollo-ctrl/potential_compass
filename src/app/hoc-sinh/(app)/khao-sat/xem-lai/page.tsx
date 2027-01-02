import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { BackChevron } from "@/components/ui/Motifs";
import { optionsInDisplayOrder, questionsInDisplayOrder } from "@/lib/survey";
import { getStudentSurvey } from "@/lib/profile-service";

// ============================================================================
// XEM LAI BAI KHAO SAT - CHI DOC: dap an cua lan lam GAN NHAT, cung thu tu dap
// an em da thay khi lam (xao theo tung hoc sinh, src/lib/survey.ts). Muon sua
// thi "Lam lai" (tao lan lam moi, lan cu van duoc giu de phan tich).
// ============================================================================
export default async function SurveyReviewPage() {
  const session = await getSession();
  if (!session) redirect("/hoc-sinh/dang-nhap");

  const repo = getRepository();
  const [{ questions }, responses, profile] = await Promise.all([
    getStudentSurvey(session.id, repo),
    repo.listResponsesByStudent(session.id),
    repo.getProfile(session.id),
  ]);

  // Chua lam xong khao sat thi khong co gi de xem lai -> dua ve trang lam bai.
  if (!profile?.surveyCompleted) {
    redirect("/hoc-sinh/khao-sat");
  }

  const chosen = new Map(responses.map((r) => [r.questionId, r.optionId]));

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-[#1D1D1F]">
          Bài khảo sát của em
        </h1>
        <p className="text-base leading-relaxed text-[#6E6E73]">
          Đây là những gì em đã chọn ở bài khảo sát. Nếu thấy có câu chưa đúng với mình, em có thể làm lại ở
          cuối trang. Hồ sơ sở thích cũng sẽ tiếp tục thay đổi qua các hoạt động hằng ngày.
        </p>
      </div>

      {questionsInDisplayOrder(questions, session.id).map((q, idx) => {
        const picked = chosen.get(q.id);
        return (
          <Card key={q.id} className="rounded-3xl">
            <p className="mb-5 flex items-start gap-3">
              <span
                className="nums grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#1D1D1F]
                           text-xs font-semibold text-white"
              >
                {idx + 1}
              </span>
              <span className="pt-0.5 text-base font-semibold leading-snug tracking-tight text-[#1D1D1F]">
                {q.scenario}
              </span>
            </p>

            <ul className="space-y-2.5">
              {optionsInDisplayOrder(q, session.id).map((opt) => {
                const isPicked = opt.id === picked;
                return (
                  <li
                    key={opt.id}
                    className={`flex items-start gap-3 rounded-xl border p-4 text-sm leading-relaxed ${
                      isPicked
                        ? "border-[#1E3A5F] bg-[#1E3A5F]/[0.05] font-medium text-[#1D1D1F]"
                        : "border-[#D2D2D7]/60 bg-[#F5F5F7] font-normal text-[#6E6E73]"
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
                        isPicked ? "border-[#1E3A5F] bg-[#1E3A5F]" : "border-[#D2D2D7] bg-[#FFFFFF]"
                      }`}
                    >
                      {isPicked && <span className="h-2 w-2 rounded-full bg-white" />}
                    </span>
                    <span className="pretty">{opt.text}</span>
                    {isPicked && <span className="sr-only">(đáp án em đã chọn)</span>}
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}

      <div className="space-y-3">
        <LinkButton href="/hoc-sinh/khao-sat?lam-lai=1" variant="primary" className="w-full">
          ↻ Làm lại bài khảo sát
        </LinkButton>

        <LinkButton href="/hoc-sinh/ho-so" variant="neutral" className="w-full">
          <BackChevron className="h-3.5 w-3.5 shrink-0" />
          Về hồ sơ của em
        </LinkButton>
      </div>
    </div>
  );
}
