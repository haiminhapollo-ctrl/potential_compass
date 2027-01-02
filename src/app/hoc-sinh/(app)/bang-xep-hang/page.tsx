import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { buildLeaderboardBundle } from "@/lib/leaderboard";
import { isWorkSamplesEnabled } from "@/lib/work-samples/feature-flag";
import { loadClassTaskAttempts } from "@/lib/work-samples/loader";
import { ActivityLeaderboard } from "@/components/ActivityLeaderboard";
import { LinkButton } from "@/components/ui/Button";

export default async function StudentLeaderboardPage() {
  const session = await getSession();
  if (!session || session.role !== "student") redirect("/hoc-sinh/dang-nhap");

  const repo = getRepository();
  const currentStudent = await repo.getStudent(session.id);
  if (!currentStudent) redirect("/hoc-sinh/dang-nhap");

  const [classGroup, classmates] = await Promise.all([
    repo.getClass(currentStudent.classId),
    repo.listStudentsByClass(currentStudent.classId),
  ]);
  const classmateIds = classmates.map((s) => s.id);

  const [logs, taskAttempts] = await Promise.all([
    repo.listActivityLogsByStudents(classmateIds),
    isWorkSamplesEnabled() ? loadClassTaskAttempts(classmateIds) : Promise.resolve([]),
  ]);

  // Chi truyen ten hien thi va so luong hoat dong; khong gui ma hoc sinh, diem hay noi dung tu viet cua ban khac.
  const bundle = buildLeaderboardBundle({
    students: classmates.map((s) => ({
      id: s.id,
      displayName: s.displayName,
    })),
    logs,
    taskAttempts,
    currentStudentId: currentStudent.id,
    includeHref: false,
  });

  const classLabel = classGroup ? `Lớp ${classGroup.name}` : "Lớp của em";

  return (
    <div className="space-y-8">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-bold tracking-tight text-[#1D1D1F] md:text-4xl">
          Bảng xếp hạng lớp mình
        </h1>
        <p className="text-sm text-[#6E6E73]">
          {classLabel} · Ghi nhận sự kiên trì khám phá của các bạn trong lớp.
        </p>
      </div>

      <ActivityLeaderboard
        bundle={bundle}
        title="Các bạn hoàn thành nhiều hoạt động nhất"
        description="Cộng cả hoạt động hằng ngày (3–5 phút) và bài trải nghiệm nghề sâu đã nộp."
        emptyAllText="Chưa có bạn nào trong lớp hoàn thành hoạt động. Em thử mở đầu nhé."
        emptyWeekText="Tuần này chưa có bạn nào hoàn thành hoạt động. Em thử làm một hoạt động ngắn nhé."
      />

      <p className="panel-sunken px-5 py-4 text-sm leading-relaxed text-[#6E6E73]">
        Bảng xếp hạng chỉ ghi nhận số hoạt động đã thử để động viên nhau duy trì đều đặn, không đánh giá điểm số hay năng lực.
      </p>

      <LinkButton href="/hoc-sinh/trai-nghiem" variant="primary" className="w-full">
        Khám phá trải nghiệm nghề
      </LinkButton>
    </div>
  );
}
