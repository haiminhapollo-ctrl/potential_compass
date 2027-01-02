import { notFound } from "next/navigation";
import Link from "next/link";
import { getRepository } from "@/lib/data";
import { getDomain } from "@/lib/domains";
import { DomainScoreChart } from "@/components/student/DomainScoreChart";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Badge } from "@/components/ui/Badge";
import { BackChevron } from "@/components/ui/Motifs";
import { CONFIDENCE_OPTIONS, DIFFICULTY_OPTIONS, FEELING_OPTIONS, isMixedSignal } from "@/lib/recommendation/feedback";
import { DOMAINS } from "@/lib/domains";
import { TERM_INFO, TRACK_LABEL, TRACK_REASON_TEXT } from "@/lib/curriculum";
import { ProfileHistory } from "@/components/ProfileHistory";
import { InsightSourceNote } from "@/components/InsightSourceNote";
import { Button } from "@/components/ui/Button";
import { requireTeacher } from "@/lib/auth/session";
import { MAX_SAME_POSITION_RUN, MIN_SECONDS_PER_QUESTION, surveyAttemptFlags } from "@/lib/survey";
import {
  attemptMeanPersistenceSec,
  computeTwoAxisProfile,
  DIAGNOSTIC_TAG_LABELS,
} from "@/lib/work-samples/bayesian-profile";
import { evaluateDomainEvidence } from "@/lib/work-samples/attitude-engine";
import {
  loadActiveExplorationTasks,
  loadUserPairwiseComparisons,
  loadUserTaskAttempts,
} from "@/lib/work-samples/loader";
import { submitTeacherReviewAction } from "./actions";

const STAR_TOTAL = 5;

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `${m} phút ${s} giây` : `${s} giây`;
}

const RATING_LABEL: Record<number, string> = {
  1: "Không thích",
  2: "Bình thường",
  3: "Khá thích",
  4: "Thích",
  5: "Rất thích!",
};

// ============================================================================
// CHI TIET MOT HOC SINH (danh cho giao vien)
// ----------------------------------------------------------------------------
// Ly do co trang nay: phan hoi hoc sinh viet sau moi hoat dong
// (activity_logs.reflection_text) truoc day KHONG hien thi o bat ky dau trong
// phan he giao vien - hoc sinh viet ma khong ai doc, va o do cung khong tham
// gia cham diem. Trang nay lam cho viec viet co y nghia: giao vien doc duoc
// hoc sinh dang nghi gi sau tung hoat dong.
//
// BAO MAT DU LIEU TRE EM: bat buoc kiem tra hoc sinh co thuoc TRUONG cua giao
// vien dang dang nhap hay khong. Khong duoc chi dua vao "co session giao vien"
// - nhu vay giao vien truong A go id se doc duoc hoc sinh truong B.
// ============================================================================
export default async function TeacherStudentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ "da-danh-gia"?: string }>;
}) {
  const { id } = await params;
  const reviewed = (await searchParams)["da-danh-gia"] === "1";
  const session = await requireTeacher();

  const repo = getRepository();
  const student = await repo.getStudent(id);
  if (!student) notFound();

  // --- Kiem tra quyen: hoc sinh phai thuoc mot lop cua TRUONG nay ---
  const classes = await repo.listClasses(session.schoolId);
  const classGroup = classes.find((c) => c.id === student.classId);
  if (!classGroup) notFound(); // khong thuoc truong nay -> coi nhu khong ton tai

  const [
    profile,
    logs,
    activities,
    attempts,
    questions,
    saved,
    snapshots,
    labels,
    quizAttempts,
    explorationTasks,
    taskAttempts,
    pairwiseComparisons,
  ] = await Promise.all([
    repo.getProfile(student.id),
    repo.listActivityLogsByStudent(student.id),
    repo.listActivities(),
    repo.listSurveyAttempts([student.id]),
    repo.listSurveyQuestions(),
    repo.listSavedActivities(student.id),
    repo.listSnapshots(student.id),
    repo.listOutcomeLabels([student.id]),
    repo.listQuizAttempts([student.id]),
    loadActiveExplorationTasks(),
    loadUserTaskAttempts(student.id),
    loadUserPairwiseComparisons(student.id),
  ]);
  const evidenceLedger = evaluateDomainEvidence({
    tasks: explorationTasks,
    attempts: taskAttempts,
    pairwiseComparisons,
  });
  const responses = attempts.at(-1)?.responses ?? [];
  const twoAxis = computeTwoAxisProfile({
    questions,
    responses,
    tasks: explorationTasks,
    attempts: taskAttempts,
  });
  const testedDomainList = twoAxis.domainList.filter((d) => d.totalAttempts > 0);
  const untestedTopList = [...twoAxis.domainList]
    .filter((d) => d.totalAttempts === 0)
    .sort((a, b) => b.interestScore - a.interestScore)
    .slice(0, 2);
  const matrixRows = [...testedDomainList, ...untestedTopList];
  const myReview = labels.find(
    (l) => l.rater === "teacher" && l.raterId === session.id && l.topDomains.join() === profile?.topDomains.join()
  );
  // Nhan moi nhat truoc tien (listOutcomeLabels sap xep giam dan theo thoi gian).
  const studentLabel = labels.find((l) => l.rater === "student" && l.labelPhase === "post_result" && l.agreement !== null);
  const selfPick = labels.find((l) => l.rater === "student" && l.labelPhase === "pre_result");

  const sortedLogs = [...logs].sort((a, b) => b.date.localeCompare(a.date));
  const extraCount = logs.filter((l) => l.isExtra).length;
  // Tin hieu can giao vien ho tro: chon "Hoi kho, em can nguoi huong dan" hoac tu danh gia "Chua lam duoc".
  const needHelpCount = logs.filter((l) => l.reflectionText === FEELING_OPTIONS[3] || l.confidence === 1).length;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/giao-vien/lop-hoc?classId=${classGroup.id}`}
          className="focus-ring inline-flex items-center gap-1.5 rounded-xl text-sm font-semibold text-brand-600 hover:underline"
        >
          <BackChevron className="h-3.5 w-3.5 shrink-0" />
          Lớp {classGroup.name}
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-ink-900">
          {student.displayName}
        </h1>
        <p className="mt-1 text-sm font-medium text-ink-500">
          Mã đăng nhập <span className="nums font-semibold text-ink-700">{student.studentCode}</span> · Lớp{" "}
          {classGroup.name} ·{" "}
          {student.parentConsentConfirmed ? (
            <span className="font-semibold text-status-success">đã có xác nhận phụ huynh</span>
          ) : (
            <span className="font-semibold text-status-warning">chưa có xác nhận phụ huynh</span>
          )}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-4">
        <StatTile label="Câu khảo sát đã trả lời" value={responses.length} />
        <StatTile label="Hoạt động đã làm" value={logs.length} hint={`${extraCount} lần tự nguyện làm thêm`} />
        <StatTile label="Lần cần hỗ trợ" value={needHelpCount} hint={`${saved.length} hoạt động đang để dành`} />
        <StatTile
          label="Khảo sát"
          value={profile?.surveyCompleted ? "Xong" : "Chưa"}
        />
      </div>

      {profile?.surveyCompleted && profile.scores.length > 0 ? (
        <DomainScoreChart
          scores={profile.scores}
          activityCount={profile.activitiesCompletedCount}
          title="Hồ sơ sở thích của học sinh"
          subtitle={
            profile.updatedAt
              ? `Cập nhật lần cuối: ${new Date(profile.updatedAt).toLocaleString("vi-VN")}`
              : undefined
          }
        />
      ) : (
        <Card className="p-6">
          <CardTitle>Chưa có hồ sơ sở thích</CardTitle>
          <p className="mt-1 text-sm font-medium text-ink-500">
            Học sinh cần hoàn thành bài khảo sát đầu vào trước.
          </p>
        </Card>
      )}

      {profile?.track && (
        <Card>
          <CardTitle>Hướng sau lớp 9 (chỉ thầy cô xem)</CardTitle>
          <p className="mt-1.5 text-sm font-semibold text-ink-800">{TRACK_LABEL[profile.track.recommendedTrack].long}</p>
          <p className="mt-1 text-sm font-medium text-ink-600">{TRACK_REASON_TEXT[profile.track.reason]}</p>
          <div className="mt-3 grid grid-cols-3 gap-3.5">
            <StatTile label="Mức nghiêng thực hành" value={Math.round(profile.track.lean)} hint="50 = cân bằng" />
            <StatTile label="Thiên hướng thực hành" value={Math.round(profile.track.vocationalAffinity)} />
            <StatTile label="Thiên hướng học thuật" value={Math.round(profile.track.academicAffinity)} />
          </div>
          <p className="mt-3 text-xs font-medium text-ink-400">
            Thang 0–100 so với người chọn ngẫu nhiên (50 = ngang chọn bừa). Mức nghiêng dưới 10 là nghiêng học thuật, trên 90 là
            nghiêng thực hành. Chỉ tính từ bài khảo sát, học kỳ {TERM_INFO[classGroup.curriculumTerm].label}.
            Hệ thống không biết điều kiện gia đình, sức khỏe hay kết quả học tập của em: đây là gợi ý để thầy cô trao đổi
            với em và gia đình, không phải kết luận. Học sinh không thấy nhãn này.
          </p>
        </Card>
      )}

      <Card>
        <CardTitle>Bằng chứng thái độ nghề (Hành vi thực tế &amp; So sánh cặp)</CardTitle>
        <p className="mt-1 text-xs font-medium text-ink-500">
          Tổng hợp {taskAttempts.filter((a) => a.status !== "in_progress").length} lượt trải nghiệm và{" "}
          {pairwiseComparisons.length} lượt so sánh cặp. Điểm 0–100 chỉ thay đổi khi ≥ 2 nguồn khác nhau đồng thuận cùng chiều.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DOMAINS.map((d) => {
            const ev = evidenceLedger[d.code];
            const sourcesNote =
              ev.positiveSources.length > 0 || ev.negativeSources.length > 0
                ? `+${ev.positiveSources.join(", ") || "0"} / -${ev.negativeSources.join(", ") || "0"}`
                : "chưa có phiếu";
            return (
              <div
                key={d.code}
                className="flex items-start justify-between gap-2 rounded-xl border border-[#D2D2D7]/80 bg-surface-page p-2.5 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink-900">
                    {d.icon} {d.name}
                  </p>
                  <p className="nums text-xs text-ink-500">
                    {ev.attemptCount} bài · {sourcesNote}
                    {ev.pairwiseWins + ev.pairwiseLosses > 0
                      ? ` · cặp ${ev.pairwiseWins}T/${ev.pairwiseLosses}B`
                      : ""}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-[#D2D2D7]/80 bg-white px-2 py-0.5 text-xs font-semibold text-ink-700">
                  {ev.label}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      {profile?.lastInsight && (
        <Card>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-brand-600">
            Nhận xét hệ thống đang hiển thị cho học sinh
          </p>
          <p className="text-sm font-medium leading-relaxed text-ink-700">{profile.lastInsight}</p>
          <InsightSourceNote provenance={profile.insightProvenance} />
        </Card>
      )}

      {profile?.surveyCompleted && (
        <Card>
          <CardTitle>Thầy cô đánh giá kết quả</CardTitle>
          <p className="mt-1 text-xs font-medium text-ink-400">
            Dùng để kiểm chứng hệ thống gợi ý có đúng không (so với nhận định của thầy cô và của chính học sinh).
            {studentLabel &&
              ` Học sinh tự đánh giá (sau khi xem kết quả): ${["", "chưa giống", "giống một phần", "giống em"][studentLabel.agreement!]}.`}
            {selfPick &&
              ` Trước khi xem kết quả, em tự chọn: ${selfPick.preferredDomains.map((c) => getDomain(c)?.name).join(", ")}.`}
          </p>
          {myReview || reviewed ? (
            <p className="mt-3 text-sm font-semibold text-ink-600">
              Thầy cô đã đánh giá 3 nhóm đứng đầu hiện tại
              {myReview ? `: ${["", "không phù hợp", "phù hợp một phần", "phù hợp"][myReview.agreement ?? 0]}` : ""}.
            </p>
          ) : (
            <form action={submitTeacherReviewAction} className="mt-3 space-y-3">
              <input type="hidden" name="studentId" value={student.id} />
              <label className="block text-sm font-medium text-ink-600">
                3 nhóm đứng đầu có phù hợp với em này không? Nhóm thầy cô thấy phù hợp nhất (không bắt buộc):
                <select name="preferredDomain" defaultValue="" className="field-input mt-1.5">
                  <option value="">Chưa rõ</option>
                  {DOMAINS.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.icon} {d.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid gap-2 sm:grid-cols-3">
                <Button type="submit" name="agreement" value="3" variant="secondary">
                  Phù hợp
                </Button>
                <Button type="submit" name="agreement" value="2" variant="secondary">
                  Phù hợp một phần
                </Button>
                <Button type="submit" name="agreement" value="1" variant="secondary">
                  Không phù hợp
                </Button>
              </div>
            </form>
          )}
        </Card>
      )}

      {quizAttempts.length > 0 && (
        <Card>
          <CardTitle>Câu hỏi ôn nhanh sau hoạt động ({quizAttempts.length} lần)</CardTitle>
          <p className="mt-1 text-xs font-medium text-ink-400">
            Em thấy điểm của mình, nhưng điểm không tính vào hồ sơ sở thích. Làm quá nhanh thì điểm khó nói lên em đã hiểu
            hay chưa.
          </p>
          <ul className="mt-3 space-y-1.5">
            {[...quizAttempts].sort((a, b) => b.date.localeCompare(a.date)).map((q) => {
              const seconds = q.startedAt && q.finishedAt ? (Date.parse(q.finishedAt) - Date.parse(q.startedAt)) / 1000 : null;
              return (
                <li key={q.id} className="panel-sunken px-4 py-2 text-sm">
                  <span className="font-semibold text-ink-800">{activities.find((a) => a.id === q.activityId)?.title ?? q.activityId}</span>
                  <span className="nums text-xs font-medium text-ink-500">
                    {" "}
                    · {q.date} · đúng {q.nCorrect}/{q.nQuestions}
                    {seconds !== null && ` · ${formatDuration(seconds)}`}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {attempts.length > 0 && (
        <Card>
          <CardTitle>Các lần làm khảo sát ({attempts.length})</CardTitle>
          <p className="mt-1 text-xs font-medium text-ink-400">
            T1 = lần đầu, T2… = đợt khảo sát lại thầy cô mở cho lớp (cả hai đều là bài trống). Cờ ⚠ chỉ để thầy cô hỏi
            lại em có hiểu câu hỏi không. Bài vẫn được tính và cờ này không phải đánh giá học sinh.
          </p>
          <ul className="mt-3 space-y-2">
            {[...attempts].reverse().map((a) => {
              const f = surveyAttemptFlags(a, questions);
              return (
                <li key={a.id} className="panel-sunken px-4 py-2.5 text-sm">
                  <span className="font-semibold text-ink-800">{a.measurementWave ?? "Làm lại (đáp án cũ chọn sẵn)"}</span>
                  <span className="nums text-xs font-medium text-ink-500">
                    {" "}
                    · {new Date(a.completedAt).toLocaleString("vi-VN")}
                    {f.seconds !== null && ` · làm trong ${formatDuration(f.seconds)}`}
                  </span>
                  {(f.tooFast || f.samePosition) && (
                    <p className="mt-1 text-xs font-semibold text-status-warning">
                      {f.tooFast &&
                        `⚠ Làm rất nhanh (dưới ${MIN_SECONDS_PER_QUESTION} giây/câu${
                          f.fastAnswers ? `: ${f.fastAnswers}/${a.responses.length} câu chọn chưa tới ${MIN_SECONDS_PER_QUESTION} giây sau câu trước` : ""
                        }). `}
                      {f.samePosition &&
                        `⚠ ${f.longestSamePositionRun} câu liền chọn cùng một vị trí đáp án (ngưỡng ${MAX_SAME_POSITION_RUN}).`}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <ProfileHistory snapshots={snapshots} />

      <Card className="space-y-4">
        <div>
          <CardTitle>Mô hình 2 trục: Sở thích × Độ hợp ma sát nghề (Trải nghiệm nghề sâu)</CardTitle>
          <p className="mt-1 text-xs font-medium text-ink-500">
            Trục <strong>Sở thích</strong> (0–100) lấy từ prior Thurstonian của khảo sát cộng tín hiệu tự nguyện quay lại. Trục{" "}
            <strong>Độ hợp ma sát</strong> lấy độc lập từ các lượt Work Sample hợp lệ (lọc bỏ <code>low_confidence</code>, không trừ cứng
            khi bỏ dở có chủ đích hay thiếu kiến thức nền). Hậu nghiệm Bayesian hiển thị kèm khoảng tin cậy 90%.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {matrixRows.map((row) => {
            const domain = getDomain(row.domainCode);
            if (!domain) return null;
            return (
              <div key={row.domainCode} className="rounded-xl border border-[#D2D2D7]/80 bg-surface-page p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge colorHex={domain.colorHex}>{domain.name}</Badge>
                  <span className="text-xs font-semibold text-ink-600">
                    {DIAGNOSTIC_TAG_LABELS[row.diagnosticTag]}
                  </span>
                </div>
                <p className="nums mt-2 text-xs font-medium text-ink-700">
                  Sở thích: <strong>{row.interestScore.toFixed(1)}</strong> · Hậu nghiệm Bayesian:{" "}
                  <strong>{row.posteriorScore.toFixed(1)}</strong> [{row.credibleInterval90[0].toFixed(0)}–{row.credibleInterval90[1].toFixed(0)}]
                </p>
                <p className="mt-1 text-xs font-semibold text-ink-800">
                  Ma trận 2×2: {row.quadrantLabel}
                </p>
                {row.teacherAlert && (
                  <p className="mt-2 rounded-full border border-status-warning bg-status-warning-wash px-2.5 py-1.5 text-xs font-semibold text-status-warning">
                    💡 {row.teacherAlert}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {taskAttempts.length === 0 ? (
          <p className="text-xs font-medium text-ink-400">Học sinh chưa thực hiện bài trải nghiệm nghề sâu nào.</p>
        ) : (
          <ul className="space-y-2">
            {taskAttempts.map((ta) => {
              const taskMeta = explorationTasks.find((t) => t.id === ta.taskId && t.version === ta.taskVersion)
                ?? explorationTasks.find((t) => t.id === ta.taskId);
              const persistSec = attemptMeanPersistenceSec(ta);
              const totalHints = (ta.hintClicksPerStep ?? []).reduce((a, b) => a + b, 0);
              return (
                <li key={ta.attemptId} className="panel-sunken px-4 py-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink-800">
                      {taskMeta?.title ?? ta.taskId} <span className="nums text-xs font-medium text-ink-500">(v{ta.taskVersion})</span>
                    </span>
                    <span className="rounded-full border border-[#D2D2D7]/80 bg-surface-card px-2 py-0.5 font-semibold text-ink-700">
                      {ta.status === "completed" ? "Hoàn thành" : ta.status === "abandoned" ? `Dừng ở bước ${ta.dropoffStep ?? "?"}` : "Đang làm"}
                    </span>
                  </div>
                  <p className="nums mt-1.5 text-ink-600">
                    Thời gian: {formatDuration(ta.totalActiveSec)} · Gợi ý: {totalHints} lần
                    {persistSec !== null ? ` (kiên trì TB ${persistSec}s trước khi bấm)` : ""}
                    {` · Sửa đáp án: ${ta.revisionCount ?? 0} lần`}
                    {ta.returnLatencySec !== null && ta.returnLatencySec !== undefined
                      ? ` · Quay lại sau ${Math.round(ta.returnLatencySec / 3600)}h`
                      : ""}
                    {ta.recPolicy ? ` · Policy: ${ta.recPolicy}${ta.recPropensity ? ` (p=${ta.recPropensity.toFixed(2)})` : ""}` : ""}
                  </p>
                  {ta.reflection && (
                    <p className="mt-1 text-ink-700">
                      Chịu ma sát: <strong>{ta.reflection.frictionTolerance}/5</strong> · Độ khó cảm nhận:{" "}
                      <strong>{ta.reflection.perceivedDifficulty}/5</strong> · Muốn thử thêm:{" "}
                      <strong>{ta.reflection.wouldTryAgain ? "Có" : "Chưa"}</strong>
                    </p>
                  )}
                  {ta.lowConfidence && (
                    <p className="mt-1.5 font-semibold text-status-warning">
                      ⚠ Làm rất nhanh (low_confidence — đã lọc khỏi cập nhật điểm, chỉ để thầy cô hỏi thăm).
                    </p>
                  )}
                  {ta.hintSeparation && (
                    <p className="mt-1.5 font-semibold text-brand-700">
                      💡 Tố chất cao nhưng thiếu kiến thức nền (hint_separation) — nên bổ trợ kiến thức thay vì khuyên đổi ngành.
                    </p>
                  )}
                  {ta.softDisconfirmation && (
                    <p className="mt-1.5 font-semibold text-ink-600">
                      ℹ️ Bỏ dở có chủ đích (soft_disconfirmation · MNAR): tín hiệu mềm không trừ điểm cứng.
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <section>
        <h2 className="mb-1 text-sm font-semibold uppercase tracking-[0.06em] text-ink-500">
          Phản hồi sau từng hoạt động ({logs.length})
        </h2>
        <p className="mb-2.5 text-xs font-medium text-ink-400">
          Lưu trữ chỉ đọc (legacy 3–5 phút), <strong>tách biệt hoàn toàn</strong> khỏi trục Độ hợp ma sát nghề của Work Samples. Chỉ{" "}
          <strong className="font-semibold">số sao</strong> được tính vào hồ sơ khảo sát cũ. Cảm nhận, mức tự tin, độ khó (bấm chọn) và phần tự viết đều{" "}
          <strong className="font-semibold">không bắt buộc</strong>.
        </p>

        {sortedLogs.length === 0 ? (
          <Card className="p-6">
            <p className="text-sm font-medium text-ink-400">Học sinh chưa làm hoạt động nào.</p>
          </Card>
        ) : (
          <ul className="space-y-2.5">
            {sortedLogs.map((log) => {
              const activity = activities.find((a) => a.id === log.activityId);
              const domain = activity ? getDomain(activity.domain) : null;
              return (
                <li key={log.id}>
                  <Card className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink-800">{activity?.title ?? "Hoạt động"}</p>
                        <p className="nums mt-0.5 text-xs font-medium text-ink-400">
                          {new Date(log.date).toLocaleDateString("vi-VN")}
                          {log.isExtra ? " · tự nguyện làm thêm" : ""}
                          {log.source === "offline_sync" ? " · đồng bộ offline" : ""}
                        </p>
                      </div>
                      <span className="flex shrink-0 items-center gap-2">
                        {domain && <Badge colorHex={domain.colorHex}>{domain.name}</Badge>}
                        <span
                          className="whitespace-nowrap text-sm"
                          aria-label={`${log.interestRating} trên ${STAR_TOTAL} sao - ${RATING_LABEL[log.interestRating]}`}
                        >
                          <span className="text-brand-600">{"★".repeat(log.interestRating)}</span>
                          <span className="text-ink-300">{"★".repeat(STAR_TOTAL - log.interestRating)}</span>
                        </span>
                      </span>
                    </div>

                    {isMixedSignal(log) && (
                      <p className="mt-3 rounded-xl bg-status-warning-wash px-3 py-2 text-xs font-semibold text-status-warning">
                        ⚠ Số sao và phần trả lời không khớp nhau, nên hỏi thêm em.
                      </p>
                    )}
                    {(log.confidence || log.difficulty) && (
                      <p className="mt-3 text-xs font-semibold text-ink-500">
                        {log.confidence && (
                          <>Tự đánh giá: {CONFIDENCE_OPTIONS.find((o) => o.value === log.confidence)?.label}</>
                        )}
                        {log.confidence && log.difficulty && " · "}
                        {log.difficulty && <>Độ khó: {DIFFICULTY_OPTIONS.find((o) => o.value === log.difficulty)?.label}</>}
                      </p>
                    )}
                    <p className="mt-3 text-xs font-semibold text-ink-500">Cảm nhận của em</p>
                    {log.reflectionText.trim() || log.note.trim() ? (
                      <div className="mt-1.5 space-y-1.5">
                        {log.reflectionText.trim() && (
                          <p className="panel-sunken px-4 py-3 text-sm font-medium leading-relaxed text-ink-700">
                            {log.reflectionText}
                          </p>
                        )}
                        {log.note.trim() && (
                          <p className="panel-sunken px-4 py-3 text-sm font-medium leading-relaxed text-ink-700">
                            ✍️ {log.note}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="mt-1.5 text-sm font-medium text-ink-400">Học sinh không viết gì thêm.</p>
                    )}
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
