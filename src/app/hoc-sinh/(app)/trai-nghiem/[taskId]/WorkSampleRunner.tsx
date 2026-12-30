"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import {
  WS_PENDING_EVENT,
  WS_SYNCED_EVENT,
  type WorkSampleSyncedEventDetail,
} from "@/components/student/WorkSampleOfflineSync";
import type {
  DebriefStatusResponse,
  PublicExplorationTask,
  PublicTaskStep,
  WorkSampleSubmitResponse,
} from "@/lib/work-samples/contracts";
import {
  checkAntiSpamGuard,
  DEFAULT_PAPER_CONFIRM_MIN_SEC,
  DEFAULT_SHORT_TEXT_MIN_CHARS,
  meaningfulCharCount,
} from "@/lib/work-samples/engine";
import {
  clearAttemptDraft,
  createInitialAttemptDraft,
  enqueuePendingTaskAttempt,
  listPendingTaskAttempts,
  loadAttemptDraft,
  normalizeWorkSampleStudentCode,
  saveAttemptDraft,
  saveDebriefCache,
} from "@/lib/work-samples/offline-storage";
import type {
  AbandonReason,
  StepResponseValue,
  TaskAttempt,
} from "@/lib/work-samples/types";
import { WorkSampleFramingAndData } from "./WorkSampleDataBlocks";
import { WorkSamplePostTask } from "./WorkSamplePostTask";
import { WorkSampleWidget } from "./WorkSampleWidget";

const ABANDON_OPTIONS: { value: AbandonReason; label: string }[] = [
  { value: "interrupted_or_no_time", label: "Bận việc nhà / hết giờ, để lúc khác làm tiếp" },
  { value: "lost_interest_or_too_hard", label: "Thấy kiểu việc này khô khan hoặc quá khó với mình" },
  { value: "did_not_understand_prompt", label: "Đề bài hơi khó hiểu, chưa rõ phải làm gì" },
  { value: "technical_or_network_issue", label: "Mạng chập chờn hoặc điện thoại sắp hết pin" },
];

const FRICTION_LABELS: { value: 1 | 2 | 3 | 4 | 5; label: string }[] = [
  { value: 1, label: "1 · Rất ngột ngạt, nhanh nản" },
  { value: 2, label: "2 · Hơi mệt, ít hứng thú" },
  { value: 3, label: "3 · Bình thường, làm được" },
  { value: 4, label: "4 · Khá cuốn, thích kiểu việc này" },
  { value: 5, label: "5 · Rất hợp, càng làm càng có năng lượng" },
];

const DIFFICULTY_LABELS: { value: 1 | 2 | 3 | 4 | 5; label: string }[] = [
  { value: 1, label: "1 · Rất dễ" },
  { value: 2, label: "2 · Vừa sức" },
  { value: 3, label: "3 · Phải nghĩ kỹ" },
  { value: 4, label: "4 · Khá khó" },
  { value: 5, label: "5 · Rất căng" },
];

function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function WorkSampleRunner({
  studentId,
  studentCode,
  task,
  domainName,
  domainIcon,
  domainColorHex,
  allTasks,
  latestServerCompleted,
  initialDebriefStatus,
}: {
  studentId: string;
  studentCode: string;
  task: PublicExplorationTask;
  domainName: string;
  domainIcon: string;
  domainColorHex: string;
  allTasks: PublicExplorationTask[];
  latestServerCompleted: TaskAttempt | null;
  initialDebriefStatus: DebriefStatusResponse | null;
}) {
  const router = useRouter();
  const normalizedCode = normalizeWorkSampleStudentCode(studentCode);
  const [isPending, startTransition] = useTransition();

  const [hydrated, setHydrated] = useState(false);
  const [attempt, setAttempt] = useState<TaskAttempt>(() =>
    createInitialAttemptDraft({
      attemptId: makeUuid(),
      userId: studentId,
      taskId: task.id,
      taskVersion: task.version,
    })
  );
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [lockedStepIds, setLockedStepIds] = useState<string[]>([]);
  const [showHintStepIds, setShowHintStepIds] = useState<string[]>([]);
  const [phase, setPhase] = useState<"steps" | "reflection" | "post_task">("steps");
  const [completedViewAttempt, setCompletedViewAttempt] = useState<TaskAttempt | null>(null);
  const [queuedOffline, setQueuedOffline] = useState(false);
  const [debriefStatus, setDebriefStatus] = useState<DebriefStatusResponse | null>(
    initialDebriefStatus
  );
  const [showAbandonSheet, setShowAbandonSheet] = useState(false);
  const [restoredBanner, setRestoredBanner] = useState(false);

  // Reflection form states
  const [frictionTolerance, setFrictionTolerance] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [fitOptionId, setFitOptionId] = useState<"energized" | "neutral" | "drained" | undefined>(undefined);
  const [fitWeight, setFitWeight] = useState<number | undefined>(undefined);
  const [perceivedDifficulty, setPerceivedDifficulty] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [wouldTryAgain, setWouldTryAgain] = useState<boolean | null>(null);
  const [selectedMicroNextStep, setSelectedMicroNextStep] = useState(true);
  const [optionalNote, setOptionalNote] = useState("");
  const [reflectionError, setReflectionError] = useState<string | null>(null);

  // Khoi phuc bai da nop (server hoac hang doi offline cua dung studentCode) / ban nhap dang do
  useEffect(() => {
    if (latestServerCompleted) {
      setCompletedViewAttempt(latestServerCompleted);
      setQueuedOffline(false);
      setPhase("post_task");
      setHydrated(true);
      return;
    }

    const pendingCompleted = listPendingTaskAttempts(normalizedCode).find(
      (a) => a.taskId === task.id && a.taskVersion === task.version && a.status === "completed"
    );
    if (pendingCompleted) {
      setCompletedViewAttempt(pendingCompleted);
      setQueuedOffline(true);
      setPhase("post_task");
      setHydrated(true);
      return;
    }

    const savedDraft = loadAttemptDraft(normalizedCode, task.id, task.version);
    if (savedDraft && savedDraft.status === "in_progress") {
      setAttempt({ ...savedDraft, userId: studentId });
      const completedStepIds = task.steps
        .filter((s) => {
          const val = savedDraft.stepResponses[s.id];
          const spent = savedDraft.timeSpentPerStepSec[s.id] ?? 0;
          return checkAntiSpamGuard(s, val ?? null, spent).ok;
        })
        .map((s) => s.id);
      setLockedStepIds(completedStepIds);
      setShowHintStepIds(savedDraft.usedHintStepIds);
      if (completedStepIds.length >= task.steps.length) {
        setCurrentStepIdx(task.steps.length - 1);
        setPhase("reflection");
      } else {
        const firstIncomplete = task.steps.findIndex((s) => !completedStepIds.includes(s.id));
        setCurrentStepIdx(firstIncomplete >= 0 ? firstIncomplete : 0);
      }
      if (Object.keys(savedDraft.stepResponses).length > 0) {
        setRestoredBanner(true);
      }
      setHydrated(true);
      return;
    }

    const fresh = createInitialAttemptDraft({
      attemptId: makeUuid(),
      userId: studentId,
      taskId: task.id,
      taskVersion: task.version,
    });
    for (const s of task.steps) {
      if (s.inputType === "ordered_list" && s.options) {
        fresh.stepResponses[s.id] = s.options.map((o) => o.id);
      }
    }
    setAttempt(fresh);
    setHydrated(true);
  }, [latestServerCompleted, normalizedCode, studentId, task]);

  // Tu dong chuyen tu trang thai offline -> da nop (va tai kem debrief neu lop da mo) khi sync nen xong
  useEffect(() => {
    const onSynced = (evt: Event) => {
      const detail = (evt as CustomEvent<WorkSampleSyncedEventDetail>).detail;
      if (!detail || detail.studentCode !== normalizedCode) return;
      if (!detail.taskIds.includes(task.id)) return;
      setQueuedOffline(false);
      setCompletedViewAttempt((prev) =>
        prev ? { ...prev, syncedAt: new Date().toISOString() } : prev
      );
      if (detail.unlockedTaskIds.includes(task.id)) {
        // Tai debrief moi nhat tu server (khong polling, chi chay 1 lan sau su kien sync)
        fetch(`/api/work-samples/debrief?taskId=${encodeURIComponent(task.id)}`, {
          cache: "no-store",
        })
          .then((r) => r.json())
          .then((data: DebriefStatusResponse) => {
            if (data.ok && data.status === "unlocked") {
              saveDebriefCache(normalizedCode, data.debrief);
              setDebriefStatus(data);
            }
          })
          .catch(() => {
            // bo qua neu mang vua rot lai
          });
      }
    };
    window.addEventListener(WS_SYNCED_EVENT, onSynced);
    return () => window.removeEventListener(WS_SYNCED_EVENT, onSynced);
  }, [normalizedCode, task.id]);

  const currentStep = task.steps[currentStepIdx]!;
  const attemptRef = useRef(attempt);
  attemptRef.current = attempt;
  const timingRef = useRef<{ totalActiveSec: number; timeSpentPerStepSec: Record<string, number> }>({
    totalActiveSec: attempt.totalActiveSec,
    timeSpentPerStepSec: { ...attempt.timeSpentPerStepSec },
  });

  useEffect(() => {
    timingRef.current = {
      totalActiveSec: attempt.totalActiveSec,
      timeSpentPerStepSec: { ...attempt.timeSpentPerStepSec },
    };
  }, [attempt.attemptId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Luu nhap debounce 500ms theo dung `studentCode`
  useEffect(() => {
    if (!hydrated || phase === "post_task" || attempt.status !== "in_progress") return;
    const t = window.setTimeout(() => {
      saveAttemptDraft(
        {
          ...attemptRef.current,
          totalActiveSec: timingRef.current.totalActiveSec,
          timeSpentPerStepSec: { ...timingRef.current.timeSpentPerStepSec },
        },
        normalizedCode
      );
    }, 500);
    return () => window.clearTimeout(t);
  }, [attempt, hydrated, normalizedCode, phase]);

  // Do thoi gian thuc te tung buoc (tam dung khi tab bi an)
  const [currentStepElapsed, setCurrentStepElapsed] = useState(0);
  useEffect(() => {
    if (!hydrated || phase !== "steps") return;
    const stepId = currentStep.id;
    setCurrentStepElapsed(timingRef.current.timeSpentPerStepSec[stepId] ?? 0);
    let ticksSinceSave = 0;

    const flushDraft = () => {
      if (attemptRef.current.status !== "in_progress") return;
      saveAttemptDraft(
        {
          ...attemptRef.current,
          totalActiveSec: timingRef.current.totalActiveSec,
          timeSpentPerStepSec: { ...timingRef.current.timeSpentPerStepSec },
        },
        normalizedCode
      );
    };

    const timer = window.setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      timingRef.current.totalActiveSec += 1;
      const nextStepSec = (timingRef.current.timeSpentPerStepSec[stepId] ?? 0) + 1;
      timingRef.current.timeSpentPerStepSec[stepId] = nextStepSec;
      if (currentStep.inputType === "offline_paper_confirm") {
        setCurrentStepElapsed(nextStepSec);
      }
      ticksSinceSave += 1;
      if (ticksSinceSave >= 15) {
        ticksSinceSave = 0;
        flushDraft();
      }
    }, 1000);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") flushDraft();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      flushDraft();
    };
  }, [currentStep.id, currentStep.inputType, hydrated, normalizedCode, phase]);

  const stepResponse = attempt.stepResponses[currentStep.id] ?? null;
  const antiSpam = useMemo(
    () =>
      checkAntiSpamGuard(
        currentStep,
        stepResponse,
        currentStep.inputType === "offline_paper_confirm"
          ? currentStepElapsed
          : timingRef.current.timeSpentPerStepSec[currentStep.id] ?? 0
      ),
    [currentStep, currentStepElapsed, stepResponse]
  );

  const hintVisible = showHintStepIds.includes(currentStep.id);

  function setStepResponse(next: StepResponseValue) {
    setAttempt((prev) => ({
      ...prev,
      stepResponses: { ...prev.stepResponses, [currentStep.id]: next },
    }));
  }

  function handleRevealHint() {
    setShowHintStepIds((prev) =>
      prev.includes(currentStep.id) ? prev : [...prev, currentStep.id]
    );
    setAttempt((prev) => {
      if (prev.usedHintStepIds.includes(currentStep.id)) return prev;
      return {
        ...prev,
        usedHintStepIds: [...prev.usedHintStepIds, currentStep.id],
      };
    });
  }

  function handleConfirmAndAdvance() {
    if (!antiSpam.ok) return;
    setLockedStepIds((prev) =>
      prev.includes(currentStep.id) ? prev : [...prev, currentStep.id]
    );
    if (currentStepIdx + 1 < task.steps.length) {
      setCurrentStepIdx((idx) => idx + 1);
    } else {
      setPhase("reflection");
    }
  }

  async function persistFinalAttempt(
    finalAttempt: TaskAttempt
  ): Promise<{ queuedOffline: boolean; syncedAt: string | null; debrief: DebriefStatusResponse | null }> {
    const online = typeof navigator === "undefined" ? true : navigator.onLine;
    if (online) {
      try {
        const res = await fetch("/api/work-samples/attempts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            attemptId: finalAttempt.attemptId,
            studentCode: normalizedCode,
            taskId: finalAttempt.taskId,
            taskVersion: finalAttempt.taskVersion,
            status: finalAttempt.status === "completed" ? "completed" : "abandoned",
            abandonedAtStepId: finalAttempt.abandonedAtStepId,
            abandonReason: finalAttempt.abandonReason,
            stepResponses: finalAttempt.stepResponses,
            usedHintStepIds: finalAttempt.usedHintStepIds,
            timeSpentPerStepSec: finalAttempt.timeSpentPerStepSec,
            totalActiveSec: finalAttempt.totalActiveSec,
            rubricCheckResults: finalAttempt.rubricCheckResults,
            reflection: finalAttempt.reflection,
            selectedMicroNextStep: finalAttempt.selectedMicroNextStep,
          }),
        });
        const data = (await res.json().catch(() => null)) as WorkSampleSubmitResponse | null;
        if (res.ok && data?.ok) {
          clearAttemptDraft(normalizedCode, task.id, task.version);
          if (data.debrief) {
            saveDebriefCache(normalizedCode, data.debrief);
            return {
              queuedOffline: false,
              syncedAt: data.syncedAt ?? new Date().toISOString(),
              debrief: { ok: true, status: "unlocked", debrief: data.debrief },
            };
          }
          return {
            queuedOffline: false,
            syncedAt: data.syncedAt ?? new Date().toISOString(),
            debrief: {
              ok: true,
              status: "locked",
              taskId: task.id,
              message:
                "Giáo viên chưa mở phần đối chiếu cho lớp mình. Khi thầy cô bấm Mở đối chiếu, em nhấn “Kiểm tra trạng thái” nhé.",
              checkedAt: new Date().toISOString(),
            },
          };
        }
      } catch {
        // roi xuong nhanh offline
      }
    }

    enqueuePendingTaskAttempt(finalAttempt, normalizedCode);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(WS_PENDING_EVENT));
    }
    return { queuedOffline: true, syncedAt: null, debrief: null };
  }

  function handleCompleteReflection() {
    setReflectionError(null);
    if (!frictionTolerance || !perceivedDifficulty || wouldTryAgain === null) {
      setReflectionError(
        "Em chọn đủ cảm nhận ma sát nghề, độ khó và ý muốn thử lại trước khi nộp bài nhé."
      );
      return;
    }

    const finalAttempt: TaskAttempt = {
      ...attempt,
      totalActiveSec: timingRef.current.totalActiveSec,
      timeSpentPerStepSec: { ...timingRef.current.timeSpentPerStepSec },
      status: "completed",
      calibrationResults: {},
      rubricCheckResults: {},
      reflection: {
        frictionTolerance,
        perceivedDifficulty,
        wouldTryAgain,
        ...(optionalNote.trim() ? { optionalNote: optionalNote.trim() } : {}),
      },
      selectedMicroNextStep,
      syncedAt: null,
    };

    startTransition(async () => {
      const outcome = await persistFinalAttempt(finalAttempt);
      setCompletedViewAttempt({ ...finalAttempt, syncedAt: outcome.syncedAt });
      setQueuedOffline(outcome.queuedOffline);
      if (outcome.debrief) setDebriefStatus(outcome.debrief);
      setPhase("post_task");
      window.scrollTo({ top: 0 });
    });
  }

  function handleAbandon(reason: AbandonReason) {
    const abandonedAttempt: TaskAttempt = {
      ...attempt,
      totalActiveSec: timingRef.current.totalActiveSec,
      timeSpentPerStepSec: { ...timingRef.current.timeSpentPerStepSec },
      status: "abandoned",
      abandonedAtStepId: currentStep.id,
      abandonReason: reason,
      calibrationResults: {},
      syncedAt: null,
    };

    startTransition(async () => {
      await persistFinalAttempt(abandonedAttempt);
      router.push("/hoc-sinh/trai-nghiem?abandoned=1");
    });
  }

  if (!hydrated) {
    return (
      <Card className="p-6">
        <p className="text-sm font-semibold text-ink-500">Đang mở bài trải nghiệm nghề…</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge colorHex={domainColorHex}>
            {domainIcon} {domainName}
          </Badge>
          <span className="nums text-xs font-semibold text-ink-500">
            ~{task.estimatedMinutes} phút · Bản v{task.version}
          </span>
        </div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink-900">
          {task.title}
        </h1>
      </div>

      {phase === "post_task" && completedViewAttempt ? (
        <WorkSamplePostTask
          studentCode={normalizedCode}
          task={task}
          attempt={completedViewAttempt}
          allTasks={allTasks}
          queuedOffline={queuedOffline}
          initialDebriefStatus={debriefStatus}
        />
      ) : (
        <>
          {restoredBanner && (
            <Card className="bg-brand-50 px-4 py-3">
              <p className="text-sm font-semibold text-brand-800">
                Đã khôi phục bản nháp đang làm dở của mã{" "}
                <span className="nums">{normalizedCode}</span>.
              </p>
            </Card>
          )}

          <WorkSampleFramingAndData
            task={task}
            defaultExpanded={phase === "steps"}
            unlockedBlockIds={Array.from(
              new Set(
                task.steps
                  .filter((s) => s.inputType === "info_probe" && lockedStepIds.includes(s.id))
                  .flatMap((s) => {
                    const v = attempt.stepResponses[s.id];
                    return v && typeof v === "object" && !Array.isArray(v)
                      ? v.unlockedBlockIds
                      : [];
                  })
              )
            )}
          />

          {/* Thanh tien do */}
          <div className="panel px-4 py-3">
            <div className="flex items-center justify-between text-xs font-semibold text-ink-600">
              <span>
                {phase === "steps"
                  ? `Bước ${currentStepIdx + 1} / ${task.steps.length}`
                  : "Bước cuối · Tự chiêm nghiệm cảm giác nghề"}
              </span>
              <span className="text-brand-700">Tự lưu nháp offline</span>
            </div>
            <div className="mt-2 grid grid-cols-5 gap-1.5" aria-hidden>
              {task.steps.map((s, idx) => {
                const done = lockedStepIds.includes(s.id);
                const active = phase === "steps" && idx === currentStepIdx;
                return (
                  <span
                    key={s.id}
                    className={`h-2 rounded-sm ${
                      done
                        ? "bg-brand-600"
                        : active
                          ? "bg-brand-500"
                          : "bg-chart-track"
                    }`}
                  />
                );
              })}
              <span
                className={`h-2 rounded-sm ${
                  phase === "reflection" ? "bg-brand-500" : "bg-chart-track"
                }`}
              />
            </div>
          </div>

          {phase === "steps" ? (
            <Card className="space-y-4 p-4">
              <div>
                <p className="nums text-xs font-semibold uppercase tracking-[0.06em] text-ink-500">
                  Bước {currentStep.order} / {task.steps.length}
                </p>
                <CardTitle className="mt-0.5">{currentStep.title}</CardTitle>
                <p className="mt-2 text-sm font-medium leading-relaxed text-ink-800">
                  {currentStep.prompt}
                </p>
              </div>

              {/* Micro-widget thao tac du lieu qua registry `widgetType` */}
              {currentStep.widget && (
                <WorkSampleWidget
                  config={currentStep.widget}
                  selectedOptionId={typeof stepResponse === "string" ? stepResponse : null}
                  value={stepResponse}
                  disabled={
                    currentStep.inputType === "info_probe" &&
                    currentStep.lockAfterConfirm &&
                    lockedStepIds.includes(currentStep.id)
                  }
                  onSelectOption={(optId) => setStepResponse(optId)}
                  onChangeValue={setStepResponse}
                />
              )}

              {/* Nut goi y (co ghi nhan usedHintStepIds) */}
              {currentStep.hint && (
                <div>
                  {!hintVisible ? (
                    <button
                      type="button"
                      onClick={handleRevealHint}
                      className="focus-ring text-xs font-semibold text-brand-700 underline"
                    >
                      Cần gợi ý cách suy nghĩ? (hệ thống ghi nhận nhẹ, không trừ điểm)
                    </button>
                  ) : (
                    <div className="rounded border border-brand-600 bg-brand-50 px-3.5 py-2.5 text-sm text-ink-800">
                      <p className="text-xs font-semibold uppercase tracking-[0.06em] text-brand-800">
                        Gợi ý cách làm
                      </p>
                      <p className="mt-0.5 leading-relaxed">{currentStep.hint}</p>
                    </div>
                  )}
                </div>
              )}

              <StepInputControl
                step={currentStep}
                value={stepResponse}
                timeSpentSec={currentStepElapsed}
                disabled={
                  currentStep.inputType === "info_probe" &&
                  currentStep.lockAfterConfirm &&
                  lockedStepIds.includes(currentStep.id)
                }
                onChange={setStepResponse}
              />

              <div className="space-y-2 border-t border-border-passive pt-3">
                {!antiSpam.ok && antiSpam.reason && (
                  <p className="text-xs font-semibold text-status-warning">{antiSpam.reason}</p>
                )}
                <div className="flex flex-col gap-2 sm:flex-row">
                  {currentStepIdx > 0 && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setCurrentStepIdx((i) => Math.max(0, i - 1))}
                    >
                      ← Bước trước
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="primary"
                    disabled={!antiSpam.ok}
                    onClick={handleConfirmAndAdvance}
                    className="flex-1"
                  >
                    {currentStep.inputType === "info_probe" && !lockedStepIds.includes(currentStep.id)
                      ? "Thực hiện kiểm tra & mở kết quả →"
                      : currentStepIdx + 1 < task.steps.length
                        ? `Lưu bước này & sang bước ${currentStepIdx + 2} →`
                        : "Lưu bước cuối & sang tự chiêm nghiệm →"}
                  </Button>
                </div>
                <p className="text-xs text-ink-500">
                  Cách làm mẫu của người làm nghề sẽ do giáo viên mở cho cả lớp đối chiếu sau khi
                  nộp bài.
                </p>
              </div>
            </Card>
          ) : (
            <Card className="space-y-5 p-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brand-700">
                  Bước khép lại · Chiêm nghiệm cảm giác làm nghề
                </p>
                <CardTitle className="mt-1">
                  {task.frictionConfig?.question ?? task.frictionPrompt}
                </CardTitle>
              </div>

              <div className="space-y-2">
                {task.frictionConfig ? (
                  task.frictionConfig.options.map((opt) => {
                    const selected = fitOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setFitOptionId(opt.id);
                          setFitWeight(opt.fitWeight);
                          setFrictionTolerance(opt.mappedTolerance);
                        }}
                        className={`focus-ring flex w-full items-center justify-between rounded border px-4 py-3 text-left text-sm font-semibold ${
                          selected
                            ? "border-brand-700 bg-brand-100 text-brand-900"
                            : "border-border-interactive bg-surface-card text-ink-800"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {selected && <span aria-hidden>✓</span>}
                      </button>
                    );
                  })
                ) : (
                  FRICTION_LABELS.map((opt) => {
                    const selected = frictionTolerance === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFrictionTolerance(opt.value)}
                        className={`focus-ring flex w-full items-center justify-between rounded border px-4 py-3 text-left text-sm font-semibold ${
                          selected
                            ? "border-brand-700 bg-brand-100 text-brand-900"
                            : "border-border-interactive bg-surface-card text-ink-800"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {selected && <span aria-hidden>✓</span>}
                      </button>
                    );
                  })
                )}
              </div>

              <div>
                <p className="text-sm font-semibold text-ink-900">
                  Em thấy độ khó của {task.steps.length} bước vừa rồi ở mức nào?
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {DIFFICULTY_LABELS.map((opt) => {
                    const selected = perceivedDifficulty === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPerceivedDifficulty(opt.value)}
                        className={`focus-ring rounded border px-3 py-2.5 text-xs font-semibold ${
                          selected
                            ? "border-brand-700 bg-brand-100 text-brand-900"
                            : "border-border-interactive bg-surface-card text-ink-700"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-ink-900">
                  Nếu có một bài mô phỏng nâng cao hơn của nhóm nghề này, em có muốn thử tiếp không?
                </p>
                <div className="mt-2 flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setWouldTryAgain(true)}
                    className={`focus-ring flex-1 rounded border px-4 py-3 text-sm font-semibold ${
                      wouldTryAgain === true
                        ? "border-brand-700 bg-brand-100 text-brand-900"
                        : "border-border-interactive bg-surface-card text-ink-800"
                    }`}
                  >
                    Có, muốn thử thêm
                  </button>
                  <button
                    type="button"
                    onClick={() => setWouldTryAgain(false)}
                    className={`focus-ring flex-1 rounded border px-4 py-3 text-sm font-semibold ${
                      wouldTryAgain === false
                        ? "border-status-error bg-status-error-wash text-status-error-deep"
                        : "border-border-interactive bg-surface-card text-ink-800"
                    }`}
                  >
                    Chưa, muốn đổi nghề khác
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded border border-border-passive bg-surface-page p-3.5">
                <input
                  type="checkbox"
                  checked={selectedMicroNextStep}
                  onChange={(e) => setSelectedMicroNextStep(e.target.checked)}
                  className="mt-1 h-5 w-5 accent-brand-600"
                />
                <span className="space-y-1">
                  <span className="block text-xs font-semibold uppercase tracking-[0.06em] text-brand-700">
                    Đánh dấu thử bước nhỏ trong tuần
                  </span>
                  <span className="block text-sm leading-relaxed text-ink-800">
                    {task.postTaskLoop.microNextStep}
                  </span>
                </span>
              </label>

              <div>
                <label htmlFor="ws-optional-note" className="block text-sm font-semibold text-ink-900">
                  Ghi chú thêm cho riêng em (không bắt buộc)
                </label>
                <textarea
                  id="ws-optional-note"
                  rows={2}
                  maxLength={500}
                  value={optionalNote}
                  onChange={(e) => setOptionalNote(e.target.value)}
                  placeholder="Điều làm em thích nhất hoặc mệt nhất ở bài này..."
                  className="field-input mt-1.5"
                />
              </div>

              {reflectionError && (
                <p role="alert" className="text-sm font-semibold text-status-error">
                  {reflectionError}
                </p>
              )}

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setPhase("steps")}
                  disabled={isPending}
                >
                  ← Xem lại Bước {task.steps.length}
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleCompleteReflection}
                  disabled={isPending}
                  className="flex-1"
                >
                  {isPending ? "Đang nộp bài…" : "Nộp bài & xem phiếu cảnh báo"}
                </Button>
              </div>
              <p className="text-xs text-ink-500">
                Sau khi bấm nộp, bài làm sẽ được khóa lại để đảm bảo tính khách quan.
              </p>
            </Card>
          )}

          <div className="pt-1">
            {!showAbandonSheet ? (
              <button
                type="button"
                onClick={() => setShowAbandonSheet(true)}
                className="text-xs font-semibold text-ink-500 underline hover:text-ink-800"
              >
                Cần dừng ngang bài này?
              </button>
            ) : (
              <Card className="space-y-3 border-border-passive bg-surface-sunken p-4">
                <p className="text-sm font-semibold text-ink-900">
                  Không sao cả! Em chọn nhanh lý do dừng để hệ thống không hiểu nhầm nhé:
                </p>
                <div className="space-y-2">
                  {ABANDON_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={isPending}
                      onClick={() => handleAbandon(opt.value)}
                      className="focus-ring block w-full rounded border border-border-interactive bg-surface-card px-3.5 py-2.5 text-left text-sm font-semibold text-ink-800"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleAbandon("skipped_without_reason")}
                    className="text-xs font-semibold text-ink-500 underline"
                  >
                    Bỏ qua, thoát luôn
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAbandonSheet(false)}
                    className="text-xs font-semibold text-brand-700"
                  >
                    Làm tiếp bài này
                  </button>
                </div>
              </Card>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function StepInputControl({
  step,
  value,
  timeSpentSec,
  disabled,
  onChange,
}: {
  step: PublicTaskStep;
  value: StepResponseValue;
  timeSpentSec: number;
  disabled?: boolean;
  onChange: (next: StepResponseValue) => void;
}) {
  if (step.inputType === "spatial_grid") {
    return null; // Da render truc tiep qua `WorkSampleWidget` (SvgGridToggle) phia tren
  }

  if (step.inputType === "info_probe") {
    const options = step.options ?? [];
    const currentProbe =
      value && typeof value === "object" && !Array.isArray(value)
        ? value
        : { selectedOptionIds: [], unlockedBlockIds: [] };
    const selectedIds = currentProbe.selectedOptionIds;
    const maxProbes = step.maxProbes ?? options.length;

    const toggle = (optId: string) => {
      if (disabled) return;
      let nextIds: string[];
      if (selectedIds.includes(optId)) {
        nextIds = selectedIds.filter((id) => id !== optId);
      } else {
        if (selectedIds.length >= maxProbes) return;
        nextIds = [...selectedIds, optId];
      }
      const unlockedBlockIds = options
        .filter((o) => nextIds.includes(o.id) && o.unlocksBlockId)
        .map((o) => o.unlocksBlockId!);
      onChange({
        selectedOptionIds: nextIds,
        unlockedBlockIds: Array.from(new Set(unlockedBlockIds)),
      });
    };

    return (
      <div className="space-y-2">
        <p className="nums text-xs font-semibold text-ink-600">
          Đã chọn {selectedIds.length} / {maxProbes} mục kiểm tra
          {disabled ? " (đã khóa kết quả)" : ""}
        </p>
        {options.map((opt) => {
          const checked = selectedIds.includes(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled || (!checked && selectedIds.length >= maxProbes)}
              onClick={() => toggle(opt.id)}
              className={`focus-ring flex w-full items-start gap-3 rounded border p-3 text-left text-sm font-semibold leading-relaxed ${
                checked
                  ? "border-brand-700 bg-brand-100 text-brand-900"
                  : "border-border-interactive bg-surface-card text-ink-800"
              } disabled:opacity-70`}
            >
              <span
                className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border text-xs font-semibold ${
                  checked
                    ? "border-brand-800 bg-brand-600 text-white"
                    : "border-border-interactive bg-surface-page text-transparent"
                }`}
                aria-hidden
              >
                ✓
              </span>
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (step.inputType === "single_choice") {
    return (
      <div className="space-y-2">
        {(step.options ?? []).map((opt) => {
          const selected = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className={`focus-ring flex w-full items-start gap-3 rounded border p-3.5 text-left text-sm font-semibold leading-relaxed ${
                selected
                  ? "border-brand-700 bg-brand-100 text-brand-900"
                  : "border-border-interactive bg-surface-card text-ink-800"
              }`}
            >
              <span
                className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border text-xs font-semibold ${
                  selected
                    ? "border-brand-800 bg-brand-600 text-white"
                    : "border-border-interactive bg-surface-page text-transparent"
                }`}
                aria-hidden
              >
                ✓
              </span>
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (step.inputType === "multi_select") {
    const selectedIds: string[] =
      Array.isArray(value) && value.every((x) => typeof x === "string") ? value : [];
    const toggle = (id: string) => {
      if (selectedIds.includes(id)) onChange(selectedIds.filter((x) => x !== id));
      else onChange([...selectedIds, id]);
    };
    return (
      <div className="space-y-2">
        {(step.options ?? []).map((opt) => {
          const checked = selectedIds.includes(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => toggle(opt.id)}
              className={`focus-ring flex w-full items-start gap-3 rounded border p-3.5 text-left text-sm font-semibold leading-relaxed ${
                checked
                  ? "border-brand-700 bg-brand-100 text-brand-900"
                  : "border-border-interactive bg-surface-card text-ink-800"
              }`}
            >
              <span
                className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border text-xs font-semibold ${
                  checked
                    ? "border-brand-800 bg-brand-600 text-white"
                    : "border-border-interactive bg-surface-page text-transparent"
                }`}
                aria-hidden
              >
                ✓
              </span>
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (step.inputType === "ordered_list") {
    const options = step.options ?? [];
    const orderedIds: string[] =
      Array.isArray(value) &&
      value.length === options.length &&
      value.every((x) => typeof x === "string")
        ? value
        : options.map((o) => o.id);
    const move = (idx: number, dir: -1 | 1) => {
      const target = idx + dir;
      if (target < 0 || target >= orderedIds.length) return;
      const copy = [...orderedIds];
      const tmp = copy[idx]!;
      copy[idx] = copy[target]!;
      copy[target] = tmp;
      onChange(copy);
    };
    return (
      <div className="space-y-2">
        {orderedIds.map((id, idx) => {
          const opt = options.find((o) => o.id === id);
          if (!opt) return null;
          return (
            <div
              key={id}
              className="flex items-center justify-between gap-2 rounded border border-border-passive bg-surface-card p-3"
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="nums grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-semibold text-brand-800">
                  {idx + 1}
                </span>
                <span className="text-sm font-semibold text-ink-800">{opt.label}</span>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                  aria-label="Chuyển lên"
                  className="focus-ring rounded border border-border-interactive bg-surface-sunken px-2.5 py-1.5 text-xs font-semibold text-ink-800 disabled:opacity-40"
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={idx === orderedIds.length - 1}
                  onClick={() => move(idx, 1)}
                  aria-label="Chuyển xuống"
                  className="focus-ring rounded border border-border-interactive bg-surface-sunken px-2.5 py-1.5 text-xs font-semibold text-ink-800 disabled:opacity-40"
                >
                  ↓
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (step.inputType === "number_calc") {
    const strVal =
      typeof value === "number" ? String(value) : typeof value === "string" ? value : "";
    return (
      <div className="flex items-center gap-3">
        <input
          type="text"
          inputMode="decimal"
          value={strVal}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Nhập kết quả tính được…"
          className="field-input nums"
        />
        {step.unit && (
          <span className="shrink-0 rounded border border-border-passive bg-surface-sunken px-3.5 py-2.5 text-sm font-semibold text-ink-700">
            {step.unit}
          </span>
        )}
      </div>
    );
  }

  if (step.inputType === "short_text") {
    const textVal = typeof value === "string" ? value : "";
    const count = meaningfulCharCount(textVal);
    const minChars = step.minChars ?? DEFAULT_SHORT_TEXT_MIN_CHARS;
    return (
      <div className="space-y-1.5">
        <textarea
          rows={4}
          maxLength={(step.maxChars ?? 300) + 40}
          value={textVal}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Viết ngắn gọn theo đúng dữ kiện trong bảng…"
          className="field-input"
        />
        <div className="nums flex items-center justify-between text-xs font-semibold text-ink-500">
          <span>
            Ký tự có nghĩa: {count} / tối thiểu {minChars}
          </span>
          {step.maxChars && <span>Tối đa {step.maxChars}</span>}
        </div>
      </div>
    );
  }

  const minSec = step.minPaperConfirmSec ?? DEFAULT_PAPER_CONFIRM_MIN_SEC;
  const remainingSec = Math.max(0, minSec - timeSpentSec);
  const confirmed = value === true;
  return (
    <div className="space-y-3 rounded border border-border-passive bg-surface-page p-4">
      <p className="text-sm text-ink-700">
        Hãy lấy giấy nháp và bút vẽ nhanh phác thảo theo yêu cầu ở trên, sau đó đánh dấu xác nhận
        bên dưới.
      </p>
      <label className="flex cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => onChange(e.target.checked)}
          className="h-5 w-5 accent-brand-600"
        />
        <span className="text-sm font-semibold text-ink-900">
          Mình đã vẽ xong bản phác thảo trên giấy nháp
        </span>
      </label>
      {remainingSec > 0 && (
        <p className="nums text-xs font-semibold text-status-warning">
          Cần thêm {remainingSec} giây thao tác trên giấy trước khi hoàn tất bước này.
        </p>
      )}
    </div>
  );
}
