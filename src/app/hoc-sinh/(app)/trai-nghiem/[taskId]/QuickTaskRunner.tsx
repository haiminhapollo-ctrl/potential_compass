"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import type { PublicExplorationTask } from "@/lib/work-samples/contracts";
import { resolveNextStepTarget } from "@/lib/work-samples/attitude-engine";
import {
  enqueuePendingTaskAttempt,
  normalizeWorkSampleStudentCode,
} from "@/lib/work-samples/offline-storage";
import { submitTaskAttemptAction } from "@/lib/actions/work-sample";
import {
  EXIT_REASON_OPTIONS,
  NEXT_STEP_CHOICE_OPTIONS,
  type ExitReason,
  type FrictionPolarChoice,
  type NextStepChoice,
  type TaskAttempt,
  type TaskInteractionEvent,
} from "@/lib/work-samples/types";
import { WorkSampleFramingAndData } from "./WorkSampleDataBlocks";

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

type LocalEvent = Omit<TaskInteractionEvent, "userId" | "syncedAt">;

export function QuickTaskRunner({
  studentId,
  studentCode,
  task,
  domainName,
  domainIcon,
  domainColorHex,
  allTasks,
  completedTaskIds,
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
  completedTaskIds: string[];
  recPolicy?: string | null;
  recPropensity?: number | null;
}) {
  const router = useRouter();
  const normalizedCode = normalizeWorkSampleStudentCode(studentCode);
  const [isPending, startTransition] = useTransition();

  const step = task.steps[0]!;
  const attemptIdRef = useRef<string>(makeUuid());
  const openedAtRef = useRef<number>(Date.now());
  const consequenceOpenedAtRef = useRef<number | null>(null);
  const eventsRef = useRef<LocalEvent[]>([
    {
      eventId: makeUuid(),
      attemptId: attemptIdRef.current,
      taskId: task.id,
      taskVersion: task.version,
      eventType: "task_opened",
      stepId: step.id,
      durationMs: null,
      meta: { format: task.format },
      occurredAt: new Date().toISOString(),
    },
  ]);

  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [openedExample, setOpenedExample] = useState(false);
  const [polarChoice, setPolarChoice] = useState<FrictionPolarChoice | null>(null);

  // Exit sheet state: bat buoc chon 1 trong 4 ly do khi bo ngang, doi kieu viec, hoac dung hom nay
  const [pendingExitMode, setPendingExitMode] = useState<
    | { kind: "abandon" }
    | { kind: "next_step"; choice: Exclude<NextStepChoice, "try_more_harder"> }
    | null
  >(null);
  const [selectedExitReason, setSelectedExitReason] = useState<ExitReason | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [doneBanner, setDoneBanner] = useState<string | null>(null);

  function pushEvent(
    eventType: LocalEvent["eventType"],
    meta: LocalEvent["meta"] = {},
    durationMs: number | null = null
  ) {
    eventsRef.current.push({
      eventId: makeUuid(),
      attemptId: attemptIdRef.current,
      taskId: task.id,
      taskVersion: task.version,
      eventType,
      stepId: step.id,
      durationMs,
      meta,
      occurredAt: new Date().toISOString(),
    });
  }

  function handleSelectOption(optId: string) {
    if (revealed) return;
    setSelectedOption(optId);
    setErrorMsg(null);
    pushEvent("answer_changed", { optionId: optId });
  }

  function handleToggleExample() {
    if (!openedExample) {
      setOpenedExample(true);
      pushEvent("example_opened");
    } else {
      setOpenedExample(false);
    }
  }

  function handleRevealFeedback() {
    if (!selectedOption) {
      setErrorMsg("Em chọn 1 phương án trước khi xem góc nhìn người trong nghề nhé.");
      return;
    }
    setErrorMsg(null);
    setRevealed(true);
    consequenceOpenedAtRef.current = Date.now();
    pushEvent("consequence_viewed", { optionId: selectedOption });
  }

  function handleSetPolar(choice: FrictionPolarChoice) {
    const next = polarChoice === choice ? null : choice;
    setPolarChoice(next);
    if (next) pushEvent("friction_choice_set", { polar: next });
  }

  function buildAttemptPayload(params: {
    status: "completed" | "abandoned";
    nextStepChoice: NextStepChoice | null;
    exitReason: ExitReason | null;
  }): TaskAttempt {
    const now = Date.now();
    const totalActiveSec = Math.max(1, Math.round((now - openedAtRef.current) / 1000));
    const consequenceDwellSec =
      consequenceOpenedAtRef.current !== null
        ? Math.max(0, Math.round((now - consequenceOpenedAtRef.current) / 1000))
        : 0;

    return {
      attemptId: attemptIdRef.current,
      userId: studentId,
      taskId: task.id,
      taskVersion: task.version,
      status: params.status,
      abandonedAtStepId: params.status === "abandoned" ? step.id : null,
      abandonReason: params.exitReason,
      stepResponses: selectedOption ? { [step.id]: selectedOption } : {},
      usedHintStepIds: [],
      timeSpentPerStepSec: { [step.id]: totalActiveSec },
      totalActiveSec,
      rubricCheckResults: {},
      calibrationResults: {},
      reflection: null,
      selectedMicroNextStep: params.nextStepChoice === "try_more_harder",
      nextStepChoice: params.nextStepChoice,
      exitReason: params.exitReason,
      frictionPolarChoice: polarChoice,
      openedExtraExample: openedExample,
      consequenceDwellSec,
      recPolicy,
      recPropensity,
      syncedAt: null,
    };
  }

  function submitAndNavigate(params: {
    status: "completed" | "abandoned";
    nextStepChoice: NextStepChoice | null;
    exitReason: ExitReason | null;
  }) {
    const attempt = buildAttemptPayload(params);
    if (params.nextStepChoice) {
      pushEvent("next_step_selected", { choice: params.nextStepChoice });
    }
    if (params.exitReason) {
      pushEvent("exit_reason_selected", { reason: params.exitReason });
    }
    pushEvent(params.status === "completed" ? "task_submitted" : "task_abandoned", {}, attempt.totalActiveSec * 1000);

    const target =
      params.status === "completed" && params.nextStepChoice
        ? resolveNextStepTarget({
            currentTask: task,
            allTasks,
            completedTaskIds: new Set([...completedTaskIds, task.id]),
            choice: params.nextStepChoice,
          })
        : null;

    startTransition(async () => {
      try {
        const res = await submitTaskAttemptAction({
          ...attempt,
          studentCode: normalizedCode,
          interactionEvents: eventsRef.current,
        });
        if (!res.ok && res.retryable) {
          enqueuePendingTaskAttempt(attempt, normalizedCode);
        }
      } catch {
        enqueuePendingTaskAttempt(attempt, normalizedCode);
      }

      if (params.status === "abandoned") {
        router.push("/hoc-sinh/trai-nghiem?abandoned=1");
        return;
      }

      if (params.nextStepChoice === "stop_today") {
        router.push("/hoc-sinh/trai-nghiem");
        return;
      }

      if (target?.task) {
        router.push(`/hoc-sinh/trai-nghiem/${target.task.id}`);
        return;
      }

      setDoneBanner(
        "Em đã thử hết các bài phù hợp của nhóm này. Mình đã ghi nhận sự quan tâm của em — quay lại danh sách để khám phá nhóm khác nhé!"
      );
    });
  }

  function handleNextStepClick(choice: NextStepChoice) {
    setErrorMsg(null);
    if (choice === "try_more_harder") {
      submitAndNavigate({ status: "completed", nextStepChoice: "try_more_harder", exitReason: null });
      return;
    }
    setSelectedExitReason(null);
    setPendingExitMode({ kind: "next_step", choice });
  }

  function handleConfirmExit() {
    if (!pendingExitMode) return;
    if (!selectedExitReason) {
      setErrorMsg("Em chọn 1 lý do để tụi mình hiểu đúng trải nghiệm của em nhé.");
      return;
    }
    setErrorMsg(null);
    if (pendingExitMode.kind === "abandon") {
      submitAndNavigate({ status: "abandoned", nextStepChoice: null, exitReason: selectedExitReason });
    } else {
      submitAndNavigate({
        status: "completed",
        nextStepChoice: pendingExitMode.choice,
        exitReason: selectedExitReason,
      });
    }
  }

  const instantFeedback = selectedOption ? task.optionFeedback?.[selectedOption] : null;
  const formatLabel = task.format === "dilemma" ? "Tình huống đánh đổi · 3 phút" : "Bắt lỗi nhanh · 3 phút";

  if (doneBanner) {
    return (
      <Card className="space-y-4 p-5">
        <CardTitle>Đã lưu trải nghiệm của em</CardTitle>
        <p className="text-sm leading-relaxed text-ink-700">{doneBanner}</p>
        <Button onClick={() => router.push("/hoc-sinh/trai-nghiem")} className="w-full">
          Quay lại danh sách trải nghiệm
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge colorHex={domainColorHex}>
          {domainIcon} {domainName}
        </Badge>
        <span className="rounded-full border border-[#D2D2D7]/80 bg-surface-sunken px-2.5 py-1 text-xs font-semibold text-ink-700">
          {formatLabel}
        </span>
      </div>

      <div>
        <h1 className="text-2xl font-semibold leading-snug text-ink-900">{task.title}</h1>
        <p className="mt-1 text-sm leading-relaxed text-ink-600">{task.openingFraming}</p>
      </div>

      {task.safetyDisclaimer && (
        <div
          role="alert"
          className="rounded-xl border border-status-error bg-status-error-wash p-3 text-sm font-medium text-status-error-deep"
        >
          {task.safetyDisclaimer}
        </div>
      )}

      <Card className="space-y-3 p-4">
        <p className="text-sm leading-relaxed text-ink-900">{task.scenarioIntro}</p>
        {task.dataBlocks.length > 0 && <WorkSampleFramingAndData task={task} />}
        {task.extraExample && (
          <div className="border-t border-[#D2D2D7]/80 pt-2.5">
            <button
              type="button"
              onClick={handleToggleExample}
              className="focus-ring text-sm font-semibold text-brand-700 underline-offset-2 hover:underline"
            >
              {openedExample ? "Ẩn ví dụ thực tế ▲" : "Xem thêm ví dụ thực tế ▼"}
            </button>
            {openedExample && (
              <p className="mt-2 rounded-xl border border-[#D2D2D7]/80 bg-surface-page p-3 text-sm leading-relaxed text-ink-700">
                {task.extraExample}
              </p>
            )}
          </div>
        )}
      </Card>

      <Card className="space-y-3 p-4">
        <CardTitle>{step.title}</CardTitle>
        <p className="text-sm text-ink-600">{step.prompt}</p>
        <div className="space-y-2">
          {(step.options ?? []).map((opt) => {
            const active = selectedOption === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={revealed}
                onClick={() => handleSelectOption(opt.id)}
                className={`focus-ring w-full rounded-xl border p-3.5 text-left text-sm leading-relaxed transition ${
                  active
                    ? "border-brand-600 bg-[#FFFFFF] font-semibold text-ink-900"
                    : "border-[#D2D2D7]/80 bg-surface-page text-ink-800 hover:bg-surface-sunken"
                } ${revealed && !active ? "opacity-60" : ""}`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {!revealed && (
          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            <Button onClick={handleRevealFeedback} className="w-full" variant="primary">
              Xem góc nhìn người trong nghề →
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setSelectedExitReason(null);
                setPendingExitMode({ kind: "abandon" });
              }}
              className="sm:w-auto"
            >
              Dừng bài
            </Button>
          </div>
        )}
      </Card>

      {revealed && instantFeedback && (
        <>
          <Card className="space-y-2.5 border-brand-600 bg-[#FFFFFF] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-brand-700">
              Góc nhìn người trong nghề
            </p>
            <CardTitle>{instantFeedback.headline}</CardTitle>
            <p className="text-sm leading-relaxed text-ink-800">{instantFeedback.consequence}</p>
            <p className="rounded-xl border border-brand-600/30 bg-white/80 p-3 text-sm leading-relaxed text-ink-700">
              <strong className="font-semibold text-ink-900">Cái giá thực tế: </strong>
              {instantFeedback.tradeOff}
            </p>
          </Card>

          <Card className="space-y-3 p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-500">
                Cảm nhận nhanh (không bắt buộc)
              </p>
              <p className="mt-1 text-sm font-medium leading-relaxed text-ink-900">
                {task.frictionPrompt}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleSetPolar("positive")}
                className={`focus-ring rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition ${
                  polarChoice === "positive"
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-[#D2D2D7]/80 bg-surface-page text-ink-800 hover:bg-surface-sunken"
                }`}
              >
                {task.frictionPolarChoices.positiveLabel}
              </button>
              <button
                type="button"
                onClick={() => handleSetPolar("negative")}
                className={`focus-ring rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition ${
                  polarChoice === "negative"
                    ? "border-status-warning bg-status-warning-wash text-status-warning"
                    : "border-[#D2D2D7]/80 bg-surface-page text-ink-800 hover:bg-surface-sunken"
                }`}
              >
                {task.frictionPolarChoices.negativeLabel}
              </button>
            </div>
          </Card>

          <Card className="space-y-3 p-4">
            <div>
              <CardTitle>Em muốn làm gì tiếp theo?</CardTitle>
              <p className="mt-0.5 text-sm text-ink-500">
                Chọn 1 bước tiếp theo — phản hồi của em chỉ là tín hiệu ban đầu, hệ thống sẽ đối chiếu qua nhiều bài khác nhau.
              </p>
            </div>
            <div className="space-y-2">
              {NEXT_STEP_CHOICE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  disabled={isPending}
                  onClick={() => handleNextStepClick(opt.value)}
                  className={`focus-ring w-full rounded-xl border p-3.5 text-left transition ${
                    opt.value === "try_more_harder"
                      ? "border-brand-600 bg-[#FFFFFF] hover:bg-brand-100"
                      : "border-[#D2D2D7]/80 bg-surface-page hover:bg-surface-sunken"
                  }`}
                >
                  <p className="text-sm font-semibold text-ink-900">{opt.label}</p>
                  <p className="mt-0.5 text-xs text-ink-600">{opt.description}</p>
                </button>
              ))}
            </div>
          </Card>
        </>
      )}

      {pendingExitMode && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center"
        >
          <Card className="w-full max-w-md space-y-3 p-5">
            <CardTitle>
              {pendingExitMode.kind === "abandon"
                ? "Vì sao em muốn dừng bài này?"
                : pendingExitMode.choice === "switch_domain"
                  ? "Vì sao em muốn đổi sang kiểu việc khác?"
                  : "Vì sao hôm nay em dừng ở đây?"}
            </CardTitle>
            <p className="text-sm text-ink-600">
              Chọn 1 lý do để hệ thống không hiểu nhầm việc bận/đề khó thành “không hợp nghề”.
            </p>
            <div className="space-y-2">
              {EXIT_REASON_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setSelectedExitReason(opt.value);
                    setErrorMsg(null);
                  }}
                  className={`focus-ring w-full rounded-xl border p-3 text-left text-sm font-medium ${
                    selectedExitReason === opt.value
                      ? "border-brand-600 bg-[#FFFFFF] text-ink-900"
                      : "border-[#D2D2D7]/80 bg-surface-page text-ink-800 hover:bg-surface-sunken"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {errorMsg && <p className="text-sm font-semibold text-status-error">{errorMsg}</p>}
            <div className="flex gap-2 pt-1">
              <Button
                type="button"
                variant="secondary"
                disabled={isPending}
                onClick={() => {
                  setPendingExitMode(null);
                  setErrorMsg(null);
                }}
                className="flex-1"
              >
                Quay lại
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={isPending || !selectedExitReason}
                onClick={handleConfirmExit}
                className="flex-1"
              >
                {isPending ? "Đang lưu…" : "Xác nhận"}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {errorMsg && !pendingExitMode && (
        <p role="alert" className="text-sm font-semibold text-status-error">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
