"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { WS_PENDING_EVENT } from "@/components/student/WorkSampleOfflineSync";
import { submitTaskAttemptAction } from "@/lib/actions/work-sample";
import {
  checkAntiSpamGuard,
  DEFAULT_PAPER_CONFIRM_MIN_SEC,
  DEFAULT_SHORT_TEXT_MIN_CHARS,
  evaluateStructuredStep,
  meaningfulCharCount,
  suggestCalibrationFromRubric,
} from "@/lib/work-samples/engine";
import {
  clearAttemptDraft,
  createInitialAttemptDraft,
  enqueuePendingTaskAttempt,
  listPendingTaskAttempts,
  loadAttemptDraft,
  saveAttemptDraft,
} from "@/lib/work-samples/offline-storage";
import type {
  AbandonReason,
  CalibrationOutcome,
  ExplorationTask,
  StepResponseValue,
  TaskAttempt,
  TaskStep,
} from "@/lib/work-samples/types";
import { WorkSampleFramingAndData } from "./WorkSampleDataBlocks";
import { WorkSamplePostTask } from "./WorkSamplePostTask";

const ABANDON_OPTIONS: { value: AbandonReason; label: string }[] = [
  { value: "interrupted_or_no_time", label: "Bận việc nhà / hết giờ, để lúc khác làm tiếp" },
  { value: "lost_interest_or_too_hard", label: "Thấy kiểu việc này khô khan hoặc quá khó với mình" },
  { value: "did_not_understand_prompt", label: "Đề bài hơi khó hiểu, chưa rõ phải làm gì" },
  { value: "technical_or_network_issue", label: "Mạng chập chờn hoặc điện thoại sắp hết pin" },
];

const CALIBRATION_BADGES: Record<
  CalibrationOutcome,
  { title: string; className: string }
> = {
  matched: {
    title: "Khớp hướng xử lý của người làm nghề",
    className: "border-status-success bg-status-success-wash text-status-success-deep",
  },
  partial: {
    title: "Khớp một phần hướng xử lý",
    className: "border-ochre-600 bg-status-warning-wash text-status-warning",
  },
  missed: {
    title: "Khác hướng xử lý — cơ hội tốt để xem góc nhìn người làm nghề",
    className: "border-terracotta-600 bg-terracotta-50 text-terracotta-700",
  },
};

const FRICTION_LABELS: { value: 1 | 2 | 3 | 4 | 5; label: string }[] = [
  { value: 1, label: "1 · Rất ngột ngạt, nhanh nản" },
  { value: 2, label: "2 · Hơi mệt, ít hứng thú" },
  { value: 3, label: "3 · Bình thường, làm được" },
  { value: 4, label: "4 · Khá cuốn, thích sự tỉ mỉ này" },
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

function isOpenOrPaperStep(step: TaskStep): boolean {
  return step.inputType === "short_text" || step.inputType === "offline_paper_confirm";
}

export function WorkSampleRunner({
  studentId,
  task,
  domainName,
  domainIcon,
  domainColorHex,
  allTasks,
  latestServerCompleted,
}: {
  studentId: string;
  task: ExplorationTask;
  domainName: string;
  domainIcon: string;
  domainColorHex: string;
  allTasks: ExplorationTask[];
  latestServerCompleted: TaskAttempt | null;
}) {
  const router = useRouter();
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
  // Cac buoc da bam "Nop & mo khoa modelAnswer"
  const [unlockedStepIds, setUnlockedStepIds] = useState<string[]>([]);
  const [phase, setPhase] = useState<"steps" | "reflection" | "post_task">("steps");
  const [completedViewAttempt, setCompletedViewAttempt] = useState<TaskAttempt | null>(null);
  const [queuedOffline, setQueuedOffline] = useState(false);
  const [showAbandonSheet, setShowAbandonSheet] = useState(false);
  const [restoredBanner, setRestoredBanner] = useState(false);

  // Reflection form states
  const [frictionTolerance, setFrictionTolerance] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [perceivedDifficulty, setPerceivedDifficulty] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [wouldTryAgain, setWouldTryAgain] = useState<boolean | null>(null);
  const [selectedMicroNextStep, setSelectedMicroNextStep] = useState(true);
  const [optionalNote, setOptionalNote] = useState("");
  const [reflectionError, setReflectionError] = useState<string | null>(null);

  // Khoi phuc ban nhap dang do hoac ban vua hoan thanh offline tu localStorage
  useEffect(() => {
    const savedDraft = loadAttemptDraft(studentId, task.id, task.version);
    if (savedDraft && savedDraft.status === "in_progress") {
      setAttempt(savedDraft);
      const answeredIds = task.steps
        .filter((s) => savedDraft.calibrationResults[s.id] !== undefined)
        .map((s) => s.id);
      setUnlockedStepIds(answeredIds);
      if (answeredIds.length >= task.steps.length) {
        setCurrentStepIdx(task.steps.length - 1);
        setPhase("reflection");
      } else {
        const firstIncomplete = task.steps.findIndex(
          (s) => savedDraft.calibrationResults[s.id] === undefined
        );
        setCurrentStepIdx(firstIncomplete >= 0 ? firstIncomplete : 0);
      }
      if (Object.keys(savedDraft.stepResponses).length > 0) {
        setRestoredBanner(true);
      }
      setHydrated(true);
      return;
    }

    const pendingCompleted = listPendingTaskAttempts(studentId).find(
      (a) => a.taskId === task.id && a.taskVersion === task.version && a.status === "completed"
    );
    if (pendingCompleted) {
      setCompletedViewAttempt(pendingCompleted);
      setQueuedOffline(true);
      setPhase("post_task");
      setHydrated(true);
      return;
    }

    if (latestServerCompleted) {
      setCompletedViewAttempt(latestServerCompleted);
      setQueuedOffline(false);
      setPhase("post_task");
      setHydrated(true);
      return;
    }

    // Khoi tao ordered_list mac dinh neu buoc 1 la ordered_list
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
  }, [latestServerCompleted, studentId, task]);

  const currentStep = task.steps[currentStepIdx]!;

  // Giu bo dem thoi gian trong ref thay vi setAttempt moi giay: tranh re-render ca 1.143 dong
  // va JSON.stringify + localStorage.setItem lien tuc moi giay tren dien thoai yeu.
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

  // Luu nhap debounce 500ms khi attempt thay doi o trang thai in_progress
  useEffect(() => {
    if (!hydrated || phase === "post_task" || attempt.status !== "in_progress") return;
    const t = window.setTimeout(() => {
      saveAttemptDraft({
        ...attemptRef.current,
        totalActiveSec: timingRef.current.totalActiveSec,
        timeSpentPerStepSec: { ...timingRef.current.timeSpentPerStepSec },
      });
    }, 500);
    return () => window.clearTimeout(t);
  }, [attempt, hydrated, phase]);

  // Dong ho do thoi gian thuc te tung buoc (tam dung khi tat man hinh / chuyen tab)
  useEffect(() => {
    if (!hydrated || phase !== "steps") return;
    const stepId = currentStep.id;
    let ticksSinceSave = 0;
    const flushDraft = () => {
      if (attemptRef.current.status !== "in_progress") return;
      saveAttemptDraft({
        ...attemptRef.current,
        totalActiveSec: timingRef.current.totalActiveSec,
        timeSpentPerStepSec: { ...timingRef.current.timeSpentPerStepSec },
      });
    };
    const timer = window.setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      timingRef.current.totalActiveSec += 1;
      timingRef.current.timeSpentPerStepSec[stepId] = (timingRef.current.timeSpentPerStepSec[stepId] ?? 0) + 1;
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
  }, [currentStep.id, hydrated, phase]);

  function startFreshAttempt() {
    clearAttemptDraft(studentId, task.id, task.version);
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
    setUnlockedStepIds([]);
    setCurrentStepIdx(0);
    setCompletedViewAttempt(null);
    setQueuedOffline(false);
    setRestoredBanner(false);
    setFrictionTolerance(null);
    setPerceivedDifficulty(null);
    setWouldTryAgain(null);
    setSelectedMicroNextStep(true);
    setOptionalNote("");
    setPhase("steps");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const stepResponse = attempt.stepResponses[currentStep.id] ?? null;
  const stepTimeSec = attempt.timeSpentPerStepSec[currentStep.id] ?? 0;
  const isStepUnlocked = unlockedStepIds.includes(currentStep.id);
  const stepCalibration = attempt.calibrationResults[currentStep.id] ?? null;
  const antiSpam = useMemo(
    () => checkAntiSpamGuard(currentStep, stepResponse, stepTimeSec),
    [currentStep, stepResponse, stepTimeSec]
  );

  const rubricSuggestion = useMemo(() => {
    const checks = currentStep.modelAnswer.rubricChecks ?? [];
    const currentChecks = attempt.rubricCheckResults[currentStep.id] ?? {};
    return suggestCalibrationFromRubric(checks, currentChecks);
  }, [attempt.rubricCheckResults, currentStep]);

  function updateStepResponse(val: StepResponseValue) {
    if (isStepUnlocked) return; // Khoa dap an sau khi da mo modelAnswer de giu dung tin hieu
    setAttempt((prev) => ({
      ...prev,
      stepResponses: { ...prev.stepResponses, [currentStep.id]: val },
    }));
  }

  function revealHint() {
    setAttempt((prev) => {
      if (prev.usedHintStepIds.includes(currentStep.id)) return prev;
      return {
        ...prev,
        usedHintStepIds: [...prev.usedHintStepIds, currentStep.id],
      };
    });
  }

  function handleUnlockModelAnswer() {
    if (!antiSpam.ok) return;
    setUnlockedStepIds((prev) => (prev.includes(currentStep.id) ? prev : [...prev, currentStep.id]));

    const autoOutcome = evaluateStructuredStep(currentStep, stepResponse);
    if (autoOutcome !== null) {
      setAttempt((prev) => ({
        ...prev,
        calibrationResults: { ...prev.calibrationResults, [currentStep.id]: autoOutcome },
      }));
    }
  }

  function handleToggleRubric(rubricId: string, val: boolean) {
    setAttempt((prev) => {
      const nextStepRubric = {
        ...(prev.rubricCheckResults[currentStep.id] ?? {}),
        [rubricId]: val,
      };
      const checks = currentStep.modelAnswer.rubricChecks ?? [];
      const suggestion = suggestCalibrationFromRubric(checks, nextStepRubric);
      const nextCalibration = { ...prev.calibrationResults };
      if (suggestion.complete && suggestion.suggested) {
        nextCalibration[currentStep.id] = suggestion.suggested;
      } else {
        delete nextCalibration[currentStep.id];
      }
      return {
        ...prev,
        rubricCheckResults: {
          ...prev.rubricCheckResults,
          [currentStep.id]: nextStepRubric,
        },
        calibrationResults: nextCalibration,
      };
    });
  }

  function handleSelectManualCalibration(outcome: CalibrationOutcome) {
    if (!rubricSuggestion.complete) return;
    setAttempt((prev) => ({
      ...prev,
      calibrationResults: { ...prev.calibrationResults, [currentStep.id]: outcome },
    }));
  }

  function handleAdvanceStep() {
    if (!stepCalibration) return;
    if (currentStepIdx + 1 < task.steps.length) {
      setCurrentStepIdx((idx) => idx + 1);
    } else {
      setPhase("reflection");
    }
  }

  async function persistFinalAttempt(finalAttempt: TaskAttempt): Promise<boolean> {
    const online = typeof navigator === "undefined" ? true : navigator.onLine;
    if (online) {
      try {
        const res = await submitTaskAttemptAction(finalAttempt);
        if (res.ok) {
          clearAttemptDraft(studentId, task.id, task.version);
          return false; // synced directly
        }
      } catch {
        // roi xuong nhanh offline
      }
    }
    enqueuePendingTaskAttempt(finalAttempt);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(WS_PENDING_EVENT));
    }
    return true; // queued offline
  }

  function handleCompleteReflection() {
    setReflectionError(null);
    if (!frictionTolerance || !perceivedDifficulty || wouldTryAgain === null) {
      setReflectionError("Em chọn đủ cảm nhận ma sát nghề, độ khó và ý muốn thử lại trước khi hoàn tất nhé.");
      return;
    }

    const finalAttempt: TaskAttempt = {
      ...attempt,
      totalActiveSec: timingRef.current.totalActiveSec,
      timeSpentPerStepSec: { ...timingRef.current.timeSpentPerStepSec },
      status: "completed",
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
      const wasQueued = await persistFinalAttempt(finalAttempt);
      setCompletedViewAttempt(finalAttempt);
      setQueuedOffline(wasQueued);
      setPhase("post_task");
      window.scrollTo({ top: 0, behavior: "smooth" });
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
        <p className="text-sm font-semibold text-ink-500">Đang mở bài trải nghiệm nghề...</p>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header nhiem vu */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge colorHex={domainColorHex}>
            {domainIcon} {domainName}
          </Badge>
          <span className="nums text-xs font-extrabold text-ink-500">
            ~{task.estimatedMinutes} phút · Bản v{task.version}
          </span>
        </div>
        <h1 className="balance text-2xl font-extrabold tracking-[-0.025em] text-ink-900">
          {task.title}
        </h1>
      </div>

      {phase === "post_task" && completedViewAttempt ? (
        <WorkSamplePostTask
          task={task}
          attempt={completedViewAttempt}
          allTasks={allTasks}
          queuedOffline={queuedOffline}
          onRetryFresh={startFreshAttempt}
        />
      ) : (
        <>
          {restoredBanner && (
            <Card className="animate-clay-rise flex flex-wrap items-center justify-between gap-2 bg-brand-50 px-4 py-3">
              <p className="text-sm font-semibold text-brand-800">
                Đã khôi phục bản nháp em đang làm dở trên máy này.
              </p>
              <button
                type="button"
                onClick={startFreshAttempt}
                className="text-xs font-extrabold text-brand-700 underline"
              >
                Làm lại từ đầu
              </button>
            </Card>
          )}

          <WorkSampleFramingAndData task={task} defaultExpanded={phase === "steps"} />

          {/* Thanh tien do buoc */}
          <div className="clay above-grain px-4 py-3">
            <div className="flex items-center justify-between text-xs font-extrabold text-ink-600">
              <span>
                {phase === "steps"
                  ? `Bước ${currentStepIdx + 1} / ${task.steps.length}`
                  : "Bước cuối · Tự chiêm nghiệm cảm giác nghề"}
              </span>
              <span className="text-brand-700">✓ Tự lưu nháp offline</span>
            </div>
            <div className="mt-2 grid grid-cols-5 gap-1.5" aria-hidden>
              {task.steps.map((s, idx) => {
                const done = attempt.calibrationResults[s.id] !== undefined;
                const active = phase === "steps" && idx === currentStepIdx;
                return (
                  <span
                    key={s.id}
                    className={`h-2 rounded-full ${
                      done
                        ? "bg-brand-600"
                        : active
                          ? "bg-ochre-500"
                          : "bg-clay-sunken border border-clay-line"
                    }`}
                  />
                );
              })}
              <span
                className={`h-2 rounded-full ${
                  phase === "reflection"
                    ? "bg-ochre-500"
                    : "bg-clay-sunken border border-clay-line"
                }`}
              />
            </div>
          </div>

          {phase === "steps" ? (
            <Card className="animate-clay-rise space-y-5 p-5">
              <div className="space-y-1.5">
                <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-brand-700">
                  Bước {currentStep.order} / {task.steps.length}
                </p>
                <CardTitle>{currentStep.title}</CardTitle>
                <p className="pretty text-sm font-semibold leading-relaxed text-ink-800">
                  {currentStep.prompt}
                </p>
              </div>

              {/* Goi y tuy chon (Hint Separation) */}
              {currentStep.hint && (
                <div>
                  {attempt.usedHintStepIds.includes(currentStep.id) ? (
                    <div className="rounded-clay-sm border border-brand-300 bg-brand-50 p-3.5">
                      <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-brand-700">
                        💡 Gợi ý cách làm (không trừ điểm phù hợp)
                      </p>
                      <p className="pretty mt-1 text-sm font-medium leading-relaxed text-ink-800">
                        {currentStep.hint}
                      </p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={revealHint}
                      className="focus-ring rounded-clay-sm border border-clay-line bg-clay-sunken px-3.5 py-2 text-xs font-extrabold text-brand-700 hover:bg-brand-50"
                    >
                      💡 Chưa rõ cách tính / cách đối chiếu? Xem gợi ý
                    </button>
                  )}
                </div>
              )}

              {/* O nhap lieu theo 6 inputType */}
              <StepInputControl
                step={currentStep}
                value={stepResponse}
                disabled={isStepUnlocked}
                timeSpentSec={stepTimeSec}
                onChange={updateStepResponse}
              />

              {/* Mo khoa modelAnswer */}
              {!isStepUnlocked ? (
                <div className="space-y-2.5 pt-1">
                  {!antiSpam.ok && antiSpam.reason && (
                    <p className="text-xs font-semibold text-ink-500">{antiSpam.reason}</p>
                  )}
                  <Button
                    type="button"
                    variant="primary"
                    disabled={!antiSpam.ok}
                    onClick={handleUnlockModelAnswer}
                    className="w-full"
                  >
                    Chốt câu trả lời & đối chiếu cách làm
                  </Button>
                </div>
              ) : (
                <div className="animate-clay-rise space-y-4 border-t border-clay-line pt-4">
                  {/* Ket qua tu dong cho buoc cau truc */}
                  {!isOpenOrPaperStep(currentStep) && stepCalibration && (
                    <div
                      className={`rounded-clay-sm border p-3.5 ${CALIBRATION_BADGES[stepCalibration].className}`}
                    >
                      <p className="text-xs font-extrabold uppercase tracking-[0.06em]">
                        Đối chiếu tự động (không tính điểm đậu/trượt)
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold">
                        {CALIBRATION_BADGES[stepCalibration].title}
                      </p>
                    </div>
                  )}

                  {/* Model Answer */}
                  <div className="space-y-3 rounded-clay-sm border border-clay-line bg-clay-bg p-4">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-brand-700">
                        Một cách xử lý chuẩn của người làm nghề
                      </p>
                      <p className="pretty mt-1 text-sm font-bold leading-relaxed text-ink-900">
                        {currentStep.modelAnswer.summary}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-ink-500">
                        Vì sao người làm nghề xử lý như vậy?
                      </p>
                      <p className="pretty mt-0.5 text-sm font-medium leading-relaxed text-ink-800">
                        {currentStep.modelAnswer.expertReasoning}
                      </p>
                    </div>
                    <div className="rounded-clay-sm border border-clay-line bg-clay-surface p-3">
                      <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-terracotta-700">
                        Bẫy nhầm lẫn thường gặp
                      </p>
                      <p className="pretty mt-0.5 text-sm font-medium leading-relaxed text-ink-700">
                        {currentStep.modelAnswer.commonMistake}
                      </p>
                    </div>
                  </div>

                  {/* Rubric Checklist bat buoc cho buoc mo / giay nhap */}
                  {isOpenOrPaperStep(currentStep) && currentStep.modelAnswer.rubricChecks && (
                    <div className="space-y-3 rounded-clay-sm border border-brand-300 bg-brand-50 p-4">
                      <div>
                        <p className="text-xs font-extrabold uppercase tracking-[0.06em] text-brand-800">
                          Tự kiểm nhanh theo {currentStep.modelAnswer.rubricChecks.length} tiêu chí nghề
                        </p>
                        <p className="text-xs font-medium text-ink-600">
                          Chọn Có hoặc Không cho từng ý bên dưới trước khi sang bước tiếp theo:
                        </p>
                      </div>

                      <div className="space-y-2.5">
                        {currentStep.modelAnswer.rubricChecks.map((rc) => {
                          const currentVal = attempt.rubricCheckResults[currentStep.id]?.[rc.id];
                          return (
                            <div
                              key={rc.id}
                              className="rounded-clay-sm border border-clay-line bg-clay-surface p-3"
                            >
                              <p className="pretty text-sm font-semibold text-ink-900">{rc.label}</p>
                              <div className="mt-2 flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleToggleRubric(rc.id, true)}
                                  className={`focus-ring flex-1 rounded-clay-sm border px-3 py-2 text-sm font-bold ${
                                    currentVal === true
                                      ? "border-brand-700 bg-brand-600 text-white"
                                      : "border-clay-line bg-clay-bg text-ink-800 hover:bg-brand-50"
                                  }`}
                                >
                                  ✓ Có
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleRubric(rc.id, false)}
                                  className={`focus-ring flex-1 rounded-clay-sm border px-3 py-2 text-sm font-bold ${
                                    currentVal === false
                                      ? "border-terracotta-700 bg-terracotta-600 text-white"
                                      : "border-clay-line bg-clay-bg text-ink-800 hover:bg-terracotta-50"
                                  }`}
                                >
                                  ✕ Chưa có
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {rubricSuggestion.complete && rubricSuggestion.suggested && (
                        <div className="space-y-2 border-t border-brand-200 pt-3">
                          <p className="text-xs font-extrabold text-brand-800">
                            Đạt {rubricSuggestion.passedCount}/{rubricSuggestion.totalCount} tiêu chí — Mức tự hiệu chuẩn gợi ý:
                          </p>
                          <div className="grid grid-cols-3 gap-2">
                            {(
                              [
                                { id: "matched", label: "Đạt đủ" },
                                { id: "partial", label: "Đạt một phần" },
                                { id: "missed", label: "Chưa đạt" },
                              ] as const
                            ).map((opt) => {
                              const selected = stepCalibration === opt.id;
                              const isSuggested = rubricSuggestion.suggested === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => handleSelectManualCalibration(opt.id)}
                                  className={`focus-ring rounded-clay-sm border px-2.5 py-2 text-xs font-extrabold ${
                                    selected
                                      ? "border-brand-800 bg-brand-600 text-white"
                                      : "border-clay-line bg-clay-surface text-ink-700"
                                  }`}
                                >
                                  {opt.label}
                                  {isSuggested ? " (Gợi ý)" : ""}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex flex-col gap-2 sm:flex-row">
                    {currentStepIdx > 0 && (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setCurrentStepIdx((i) => Math.max(0, i - 1))}
                      >
                        ← Xem lại bước trước
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="primary"
                      disabled={!stepCalibration}
                      onClick={handleAdvanceStep}
                      className="flex-1"
                    >
                      {currentStepIdx + 1 < task.steps.length
                        ? `Sang bước ${currentStepIdx + 2} →`
                        : "Sang bước tự chiêm nghiệm →"}
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          ) : (
            /* Phase Reflection */
            <Card className="animate-clay-rise space-y-5 p-5">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-brand-700">
                  Bước khép lại · Chiêm nghiệm cảm giác làm nghề
                </p>
                <CardTitle className="mt-1">{task.frictionPrompt}</CardTitle>
              </div>

              <div className="space-y-2">
                {FRICTION_LABELS.map((opt) => {
                  const selected = frictionTolerance === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setFrictionTolerance(opt.value)}
                      className={`focus-ring flex w-full items-center justify-between rounded-clay-sm border px-4 py-3 text-left text-sm font-bold ${
                        selected
                          ? "border-brand-700 bg-brand-100 text-brand-900"
                          : "border-clay-line bg-clay-surface text-ink-800 hover:bg-clay-sunken"
                      }`}
                    >
                      <span>{opt.label}</span>
                      {selected && <span aria-hidden>✓</span>}
                    </button>
                  );
                })}
              </div>

              <div>
                <p className="text-sm font-bold text-ink-900">
                  Em thấy độ khó của 4 bước vừa rồi ở mức nào?
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {DIFFICULTY_LABELS.map((opt) => {
                    const selected = perceivedDifficulty === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPerceivedDifficulty(opt.value)}
                        className={`focus-ring rounded-clay-sm border px-3 py-2.5 text-xs font-extrabold ${
                          selected
                            ? "border-brand-700 bg-brand-100 text-brand-900"
                            : "border-clay-line bg-clay-surface text-ink-700 hover:bg-clay-sunken"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-sm font-bold text-ink-900">
                  Nếu có một bài mô phỏng nâng cao hơn của nhóm nghề này, em có muốn thử tiếp không?
                </p>
                <div className="mt-2 flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setWouldTryAgain(true)}
                    className={`focus-ring flex-1 rounded-clay-sm border px-4 py-3 text-sm font-bold ${
                      wouldTryAgain === true
                        ? "border-brand-700 bg-brand-100 text-brand-900"
                        : "border-clay-line bg-clay-surface text-ink-800"
                    }`}
                  >
                    Có, muốn thử thêm
                  </button>
                  <button
                    type="button"
                    onClick={() => setWouldTryAgain(false)}
                    className={`focus-ring flex-1 rounded-clay-sm border px-4 py-3 text-sm font-bold ${
                      wouldTryAgain === false
                        ? "border-terracotta-600 bg-terracotta-50 text-terracotta-700"
                        : "border-clay-line bg-clay-surface text-ink-800"
                    }`}
                  >
                    Chưa, muốn đổi nghề khác
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-clay-sm border border-clay-line bg-clay-bg p-3.5">
                <input
                  type="checkbox"
                  checked={selectedMicroNextStep}
                  onChange={(e) => setSelectedMicroNextStep(e.target.checked)}
                  className="mt-1 h-5 w-5 accent-brand-600"
                />
                <span className="space-y-1">
                  <span className="block text-xs font-extrabold uppercase tracking-[0.06em] text-brand-700">
                    Đánh dấu thử bước nhỏ trong tuần
                  </span>
                  <span className="pretty block text-sm font-medium leading-relaxed text-ink-800">
                    {task.postTaskLoop.microNextStep}
                  </span>
                </span>
              </label>

              <div>
                <label htmlFor="ws-optional-note" className="block text-sm font-bold text-ink-900">
                  Ghi chú thêm cho riêng em (không bắt buộc)
                </label>
                <textarea
                  id="ws-optional-note"
                  rows={2}
                  maxLength={500}
                  value={optionalNote}
                  onChange={(e) => setOptionalNote(e.target.value)}
                  placeholder="Điều làm em thích nhất hoặc mệt nhất ở bài này..."
                  className="focus-ring mt-1.5 w-full rounded-clay-sm border border-clay-line bg-clay-surface px-3.5 py-2.5 text-sm font-medium text-ink-900 placeholder:text-ink-hint"
                />
              </div>

              {reflectionError && (
                <p role="alert" className="text-sm font-bold text-status-error">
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
                  {isPending ? "Đang lưu..." : "Hoàn thành & xem lộ trình phân luồng"}
                </Button>
              </div>
            </Card>
          )}

          {/* Luong thoat giua chung 1 cham (Abandonment Ambiguity Mitigation) */}
          <div className="pt-1">
            {!showAbandonSheet ? (
              <button
                type="button"
                onClick={() => setShowAbandonSheet(true)}
                className="text-xs font-bold text-ink-500 underline hover:text-ink-800"
              >
                Cần dừng ngang bài này?
              </button>
            ) : (
              <Card className="animate-clay-rise space-y-3 border-clay-line bg-clay-sunken p-4">
                <p className="text-sm font-bold text-ink-900">
                  Không sao cả! Em chọn nhanh lý do dừng để hệ thống không hiểu nhầm nhé:
                </p>
                <div className="space-y-2">
                  {ABANDON_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={isPending}
                      onClick={() => handleAbandon(opt.value)}
                      className="focus-ring block w-full rounded-clay-sm border border-clay-line bg-clay-surface px-3.5 py-2.5 text-left text-sm font-semibold text-ink-800 hover:bg-brand-50"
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
                    className="text-xs font-bold text-ink-500 underline"
                  >
                    Bỏ qua, thoát luôn
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAbandonSheet(false)}
                    className="text-xs font-extrabold text-brand-700"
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
  disabled,
  timeSpentSec,
  onChange,
}: {
  step: TaskStep;
  value: StepResponseValue;
  disabled: boolean;
  timeSpentSec: number;
  onChange: (next: StepResponseValue) => void;
}) {
  if (step.inputType === "single_choice") {
    return (
      <div className="space-y-2.5">
        {(step.options ?? []).map((opt) => {
          const selected = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange(opt.id)}
              className={`focus-ring flex w-full items-start gap-3 rounded-clay-sm border p-3.5 text-left text-sm font-semibold leading-relaxed transition-colors ${
                selected
                  ? "border-brand-700 bg-brand-100 text-brand-900"
                  : "border-clay-line bg-clay-surface text-ink-800 hover:bg-clay-sunken"
              } ${disabled ? "opacity-85" : ""}`}
            >
              <span
                className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border text-xs font-extrabold ${
                  selected
                    ? "border-brand-800 bg-brand-600 text-white"
                    : "border-ink-300 bg-clay-bg text-transparent"
                }`}
                aria-hidden
              >
                ✓
              </span>
              <span className="pretty">{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (step.inputType === "multi_select") {
    const selectedIds = Array.isArray(value) ? value : [];
    const toggle = (id: string) => {
      if (selectedIds.includes(id)) {
        onChange(selectedIds.filter((x) => x !== id));
      } else {
        onChange([...selectedIds, id]);
      }
    };
    return (
      <div className="space-y-2.5">
        {(step.options ?? []).map((opt) => {
          const checked = selectedIds.includes(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() => toggle(opt.id)}
              className={`focus-ring flex w-full items-start gap-3 rounded-clay-sm border p-3.5 text-left text-sm font-semibold leading-relaxed ${
                checked
                  ? "border-brand-700 bg-brand-100 text-brand-900"
                  : "border-clay-line bg-clay-surface text-ink-800 hover:bg-clay-sunken"
              }`}
            >
              <span
                className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border text-xs font-extrabold ${
                  checked
                    ? "border-brand-800 bg-brand-600 text-white"
                    : "border-ink-300 bg-clay-bg text-transparent"
                }`}
                aria-hidden
              >
                ✓
              </span>
              <span className="pretty">{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (step.inputType === "ordered_list") {
    const options = step.options ?? [];
    const orderedIds =
      Array.isArray(value) && value.length === options.length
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
              className="flex items-center justify-between gap-2 rounded-clay-sm border border-clay-line bg-clay-surface p-3"
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="nums grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-extrabold text-brand-800">
                  {idx + 1}
                </span>
                <span className="pretty text-sm font-semibold text-ink-800">{opt.label}</span>
              </div>
              {!disabled && (
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => move(idx, -1)}
                    aria-label="Chuyển lên"
                    className="focus-ring rounded border border-clay-line bg-clay-sunken px-2.5 py-1.5 text-xs font-extrabold text-ink-800 disabled:opacity-40"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={idx === orderedIds.length - 1}
                    onClick={() => move(idx, 1)}
                    aria-label="Chuyển xuống"
                    className="focus-ring rounded border border-clay-line bg-clay-sunken px-2.5 py-1.5 text-xs font-extrabold text-ink-800 disabled:opacity-40"
                  >
                    ↓
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  if (step.inputType === "number_calc") {
    const strVal = typeof value === "number" ? String(value) : typeof value === "string" ? value : "";
    return (
      <div className="flex items-center gap-3">
        <input
          type="text"
          inputMode="decimal"
          disabled={disabled}
          value={strVal}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Nhập kết quả tính được..."
          className="focus-ring nums w-full rounded-clay-sm border border-clay-line bg-clay-surface px-4 py-3 text-base font-bold text-ink-900 placeholder:text-ink-hint disabled:bg-clay-sunken"
        />
        {step.unit && (
          <span className="shrink-0 rounded-clay-sm border border-clay-line bg-clay-sunken px-3.5 py-3 text-sm font-extrabold text-ink-700">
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
          disabled={disabled}
          maxLength={(step.maxChars ?? 300) + 40}
          value={textVal}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Viết ngắn gọn theo đúng dữ kiện trong bảng..."
          className="focus-ring w-full rounded-clay-sm border border-clay-line bg-clay-surface px-4 py-3 text-sm font-medium leading-relaxed text-ink-900 placeholder:text-ink-hint disabled:bg-clay-sunken"
        />
        <div className="nums flex items-center justify-between text-xs font-bold text-ink-500">
          <span>
            Ký tự có nghĩa: {count} / tối thiểu {minChars}
          </span>
          {step.maxChars && <span>Tối đa {step.maxChars}</span>}
        </div>
      </div>
    );
  }

  // offline_paper_confirm
  const minSec = step.minPaperConfirmSec ?? DEFAULT_PAPER_CONFIRM_MIN_SEC;
  const remainingSec = Math.max(0, minSec - timeSpentSec);
  const confirmed = value === true;
  return (
    <div className="space-y-3 rounded-clay-sm border border-clay-line bg-clay-bg p-4">
      <p className="text-sm font-medium text-ink-700">
        Hãy lấy giấy nháp và bút vẽ nhanh phác thảo theo yêu cầu ở trên, sau đó đánh dấu xác nhận bên dưới.
      </p>
      <label className="flex cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          disabled={disabled}
          checked={confirmed}
          onChange={(e) => onChange(e.target.checked)}
          className="h-5 w-5 accent-brand-600"
        />
        <span className="text-sm font-bold text-ink-900">
          Mình đã vẽ xong bản phác thảo trên giấy nháp
        </span>
      </label>
      {remainingSec > 0 && (
        <p className="nums text-xs font-bold text-status-warning">
          Cần thêm {remainingSec} giây thao tác trên giấy trước khi mở bảng tự kiểm.
        </p>
      )}
    </div>
  );
}
