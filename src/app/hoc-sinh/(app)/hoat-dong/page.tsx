import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { getDomain } from "@/lib/domains";
import { Card, CardTitle } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { BrocadeRule } from "@/components/ui/Motifs";
import { RetestInvite } from "@/components/student/RetestInvite";
import { getPendingRetestWave } from "@/lib/profile-service";

export const dynamic = "force-dynamic";

/**
 * Trang lich su hoat dong 3-5 phut cu (che do luu tru chi doc - archive).
 * Luong kham pha chinh da chuyen sang /hoc-sinh/trai-nghiem (TaskAttempt + Revealed Preference).
 */
export default async function ArchivedActivitiesPage() {
  const session = await getSession();
  if (!session) redirect("/hoc-sinh/dang-nhap");

  const repo = getRepository();
  const [allActivities, logs, retestWave] = await Promise.all([
    repo.listActivities(),
    repo.listActivityLogsByStudent(session.id),
    getPendingRetestWave(session.id),
  ]);

  const activityById = new Map(allActivities.map((a) => [a.id, a]));
  const sortedLogs = [...logs].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-5">
      {retestWave && <RetestInvite wave={retestWave} />}

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-500">
          Lưu trữ chỉ đọc · Phiên bản cũ
        </p>
        <h1 className="font-serif text-2xl font-semibold leading-[1.3] text-ink-900">
          Lịch sử hoạt động cũ
        </h1>
        <p className="text-sm text-ink-600">
          Các hoạt động ngắn đã được nâng cấp thành bài mô phỏng tình huống nghề thực tế có chiều sâu hơn tại trang Trải nghiệm nghề.
        </p>
        <BrocadeRule />
      </div>

      <Card className="space-y-3 border-brand-200 bg-brand-50 p-4">
        <p className="text-sm font-semibold text-brand-900">
          Thử các tình huống nghề 3 phút mới ngay hôm nay
        </p>
        <p className="text-xs leading-relaxed text-ink-700">
          Mỗi bài đặt em vào một tình huống đánh đổi hoặc bắt lỗi nghề thật — không chấm điểm thi, chỉ giúp em cảm nhận bản chất công việc.
        </p>
        <LinkButton href="/hoc-sinh/trai-nghiem" className="w-full">
          Mở trang Trải nghiệm nghề →
        </LinkButton>
      </Card>

      <Card className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Nhật ký đã lưu trước đây ({sortedLogs.length})</CardTitle>
          <Badge>Chỉ đọc</Badge>
        </div>

        {sortedLogs.length === 0 ? (
          <p className="text-sm text-ink-500">
            Em chưa có bản ghi nào ở phiên bản hoạt động cũ. Mọi hoạt động mới của em sẽ được lưu tại trang Trải nghiệm nghề.
          </p>
        ) : (
          <ul className="divide-y divide-border-passive">
            {sortedLogs.map((log) => {
              const act = activityById.get(log.activityId);
              const dom = act ? getDomain(act.domain) : null;
              return (
                <li key={log.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-ink-900">
                        {act?.title ?? log.activityId}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-500">
                        {dom ? `${dom.icon} ${dom.name}` : "Nhóm nghề"} · Ngày {log.date}
                      </p>
                    </div>
                    <Badge>{log.interestRating}/5 ★</Badge>
                  </div>
                  {log.reflectionText && (
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-600">
                      “{log.reflectionText}”
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
