"use client";

import { useId, useState } from "react";
import Link from "next/link";
import type { ExplorationPathSummary } from "@/lib/exploration-path";

export function ExplorationPathBar({ summary }: { summary: ExplorationPathSummary }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const {
    termLabel,
    termFocus,
    termStepIndex,
    totalTerms,
    exploredDomainsCount,
    totalDomains,
    completedTermActivitiesCount,
    totalTermActivitiesCount,
    steps,
    nextAction,
  } = summary;

  const currentStep = steps.find((s) => s.isCurrent) ?? null;
  const remaining = Math.max(0, totalDomains - exploredDomainsCount);

  return (
    <section
      aria-label="Hành trình khám phá theo học kỳ và 8 nhóm lĩnh vực"
      className="panel p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-500">
            Hành trình khám phá · {termLabel}
          </p>
          <p className="mt-1 text-sm font-semibold text-ink-900">
            <span className="nums">
              {exploredDomainsCount}/{totalDomains}
            </span>{" "}
            nhóm đã thử ·{" "}
            <span className="nums">
              {completedTermActivitiesCount}/{totalTermActivitiesCount}
            </span>{" "}
            bài kỳ này
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((v) => !v)}
            className="focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded border border-border-interactive bg-surface-card px-3 py-2 text-xs font-semibold text-ink-800 hover:bg-surface-sunken"
          >
            <span>{open ? "Thu gọn" : "Bản đồ 8 nhóm"}</span>
          </button>

          {nextAction && (
            <Link
              href={nextAction.href}
              className="focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded border border-brand-800 bg-brand-600 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-700"
            >
              <span>{nextAction.label}</span>
              <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </div>

      <div
        className="mt-3.5 grid grid-cols-8 gap-1"
        role="img"
        aria-label={`Đã thử ${exploredDomainsCount} trên ${totalDomains} nhóm lĩnh vực${
          currentStep ? `, đang ở nhóm ${currentStep.name}` : ""
        }`}
      >
        {steps.map((step) => {
          const segmentClass =
            step.isCurrent && !step.explored
              ? "border-brand-600 bg-brand-100"
              : step.explored
                ? "border-brand-800 bg-brand-600"
                : "border-border-passive bg-surface-sunken";
          return (
            <span
              key={step.code}
              className={`h-2.5 rounded-sm border ${segmentClass}`}
              title={`${step.name}: ${step.explored ? `đã thử (${step.completedCount} lượt)` : "chưa thử"}`}
            />
          );
        })}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-ink-500">
        {currentStep ? (
          <span className="truncate">
            Đang xem: <strong className="font-semibold text-ink-900">{currentStep.name}</strong>
            {!currentStep.explored && " (chưa thử)"}
          </span>
        ) : (
          <span>Mỗi nhóm có bài ngắn 3–5 phút để em thử dần.</span>
        )}
        <span className="nums shrink-0 font-semibold text-ink-700">
          {remaining > 0 ? `Còn ${remaining} nhóm chưa thử` : "Đã khám phá đủ 8 nhóm"}
        </span>
      </div>

      {open && (
        <div id={panelId} className="mt-4 border-t border-border-passive pt-4">
          <div className="panel-sunken px-3.5 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-brand-700">
              <span className="nums">
                Chặng {termStepIndex}/{totalTerms}
              </span>{" "}
              · {termLabel}
            </p>
            <p className="mt-1 text-sm leading-[1.6] text-ink-700">Trọng tâm: {termFocus}.</p>
          </div>

          <ol className="mt-3 divide-y divide-border-passive rounded border border-border-passive bg-surface-card">
            {steps.map((step) => {
              const statusLabel = step.explored
                ? `Đã thử (${step.completedCount})`
                : step.isCurrent
                  ? "Đang mở"
                  : "Chưa thử";
              const statusClass = step.explored
                ? "text-status-success"
                : step.isCurrent
                  ? "text-brand-700"
                  : "text-ink-500";

              const content = (
                <>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink-900">{step.name}</p>
                    <p className="mt-0.5 text-xs text-ink-500">
                      {step.suggestedActivityTitle ? (
                        <>Gợi ý: {step.suggestedActivityTitle}</>
                      ) : (
                        <>
                          <span className="nums">
                            {step.completedTermCount}/{step.totalTermCount}
                          </span>{" "}
                          bài trong học kỳ này
                        </>
                      )}
                    </p>
                  </div>
                  <span className={`nums shrink-0 text-xs font-semibold ${statusClass}`}>
                    {statusLabel}
                  </span>
                </>
              );

              if (step.suggestedActivityId) {
                return (
                  <li key={step.code}>
                    <Link
                      href={`/hoc-sinh/hoat-dong/${step.suggestedActivityId}`}
                      onClick={() => setOpen(false)}
                      className={`focus-ring flex min-h-[48px] items-center justify-between gap-3 px-3.5 py-3 hover:bg-surface-sunken ${
                        step.isCurrent ? "bg-brand-50" : ""
                      }`}
                    >
                      {content}
                    </Link>
                  </li>
                );
              }

              return (
                <li
                  key={step.code}
                  className={`flex items-center justify-between gap-3 px-3.5 py-3 ${
                    step.isCurrent ? "bg-brand-50" : ""
                  }`}
                >
                  {content}
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}
