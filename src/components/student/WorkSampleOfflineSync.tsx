"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { submitTaskAttemptAction } from "@/lib/actions/work-sample";
import {
  flushPendingTaskAttempts,
  listPendingTaskAttempts,
} from "@/lib/work-samples/offline-storage";

export const WS_PENDING_EVENT = "pc:ws-pending-updated";

export function WorkSampleOfflineSync({
  studentId,
  studentCode,
}: {
  studentId: string;
  studentCode: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "syncing" | "done">("idle");
  const [syncedCount, setSyncedCount] = useState(0);

  useEffect(() => {
    let active = true;

    async function trySync() {
      if (typeof navigator !== "undefined" && !navigator.onLine) return;
      const pending = listPendingTaskAttempts(studentId);
      if (pending.length === 0) return;

      if (active) setStatus("syncing");
      const result = await flushPendingTaskAttempts(studentId, async (attempt) => {
        const res = await submitTaskAttemptAction(attempt);
        if (res.ok) return { ok: true, syncedAt: res.syncedAt };
        if (res.retryable === false) return { ok: true };
        return { ok: false };
      });

      if (!active) return;
      if (result.synced.length > 0) {
        setSyncedCount(result.synced.length);
        setStatus("done");
        router.refresh();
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
        status === "syncing"
          ? "border-status-warning bg-status-warning-surface text-status-warning"
          : "border-status-success bg-status-success-wash text-status-success-deep"
      }`}
    >
      {status === "syncing"
        ? `Đang đồng bộ bài trải nghiệm nghề của mã ${studentCode}…`
        : `Đã đồng bộ ${syncedCount} bài trải nghiệm nghề`}
    </div>
  );
}
