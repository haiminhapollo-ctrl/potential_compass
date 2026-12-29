import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { RIASEC_READY } from "@/lib/riasec";
import { nextRetestWave } from "@/lib/survey";
import { CURRICULUM_TERMS, TERM_INFO, TRACK_LABEL } from "@/lib/curriculum";
import {
  closeRetestAction,
  createClassAction,
  createStudentAction,
  deleteStudentAction,
  openRetestAction,
  setCurriculumTermAction,
  setRiasecAction,
} from "./actions";
import { isWorkSamplesEnabled } from "@/lib/work-samples/feature-flag";
import {
  loadActiveExplorationTasks,
  loadClassDebriefGates,
  loadClassTaskAttempts,
} from "@/lib/work-samples/loader";
import { DebriefGateControl } from "./DebriefGateControl";

const ERROR_MESSAGES: Record<string, string> = {
  duplicate_code: "Mã học sinh này đã được dùng - hãy chọn mã khác.",
};

export default async function ClassManagementPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; error?: string }>;
}) {
  const { classId, error } = await searchParams;
  const session = await getSession();
  if (!session || !session.schoolId) redirect("/giao-vien/dang-nhap");

  const repo = getRepository();
  const classes = await repo.listClasses(session.schoolId);
  const activeClass = classes.find((c) => c.id === classId) ?? classes[0] ?? null;
  const students = activeClass ? await repo.listStudentsByClass(activeClass.id) : [];
  // 1 truy van cho ca lop (truoc day: 1 truy van / hoc sinh - N+1).
  const showWorkSamples = isWorkSamplesEnabled();
  const [profileList, attempts, riasecAttempts, workSampleTasks, classTaskAttempts, classDebriefGates] =
    await Promise.all([
      repo.listProfilesByStudents(students.map((s) => s.id)),
      repo.listSurveyAttempts(students.map((s) => s.id)),
      repo.listRiasecAttempts(students.map((s) => s.id)),
      showWorkSamples ? loadActiveExplorationTasks() : Promise.resolve([]),
      showWorkSamples && activeClass
        ? loadClassTaskAttempts(students.map((s) => s.id))
        : Promise.resolve([]),
      showWorkSamples && activeClass
        ? loadClassDebriefGates(activeClass.id)
        : Promise.resolve([]),
    ]);
  const profiles = students.map((s) => profileList.find((p) => p.studentId === s.id) ?? null);
  const openWave = activeClass?.retestWave ?? null;
  const doneOpenWave = new Set(attempts.filter((a) => openWave && a.measurementWave === openWave).map((a) => a.studentId));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-ink-900">Lớp học &amp; Học sinh</h1>
        <p className="mt-1 text-sm font-medium text-ink-500">Quản lý danh sách lớp và học sinh trong trường.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="space-y-4 md:col-span-1">
          <Card>
            <CardTitle>Danh sách lớp</CardTitle>
            <ul className="mt-3 space-y-1">
              {classes.map((c) => (
                <li key={c.id}>
                  <a
                    href={`/giao-vien/lop-hoc?classId=${c.id}`}
                    className={`focus-ring block rounded px-4 py-2.5 text-sm font-semibold
                       ${
                        activeClass?.id === c.id
                          ? "bg-brand-100 text-brand-700 "
                          : "text-ink-600 hover:bg-surface-sunken hover:text-ink-900"
                      }`}
                  >
                    {c.name}
                  </a>
                </li>
              ))}
              {classes.length === 0 && (
                <p className="text-sm font-medium text-ink-400">Chưa có lớp nào.</p>
              )}
            </ul>
          </Card>

          <Card>
            <CardTitle>Tạo lớp mới</CardTitle>
            <form action={createClassAction} className="mt-3 space-y-3">
              <input
                name="name"
                placeholder="Ví dụ: 9A2"
                required
                className="field-input"
              />
              <Button type="submit" variant="secondary" className="w-full">
                + Thêm lớp
              </Button>
            </form>
          </Card>
        </div>

        <div className="space-y-4 md:col-span-2">
          {activeClass ? (
            <>
              <Card>
                <CardTitle>Thêm học sinh vào lớp {activeClass.name}</CardTitle>
                {error && (
                  <p role="alert" className="mt-2.5 text-sm font-semibold text-status-error">
                    {ERROR_MESSAGES[error] ?? "Có lỗi xảy ra. Vui lòng thử lại."}
                  </p>
                )}
                <form action={createStudentAction} className="mt-3 grid gap-3 sm:grid-cols-2">
                  <input type="hidden" name="classId" value={activeClass.id} />
                  <input
                    name="studentCode"
                    placeholder="Mã học sinh"
                    required
                    className="field-input"
                  />
                  <input
                    name="displayName"
                    placeholder="Họ và tên"
                    required
                    className="field-input"
                  />
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink-600 sm:col-span-2">
                    <input type="checkbox" name="parentConsentConfirmed" className="focus-ring h-4 w-4 accent-brand-600" />
                    Đã có xác nhận đồng ý tham gia từ phụ huynh
                  </label>
                  <Button type="submit" className="sm:col-span-2">
                    + Thêm học sinh
                  </Button>
                </form>
              </Card>

              <Card>
                <CardTitle>Học kỳ của lớp</CardTitle>
                <p className="mt-1.5 text-sm font-medium text-ink-600">
                  Đang học <strong className="font-semibold">{TERM_INFO[activeClass.curriculumTerm].label}</strong> (
                  {TERM_INFO[activeClass.curriculumTerm].focus}). Học sinh thấy bộ câu hỏi chung cộng thêm các câu và
                  hoạt động của học kỳ này. Sang học kỳ mới, đổi ở đây: các em sẽ được mời trả lời thêm vài câu mới.
                </p>
                {/* key: dung lai form sau khi luu - React 19 reset form ve defaultValue CU sau server action. */}
                <form
                  key={activeClass.curriculumTerm}
                  action={setCurriculumTermAction}
                  className="mt-3 flex flex-col gap-2 sm:flex-row"
                >
                  <input type="hidden" name="classId" value={activeClass.id} />
                  <select
                    name="curriculumTerm"
                    defaultValue={activeClass.curriculumTerm}
                    aria-label="Học kỳ của lớp"
                    className="field-input"
                  >
                    {CURRICULUM_TERMS.map((t) => (
                      <option key={t} value={t}>
                        {TERM_INFO[t].label}
                      </option>
                    ))}
                  </select>
                  <Button type="submit" variant="secondary" className="shrink-0">
                    Đổi học kỳ
                  </Button>
                </form>
              </Card>

              <Card>
                <CardTitle>Khảo sát lại (kiểm tra độ ổn định)</CardTitle>
                {openWave ? (
                  <>
                    <p className="mt-1.5 text-sm font-medium text-ink-600">
                      Đang mở đợt <strong className="font-semibold">{openWave}</strong>:{" "}
                      <span className="nums font-semibold">{doneOpenWave.size}</span>/{students.length} em đã làm. Các em
                      đã làm khảo sát lần đầu sẽ thấy lời mời ở trang Hồ sơ và Hoạt động.
                    </p>
                    <form action={closeRetestAction} className="mt-3">
                      <input type="hidden" name="classId" value={activeClass.id} />
                      <Button type="submit" variant="secondary" className="w-full">
                        Đóng đợt {openWave}
                      </Button>
                    </form>
                  </>
                ) : (
                  <>
                    <p className="mt-1.5 text-sm font-medium text-ink-600">
                      Khoảng 2 tuần sau khi cả lớp làm khảo sát lần đầu, mở một đợt để các em làm lại bài trống (không
                      thấy đáp án cũ). So sánh hai lần cho biết bộ câu hỏi có cho kết quả ổn định không.
                    </p>
                    <form action={openRetestAction} className="mt-3">
                      <input type="hidden" name="classId" value={activeClass.id} />
                      <Button type="submit" variant="secondary" className="w-full">
                        Mở đợt khảo sát lại ({nextRetestWave(attempts)})
                      </Button>
                    </form>
                  </>
                )}
              </Card>

              <Card>
                <CardTitle>Bài đối chiếu RIASEC (O*NET)</CardTitle>
                <p className="mt-1.5 text-sm font-medium text-ink-600">
                  Vài lớp (khoảng 40–60 em) làm thêm 30 câu của O*NET Interest Profiler (Mini-IP) để kiểm tra bộ khảo sát
                  có đo đúng sở thích không. Học sinh không nhận kết quả bài này.
                </p>
                {!RIASEC_READY ? (
                  <p className="mt-2 text-xs font-semibold text-status-warning">
                    Chưa bật được vì bản dịch 30 câu chưa hoàn thành.
                  </p>
                ) : (
                  <form action={setRiasecAction} className="mt-3">
                    <input type="hidden" name="classId" value={activeClass.id} />
                    <input type="hidden" name="enabled" value={activeClass.riasecEnabled ? "0" : "1"} />
                    <p className="mb-2 text-xs font-semibold text-ink-500">
                      {activeClass.riasecEnabled ? (
                        <>
                          Đang bật: <span className="nums font-semibold">{riasecAttempts.length}</span>/{students.length} em đã làm.
                        </>
                      ) : (
                        "Đang tắt cho lớp này."
                      )}
                    </p>
                    <Button type="submit" variant="secondary" className="w-full">
                      {activeClass.riasecEnabled ? "Tắt bài RIASEC" : "Bật bài RIASEC cho lớp"}
                    </Button>
                  </form>
                )}
              </Card>

              <Card>
                <CardTitle>Danh sách học sinh ({students.length})</CardTitle>
                <p className="mt-1 text-xs font-medium text-ink-400">
                  Bấm vào tên học sinh để xem hồ sơ và phần các em tự viết sau mỗi hoạt động.
                </p>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-sm [&_tbody_tr]:border-b [&_tbody_tr]:border-border-passive [&_thead_tr]:border-b [&_thead_tr]:border-border-passive">
                    <thead>
                      <tr className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-400">
                        <th className="py-2 pr-2">Họ tên</th>
                        <th className="py-2 pr-2">Mã</th>
                        <th className="py-2 pr-2">Khảo sát</th>
                        <th className="py-2 pr-2">Hoạt động</th>
                        <th className="py-2 pr-2">Hướng sau lớp 9</th>
                        <th className="py-2 pr-2">Phụ huynh</th>
                        <th className="py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((s, idx) => {
                        const profile = profiles[idx];
                        return (
                          <tr key={s.id}>
                            <td className="py-2.5 pr-2">
                              {/* Bam vao ten de xem ho so + phan hoi hoc sinh
                                  tu viet sau tung hoat dong. */}
                              <Link
                                href={`/giao-vien/lop-hoc/hoc-sinh/${s.id}`}
                                className="focus-ring rounded font-semibold text-ink-800 hover:text-brand-700 hover:underline"
                              >
                                {s.displayName}
                              </Link>
                            </td>
                            <td className="nums py-2.5 pr-2 text-xs font-semibold text-ink-500">{s.studentCode}</td>
                            <td className="py-2.5 pr-2">
                              {profile?.surveyCompleted ? (
                                <span className="font-semibold text-status-success">✓ Xong</span>
                              ) : (
                                <span className="font-medium text-ink-400">Chưa</span>
                              )}
                            </td>
                            <td className="nums py-2.5 pr-2 font-semibold text-ink-600">
                              {profile?.activitiesCompletedCount ?? 0}
                            </td>
                            <td className="py-2.5 pr-2 text-xs font-semibold text-ink-600">
                              {profile?.track ? TRACK_LABEL[profile.track.recommendedTrack].short : "—"}
                            </td>
                            <td className="py-2.5 pr-2">
                              {s.parentConsentConfirmed ? (
                                <span className="font-semibold text-status-success">✓</span>
                              ) : (
                                <span className="font-semibold text-status-warning">Chưa</span>
                              )}
                            </td>
                            <td className="py-2.5 text-right">
                              <form action={deleteStudentAction}>
                                <input type="hidden" name="studentId" value={s.id} />
                                <button
                                  type="submit"
                                  className="focus-ring rounded-full px-2.5 py-1 text-xs font-semibold text-status-error
                                              hover:bg-status-error-wash"
                                >
                                  Xóa
                                </button>
                              </form>
                            </td>
                          </tr>
                        );
                      })}
                      {students.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-5 text-center text-sm font-medium text-ink-400">
                            Chưa có học sinh trong lớp này.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>

              {showWorkSamples && workSampleTasks.length > 0 && (
                <Card className="space-y-4">
                  <div>
                    <CardTitle>Trải nghiệm nghề sâu — Cổng mở đối chiếu</CardTitle>
                    <p className="mt-1 text-sm text-ink-500">
                      Học sinh chỉ nhận được đáp án mẫu và phần phân tích sau khi thầy cô bấm{" "}
                      <span className="font-semibold text-ink-800">Mở đối chiếu</span> cho lớp{" "}
                      <span className="font-semibold text-ink-800">{activeClass.name}</span>.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {workSampleTasks.map((task) => {
                      const gate = classDebriefGates.find((g) => g.taskId === task.id) ?? null;
                      const taskAttempts = classTaskAttempts.filter(
                        (a) => a.taskId === task.id && a.taskVersion === task.version
                      );
                      const completedIds = new Set(
                        taskAttempts
                          .filter((a) => a.status === "completed")
                          .map((a) => a.userId)
                      );
                      const abandonedIds = new Set(
                        taskAttempts
                          .filter((a) => a.status === "abandoned" && !completedIds.has(a.userId))
                          .map((a) => a.userId)
                      );

                      return (
                        <div
                          key={`${task.id}_v${task.version}`}
                          className="space-y-3 rounded border border-border-passive bg-surface-page p-4"
                        >
                          <div className="space-y-0.5">
                            <p className="text-sm font-semibold text-ink-900">{task.title}</p>
                            <p className="nums text-xs text-ink-600">
                              Bản v{task.version} · Đã nộp:{" "}
                              <span className="font-semibold text-status-success-deep">
                                {completedIds.size}/{students.length}
                              </span>
                              {abandonedIds.size > 0
                                ? ` · Dừng giữa chừng: ${abandonedIds.size}`
                                : ""}
                            </p>
                          </div>

                          <DebriefGateControl
                            classId={activeClass.id}
                            taskId={task.id}
                            initialUnlocked={Boolean(gate?.isUnlocked)}
                            initialUnlockedAt={gate?.unlockedAt ?? null}
                          />

                          {students.length > 0 && (
                            <div className="overflow-x-auto border-t border-border-passive pt-2">
                              <table className="w-full text-left text-xs [&_tbody_tr]:border-b [&_tbody_tr]:border-border-passive [&_thead_tr]:border-b [&_thead_tr]:border-border-passive">
                                <thead>
                                  <tr className="font-semibold uppercase tracking-[0.04em] text-ink-500">
                                    <th className="py-1.5 pr-2">Học sinh</th>
                                    <th className="py-1.5 pr-2">Trạng thái</th>
                                    <th className="py-1.5 pr-2">Thời gian</th>
                                    <th className="py-1.5 pr-2">Gợi ý</th>
                                    <th className="py-1.5">Cảm nhận ma sát</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {students.map((s) => {
                                    const completed = taskAttempts.find(
                                      (a) => a.userId === s.id && a.status === "completed"
                                    );
                                    const abandoned = !completed
                                      ? taskAttempts.find(
                                          (a) => a.userId === s.id && a.status === "abandoned"
                                        )
                                      : undefined;
                                    return (
                                      <tr key={s.id}>
                                        <td className="py-1.5 pr-2 font-semibold text-ink-800">
                                          {s.displayName}{" "}
                                          <span className="nums font-normal text-ink-500">
                                            ({s.studentCode})
                                          </span>
                                        </td>
                                        <td className="py-1.5 pr-2">
                                          {completed ? (
                                            <span className="font-semibold text-status-success-deep">
                                              Đã nộp
                                            </span>
                                          ) : abandoned ? (
                                            <span className="font-semibold text-status-warning">
                                              Dừng ngang
                                            </span>
                                          ) : (
                                            <span className="text-ink-400">Chưa làm</span>
                                          )}
                                        </td>
                                        <td className="nums py-1.5 pr-2 text-ink-600">
                                          {completed
                                            ? `${Math.max(1, Math.round(completed.totalActiveSec / 60))} phút`
                                            : "—"}
                                        </td>
                                        <td className="nums py-1.5 pr-2 text-ink-600">
                                          {completed ? completed.usedHintStepIds.length : "—"}
                                        </td>
                                        <td className="nums py-1.5 text-ink-600">
                                          {completed?.reflection
                                            ? `${completed.reflection.frictionTolerance}/5`
                                            : "—"}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}
            </>
          ) : (
            <Card>
              <p className="text-sm font-medium text-ink-500">Hãy tạo một lớp học trước.</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
