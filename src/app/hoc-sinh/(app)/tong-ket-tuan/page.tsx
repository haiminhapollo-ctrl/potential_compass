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
    <div className="space-y-8">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-bold tracking-tight text-[#1D1D1F] md:text-4xl">
          Tổng kết tuần này
        </h1>
        <p className="text-sm text-[#6E6E73]">
          Tuần bắt đầu {new Date(weekStartDate).toLocaleDateString("vi-VN")}
        </p>
      </div>

      <Card className="rounded-3xl">
        <p className="nums text-5xl font-bold tracking-tight text-[#0071E3]">
          {currentReview.activitiesCompleted}
        </p>
        <p className="mt-2 text-base font-medium text-[#1D1D1F]">
          hoạt động đã hoàn thành tuần này
        </p>
      </Card>

      <Card className="rounded-3xl">
        <CardTitle>Nhận xét của tuần</CardTitle>
        <p className="mt-2.5 text-base leading-relaxed text-[#1D1D1F]">{currentReview.summaryText}</p>
        {currentReview.topDomains.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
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
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.1em] text-[#6E6E73]">
            Các tuần trước
          </h2>
          <ul className="divide-y divide-[#D2D2D7]/60 rounded-3xl border border-[#D2D2D7]/60 bg-[#FFFFFF]">
            {pastReviews.map((r) => (
              <li key={r.id} className="px-6 py-4">
                <p className="nums text-xs font-medium text-[#6E6E73]">
                  Tuần {new Date(r.weekStartDate).toLocaleDateString("vi-VN")} ·{" "}
                  {r.activitiesCompleted} hoạt động
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#1D1D1F]">{r.summaryText}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
