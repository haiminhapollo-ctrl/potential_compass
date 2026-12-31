"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { WorkSampleSubmitResponse } from "@/lib/work-samples/contracts";
import {
  countLegacyUntaggedForUser,
  flushPendingTaskAttempts,
  listPendingWorkSampleItems,
  normalizeWorkSampleStudentCode,
} from "@/lib/work-samples/offline-storage";

export const WS_PENDING_EVENT = "pc:ws-pending-updated";
export const WS_SYNCED_EVENT = "pc:ws-synced";

export interface WorkSampleSyncedEventDetail {
  studentCode: string;
  attemptIds: string[];
  taskIds: string[];
  unlockedTaskIds: string[];
}

export function WorkSampleOfflineSync({
  studentId,
  studentCode,
}: {
  studentId: string;
  studentCode: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "syncing" | "done" | "warning">("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    const normalizedCode = normalizeWorkSampleStudentCode(studentCode);

    async function trySync() {
      if (typeof navigator !== "undefined" && !navigator.onLine) return;

      const legacyCount = countLegacyUntaggedForUser(studentId);
      const pending = listPendingWorkSampleItems(normalizedCode);
      if (pending.length === 0) {
        if (legacyCount > 0 && active) {
          setMessage(
            `Có ${legacyCount} bản nháp cũ chưa gắn mã học sinh đã được tạm cách ly để tránh gửi nhầm tài khoản.`
          );
          setStatus("warning");
        }
        return;
      }

      if (active) {
        setMessage(`Đang gửi bài trải nghiệm nghề của mã ${normalizedCode}…`);
        setStatus("syncing");
      }

      const result = await flushPendingTaskAttempts(normalizedCode, async (item) => {
        const res = await fetch("/api/work-samples/attempts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            attemptId: item.attempt.attemptId,
            studentCode: item.studentCode,
            taskId: item.attempt.taskId,
            taskVersion: item.attempt.taskVersion,
            status: item.attempt.status === "completed" ? "completed" : "abandoned",
            abandonedAtStepId: item.attempt.abandonedAtStepId,
            abandonReason: item.attempt.abandonReason,
            stepResponses: item.attempt.stepResponses,
            usedHintStepIds: item.attempt.usedHintStepIds,
            timeSpentPerStepSec: item.attempt.timeSpentPerStepSec,
            totalActiveSec: item.attempt.totalActiveSec,
            rubricCheckResults: item.attempt.rubricCheckResults,
            reflection: item.attempt.reflection,
            selectedMicroNextStep: item.attempt.selectedMicroNextStep,
            stepDurationsMs: item.attempt.stepDurationsMs,
            hintClicksPerStep: item.attempt.hintClicksPerStep,
            hintTimeToClickMs: item.attempt.hintTimeToClickMs,
            revisionCount: item.attempt.revisionCount,
            dropoffStep: item.attempt.dropoffStep,
            offlineEventCount: item.attempt.offlineEventCount,
            visibilityHiddenCount: item.attempt.visibilityHiddenCount,
            abandonLocalHour: item.attempt.abandonLocalHour,
            recPolicy: item.attempt.recPolicy,
            recPropensity: item.attempt.recPropensity,
            nextStepChoice: item.attempt.nextStepChoice ?? null,
            exitReason: item.attempt.exitReason ?? null,
            frictionPolarChoice: item.attempt.frictionPolarChoice ?? null,
            openedExtraExample: Boolean(item.attempt.openedExtraExample),
            consequenceDwellSec: item.attempt.consequenceDwellSec ?? 0,
          }),
        });
        const data = (await res.json().catch(() => null)) as WorkSampleSubmitResponse | null;
        if (res.ok && data?.ok) {
          return {
            ok: true,
            syncedAt: data.syncedAt,
            alreadySubmitted: data.alreadySubmitted,
            debrief: data.debrief ?? null,
          };
        }
        return {
          ok: false,
          retryable: data?.retryable ?? res.status >= 500,
          error: data?.error,
        };
      });

      if (!active) return;

      if (result.synced.length > 0) {
        const detail: WorkSampleSyncedEventDetail = {
          studentCode: normalizedCode,
          attemptIds: result.synced.map((a) => a.attemptId),
          taskIds: result.synced.map((a) => a.taskId),
          unlockedTaskIds: result.debriefs.map((d) => d.taskId),
        };
        window.dispatchEvent(new CustomEvent(WS_SYNCED_EVENT, { detail }));
        router.refresh();
      }

      if (result.rejected.length > 0) {
        setMessage(
          `Không gửi được ${result.rejected.length} bài trải nghiệm cũ vì lỗi dữ liệu hoặc sai mã học sinh. Vui lòng báo thầy cô kiểm tra.`
        );
        setStatus("warning");
        return;
      }

      if (result.synced.length > 0) {
        const extra =
          result.debriefs.length > 0 ? " (đã tải kèm phần đối chiếu lớp đang mở)" : "";
        setMessage(`Đã gửi ${result.synced.length} bài trải nghiệm nghề của mã ${normalizedCode}${extra}.`);
        setStatus("done");
        setTimeout(() => {
          if (active) setStatus("idle");
        }, 5000);
      } else {
        setStatus("idle");
      }
    }

    void trySync();
    const onOnline = () => void trySync();
    window.addEventListener("online", onOnline);
    window.addEventListener(WS_PENDING_EVENT, onOnline);
    return () => {
      active = false;
      window.removeEventListener("online", onOnline);
      window.removeEventListener(WS_PENDING_EVENT, onOnline);
    };
  }, [router, studentId, studentCode]);

  if (status === "idle") return null;

  return (
    <div
      role="status"
      className={`border-b px-4 py-2.5 text-center text-sm font-semibold ${
        status === "done"
          ? "border-status-success bg-status-success-wash text-status-success-deep"
          : "border-status-warning bg-status-warning-wash text-status-warning"
      }`}
    >
      {message}
    </div>
  );
}
