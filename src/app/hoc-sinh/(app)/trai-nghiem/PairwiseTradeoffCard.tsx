"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { getDomain } from "@/lib/domains";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { submitPairwiseComparisonAction } from "@/lib/actions/work-sample";
import type { PendingPairwisePrompt } from "@/lib/work-samples/attitude-engine";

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

export function PairwiseTradeoffCard({
  studentCode,
  prompt,
}: {
  studentCode: string;
  prompt: PendingPairwisePrompt;
}) {
  const router = useRouter();
  const openedAtRef = useRef<number>(Date.now());
  const [isPending, startTransition] = useTransition();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const domainA = getDomain(prompt.domainA);
  const domainB = getDomain(prompt.domainB);

  function submit(choice: "a" | "b" | "unclear") {
    setError(null);
    const decisionMs = Math.max(0, Date.now() - openedAtRef.current);
    startTransition(async () => {
      const res = await submitPairwiseComparisonAction({
        comparisonId: makeUuid(),
        studentCode,
        domainA: prompt.domainA,
        domainB: prompt.domainB,
        taskAId: prompt.taskAId,
        taskBId: prompt.taskBId,
        choice,
        decisionMs,
      });
      if (!res.ok) {
        setError("Chưa lưu được lựa chọn. Em thử bấm lại nhé.");
        return;
      }
      setDone(true);
      router.refresh();
    });
  }

  if (done) return null;

  return (
    <Card className="space-y-4 rounded-3xl border-[#0071E3]/40">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#0071E3]">
          So sánh nhanh · 15 giây
        </p>
        <CardTitle className="mt-1">
          Trong 2 việc em vừa thử, nếu tuần sau bắt buộc phải làm thêm 1 cái giống thế, em chọn bên nào?
        </CardTitle>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          disabled={isPending}
          onClick={() => submit("a")}
          className="focus-ring flex flex-col items-start gap-2.5 rounded-2xl border border-[#D2D2D7]/80 bg-[#F5F5F7] p-4 text-left transition-all duration-200 hover:border-[#0071E3] hover:bg-[#0071E3]/[0.04]"
        >
          {domainA && (
            <Badge colorHex={domainA.colorHex}>
              {domainA.icon} {domainA.name}
            </Badge>
          )}
          <span className="text-sm font-semibold text-[#1D1D1F]">{prompt.taskATitle}</span>
        </button>

        <button
          type="button"
          disabled={isPending}
          onClick={() => submit("b")}
          className="focus-ring flex flex-col items-start gap-2.5 rounded-2xl border border-[#D2D2D7]/80 bg-[#F5F5F7] p-4 text-left transition-all duration-200 hover:border-[#0071E3] hover:bg-[#0071E3]/[0.04]"
        >
          {domainB && (
            <Badge colorHex={domainB.colorHex}>
              {domainB.icon} {domainB.name}
            </Badge>
          )}
          <span className="text-sm font-semibold text-[#1D1D1F]">{prompt.taskBTitle}</span>
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="neutral"
          size="sm"
          disabled={isPending}
          onClick={() => submit("unclear")}
        >
          Cả 2 đều chưa rõ
        </Button>
        <p className="text-xs text-[#6E6E73]">
          Không có đúng sai — chọn bên em thấy dễ chịu hơn khi phải làm thật.
        </p>
      </div>

      {error && (
        <p role="alert" className="notice-error">
          {error}
        </p>
      )}
    </Card>
  );
}
