"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { submitTaskAttemptAction } from "@/lib/actions/work-sample";
import {
  flushPendingTaskAttempts,
  listPendingTaskAttempts,
} from "@/lib/work-samples/offline-storage";

export const WS_PENDING_EVENT = "pc:ws-pending-updated";

/**
 * Lang nghe su kien `online` (va khi vua mo app) de dong bo cac `TaskAttempt`
 * dang cho trong `localStorage` len server. Hoan toan tach biet voi hang doi
 * IndexedDB cua `activity_logs` cu.
 */
export function WorkSampleOfflineSync({ studentId }: { studentId: string }) {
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
        // Loi du lieu khong hop le (khong the thu lai) -> bo khoi hang doi de tranh lap vo han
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
        }, 4000);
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
  }, [router, studentId]);

  if (status === "idle") return null;

  return (
    <div
      role="status"
      className="animate-clay-rise fixed left-1/2 top-16 z-30 -translate-x-1/2 rounded-full
                 border border-brand-800 bg-brand-600 px-5 py-2.5 text-sm font-bold text-white"
    >
      {status === "syncing"
        ? "Đang đồng bộ bài trải nghiệm nghề lưu trên máy..."
        : `Đã đồng bộ ${syncedCount} bài trải nghiệm nghề`}
    </div>
  );
}
