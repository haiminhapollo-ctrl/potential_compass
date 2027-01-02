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
    <div className="space-y-8">
      {retestWave && <RetestInvite wave={retestWave} />}

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#6E6E73]">
          Lưu trữ chỉ đọc · Phiên bản cũ
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-[#1D1D1F] md:text-4xl">
          Lịch sử hoạt động cũ
        </h1>
        <p className="text-base leading-relaxed text-[#6E6E73]">
          Các hoạt động ngắn đã được nâng cấp thành bài mô phỏng tình huống nghề thực tế có chiều sâu hơn tại trang Trải nghiệm nghề.
        </p>
        <BrocadeRule className="pt-2" />
      </div>

      <Card className="space-y-3 rounded-3xl">
        <p className="text-base font-semibold tracking-tight text-[#1D1D1F]">
          Thử các tình huống nghề 3 phút mới ngay hôm nay
        </p>
        <p className="text-sm leading-relaxed text-[#6E6E73]">
          Mỗi bài đặt em vào một tình huống đánh đổi hoặc bắt lỗi nghề thật — không chấm điểm thi, chỉ giúp em cảm nhận bản chất công việc.
        </p>
        <LinkButton href="/hoc-sinh/trai-nghiem" variant="primary" className="w-full sm:w-auto">
          Mở trang Trải nghiệm nghề →
        </LinkButton>
      </Card>

      <Card className="space-y-4 rounded-3xl">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Nhật ký đã lưu trước đây ({sortedLogs.length})</CardTitle>
          <Badge>Chỉ đọc</Badge>
        </div>

        {sortedLogs.length === 0 ? (
          <p className="text-sm text-[#6E6E73]">
            Em chưa có bản ghi nào ở phiên bản hoạt động cũ. Mọi hoạt động mới của em sẽ được lưu tại trang Trải nghiệm nghề.
          </p>
        ) : (
          <ul className="divide-y divide-[#D2D2D7]/60">
            {sortedLogs.map((log) => {
              const act = activityById.get(log.activityId);
              const dom = act ? getDomain(act.domain) : null;
              return (
                <li key={log.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#1D1D1F]">
                        {act?.title ?? log.activityId}
                      </p>
                      <p className="mt-0.5 text-xs text-[#6E6E73]">
                        {dom ? `${dom.icon} ${dom.name}` : "Nhóm nghề"} · Ngày {log.date}
                      </p>
                    </div>
                    <Badge>{log.interestRating}/5 ★</Badge>
                  </div>
                  {log.reflectionText && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[#6E6E73]">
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
