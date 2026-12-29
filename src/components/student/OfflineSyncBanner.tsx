"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { flushQueue, getQueuedLogs } from "@/lib/offline/queue";
import { submitActivityLogAction } from "@/lib/actions/activity-log";

/**
 * Non-fixed static banner in normal document flow.
 * Strictly flushes ONLY queued activity logs belonging to the currently active `studentCode`.
 */
export function OfflineSyncBanner({ studentCode }: { studentCode: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "syncing" | "done">("idle");
  const [syncedCount, setSyncedCount] = useState(0);

  useEffect(() => {
    let active = true;

    async function trySync() {
      if (typeof navigator !== "undefined" && !navigator.onLine) return;
      const pending = await getQueuedLogs(studentCode);
      if (pending.length === 0) return;

      if (active) setStatus("syncing");
      const result = await flushQueue(studentCode, async (log) =>
        submitActivityLogAction({ ...log, source: "offline_sync" })
      );
      if (!active) return;

      if (result.synced > 0) {
        setSyncedCount(result.synced);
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
    window.addEventListener("online", trySync);
    return () => {
      active = false;
      window.removeEventListener("online", trySync);
    };
  }, [router, studentCode]);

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
        ? `Đang gửi bài làm lúc mất mạng của mã ${studentCode}…`
        : `Đã gửi ${syncedCount} hoạt động em làm lúc mất mạng`}
    </div>
  );
}
