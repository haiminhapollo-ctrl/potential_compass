import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { forTerm } from "@/lib/curriculum";
import { getDomain } from "@/lib/domains";
import { getStudentTerm } from "@/lib/profile-service";
import { todayISOVN } from "@/lib/date";
import { youtubeEmbedUrl, youtubeSearchUrl } from "@/lib/media";
import { MAX_EXTRA_PER_DAY, MAX_SAVED_ACTIVITIES, pickExtraActivities } from "@/lib/recommendation/daily-pick";
import { buildActivityFeedback, CONFIDENCE_OPTIONS, DIFFICULTY_OPTIONS } from "@/lib/recommendation/feedback";
import { logRecommendationEvents } from "@/lib/recommendation/events";
import type { ActivityLog, Resource } from "@/lib/types";
import { Card, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { BackChevron } from "@/components/ui/Motifs";
import { MediaTapCard } from "@/components/student/MediaTapCard";
import { ResourceList } from "@/components/student/ResourceList";
import { ExtraActivityLinks } from "@/components/student/ExtraActivityLinks";
import { ExplorationPathBar } from "@/components/student/ExplorationPathBar";
import { buildExplorationPath } from "@/lib/exploration-path";
import { ActivityFeedbackForm } from "./ActivityFeedbackForm";
import { ActivityStepsChecklist } from "./ActivityStepsChecklist";
import { QuizSection } from "./QuizSection";
import { removeSavedAction, saveForLaterAction } from "../actions";

const STAR_TOTAL = 5;

const RATING_LABEL: Record<number, string> = {
  1: "Không thích",
  2: "Bình thường",
  3: "Khá thích",
  4: "Thích",
  5: "Rất thích!",
};

const DIFFICULTY_ORDER: Record<Resource["difficulty"], number> = { de: 0, trung_binh: 1, nang_cao: 2 };

export default async function ActivityDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ done?: string; updated?: string; "loi-quiz"?: string }>;
}) {
  const { id } = await params;
  const { done, updated, "loi-quiz": quizError } = await searchParams;
  const session = await getSession();
  if (!session) redirect("/hoc-sinh/dang-nhap");

  const repo = getRepository();
  const [student, activities, logs, saved, resources, quizAttempts, term] = await Promise.all([
    repo.getStudent(session.id),
    repo.listActivities(),
    repo.listActivityLogsByStudent(session.id),
    repo.listSavedActivities(session.id),
    repo.listResources(),
    repo.listQuizAttempts([session.id]),
    getStudentTerm(session.id, repo),
  ]);
  if (!student) redirect("/hoc-sinh/dang-nhap?error=notfound");
  const activity = activities.find((a) => a.id === id);
  if (!activity) notFound();

  const domain = getDomain(activity.domain);
  const today = todayISOVN();

  // Doi chieu quy tac trong src/lib/actions/activity-log.ts: ban ghi dau tien
  // trong ngay la hoat dong chinh, sau do toi da MAX_EXTRA_PER_DAY hoat dong them.
  const logToday = logs.find((l) => l.date === today && l.activityId === id) ?? null;
  const logsToday = logs.filter((l) => l.date === today);
  const dailyLimitReached = logsToday.length > MAX_EXTRA_PER_DAY;
  const extrasLeft = MAX_EXTRA_PER_DAY + 1 - logsToday.length;
  const lastPastLog =
    [...logs].filter((l) => l.activityId === id && l.date !== today).sort((a, b) => b.date.localeCompare(a.date))[0] ??
    null;

  const isSaved = saved.some((x) => x.activityId === id);
  const canSave = !logToday && !isSaved && saved.length < MAX_SAVED_ACTIVITIES && activity.active;

  // Phan hoi theo ngu canh (feedback.ts) - suy ra tu CHINH ban ghi da luu, nen
  // quay lai trang bao nhieu lan cung thay dung loi phan hoi do.
  const feedback = logToday && domain ? buildActivityFeedback(logToday, domain) : null;
  const extras = feedback
    ? pickExtraActivities(forTerm(activities, term), logs, session.id, today, feedback.focusDomain)
    : [];
  if (!dailyLimitReached) {
    const eventsToLog = [
      ...extras.map((a) => ({ activityId: a.id, event: "shown_extra" as const })),
      // Em mo trang ma form phan hoi con trong (de xuat A5): opened ma khong completed trong ngay = bo do.
      ...(logToday ? [] : [{ activityId: activity.id, event: "opened" as const }]),
    ];
    if (eventsToLog.length > 0) {
      after(async () => {
        await logRecommendationEvents(session.id, eventsToLog);
      });
    }
  }
  const domainResources = resources
    .filter((r) => r.domain === activity.domain)
    .sort((a, b) => (feedback?.showHelp ? DIFFICULTY_ORDER[a.difficulty] - DIFFICULTY_ORDER[b.difficulty] : 0))
    .slice(0, 2);

  const pathNextAction =
    logToday && !dailyLimitReached && extras[0]
      ? { href: `/hoc-sinh/hoat-dong/${extras[0].id}`, label: "Bài tiếp theo" }
      : logToday
        ? { href: "/hoc-sinh/ho-so", label: "Xem hồ sơ" }
        : null;
  const pathSummary = buildExplorationPath({
    allActivities: activities,
    logs,
    term,
    studentId: session.id,
    todayISO: today,
    currentDomain: activity.domain,
    nextAction: pathNextAction,
    allowDomainJump: !dailyLimitReached,
  });

  return (
    <div className="space-y-5">
      {!feedback && <ExplorationPathBar summary={pathSummary} />}

      {feedback && (
        <div className="notice-success rounded-3xl p-6">
          {(done === "1" || updated === "1") && (
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-status-success">
              {done === "1" ? "Đã lưu hoạt động" : "Đã lưu thay đổi"}
            </p>
          )}
          <h2 className="text-xl font-semibold tracking-tight text-status-success-deep">
            {feedback.title}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-status-success-deep">{feedback.message}</p>

          {domainResources.length > 0 && (
            <>
              <p className="mt-4 text-xs font-semibold uppercase tracking-[0.08em] text-status-success">
                {feedback.showHelp ? "Tài liệu dễ để thử lại" : "Tìm hiểu thêm"}
              </p>
              <ResourceList resources={domainResources} />
            </>
          )}
        </div>
      )}

      {feedback && <ExplorationPathBar summary={pathSummary} />}

      {feedback && activity.quiz.length > 0 && (
        <QuizSection
          activity={activity}
          studentId={session.id}
          attempt={quizAttempts.find((a) => a.activityId === activity.id && a.date === today) ?? null}
          openedAt={new Date().toISOString()}
          invalid={quizError === "1"}
        />
      )}

      {feedback && (
        <Card className="rounded-3xl">
          <CardTitle>Khám phá thêm hôm nay</CardTitle>
          {dailyLimitReached || extras.length === 0 ? (
            <p className="mt-1.5 text-sm text-[#6E6E73]">
              Hôm nay em đã làm đủ số hoạt động rồi. Mai quay lại khám phá tiếp nhé.
            </p>
          ) : (
            <>
              <p className="mt-1 text-sm text-[#6E6E73]">
                Hôm nay em còn {extrasLeft} lượt khám phá thêm, không bắt buộc.
              </p>
              <ExtraActivityLinks activities={extras} />
            </>
          )}
        </Card>
      )}

      <Card className="rounded-3xl">
        {domain && <Badge className="mb-3">{domain.name}</Badge>}
        <h1 className="text-2xl font-bold tracking-tight text-[#1D1D1F] md:text-3xl">
          {activity.title}
        </h1>
        <p className="mt-2 text-base leading-relaxed text-[#6E6E73]">{activity.description}</p>

        <ActivityStepsChecklist
          studentId={session.id}
          activityId={activity.id}
          instructions={activity.instructions}
          lastCompletedBeforeToday={lastPastLog?.date ?? null}
        />

        {activity.example && (
          <div className="panel-sunken mt-5 px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0071E3]">
              Ví dụ tham khảo
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#1D1D1F]">
              {activity.example.replace(/^Ví dụ:\s*/, "")}
            </p>
          </div>
        )}

        <div className="mt-5">
          {activity.mediaUrl ? (
            <ActivityMedia url={activity.mediaUrl} title={activity.title} />
          ) : (
            <a
              href={youtubeSearchUrl(activity.title)}
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#0071E3] bg-transparent px-6 py-2.5 text-sm font-medium text-[#0071E3] transition-all duration-200 hover:bg-[#0071E3] hover:text-white"
            >
              Tìm video hướng dẫn trên YouTube ↗
            </a>
          )}
        </div>

        <p className="mt-5 inline-flex rounded-full border border-[#D2D2D7]/80 bg-[#F5F5F7] px-3.5 py-1 text-xs font-medium text-[#6E6E73]">
          Thời lượng: khoảng {activity.durationMinutes} phút
        </p>
      </Card>

      {!logToday && (isSaved || canSave) && (
        <form action={isSaved ? removeSavedAction : saveForLaterAction}>
          <input type="hidden" name="activityId" value={activity.id} />
          {isSaved ? (
            <div className="panel flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <p className="text-sm font-medium text-[#1D1D1F]">
                Em đã để dành hoạt động này để làm sau.
              </p>
              <SubmitButton variant="ghost" size="sm" pendingText="Đang bỏ…">
                Bỏ khỏi danh sách
              </SubmitButton>
            </div>
          ) : (
            <SubmitButton variant="secondary" className="w-full" pendingText="Đang lưu…">
              Để dành làm sau
            </SubmitButton>
          )}
        </form>
      )}

      {logToday ? (
        <>
          <div className="rounded-2xl border border-[#0071E3]/40 bg-[#FFFFFF] p-5">
            <p className="text-sm leading-relaxed text-[#1D1D1F]">
              Em đã làm hoạt động này hôm nay. Em có thể sửa phần trả lời, bài cũ sẽ được cập nhật
              chứ không tính thành lần làm mới.
            </p>
          </div>
          <ActivityFeedbackForm
            studentId={session.id}
            studentCode={student.studentCode}
            activityId={activity.id}
            reflectionPrompt={activity.reflectionPrompt}
            defaultRating={logToday.interestRating}
            defaultReflection={logToday.reflectionText}
            defaultConfidence={logToday.confidence}
            defaultDifficulty={logToday.difficulty}
            defaultNote={logToday.note}
            mode="edit"
          />
        </>
      ) : dailyLimitReached ? (
        <>
          <div className="notice-warning">
            Hôm nay em đã làm đủ {MAX_EXTRA_PER_DAY + 1} hoạt động rồi. Em có thể để dành hoạt động
            này, mai quay lại làm nhé.
          </div>
          {lastPastLog && <PastRecord log={lastPastLog} />}
        </>
      ) : (
        <>
          {lastPastLog && <PastRecord log={lastPastLog} />}
          {logsToday.length > 0 && (
            <div className="rounded-2xl border border-[#0071E3]/40 bg-[#FFFFFF] p-5">
              <p className="text-sm leading-relaxed text-[#1D1D1F]">
                Đây là hoạt động <strong className="font-semibold">khám phá thêm</strong> của em hôm
                nay (còn {extrasLeft} lượt).
              </p>
            </div>
          )}
          {lastPastLog && (
            <h2 className="pt-1 text-xs font-semibold uppercase tracking-[0.08em] text-[#6E6E73]">
              Làm lại hoạt động này hôm nay
            </h2>
          )}
          <ActivityFeedbackForm
            studentId={session.id}
            studentCode={student.studentCode}
            activityId={activity.id}
            reflectionPrompt={activity.reflectionPrompt}
          />
        </>
      )}

      <LinkButton href="/hoc-sinh/hoat-dong" variant="neutral" className="w-full">
        <BackChevron className="h-3.5 w-3.5 shrink-0" />
        Về danh sách hoạt động
      </LinkButton>
    </div>
  );
}

/** Zero-auto-load media card with youtube-nocookie.com embed on tap + external link fallback. */
function ActivityMedia({ url, title }: { url: string; title: string }) {
  const embed = youtubeEmbedUrl(url);
  if (embed) {
    return <MediaTapCard kind="video" title={title} embedUrl={embed} externalUrl={url} />;
  }
  return <MediaTapCard kind="image" title={title} imageUrl={url} externalUrl={url} />;
}

/** Ban ghi cua NGAY DA QUA - chi doc, khong sua duoc. */
function PastRecord({ log }: { log: ActivityLog }) {
  const confidence = CONFIDENCE_OPTIONS.find((o) => o.value === log.confidence)?.label;
  const difficulty = DIFFICULTY_OPTIONS.find((o) => o.value === log.difficulty)?.label;
  return (
    <Card>
      <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-500">
        Lần trước em đã làm · {new Date(log.date).toLocaleDateString("vi-VN")}
      </p>

      <p className="panel-sunken mt-3 inline-block px-3 py-1.5 text-sm font-semibold text-ink-900">
        <span className="nums">{log.interestRating}/{STAR_TOTAL}</span> · {RATING_LABEL[log.interestRating]}
      </p>

      {(confidence || difficulty) && (
        <p className="mt-3 text-sm font-semibold text-ink-700">
          {confidence && <>Tự đánh giá: {confidence}</>}
          {confidence && difficulty && " · "}
          {difficulty && <>Độ khó: {difficulty}</>}
        </p>
      )}

      {log.reflectionText.trim() || log.note.trim() ? (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-semibold text-ink-500">Cảm nhận của em</p>
          {log.reflectionText.trim() && (
            <p className="panel-sunken px-3.5 py-2.5 text-sm leading-[1.6] text-ink-800">
              {log.reflectionText}
            </p>
          )}
          {log.note.trim() && (
            <p className="panel-sunken px-3.5 py-2.5 text-sm leading-[1.6] text-ink-800">
              {log.note}
            </p>
          )}
        </div>
      ) : (
        <p className="mt-3 text-sm text-ink-500">Lần đó em không viết gì thêm.</p>
      )}

      <p className="mt-4 text-xs text-ink-500">
        Bản ghi của ngày đã qua chỉ để xem lại, không sửa được nữa.
      </p>
    </Card>
  );
}
