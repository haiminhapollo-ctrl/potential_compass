import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { TERM_INFO } from "@/lib/curriculum";
import { DOMAINS } from "@/lib/domains";
import { getStudentSurvey } from "@/lib/profile-service";
import { optionsInDisplayOrder, pendingRetestWave, questionsInDisplayOrder } from "@/lib/survey";
import { AnswerTimer } from "@/components/student/AnswerTimer";
import { FormDraft } from "@/components/student/FormDraft";
import { CodeConfirmStrip } from "@/components/student/CodeConfirmStrip";
import { Button } from "@/components/ui/Button";
import { submitSurveyAction } from "./actions";

export default async function SurveyPage({
  searchParams,
}: {
  searchParams: Promise<{ "lam-lai"?: string; dot?: string; loi?: string }>;
}) {
  const params = await searchParams;

  const session = await getSession();
  if (!session) redirect("/hoc-sinh/dang-nhap");

  const repo = getRepository();
  const [{ term, questions }, attempts, profile, student] = await Promise.all([
    getStudentSurvey(session.id, repo),
    repo.listSurveyAttempts([session.id]),
    repo.getProfile(session.id),
    repo.getStudent(session.id),
  ]);

  // 3 che do: (1) KHAO SAT LAI theo dot giao vien mo (?dot=T2) - FORM TRONG, khong thay dap an cu
  // (dap an chon san lam test-retest do "em co luoi doi khong"). (2) LAM LAI tu nguyen (?lam-lai=1) -
  // dap an cu chon san de sua cau chua dung. Can y dinh ro rang de khong vo tinh vao lai bai khi bam
  // Back. (3) Lan dau / tra loi bo sung cau moi.
  const retestWave = params.dot ? pendingRetestWave(student ? await repo.getClass(student.classId) : null, attempts) : null;
  if (params.dot && params.dot !== retestWave) redirect("/hoc-sinh/ho-so"); // dot da dong hoac em da lam
  const isRetest = retestWave !== null;
  const isRetake = !isRetest && params["lam-lai"] === "1";
  if (profile?.surveyCompleted && !isRetake && !isRetest) {
    redirect("/hoc-sinh/ho-so");
  }
  // Bai FORM TRONG (lan dau, khao sat lai) la lan do: hoi them em tu thay minh giong nhom nao TRUOC khi xem ket qua.
  const isMeasurement = attempts.length === 0 || isRetest;
  if (isMeasurement) {
    // Ghi lan MO bai (de xuat A4): mo ma khong co lan nop cung dot = em bo do. Ghi loi khong duoc chan em lam bai.
    await repo.recordSurveyOpen(session.id, retestWave ?? "T1").catch((err) => console.error("[khao-sat] Khong ghi duoc lan mo:", err));
  }

  const existingResponses = isRetest ? [] : (attempts.at(-1)?.responses ?? []);
  const answered = new Map(existingResponses.map((r) => [r.questionId, r.optionId]));
  const unanswered = questions.filter((q) => !answered.has(q.id)).length;

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-[#1D1D1F]">
          {isRetest ? `Khảo sát lần ${retestWave!.slice(1)}` : isRetake ? "Làm lại bài khảo sát" : "Khảo sát khám phá bản thân"}
        </h1>
        {!isRetake && !isRetest && existingResponses.length > 0 && unanswered > 0 && (
          <p className="mt-2 rounded-2xl border border-[#D2D2D7]/60 bg-[#FFFFFF] px-4 py-3 text-sm font-medium text-[#1D1D1F]">
            {TERM_INFO[term].label} có {unanswered} câu hỏi mới. Các câu em đã làm vẫn giữ nguyên, em chỉ cần trả
            lời thêm các câu chưa chọn nhé.
          </p>
        )}
        {params.loi && (
          <p role="alert" className="notice-error mt-2">
            {params.loi === "trong"
              ? "Em chưa chọn câu trả lời nào. Em chọn rồi bấm hoàn thành nhé."
              : "Bài khảo sát vừa được thầy cô cập nhật. Em tải lại trang rồi làm lại nhé."}
          </p>
        )}
        <p className="text-base leading-relaxed text-[#6E6E73]">
          {isRetest
            ? `Thầy cô mời cả lớp làm lại bài khảo sát để kiểm tra các câu hỏi có ổn định không. Em chọn theo suy nghĩ hiện tại, không cần nhớ lần trước đã chọn gì. (${questions.length} câu)`
            : isRetake
              ? `Đáp án cũ của em đang được chọn sẵn. Em đổi những câu muốn đổi rồi bấm hoàn thành, hồ sơ sẽ tính lại theo đáp án mới. (${questions.length} câu)`
              : `Không có câu đúng hay sai, em chọn ý gần với mình nhất. (${questions.length} câu, khoảng 7–10 phút)`}
        </p>
      </div>

      <form action={submitSurveyAction} className="space-y-5">
        {/* Thoi diem mo trang (server ghi) -> thoi gian lam bai, de giao vien biet bai nao lam voi (de xuat A4). */}
        <input type="hidden" name="startedAt" value={new Date().toISOString()} />
        {isRetest && <input type="hidden" name="dot" value={retestWave!} />}
        {/* Thoi gian tung cau chi co nghia khi FORM TRONG (dap an cu chon san thi em khong can chon lai). */}
        {existingResponses.length === 0 && <AnswerTimer />}
        {/* Luu nhap tung cau tren may (het phien / mat song giua bai khong mat cau da chon). Khoa theo dot de bai
            khao sat lai (form trong) khong bi dien san dap an lan truoc. */}
        <FormDraft storageKey={`khao-sat:${session.id}:${retestWave ?? (isRetake ? "lam-lai" : "lan-dau")}`} />
        {/* Thu tu CAU va thu tu dap an deu xao theo tung hoc sinh (co dinh moi lan mo) - xem src/lib/survey.ts. */}
        {questionsInDisplayOrder(questions, session.id).map((q, idx) => (
          <fieldset key={q.id} className="panel rounded-3xl p-6 md:p-8">
            <legend className="sr-only">
              Câu {idx + 1}. {q.scenario}
            </legend>

            <p aria-hidden className="mb-5 flex items-start gap-3">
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

            <div className="space-y-2.5">
              {/* Thu tu dap an XAO theo tung hoc sinh (co dinh moi lan mo) - xem src/lib/survey.ts. */}
              {optionsInDisplayOrder(q, session.id).map((opt) => (
                <label
                  key={opt.id}
                  className="group flex min-h-[48px] cursor-pointer items-start gap-3 rounded-2xl border border-[#D2D2D7]/80 bg-[#FFFFFF] p-4
                             text-sm font-normal text-[#1D1D1F] transition-all duration-200 hover:border-[#1D1D1F]/40 hover:bg-[#F5F5F7]/60
                             has-[:checked]:border-[#0071E3] has-[:checked]:bg-[#0071E3]/[0.05] has-[:checked]:font-medium
                             has-[:checked]:text-[#1D1D1F]"
                >
                  <input
                    type="radio"
                    name={`q_${q.id}`}
                    value={opt.id}
                    required
                    defaultChecked={answered.get(q.id) === opt.id}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-[#D2D2D7] bg-[#FFFFFF] transition-colors duration-200
                               group-has-[:checked]:border-[#0071E3] group-has-[:checked]:bg-[#0071E3]"
                  >
                    <span className="h-2 w-2 rounded-full bg-white opacity-0 transition-opacity duration-200 group-has-[:checked]:opacity-100" />
                  </span>
                  <span className="leading-relaxed">{opt.text}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        {isMeasurement && (
          <fieldset className="panel rounded-3xl p-6 md:p-8">
            <legend className="sr-only">Câu cuối: theo em, em giống những nhóm nào nhất?</legend>
            <p aria-hidden="true" className="text-sm font-semibold leading-[1.6] text-ink-900">
              Câu cuối: theo em, em giống những nhóm nào nhất?
            </p>
            <p className="mt-1 text-sm text-ink-500">
              Không bắt buộc. Chọn tối đa 3 nhóm, nhóm giống em nhất chọn trước. Câu này giúp thầy cô kiểm tra hệ
              thống có hiểu đúng em không.
            </p>
            <div className="mt-3 space-y-2.5">
              {[1, 2, 3].map((n) => (
                <label key={n} className="block text-sm font-semibold text-ink-700">
                  Lựa chọn {n}
                  <select name="selfPick" defaultValue="" className="field-input mt-1.5">
                    <option value="">— Không chọn —</option>
                    {DOMAINS.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div className="space-y-3 pt-2">
          {student && <CodeConfirmStrip studentCode={student.studentCode} />}
          <Button type="submit" className="w-full">
            {isRetake || isRetest ? "Lưu bài khảo sát mới" : "Hoàn thành khảo sát"}
          </Button>
          <p className="text-center text-sm text-ink-500">
            Em cần chọn đủ {questions.length} câu trước khi hoàn thành.
          </p>
        </div>
      </form>
    </div>
  );
}
