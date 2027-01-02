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
  ExitReason,
  NextStepChoice,
  StepResponseValue,
  TaskAttempt,
  TaskInteractionEvent,
  WorkstationPerformanceMetrics,
} from "@/lib/work-samples/types";
import { getWorkstationSpec } from "@/lib/work-samples/workstations";
import { WorkSampleFramingAndData } from "./WorkSampleDataBlocks";
import { WorkSamplePostTask } from "./WorkSamplePostTask";
import { WorkSampleWidget } from "./WorkSampleWidget";
import { WorkstationWorkbench, type WorkbenchSimResult } from "./WorkstationWorkbench";

const ABANDON_OPTIONS: { value: AbandonReason; label: string }[] = [
  { value: "mismatch_work_style", label: "Chưa hợp kiểu việc này" },
  { value: "prompt_too_long_or_unclear", label: "Đề hơi dài, khó hiểu" },
  { value: "tired_or_busy", label: "Hôm nay em bận hoặc mệt" },
  { value: "technical_or_network_issue", label: "Mạng yếu / lỗi máy" },
];

const EXIT_REASON_OPTIONS: { value: ExitReason; label: string }[] = [
  { value: "mismatch_work_style", label: "Chưa hợp kiểu việc này" },
  { value: "prompt_too_long_or_unclear", label: "Đề hơi dài, khó hiểu" },
  { value: "tired_or_busy", label: "Hôm nay em bận hoặc mệt" },
  { value: "technical_or_network_issue", label: "Mạng yếu / lỗi máy" },
];

const NEXT_STEP_OPTIONS: { value: NextStepChoice; label: string; hint: string }[] = [
  {
    value: "try_more_harder",
    label: "Thử thêm 1 ca khó hơn cùng kiểu việc này",
    hint: "Tín hiệu muốn đào sâu nhóm nghề này",
  },
  {
    value: "switch_domain",
    label: "Đổi sang kiểu việc khác",
    hint: "Muốn thử nhóm nghề khác để so sánh",
  },
  {
    value: "stop_today",
    label: "Hôm nay dừng ở đây",
    hint: "Nghỉ ngơi, không ảnh hưởng đánh giá nghề",
  },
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
  recPolicy = null,
  recPropensity = null,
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
  recPolicy?: string | null;
  recPropensity?: number | null;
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

  // Reflection form states (3 one-tap questions per explicit UI minimization spec)
  const [frictionTolerance, setFrictionTolerance] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [fitOptionId, setFitOptionId] = useState<"energized" | "neutral" | "drained" | undefined>(undefined);
  const [fitWeight, setFitWeight] = useState<number | undefined>(undefined);
  const [perceivedDifficulty, setPerceivedDifficulty] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [wouldTryAgain, setWouldTryAgain] = useState<boolean | null>(null);
  const [completionExitReason, setCompletionExitReason] = useState<ExitReason | null>(null);
  const [nextStepChoice, setNextStepChoice] = useState<NextStepChoice | null>(null);
  const [mostEnergizingFacet, setMostEnergizingFacet] = useState<string | null>(null);
  const [mostDrainingFacet, setMostDrainingFacet] = useState<string | null>(null);
  const [reflectionError, setReflectionError] = useState<string | null>(null);

  // Workstation v3.1 state (tach bach thao tac mo phong voi hung thu nghe)
  const workstation = useMemo(() => getWorkstationSpec(task.id), [task.id]);
  const [deskTab, setDeskTab] = useState<"workbench" | "inbox" | "dossier">("workbench");
  const [wsMetrics, setWsMetrics] = useState<WorkstationPerformanceMetrics>({
    simulationRuns: 0,
    stressTestPassed: null,
    inboxTwistViewed: false,
    interactionsCompleted: 0,
  });
  const interactionEventsRef = useRef<TaskInteractionEvent[]>([]);

  function pushInteractionEvent(
    eventType: TaskInteractionEvent["eventType"],
    meta: Record<string, string | number | boolean | null> = {}
  ) {
    if (interactionEventsRef.current.length >= 180) return;
    interactionEventsRef.current.push({
      eventId: makeUuid(),
      attemptId: attempt.attemptId,
      userId: studentId,
      taskId: task.id,
      taskVersion: task.version,
      eventType,
      stepId: task.steps[currentStepIdx]?.id ?? null,
      durationMs: null,
      meta,
      occurredAt: new Date().toISOString(),
    });
  }

  function handleWorkbenchSimRun(result: WorkbenchSimResult) {
    setWsMetrics((prev) => ({
      ...prev,
      simulationRuns: prev.simulationRuns + 1,
      stressTestPassed: result.passed ?? prev.stressTestPassed,
      interactionsCompleted: Math.max(prev.interactionsCompleted, result.interactionsCompleted),
    }));
    pushInteractionEvent("workbench_simulated", {
      passed: result.passed,
      interactions: result.interactionsCompleted,
    });
  }

  function handleOpenInboxTab() {
    setDeskTab("inbox");
    const hasTwist = Boolean(
      workstation?.inboxMessages.some((m) => m.urgent && currentStepIdx >= m.unlockAtStepIndex)
    );
    if (hasTwist && !wsMetrics.inboxTwistViewed) {
      setWsMetrics((prev) => ({ ...prev, inboxTwistViewed: true }));
      pushInteractionEvent("twist_viewed", { stepIdx: currentStepIdx });
    }
  }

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
    fresh.stepDurationsMs = task.steps.map(() => 0);
    fresh.hintClicksPerStep = task.steps.map(() => 0);
    fresh.hintTimeToClickMs = task.steps.map(() => null);
    fresh.revisionCount = 0;
    fresh.recPolicy = recPolicy;
    fresh.recPropensity = recPropensity;
    for (const s of task.steps) {
      if (s.inputType === "ordered_list" && s.options) {
        fresh.stepResponses[s.id] = s.options.map((o) => o.id);
      }
    }
    setAttempt(fresh);
    setHydrated(true);
  }, [latestServerCompleted, normalizedCode, recPolicy, recPropensity, studentId, task]);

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
  const stepCount = task.steps.length;

  const initStepDurations = (a: TaskAttempt): number[] =>
    a.stepDurationsMs && a.stepDurationsMs.length === stepCount
      ? a.stepDurationsMs.map((v) => Math.max(0, Math.round(v)))
      : task.steps.map((s) => Math.max(0, Math.round((a.timeSpentPerStepSec[s.id] ?? 0) * 1000)));
  const initHintClicks = (a: TaskAttempt): number[] =>
    a.hintClicksPerStep && a.hintClicksPerStep.length === stepCount
      ? a.hintClicksPerStep.map((v) => Math.max(0, Math.round(v)))
      : task.steps.map((s) => (a.usedHintStepIds.includes(s.id) ? 1 : 0));
  const initHintLatency = (a: TaskAttempt): (number | null)[] =>
    a.hintTimeToClickMs && a.hintTimeToClickMs.length === stepCount
      ? [...a.hintTimeToClickMs]
      : task.steps.map(() => null);

  const timingRef = useRef<{
    totalActiveSec: number;
    timeSpentPerStepSec: Record<string, number>;
    stepDurationsMs: number[];
    hintClicksPerStep: number[];
    hintTimeToClickMs: (number | null)[];
    revisionCount: number;
    offlineEventCount: number;
    visibilityHiddenCount: number;
    stepTouched: Record<string, boolean>;
    lastTextEditMs: Record<string, number>;
    lastTickNowMs: number | null;
  }>({
    totalActiveSec: attempt.totalActiveSec,
    timeSpentPerStepSec: { ...attempt.timeSpentPerStepSec },
    stepDurationsMs: initStepDurations(attempt),
    hintClicksPerStep: initHintClicks(attempt),
    hintTimeToClickMs: initHintLatency(attempt),
    revisionCount: attempt.revisionCount ?? 0,
    offlineEventCount: attempt.offlineEventCount ?? 0,
    visibilityHiddenCount: attempt.visibilityHiddenCount ?? 0,
    stepTouched: {},
    lastTextEditMs: {},
    lastTickNowMs: null,
  });

  useEffect(() => {
    const initiallyOffline = typeof navigator !== "undefined" && navigator.onLine === false ? 1 : 0;
    timingRef.current = {
      totalActiveSec: attempt.totalActiveSec,
      timeSpentPerStepSec: { ...attempt.timeSpentPerStepSec },
      stepDurationsMs: initStepDurations(attempt),
      hintClicksPerStep: initHintClicks(attempt),
      hintTimeToClickMs: initHintLatency(attempt),
      revisionCount: attempt.revisionCount ?? 0,
      offlineEventCount: Math.max(attempt.offlineEventCount ?? 0, initiallyOffline),
      visibilityHiddenCount: attempt.visibilityHiddenCount ?? 0,
      stepTouched: {},
      lastTextEditMs: {},
      lastTickNowMs: null,
    };
  }, [attempt.attemptId]); // eslint-disable-line react-hooks/exhaustive-deps

  const snapshotTelemetry = () => {
    const tr = timingRef.current;
    const totalMs = tr.stepDurationsMs.reduce((s, v) => s + v, 0);
    const totalActiveSec = Math.max(tr.totalActiveSec, Math.round(totalMs / 1000));
    const timeSpentPerStepSec: Record<string, number> = { ...tr.timeSpentPerStepSec };
    task.steps.forEach((s, i) => {
      timeSpentPerStepSec[s.id] = Math.floor((tr.stepDurationsMs[i] ?? 0) / 1000);
    });
    return {
      totalActiveSec,
      timeSpentPerStepSec,
      stepDurationsMs: tr.stepDurationsMs.map((v) => Math.max(0, Math.round(v))),
      hintClicksPerStep: tr.hintClicksPerStep.map((v) => Math.max(0, Math.round(v))),
      hintTimeToClickMs: tr.hintTimeToClickMs.map((v) =>
        typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v) : null
      ),
      revisionCount: Math.max(0, Math.round(tr.revisionCount)),
      offlineEventCount: Math.max(0, Math.round(tr.offlineEventCount)),
      visibilityHiddenCount: Math.max(0, Math.round(tr.visibilityHiddenCount)),
    };
  };

  // Luu nhap debounce 500ms theo dung `studentCode`
  useEffect(() => {
    if (!hydrated || phase === "post_task" || attempt.status !== "in_progress") return;
    const t = window.setTimeout(() => {
      saveAttemptDraft(
        {
          ...attemptRef.current,
          ...snapshotTelemetry(),
          recPolicy: attemptRef.current.recPolicy ?? recPolicy,
          recPropensity: attemptRef.current.recPropensity ?? recPropensity,
        },
        normalizedCode
      );
    }, 500);
    return () => window.clearTimeout(t);
  }, [attempt, hydrated, normalizedCode, phase, recPolicy, recPropensity]); // eslint-disable-line react-hooks/exhaustive-deps

  // Do thoi gian thuc te tung buoc bang performance.now() (tam dung khi tab bi an)
  const [currentStepElapsed, setCurrentStepElapsed] = useState(0);
  useEffect(() => {
    if (!hydrated || phase !== "steps") return;
    const stepIdx = currentStepIdx;
    const stepId = currentStep.id;
    const getNow = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
    timingRef.current.lastTickNowMs =
      typeof document !== "undefined" && document.visibilityState === "hidden" ? null : getNow();
    setCurrentStepElapsed(Math.floor((timingRef.current.stepDurationsMs[stepIdx] ?? 0) / 1000));
    let ticksSinceSave = 0;

    const accumulateDelta = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        timingRef.current.lastTickNowMs = null;
        return;
      }
      const now = getNow();
      const last = timingRef.current.lastTickNowMs;
      if (last !== null) {
        const delta = Math.max(0, Math.min(5000, now - last));
        timingRef.current.stepDurationsMs[stepIdx] =
          (timingRef.current.stepDurationsMs[stepIdx] ?? 0) + delta;
        const sec = Math.floor((timingRef.current.stepDurationsMs[stepIdx] ?? 0) / 1000);
        timingRef.current.timeSpentPerStepSec[stepId] = sec;
        const totalMs = timingRef.current.stepDurationsMs.reduce((a, b) => a + b, 0);
        timingRef.current.totalActiveSec = Math.round(totalMs / 1000);
        if (currentStep.inputType === "offline_paper_confirm") {
          setCurrentStepElapsed(sec);
        }
      }
      timingRef.current.lastTickNowMs = now;
    };

    const flushDraft = () => {
      accumulateDelta();
      if (attemptRef.current.status !== "in_progress") return;
      saveAttemptDraft(
        {
          ...attemptRef.current,
          ...snapshotTelemetry(),
          recPolicy: attemptRef.current.recPolicy ?? recPolicy,
          recPropensity: attemptRef.current.recPropensity ?? recPropensity,
        },
        normalizedCode
      );
    };

    const timer = window.setInterval(() => {
      accumulateDelta();
      ticksSinceSave += 1;
      if (ticksSinceSave >= 30) {
        ticksSinceSave = 0;
        flushDraft();
      }
    }, 500);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        timingRef.current.visibilityHiddenCount += 1;
        flushDraft();
        timingRef.current.lastTickNowMs = null;
      } else {
        timingRef.current.lastTickNowMs = getNow();
      }
    };
    const onOffline = () => {
      timingRef.current.offlineEventCount += 1;
      flushDraft();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("offline", onOffline);
    return () => {
      accumulateDelta();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("offline", onOffline);
      flushDraft();
    };
  }, [currentStep.id, currentStep.inputType, currentStepIdx, hydrated, normalizedCode, phase]); // eslint-disable-line react-hooks/exhaustive-deps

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
    const stepId = currentStep.id;
    const prevVal = attemptRef.current.stepResponses[stepId];
    const isTextOrNum =
      currentStep.inputType === "short_text" || currentStep.inputType === "number_calc";
    const wasLocked = lockedStepIds.includes(stepId);
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();

    if (isTextOrNum) {
      const prevStr = prevVal === undefined || prevVal === null ? "" : String(prevVal);
      const nextStr = next === null ? "" : String(next);
      if (prevStr.trim().length > 0 && prevStr !== nextStr) {
        const lastEdit = timingRef.current.lastTextEditMs[stepId] ?? 0;
        if (wasLocked || now - lastEdit >= 2000) {
          timingRef.current.revisionCount += 1;
        }
      }
      timingRef.current.lastTextEditMs[stepId] = now;
    } else {
      const alreadyTouched = Boolean(timingRef.current.stepTouched[stepId]) || wasLocked;
      if (alreadyTouched && JSON.stringify(prevVal ?? null) !== JSON.stringify(next ?? null)) {
        timingRef.current.revisionCount += 1;
      }
      timingRef.current.stepTouched[stepId] = true;
    }

    setAttempt((prev) => ({
      ...prev,
      stepResponses: { ...prev.stepResponses, [stepId]: next },
      revisionCount: timingRef.current.revisionCount,
    }));
  }

  function handleRevealHint() {
    const stepIdx = currentStepIdx;
    const tr = timingRef.current;
    // Flush fresh duration right before recording hint latency
    if (tr.lastTickNowMs !== null && typeof document !== "undefined" && document.visibilityState !== "hidden") {
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      const delta = Math.max(0, Math.min(5000, now - tr.lastTickNowMs));
      tr.stepDurationsMs[stepIdx] = (tr.stepDurationsMs[stepIdx] ?? 0) + delta;
      tr.lastTickNowMs = now;
    }
    if ((tr.hintClicksPerStep[stepIdx] ?? 0) === 0 && tr.hintTimeToClickMs[stepIdx] === null) {
      tr.hintTimeToClickMs[stepIdx] = Math.round(tr.stepDurationsMs[stepIdx] ?? 0);
    }
    tr.hintClicksPerStep[stepIdx] = (tr.hintClicksPerStep[stepIdx] ?? 0) + 1;

    setShowHintStepIds((prev) =>
      prev.includes(currentStep.id) ? prev : [...prev, currentStep.id]
    );
    setAttempt((prev) => ({
      ...prev,
      usedHintStepIds: prev.usedHintStepIds.includes(currentStep.id)
        ? prev.usedHintStepIds
        : [...prev.usedHintStepIds, currentStep.id],
      hintClicksPerStep: [...tr.hintClicksPerStep],
      hintTimeToClickMs: [...tr.hintTimeToClickMs],
    }));
  }

  function handleHideHint() {
    setShowHintStepIds((prev) => prev.filter((id) => id !== currentStep.id));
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
            stepDurationsMs: finalAttempt.stepDurationsMs,
            hintClicksPerStep: finalAttempt.hintClicksPerStep,
            hintTimeToClickMs: finalAttempt.hintTimeToClickMs,
            revisionCount: finalAttempt.revisionCount,
            dropoffStep: finalAttempt.dropoffStep,
            offlineEventCount: finalAttempt.offlineEventCount,
            visibilityHiddenCount: finalAttempt.visibilityHiddenCount,
            abandonLocalHour: finalAttempt.abandonLocalHour,
            recPolicy: finalAttempt.recPolicy,
            recPropensity: finalAttempt.recPropensity,
            nextStepChoice: finalAttempt.nextStepChoice ?? null,
            exitReason: finalAttempt.exitReason ?? null,
            frictionPolarChoice: finalAttempt.frictionPolarChoice ?? null,
            openedExtraExample: Boolean(finalAttempt.openedExtraExample),
            consequenceDwellSec: finalAttempt.consequenceDwellSec ?? 0,
            interactionEvents: interactionEventsRef.current,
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
    if (!frictionTolerance || !perceivedDifficulty || wouldTryAgain === null || !nextStepChoice) {
      setReflectionError(
        "Em chọn đủ các câu cảm nhận và bước tiếp theo trước khi nộp bài nhé."
      );
      return;
    }
    if (workstation && (!mostEnergizingFacet || !mostDrainingFacet)) {
      setReflectionError(
        "Em chọn nhanh 1 khâu làm em cuốn nhất và 1 khâu dễ nản nhất để hệ thống tách riêng cảm giác với nghề nhé."
      );
      return;
    }
    if (wouldTryAgain === false && !completionExitReason) {
      setReflectionError(
        "Em chọn nhanh lý do chưa muốn thử tiếp để hệ thống tách riêng lúc em bận/mệt nhé."
      );
      return;
    }

    const derivedPolarChoice =
      frictionTolerance >= 4 ? "positive" : frictionTolerance <= 2 ? "negative" : null;
    const telemetry = snapshotTelemetry();
    const finalAttempt: TaskAttempt = {
      ...attempt,
      ...telemetry,
      status: "completed",
      dropoffStep: null,
      abandonLocalHour: null,
      calibrationResults: {},
      rubricCheckResults: {},
      reflection: {
        frictionTolerance,
        perceivedDifficulty,
        wouldTryAgain,
        ...(fitOptionId ? { fitOptionId } : {}),
        ...(fitWeight !== undefined ? { fitWeight } : {}),
        ...(mostEnergizingFacet ? { mostEnergizingFacet } : {}),
        ...(mostDrainingFacet ? { mostDrainingFacet } : {}),
        ...(workstation ? { workstationMetrics: wsMetrics } : {}),
      },
      nextStepChoice,
      exitReason: wouldTryAgain === false ? completionExitReason : null,
      frictionPolarChoice: derivedPolarChoice,
      selectedMicroNextStep: nextStepChoice === "try_more_harder",
      recPolicy: attempt.recPolicy ?? recPolicy,
      recPropensity: attempt.recPropensity ?? recPropensity,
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
    const telemetry = snapshotTelemetry();
    const abandonedAttempt: TaskAttempt = {
      ...attempt,
      ...telemetry,
      status: "abandoned",
      abandonedAtStepId: currentStep.id,
      dropoffStep: currentStep.order,
      abandonReason: reason,
      abandonLocalHour: new Date().getHours(),
      calibrationResults: {},
      recPolicy: attempt.recPolicy ?? recPolicy,
      recPropensity: attempt.recPropensity ?? recPropensity,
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

  const unlockedMessages = workstation
    ? workstation.inboxMessages.filter((m) => currentStepIdx >= m.unlockAtStepIndex)
    : [];
  const activeUrgentTwist =
    unlockedMessages.find((m) => m.urgent && currentStepIdx >= m.unlockAtStepIndex) ?? null;
  const activeShiftIdx =
    phase === "reflection"
      ? 2
      : currentStepIdx <= 1
        ? 0
        : currentStepIdx === 2
          ? 1
          : 2;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge colorHex={domainColorHex}>
              {domainIcon} {domainName}
            </Badge>
            {workstation && (
              <span className="rounded-full border border-[#0071E3]/30 bg-[#0071E3]/[0.06] px-2.5 py-0.5 text-xs font-semibold text-[#0071E3]">
                {workstation.rhythmLabel}
              </span>
            )}
          </div>
          <span className="nums text-xs font-semibold text-ink-500">
            ~{workstation?.shiftMinutes ?? task.estimatedMinutes} phút · Bản v{task.version}
          </span>
        </div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink-900">
          {task.title}
        </h1>
        {workstation && (
          <p className="text-xs font-medium text-[#6E6E73]">
            Vai trò ca thực tập:{" "}
            <span className="font-semibold text-[#1D1D1F]">{workstation.roleTitle}</span>
          </p>
        )}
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
            <Card className="bg-[#FFFFFF] px-4 py-3">
              <p className="text-sm font-semibold text-brand-800">
                Đã khôi phục bản nháp đang làm dở của mã{" "}
                <span className="nums">{normalizedCode}</span>.
              </p>
            </Card>
          )}

          {/* Thanh 3 chang ca thuc tap + Tin khan bien co giua ca */}
          {workstation && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-1.5">
                {workstation.shiftPhases.map((sp, idx) => {
                  const isCurrent = idx === activeShiftIdx;
                  const isDone = idx < activeShiftIdx;
                  return (
                    <div
                      key={sp.label}
                      className={`rounded-xl border px-2.5 py-2 text-xs ${
                        isCurrent
                          ? "border-[#0071E3] bg-[#0071E3]/[0.07] text-[#1D1D1F]"
                          : isDone
                            ? "border-status-success/40 bg-status-success-wash text-status-success-deep"
                            : "border-[#D2D2D7]/80 bg-[#F5F5F7] text-[#6E6E73]"
                      }`}
                    >
                      <span className="nums block text-[10px] font-bold uppercase opacity-75">
                        {sp.time}
                      </span>
                      <span className="block truncate font-semibold">{sp.label}</span>
                    </div>
                  );
                })}
              </div>

              {activeUrgentTwist && !wsMetrics.inboxTwistViewed && (
                <div
                  role="alert"
                  style={{ backgroundColor: "#FEF3C7", color: "#92400E", borderColor: "#92400E" }}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-bold">📩 Tin khẩn giữa ca ({activeUrgentTwist.timestamp})</p>
                    <p className="mt-0.5 font-medium">
                      {activeUrgentTwist.sender}: {activeUrgentTwist.subject}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenInboxTab}
                    className="focus-ring min-h-[36px] shrink-0 rounded-full bg-[#92400E] px-3.5 py-1.5 text-xs font-semibold text-white"
                  >
                    Mở đọc ngay
                  </button>
                </div>
              )}

              {/* 3 Tab Ban lam viec di dong (>= 44px, tap-only) */}
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#D2D2D7]/80 bg-[#F5F5F7] p-1.5">
                <button
                  type="button"
                  onClick={() => setDeskTab("workbench")}
                  className={`focus-ring min-h-[44px] rounded-xl px-2 py-2 text-xs font-semibold ${
                    deskTab === "workbench"
                      ? "bg-white text-[#0071E3] shadow-sm"
                      : "text-[#6E6E73]"
                  }`}
                >
                  🛠️ Bàn thao tác
                </button>
                <button
                  type="button"
                  onClick={handleOpenInboxTab}
                  className={`focus-ring relative min-h-[44px] rounded-xl px-2 py-2 text-xs font-semibold ${
                    deskTab === "inbox"
                      ? "bg-white text-[#0071E3] shadow-sm"
                      : "text-[#6E6E73]"
                  }`}
                >
                  📩 Hộp thư ({unlockedMessages.length})
                  {activeUrgentTwist && !wsMetrics.inboxTwistViewed && (
                    <span className="ml-1 inline-block h-2 w-2 rounded-full bg-[#B91C1C]" aria-hidden />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDeskTab("dossier")}
                  className={`focus-ring min-h-[44px] rounded-xl px-2 py-2 text-xs font-semibold ${
                    deskTab === "dossier"
                      ? "bg-white text-[#0071E3] shadow-sm"
                      : "text-[#6E6E73]"
                  }`}
                >
                  📂 Hồ sơ ({task.dataBlocks.length})
                </button>
              </div>

              {deskTab === "workbench" && (
                <WorkstationWorkbench
                  config={workstation.workbench}
                  twistUnlocked={Boolean(activeUrgentTwist)}
                  onSimulateRun={handleWorkbenchSimRun}
                />
              )}

              {deskTab === "inbox" && (
                <Card className="space-y-3 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#0071E3]">
                      Hộp thư công việc ca trực
                    </p>
                    <span className="text-xs text-[#6E6E73]">
                      {unlockedMessages.length}/{workstation.inboxMessages.length} tin đã đến
                    </span>
                  </div>
                  {unlockedMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl border p-3.5 text-sm ${
                        msg.urgent
                          ? "border-[#92400E]/50 bg-[#FEF3C7]/60"
                          : "border-[#D2D2D7]/80 bg-[#F5F5F7]"
                      }`}
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-1">
                        <p className="font-semibold text-[#1D1D1F]">
                          {msg.sender}{" "}
                          <span className="text-xs font-normal text-[#6E6E73]">· {msg.role}</span>
                        </p>
                        <span className="nums text-xs font-semibold text-[#6E6E73]">
                          {msg.timestamp}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-bold text-[#1D1D1F]">{msg.subject}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#1D1D1F]">{msg.body}</p>
                    </div>
                  ))}
                </Card>
              )}

              {deskTab === "dossier" && (
                <WorkSampleFramingAndData
                  task={task}
                  defaultExpanded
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
              )}
            </div>
          )}

          {!workstation && (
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
          )}

          {/* Thanh tien do */}
          <div className="panel px-4 py-3">
            <div className="flex items-center justify-between text-xs font-semibold text-ink-600">
              <span>
                {phase === "steps"
                  ? `Hồ sơ chốt · Bước ${currentStepIdx + 1} / ${task.steps.length}`
                  : "Bước cuối · Tự chiêm nghiệm & Giải mã nghề"}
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
                    className={`h-2 rounded-xl ${
                      done
                        ? "bg-brand-600"
                        : active
                          ? "bg-[#0071E3]/40"
                          : "bg-chart-track"
                    }`}
                  />
                );
              })}
              <span
                className={`h-2 rounded-xl ${
                  phase === "reflection" ? "bg-[#0071E3]/40" : "bg-chart-track"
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

              {/* Nut goi y (ghi nhan so lan bam + do tre lan dau; khong tru diem) */}
              {currentStep.hint && (
                <div>
                  {!hintVisible ? (
                    <button
                      type="button"
                      onClick={handleRevealHint}
                      className="focus-ring text-xs font-semibold text-brand-700 underline"
                    >
                      {attempt.usedHintStepIds.includes(currentStep.id)
                        ? "Xem lại gợi ý cách suy nghĩ"
                        : "Cần gợi ý cách suy nghĩ? (hệ thống ghi nhận nhẹ, không trừ điểm)"}
                    </button>
                  ) : (
                    <div className="rounded-xl border border-brand-600 bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-ink-800">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-brand-800">
                          Gợi ý cách làm
                        </p>
                        <button
                          type="button"
                          onClick={handleHideHint}
                          className="focus-ring text-xs font-semibold text-brand-700 underline"
                        >
                          Ẩn gợi ý
                        </button>
                      </div>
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

              <div className="space-y-2 border-t border-[#D2D2D7]/80 pt-3">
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
                        className={`focus-ring flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold ${
                          selected
                            ? "border-[#0071E3] bg-[#0071E3]/[0.06] text-[#1D1D1F]"
                            : "border-[#D2D2D7] bg-surface-card text-ink-800"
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
                        className={`focus-ring flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold ${
                          selected
                            ? "border-[#0071E3] bg-[#0071E3]/[0.06] text-[#1D1D1F]"
                            : "border-[#D2D2D7] bg-surface-card text-ink-800"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {selected && <span aria-hidden>✓</span>}
                      </button>
                    );
                  })
                )}
              </div>

              {workstation && (
                <div className="space-y-4 rounded-2xl border border-[#D2D2D7]/80 bg-[#F5F5F7] p-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#0071E3]">
                      Phân rã cảm xúc theo từng khâu (tách khỏi kết quả thắng/thua)
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#1D1D1F]">
                      1. Khâu nào trong ca vừa rồi làm em thấy CUỐN nhất?
                    </p>
                    <div className="mt-2 space-y-1.5">
                      {workstation.facets.map((f) => {
                        const selected = mostEnergizingFacet === f.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setMostEnergizingFacet(f.id)}
                            className={`focus-ring flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-xs font-semibold ${
                              selected
                                ? "border-[#0071E3] bg-[#0071E3]/[0.08] text-[#1D1D1F]"
                                : "border-[#D2D2D7] bg-white text-[#1D1D1F]"
                            }`}
                          >
                            <span>{f.label}</span>
                            {selected && <span aria-hidden>✓</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-[#1D1D1F]">
                      2. Khâu nào làm em dễ NẢN / muốn bỏ ngang nhất?
                    </p>
                    <div className="mt-2 space-y-1.5">
                      {workstation.facets.map((f) => {
                        const selected = mostDrainingFacet === f.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setMostDrainingFacet(f.id)}
                            className={`focus-ring flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-xs font-semibold ${
                              selected
                                ? "border-[#92400E] bg-[#FEF3C7] text-[#92400E]"
                                : "border-[#D2D2D7] bg-white text-[#1D1D1F]"
                            }`}
                          >
                            <span>{f.label}</span>
                            {selected && <span aria-hidden>✓</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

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
                        className={`focus-ring rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                          selected
                            ? "border-[#0071E3] bg-[#0071E3]/[0.06] text-[#1D1D1F]"
                            : "border-[#D2D2D7] bg-surface-card text-ink-700"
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
                    onClick={() => {
                      setWouldTryAgain(true);
                      setCompletionExitReason(null);
                    }}
                    className={`focus-ring flex-1 rounded-xl border px-4 py-3 text-sm font-semibold ${
                      wouldTryAgain === true
                        ? "border-[#0071E3] bg-[#0071E3]/[0.06] text-[#1D1D1F]"
                        : "border-[#D2D2D7] bg-surface-card text-ink-800"
                    }`}
                  >
                    Có, muốn thử thêm
                  </button>
                  <button
                    type="button"
                    onClick={() => setWouldTryAgain(false)}
                    className={`focus-ring flex-1 rounded-xl border px-4 py-3 text-sm font-semibold ${
                      wouldTryAgain === false
                        ? "border-status-error bg-status-error-wash text-status-error-deep"
                        : "border-[#D2D2D7] bg-surface-card text-ink-800"
                    }`}
                  >
                    Chưa, muốn đổi nghề khác
                  </button>
                </div>
              </div>

              {wouldTryAgain === false && (
                <div className="rounded-xl border border-[#D2D2D7]/80 bg-surface-sunken p-3.5">
                  <p className="text-sm font-semibold text-ink-900">
                    Lý do chính em chưa muốn thử tiếp lúc này là gì?
                  </p>
                  <p className="mt-0.5 text-xs text-ink-600">
                    Giúp hệ thống tách riêng lúc em bận/mệt hoặc đề khó hiểu khỏi việc không hợp nghề.
                  </p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {EXIT_REASON_OPTIONS.map((opt) => {
                      const selected = completionExitReason === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setCompletionExitReason(opt.value)}
                          className={`focus-ring rounded-xl border px-3 py-2.5 text-left text-xs font-semibold ${
                            selected
                              ? "border-[#0071E3] bg-[#0071E3]/[0.06] text-[#1D1D1F]"
                              : "border-[#D2D2D7] bg-surface-card text-ink-800"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <p className="text-sm font-semibold text-ink-900">
                  Bước tiếp theo ngay lúc này em muốn làm gì?
                </p>
                <div className="mt-2 space-y-2">
                  {NEXT_STEP_OPTIONS.map((opt) => {
                    const selected = nextStepChoice === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setNextStepChoice(opt.value)}
                        className={`focus-ring flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold ${
                          selected
                            ? "border-[#0071E3] bg-[#0071E3]/[0.06] text-[#1D1D1F]"
                            : "border-[#D2D2D7] bg-surface-card text-ink-800"
                        }`}
                      >
                        <div>
                          <div>{opt.label}</div>
                          <div className="text-xs font-normal text-ink-600">{opt.hint}</div>
                        </div>
                        {selected && <span aria-hidden>✓</span>}
                      </button>
                    );
                  })}
                </div>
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
                  {isPending ? "Đang nộp bài…" : "Nộp ca thực tập & xem giải mã nghề"}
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
              <Card className="space-y-3 border-[#D2D2D7]/80 bg-surface-sunken p-4">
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
                      className="focus-ring block w-full rounded-xl border border-[#D2D2D7] bg-surface-card px-3.5 py-2.5 text-left text-sm font-semibold text-ink-800"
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
              className={`focus-ring flex w-full items-start gap-3 rounded-xl border p-3 text-left text-sm font-semibold leading-relaxed ${
                checked
                  ? "border-[#0071E3] bg-[#0071E3]/[0.06] text-[#1D1D1F]"
                  : "border-[#D2D2D7] bg-surface-card text-ink-800"
              } disabled:opacity-70`}
            >
              <span
                className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-xl border text-xs font-semibold ${
                  checked
                    ? "border-[#0071E3] bg-[#0071E3] text-white"
                    : "border-[#D2D2D7] bg-surface-page text-transparent"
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
              className={`focus-ring flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm font-semibold leading-relaxed ${
                selected
                  ? "border-[#0071E3] bg-[#0071E3]/[0.06] text-[#1D1D1F]"
                  : "border-[#D2D2D7] bg-surface-card text-ink-800"
              }`}
            >
              <span
                className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border text-xs font-semibold ${
                  selected
                    ? "border-[#0071E3] bg-[#0071E3] text-white"
                    : "border-[#D2D2D7] bg-surface-page text-transparent"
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
              className={`focus-ring flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm font-semibold leading-relaxed ${
                checked
                  ? "border-[#0071E3] bg-[#0071E3]/[0.06] text-[#1D1D1F]"
                  : "border-[#D2D2D7] bg-surface-card text-ink-800"
              }`}
            >
              <span
                className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-xl border text-xs font-semibold ${
                  checked
                    ? "border-[#0071E3] bg-[#0071E3] text-white"
                    : "border-[#D2D2D7] bg-surface-page text-transparent"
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
              className="flex items-center justify-between gap-2 rounded-xl border border-[#D2D2D7]/80 bg-surface-card p-3"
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
                  className="focus-ring rounded-full border border-[#D2D2D7] bg-surface-sunken px-2.5 py-1.5 text-xs font-semibold text-ink-800 disabled:opacity-40"
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={idx === orderedIds.length - 1}
                  onClick={() => move(idx, 1)}
                  aria-label="Chuyển xuống"
                  className="focus-ring rounded-full border border-[#D2D2D7] bg-surface-sunken px-2.5 py-1.5 text-xs font-semibold text-ink-800 disabled:opacity-40"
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
          <span className="shrink-0 rounded-xl border border-[#D2D2D7]/80 bg-surface-sunken px-3.5 py-2.5 text-sm font-semibold text-ink-700">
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
    <div className="space-y-3 rounded-xl border border-[#D2D2D7]/80 bg-surface-page p-4">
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
