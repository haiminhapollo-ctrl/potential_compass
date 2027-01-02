import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { getDomain, DOMAINS } from "@/lib/domains";
import { ResourceList } from "@/components/student/ResourceList";
import { DomainScoreChart } from "@/components/student/DomainScoreChart";
import { Card, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { ProfileHistory } from "@/components/ProfileHistory";
import { InsightSourceNote } from "@/components/InsightSourceNote";
import { RetestInvite } from "@/components/student/RetestInvite";
import { todayISOVN } from "@/lib/date";
import { getPendingRetestWave, isRiasecPending } from "@/lib/profile-service";
import { evaluateDomainEvidence } from "@/lib/work-samples/attitude-engine";
import {
  loadActiveExplorationTasks,
  loadUserPairwiseComparisons,
  loadUserTaskAttempts,
} from "@/lib/work-samples/loader";
import { submitProfileFeedbackAction } from "./actions";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ first?: string; "lam-lai"?: string; "dot-lai"?: string; "da-danh-gia"?: string; riasec?: string }>;
}) {
  const params = await searchParams;
  const { first } = params;
  const retaken = params["lam-lai"] === "1";
  const retested = params["dot-lai"] === "1";
  const session = await getSession();
  if (!session) redirect("/hoc-sinh/dang-nhap");

  const repo = getRepository();
  const [
    profile,
    resources,
    snapshots,
    allLabels,
    retestWave,
    riasecPending,
    explorationTasks,
    taskAttempts,
    pairwiseComparisons,
  ] = await Promise.all([
    repo.getProfile(session.id),
    repo.listResources(),
    repo.listSnapshots(session.id),
    repo.listOutcomeLabels([session.id]),
    getPendingRetestWave(session.id),
    isRiasecPending(session.id),
    loadActiveExplorationTasks(),
    loadUserTaskAttempts(session.id),
    loadUserPairwiseComparisons(session.id),
  ]);
  const evidenceLedger = evaluateDomainEvidence({
    tasks: explorationTasks,
    attempts: taskAttempts,
    pairwiseComparisons,
  });
  const labels = allLabels.filter((l) => l.labelPhase === "post_result");

  if (!profile || !profile.surveyCompleted) {
    redirect("/hoc-sinh/khao-sat");
  }

  const labelled = profile.scores.every((s) => s.notable !== undefined);
  const topDomain =
    profile.topDomains[0] && (!labelled || profile.scores.find((s) => s.rank === 1)?.notable)
      ? getDomain(profile.topDomains[0])
      : null;
  const topResources = topDomain ? resources.filter((r) => r.domain === topDomain.code).slice(0, 3) : [];
  const answeredCurrent = labels.some(
    (l) => l.rater === "student" && l.topDomains.join() === profile.topDomains.join()
  );
  const justAnswered =
    params["da-danh-gia"] === "1" && labels.some((l) => todayISOVN(new Date(l.createdAt)) === todayISOVN());

  return (
    <div className="space-y-8">
      {first === "1" && (
        <div className="notice-success">
          Em đã làm xong bài khảo sát. Đây là hồ sơ sở thích ban đầu của em, hồ sơ sẽ còn thay đổi
          khi em làm thêm hoạt động mỗi ngày.
        </div>
      )}

      {(retaken || retested) && (
        <div className="notice-success">
          Đã lưu bài khảo sát mới. Hồ sơ bên dưới đã tính lại theo đáp án em vừa chọn.
        </div>
      )}

      {retestWave && <RetestInvite wave={retestWave} />}

      {params.riasec === "1" && (
        <div className="notice-success">
          Cảm ơn em đã làm thêm bài này. Thầy cô dùng nó để kiểm tra lại bộ câu hỏi.
        </div>
      )}
      {riasecPending && !retestWave && (
        <div className="rounded-3xl border border-[#0071E3]/40 bg-[#FFFFFF] p-6 md:p-8">
          <p className="text-sm leading-relaxed text-[#1D1D1F]">
            Thầy cô mời em làm thêm một bài 30 câu (khoảng 5 phút) về những công việc em thích hoặc
            không thích. Không có đúng sai, bài này giúp thầy cô kiểm tra bộ câu hỏi của ứng dụng.
          </p>
          <LinkButton href="/hoc-sinh/riasec" variant="primary" className="mt-4 w-full sm:w-auto">
            Làm bài 30 câu
          </LinkButton>
        </div>
      )}

      <div className="space-y-1.5">
        <h1 className="text-3xl font-bold tracking-tight text-[#1D1D1F] md:text-4xl">
          Hồ sơ sở thích của em
        </h1>
        <p className="text-sm text-[#6E6E73]">
          Cập nhật lần cuối: {new Date(profile.updatedAt).toLocaleString("vi-VN")}
        </p>
      </div>

      {profile.lastInsight && (
        <Card className="rounded-3xl">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#0071E3]">
            Nhận xét dành cho em
          </p>
          <p className="text-base leading-relaxed text-[#1D1D1F]">{profile.lastInsight}</p>
          <InsightSourceNote provenance={profile.insightProvenance} />
        </Card>
      )}

      <DomainScoreChart scores={profile.scores} activityCount={profile.activitiesCompletedCount} />

      {Object.values(evidenceLedger).some((e) => e.status !== "unexplored") && (
        <Card className="space-y-4 rounded-3xl">
          <div>
            <CardTitle>Tín hiệu từ các lần trải nghiệm thực tế</CardTitle>
            <p className="mt-1.5 text-sm leading-relaxed text-[#6E6E73]">
              Một lần thử chỉ là tín hiệu yếu. Điểm 0–100 phía trên chỉ thay đổi khi có từ 2 nguồn khác nhau (đánh đổi / bắt lỗi / so sánh cặp / bài sâu) đồng thuận cùng chiều.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {DOMAINS.filter((d) => evidenceLedger[d.code].status !== "unexplored").map((d) => {
              const ev = evidenceLedger[d.code];
              return (
                <div
                  key={d.code}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-[#D2D2D7]/60 bg-[#F5F5F7] px-4 py-3"
                >
                  <span className="min-w-0 truncate text-sm font-medium text-[#1D1D1F]">
                    {d.icon} {d.name}
                  </span>
                  <span className="shrink-0 rounded-full border border-[#D2D2D7]/80 bg-[#FFFFFF] px-2.5 py-0.5 text-xs font-medium text-[#1D1D1F]">
                    {ev.label}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Card>
        {answeredCurrent ? (
          <p className="text-sm font-semibold text-ink-700">
            {justAnswered ? "Cảm ơn em. " : ""}Em đã cho biết cảm nhận về kết quả này. Khi hồ sơ
            thay đổi, em sẽ được hỏi lại.
          </p>
        ) : (
          <form action={submitProfileFeedbackAction} className="space-y-3">
            <CardTitle>Kết quả này có giống em không?</CardTitle>
            <label className="block text-sm font-semibold text-ink-700">
              Nhóm em thấy hợp với mình nhất (không bắt buộc)
              <select name="preferredDomain" defaultValue="" className="field-input mt-1.5">
                <option value="">Em chưa chắc</option>
                {DOMAINS.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid gap-2 sm:grid-cols-3">
              <SubmitButton name="agreement" value="3" variant="secondary" pendingText="Đang lưu…">
                Giống em
              </SubmitButton>
              <SubmitButton name="agreement" value="2" variant="secondary" pendingText="Đang lưu…">
                Giống một phần
              </SubmitButton>
              <SubmitButton name="agreement" value="1" variant="secondary" pendingText="Đang lưu…">
                Chưa giống
              </SubmitButton>
            </div>
          </form>
        )}
      </Card>

      <ProfileHistory snapshots={snapshots} title="Hồ sơ của em qua các tuần" />

      {topDomain && (
        <Card>
          <CardTitle>Một số hướng liên quan đến &quot;{topDomain.name}&quot;</CardTitle>
          <div className="mt-3 flex flex-wrap gap-2">
            {topDomain.sampleCareers.map((c) => (
              <Badge key={c}>{c}</Badge>
            ))}
          </div>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="panel-sunken px-3.5 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-500">
                Học nghề ngay sau lớp 9
              </dt>
              <dd className="mt-0.5 text-ink-800">
                {topDomain.vocationalBranch ??
                  "Nhóm này không có nghề học ngay sau lớp 9: em cần học hết THPT trước."}
              </dd>
            </div>
            <div className="panel-sunken px-3.5 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-500">
                Học tiếp THPT rồi lên cao
              </dt>
              <dd className="mt-0.5 text-ink-800">{topDomain.academicBranch}</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm leading-[1.6] text-ink-500">
            Đây chỉ là vài ví dụ để em tham khảo, không phải kết luận em nên làm nghề gì. Chọn hướng
            nào em hãy bàn cùng gia đình và thầy cô.
          </p>
        </Card>
      )}

      {topResources.length > 0 && (
        <Card>
          <CardTitle>Tài nguyên gợi ý</CardTitle>
          <ResourceList resources={topResources} />
        </Card>
      )}

      <LinkButton href="/hoc-sinh/trai-nghiem" className="w-full">
        Khám phá trải nghiệm nghề
      </LinkButton>

      <div className="space-y-3">
        <Link
          href="/hoc-sinh/khao-sat/xem-lai"
          className="focus-ring flex min-h-[52px] items-center justify-between gap-3 rounded-2xl border border-[#D2D2D7]/60 bg-[#FFFFFF] px-5 py-3.5 transition-all duration-200 hover:border-[#0071E3]"
        >
          <span>
            <span className="block text-sm font-medium text-[#1D1D1F]">Xem lại bài khảo sát</span>
            <span className="block text-xs text-[#6E6E73]">Đọc lại các câu và đáp án em đã chọn</span>
          </span>
          <span className="shrink-0 text-sm font-medium text-[#0071E3]" aria-hidden="true">
            →
          </span>
        </Link>

        <Link
          href="/hoc-sinh/khao-sat?lam-lai=1"
          className="focus-ring flex min-h-[52px] items-center justify-between gap-3 rounded-2xl border border-[#D2D2D7]/60 bg-[#FFFFFF] px-5 py-3.5 transition-all duration-200 hover:border-[#0071E3]"
        >
          <span>
            <span className="block text-sm font-medium text-[#1D1D1F]">Làm lại bài khảo sát</span>
            <span className="block text-xs text-[#6E6E73]">
              Đổi những câu chưa đúng với em, hồ sơ sẽ được tính lại
            </span>
          </span>
          <span className="shrink-0 text-sm font-medium text-[#0071E3]" aria-hidden="true">
            →
          </span>
        </Link>
      </div>
    </div>
  );
}
