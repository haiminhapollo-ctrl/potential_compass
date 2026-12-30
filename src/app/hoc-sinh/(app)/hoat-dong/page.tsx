import { redirect } from "next/navigation";
import { after } from "next/server";
import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { getDomain } from "@/lib/domains";
import {
  MAX_EXTRA_PER_DAY,
  MAX_SAVED_ACTIVITIES,
  MAX_SWAPS_PER_DAY,
  pickDailyActivity,
  pickExtraActivities,
} from "@/lib/recommendation/daily-pick";
import { buildActivityFeedback } from "@/lib/recommendation/feedback";
import { logRecommendationEvents } from "@/lib/recommendation/events";
import { daysBetweenISO, isInRange, todayISOVN, weekRangeVN } from "@/lib/date";
import { Card, CardTitle } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { Badge } from "@/components/ui/Badge";
import { BrocadeRule } from "@/components/ui/Motifs";
import { StatTile } from "@/components/ui/StatTile";
import { ExtraActivityLinks } from "@/components/student/ExtraActivityLinks";
import { ExplorationPathBar } from "@/components/student/ExplorationPathBar";
import { RetestInvite } from "@/components/student/RetestInvite";
import { forTerm } from "@/lib/curriculum";
import { buildExplorationPath } from "@/lib/exploration-path";
import { getPendingRetestWave, getStudentTerm } from "@/lib/profile-service";
import { getSwappedOutActivityIds, removeSavedAction, saveForLaterAction, swapDailyActivityAction } from "./actions";

const TYPE_STARS = 5;

export default async function TodayActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; queued?: string; updated?: string }>;
}) {
  const { done, queued, updated } = await searchParams;
  const session = await getSession();
  if (!session) redirect("/hoc-sinh/dang-nhap");

  const repo = getRepository();
  const [allActivities, logs, swappedOutIds, saved, retestWave, term] = await Promise.all([
    repo.listActivities(),
    repo.listActivityLogsByStudent(session.id),
    getSwappedOutActivityIds(),
    repo.listSavedActivities(session.id),
    getPendingRetestWave(session.id),
    getStudentTerm(session.id, repo),
  ]);
  // Chi goi y hoat dong dung chung + hoat dong cua hoc ky lop dang hoc (curriculum.ts).
  const activities = forTerm(allActivities, term);

  const today = todayISOVN();
  // Hoat dong da "de danh" khong bi chon lam hoat dong hom nay (hoc sinh da noi la can chuan bi).
  const excluded = new Set([...swappedOutIds, ...saved.map((x) => x.activityId)]);
  const pick = pickDailyActivity(activities, logs, session.id, today, excluded);
  const todaysActivity = pick?.activity ?? null;
  const logsToday = logs.filter((l) => l.date === today);
  const mainLogToday = logsToday.find((l) => !l.isExtra) ?? logsToday[0] ?? null;
  const alreadyDoneToday = logsToday.length > 0;
  const domain = todaysActivity ? getDomain(todaysActivity.domain) : null;
  const canSwap = !alreadyDoneToday && !!todaysActivity && swappedOutIds.size < MAX_SWAPS_PER_DAY;
  const canSave = !alreadyDoneToday && !!todaysActivity && saved.length < MAX_SAVED_ACTIVITIES;

  // Kham pha them sau hoat dong chinh - uu tien nhom em vua to ra hung thu (feedback.ts).
  const mainDomain = mainLogToday ? getDomain(allActivities.find((a) => a.id === mainLogToday.activityId)?.domain ?? "") : null;
  const focusDomain = mainLogToday && mainDomain ? buildActivityFeedback(mainLogToday, mainDomain).focusDomain : null;
  const extrasLeft = MAX_EXTRA_PER_DAY + 1 - logsToday.length;
  const extras = alreadyDoneToday && extrasLeft > 0 ? pickExtraActivities(activities, logs, session.id, today, focusDomain) : [];

  // Ghi "da goi y" o nen (after) de khong chan render trang cua hoc sinh.
  const eventsToLog = [
    ...(pick && !alreadyDoneToday
      ? [{ activityId: pick.activity.id, event: "shown" as const, propensity: pick.propensity, nCandidates: pick.nCandidates }]
      : []),
    ...extras.map((a) => ({ activityId: a.id, event: "shown_extra" as const })),
  ];
  if (eventsToLog.length > 0) {
    after(async () => {
      await logRecommendationEvents(session.id, eventsToLog);
    });
  }

  // Theo doi tien do tuan nay (bao cao mentor: "Progress Tracking").
  const weekLogs = logs.filter((l) => isInRange(l.date, weekRangeVN()));
  const activeDaysThisWeek = new Set(weekLogs.map((l) => l.date)).size;
  const savedActivities = saved
    .map((x) => ({ saved: x, activity: activities.find((a) => a.id === x.activityId) }))
    .filter((x): x is { saved: typeof x.saved; activity: NonNullable<typeof x.activity> } => !!x.activity);

  const pathNextAction =
    !alreadyDoneToday && todaysActivity
      ? { href: `/hoc-sinh/hoat-dong/${todaysActivity.id}`, label: "Bắt đầu" }
      : extrasLeft > 0 && extras[0]
        ? { href: `/hoc-sinh/hoat-dong/${extras[0].id}`, label: "Khám phá tiếp" }
        : null;
  const pathSummary = buildExplorationPath({
    allActivities,
    logs,
    term,
    studentId: session.id,
    todayISO: today,
    currentDomain: todaysActivity?.domain ?? mainDomain?.code ?? null,
    nextAction: pathNextAction,
    allowDomainJump: extrasLeft > 0,
  });

  return (
    <div className="space-y-5">
      {done === "1" && (
        <div className="notice-success">Cảm ơn em, hoạt động hôm nay đã được lưu.</div>
      )}
      {updated === "1" && (
        <div className="rounded border border-brand-600 bg-brand-50 p-4 text-sm font-semibold text-ink-900">
          Đã lưu thay đổi cho hoạt động hôm nay.
        </div>
      )}
      {queued === "1" && (
        <div className="notice-warning">
          Máy đang mất mạng. Phản hồi của em đã lưu tạm trên máy và sẽ tự gửi khi có mạng lại.
        </div>
      )}

      {retestWave && <RetestInvite wave={retestWave} />}

      <div className="space-y-2">
        <h1 className="font-serif text-2xl font-semibold leading-[1.3] text-ink-900">
          Hoạt động hôm nay
        </h1>
        <p className="text-sm text-ink-500">Mỗi hoạt động chỉ mất 3–5 phút.</p>
        {/* Single ultra-thin monochrome heritage rule strictly on landing & student home header */}
        <BrocadeRule />
      </div>

      {/* Simple hub navigation links (mobile-first, zero fixed overlays) */}
      <nav aria-label="Điều hướng nhanh" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Link
          href="/hoc-sinh/trai-nghiem"
          className="focus-ring flex min-h-[44px] items-center justify-between rounded border border-border-interactive bg-surface-card px-3.5 py-2 text-sm font-semibold text-ink-900 hover:bg-surface-sunken"
        >
          <span>Trải nghiệm nghề</span>
          <span className="text-brand-600" aria-hidden="true">→</span>
        </Link>
        <Link
          href="/hoc-sinh/ho-so"
          className="focus-ring flex min-h-[44px] items-center justify-between rounded border border-border-interactive bg-surface-card px-3.5 py-2 text-sm font-semibold text-ink-900 hover:bg-surface-sunken"
        >
          <span>Hồ sơ sở thích</span>
          <span className="text-brand-600" aria-hidden="true">→</span>
        </Link>
        <Link
          href="/hoc-sinh/tong-ket-tuan"
          className="focus-ring flex min-h-[44px] items-center justify-between rounded border border-border-interactive bg-surface-card px-3.5 py-2 text-sm font-semibold text-ink-900 hover:bg-surface-sunken"
        >
          <span>Tổng kết tuần</span>
          <span className="text-brand-600" aria-hidden="true">→</span>
        </Link>
        <Link
          href="/hoc-sinh/bang-xep-hang"
          className="focus-ring flex min-h-[44px] items-center justify-between rounded border border-border-interactive bg-surface-card px-3.5 py-2 text-sm font-semibold text-ink-900 hover:bg-surface-sunken"
        >
          <span>Bảng xếp hạng</span>
          <span className="text-brand-600" aria-hidden="true">→</span>
        </Link>
      </nav>

      <ExplorationPathBar summary={pathSummary} />

      <div className="grid grid-cols-3 gap-2.5">
        <StatTile label="Ngày đã làm" value={`${activeDaysThisWeek}/7`} />
        <StatTile label="Tuần này" value={weekLogs.length} />
        <StatTile label="Để dành" value={saved.length} />
      </div>

      {todaysActivity && domain ? (
        <Card>
          <div className="mb-3 flex items-start justify-between gap-3">
            <Badge>{domain.name}</Badge>
            <span className="nums shrink-0 pt-1 text-xs font-semibold text-ink-500">
              {todaysActivity.durationMinutes} phút
            </span>
          </div>
          <CardTitle>{todaysActivity.title}</CardTitle>
          <p className="mt-1.5 text-sm leading-[1.65] text-ink-700">{todaysActivity.description}</p>

          {alreadyDoneToday ? (
            <p
              className="panel-sunken mt-5 px-4 py-3 text-center text-sm font-semibold text-ink-700"
              aria-live="polite"
            >
              Đã hoàn thành hôm nay
            </p>
          ) : (
            <div className="mt-5 space-y-2">
              <LinkButton href={`/hoc-sinh/hoat-dong/${todaysActivity.id}`} className="w-full">
                Bắt đầu
              </LinkButton>
              {canSave && (
                <form action={saveForLaterAction}>
                  <input type="hidden" name="activityId" value={todaysActivity.id} />
                  <SubmitButton variant="secondary" className="w-full" pendingText="Đang lưu…">
                    Cần chuẩn bị? Để dành làm sau
                  </SubmitButton>
                </form>
              )}
              {canSwap && (
                <form action={swapDailyActivityAction}>
                  <input type="hidden" name="currentActivityId" value={todaysActivity.id} />
                  <SubmitButton variant="ghost" className="w-full" pendingText="Đang đổi…">
                    Không hợp với em, đổi hoạt động khác
                  </SubmitButton>
                </form>
              )}
            </div>
          )}
        </Card>
      ) : (
        <Card className="text-center">
          <CardTitle>Chưa có hoạt động nào</CardTitle>
          <p className="mt-1 text-sm text-ink-500">Em hỏi giáo viên để được mở thêm hoạt động nhé.</p>
        </Card>
      )}

      {alreadyDoneToday && (
        <Card>
          <CardTitle>Khám phá thêm</CardTitle>
          {extras.length > 0 ? (
            <>
              <p className="mt-1 text-sm text-ink-500">
                Hôm nay em còn {extrasLeft} lượt khám phá thêm. Không bắt buộc, em thích thì làm.
              </p>
              <ExtraActivityLinks activities={extras} />
            </>
          ) : (
            <p className="mt-1.5 text-sm text-ink-500">
              Hôm nay em đã làm đủ {MAX_EXTRA_PER_DAY + 1} hoạt động rồi. Mai quay lại khám phá tiếp.
            </p>
          )}
        </Card>
      )}

      {savedActivities.length > 0 && (
        <section>
          <h2 className="mb-1 text-xs font-semibold uppercase tracking-[0.06em] text-ink-500">
            Đang để dành ({savedActivities.length}/{MAX_SAVED_ACTIVITIES})
          </h2>
          <p className="mb-2.5 text-sm text-ink-500">
            Những hoạt động em cần chuẩn bị trước. Làm xong hoạt động sẽ tự rời danh sách.
          </p>
          <ul className="divide-y divide-border-passive rounded border border-border-passive bg-surface-card">
            {savedActivities.map(({ saved: x, activity: a }) => {
              const daysWaiting = daysBetweenISO(todayISOVN(new Date(x.savedAt)), today);
              return (
                <li key={x.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <Link href={`/hoc-sinh/hoat-dong/${a.id}`} className="focus-ring min-w-0 rounded">
                    <p className="truncate text-sm font-semibold text-ink-900">{a.title}</p>
                    <p className="truncate text-xs text-ink-500">
                      {getDomain(a.domain)?.name} ·{" "}
                      {daysWaiting <= 0 ? "để dành hôm nay" : `để dành ${daysWaiting} ngày trước`}
                      {daysWaiting >= 3 ? " · đừng quên" : ""}
                    </p>
                  </Link>
                  <form action={removeSavedAction} className="shrink-0">
                    <input type="hidden" name="activityId" value={a.id} />
                    <button
                      type="submit"
                      aria-label={`Bỏ ${a.title} khỏi danh sách để dành`}
                      className="focus-ring min-h-[44px] rounded px-3 text-xs font-semibold text-status-error hover:bg-status-error-wash"
                    >
                      Bỏ
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-1 text-xs font-semibold uppercase tracking-[0.06em] text-ink-500">
          Hoạt động đã hoàn thành ({logs.length})
        </h2>
        <p className="mb-2.5 text-sm text-ink-500">
          Bấm vào một hoạt động để xem lại phần em đã viết.
        </p>

        {logs.length === 0 ? (
          <Card className="text-center">
            <p className="text-sm text-ink-500">
              Em chưa hoàn thành hoạt động nào. Làm hoạt động đầu tiên ở trên.
            </p>
          </Card>
        ) : (
          <ul className="space-y-2">
            {logs.slice(0, 10).map((log) => {
              const activity = activities.find((a) => a.id === log.activityId);
              const logDomain = activity ? getDomain(activity.domain) : null;
              const isToday = log.date === today;
              return (
                <li key={log.id}>
                  <Link
                    href={`/hoc-sinh/hoat-dong/${log.activityId}`}
                    className="focus-ring flex min-h-[48px] items-center justify-between gap-3 rounded border border-border-interactive bg-surface-card px-4 py-3 hover:bg-surface-sunken"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink-900">
                        {activity?.title ?? "Hoạt động"}
                      </p>
                      <p className="truncate text-xs text-ink-500">
                        {logDomain?.name} · {new Date(log.date).toLocaleDateString("vi-VN")}
                        {log.isExtra ? " · khám phá thêm" : ""}
                        {log.source === "offline_sync" ? " · đồng bộ offline" : ""}
                        {isToday ? " · sửa được" : ""}
                      </p>
                    </div>
                    <span className="flex shrink-0 items-center gap-2">
                      <span
                        aria-label={`${log.interestRating} trên ${TYPE_STARS}`}
                        className="nums text-xs font-semibold text-ink-700"
                      >
                        {log.interestRating}/{TYPE_STARS}
                      </span>
                      <span className="text-sm font-semibold text-brand-600" aria-hidden="true">
                        →
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
