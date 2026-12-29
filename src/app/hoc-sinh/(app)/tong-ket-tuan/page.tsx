import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { getOrRefreshWeeklyReview, getWeekStartDate } from "@/lib/profile-service";
import { getDomain } from "@/lib/domains";
import { Card, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export default async function WeeklyReviewPage() {
  const session = await getSession();
  if (!session) redirect("/hoc-sinh/dang-nhap");

  const repo = getRepository();
  const profile = await repo.getProfile(session.id);
  if (!profile?.surveyCompleted) redirect("/hoc-sinh/khao-sat");

  const weekStartDate = getWeekStartDate();
  const [currentReview, reviews] = await Promise.all([
    getOrRefreshWeeklyReview(session.id),
    repo.listWeeklyReviews(session.id),
  ]);

  const pastReviews = reviews.filter((r) => r.weekStartDate !== weekStartDate);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-semibold leading-[1.3] text-ink-900">
          Tổng kết tuần này
        </h1>
        <p className="mt-1 text-sm text-ink-500">
          Tuần bắt đầu {new Date(weekStartDate).toLocaleDateString("vi-VN")}
        </p>
      </div>

      <Card className="border-brand-600 bg-brand-50 p-5">
        <p className="nums font-serif text-4xl font-semibold leading-[1.2] text-brand-700">
          {currentReview.activitiesCompleted}
        </p>
        <p className="mt-1 text-sm font-semibold text-ink-900">
          hoạt động đã hoàn thành tuần này
        </p>
      </Card>

      <Card>
        <CardTitle>Nhận xét của tuần</CardTitle>
        <p className="mt-2 text-sm leading-[1.65] text-ink-800">{currentReview.summaryText}</p>
        {currentReview.topDomains.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {currentReview.topDomains.map((code) => {
              const d = getDomain(code);
              if (!d) return null;
              return <Badge key={code}>{d.name}</Badge>;
            })}
          </div>
        )}
      </Card>

      {pastReviews.length > 0 && (
        <section>
          <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.06em] text-ink-500">
            Các tuần trước
          </h2>
          <ul className="divide-y divide-border-passive rounded border border-border-passive bg-surface-card">
            {pastReviews.map((r) => (
              <li key={r.id} className="px-4 py-3.5">
                <p className="nums text-xs font-semibold text-ink-500">
                  Tuần {new Date(r.weekStartDate).toLocaleDateString("vi-VN")} ·{" "}
                  {r.activitiesCompleted} hoạt động
                </p>
                <p className="mt-1 text-sm leading-[1.6] text-ink-800">{r.summaryText}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
