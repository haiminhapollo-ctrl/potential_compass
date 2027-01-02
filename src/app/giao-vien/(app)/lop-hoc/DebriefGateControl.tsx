"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import type { SetDebriefGateResponse } from "@/lib/work-samples/contracts";

export function DebriefGateControl({
  classId,
  taskId,
  initialUnlocked,
  initialUnlockedAt,
}: {
  classId: string;
  taskId: string;
  initialUnlocked: boolean;
  initialUnlockedAt: string | null;
}) {
  const router = useRouter();
  const [isUnlocked, setIsUnlocked] = useState(initialUnlocked);
  const [unlockedAt, setUnlockedAt] = useState<string | null>(initialUnlockedAt);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleGate(nextUnlocked: boolean) {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/teacher/work-samples/debrief-gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classId, taskId, isUnlocked: nextUnlocked }),
      });
      const data = (await res.json().catch(() => null)) as SetDebriefGateResponse | null;
      if (!res.ok || !data?.ok || !data.gate) {
        setError("Chưa cập nhật được trạng thái cổng đối chiếu. Thầy cô thử lại nhé.");
        return;
      }
      setIsUnlocked(data.gate.isUnlocked);
      setUnlockedAt(data.gate.unlockedAt);
      router.refresh();
    } catch {
      setError("Mất kết nối máy chủ. Thầy cô thử lại sau.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-0.5">
        <span
          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
            isUnlocked
              ? "border-status-success bg-status-success-wash text-status-success-deep"
              : "border-status-warning bg-status-warning-wash text-status-warning"
          }`}
        >
          {isUnlocked ? "Đã mở đối chiếu cho lớp" : "Đang khóa đối chiếu"}
        </span>
        {isUnlocked && unlockedAt && (
          <p className="nums text-xs text-ink-500">
            Mở lúc: {new Date(unlockedAt).toLocaleString("vi-VN")}
          </p>
        )}
        {error && <p className="text-xs font-semibold text-status-error">{error}</p>}
      </div>

      <Button
        type="button"
        variant={isUnlocked ? "secondary" : "primary"}
        disabled={pending}
        onClick={() => toggleGate(!isUnlocked)}
      >
        {pending
          ? "Đang lưu…"
          : isUnlocked
            ? "Khóa lại đối chiếu"
            : "Mở đối chiếu"}
      </Button>
    </div>
  );
}
