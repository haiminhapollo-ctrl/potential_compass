"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { LacArrow, SunStar } from "@/components/ui/Motifs";
import type { ExplorationPathSummary } from "@/lib/exploration-path";

// ============================================================================
// THANH HANH TRINH KHAM PHA (lay cam hung Deep-Path, toi gian cho Potential Compass)
// ----------------------------------------------------------------------------
// - Nam TRONG luong trang (khong `fixed`) => khong bao gio de len StudentNav o mobile.
// - Phang tuyet doi: vien muc 1px (#E2DED5), khong blur, khong bong GPU.
// - Mot sac xanh reu cho thanh tien do; dat nung chi danh cho nhom hien tai chua thu.
// - Mau 8 nhom chi dung tren cham hinh thoi (diamond) di kem ten nhom.
// - Vang dat chi dung cho icon SunStar khi thu du 8/8 nhom (khong dung cho chu).
// ============================================================================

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

  const allExplored = exploredDomainsCount >= totalDomains;
  const currentStep = steps.find((s) => s.isCurrent) ?? null;
  const remaining = Math.max(0, totalDomains - exploredDomainsCount);

  return (
    <section
      aria-label="Hành trình khám phá theo học kỳ và 8 nhóm lĩnh vực"
      className="clay above-grain p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-ink-500">
            Hành trình khám phá · {termLabel}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-ink-900">
            {allExplored && <SunStar className="h-4 w-4 shrink-0 text-ochre-600" />}
            <span className="pretty">
              {allExplored ? (
                <>
                  Em đã thử đủ <span className="nums">{exploredDomainsCount}/{totalDomains}</span> nhóm ·{" "}
                  <span className="nums">{completedTermActivitiesCount}/{totalTermActivitiesCount}</span> bài kỳ này
                </>
              ) : (
                <>
                  <span className="nums">{exploredDomainsCount}/{totalDomains}</span> nhóm đã thử ·{" "}
                  <span className="nums">{completedTermActivitiesCount}/{totalTermActivitiesCount}</span> bài kỳ này
                </>
              )}
            </span>
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((v) => !v)}
            className="clay-press focus-ring inline-flex items-center gap-1.5 rounded-clay-sm border border-clay-line
                       bg-clay-surface px-3 py-2 text-xs font-bold text-ink-800 hover:bg-clay-sunken"
          >
            <span>{open ? "Thu gọn" : "Bản đồ 8 nhóm"}</span>
            <svg
              viewBox="0 0 12 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
              className={`h-3 w-3 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
            >
              <path d="M2.5 4.5 6 8l3.5-3.5" />
            </svg>
          </button>

          {nextAction && (
            <Link
              href={nextAction.href}
              className="clay-press focus-ring inline-flex items-center gap-1.5 rounded-clay-sm border border-brand-800
                         bg-brand-600 px-3 py-2 text-xs font-bold text-white hover:bg-brand-700 active:bg-brand-800"
            >
              <span>{nextAction.label}</span>
              <LacArrow className="h-2.5 w-4 shrink-0" />
            </Link>
          )}
        </div>
      </div>

      {/* Thanh tien do 8 doan phang: don sac xanh reu, dat nung chi cho nhom dang mo chua thu */}
      <div
        className="mt-3.5 grid grid-cols-8 gap-1.5"
        role="img"
        aria-label={`Đã thử ${exploredDomainsCount} trên ${totalDomains} nhóm lĩnh vực${
          currentStep ? `, đang ở nhóm ${currentStep.name}` : ""
        }`}
      >
        {steps.map((step) => {
          const segmentClass =
            step.isCurrent && !step.explored
              ? "border-terracotta-700 bg-terracotta-600"
              : step.isCurrent && step.explored
                ? "border-brand-900 bg-brand-700"
                : step.explored
                  ? "border-brand-600 bg-brand-500"
                  : "border-clay-line bg-clay-sunken";
          return (
            <span
              key={step.code}
              className={`h-2.5 rounded-full border transition-colors duration-150 ${segmentClass}`}
              title={`${step.name}: ${step.explored ? `đã thử (${step.completedCount} lượt)` : "chưa thử"}`}
            />
          );
        })}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-medium text-ink-500">
        {currentStep ? (
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <span
              className="h-2 w-2 shrink-0 rotate-45"
              style={{ backgroundColor: currentStep.colorHex }}
              aria-hidden
            />
            <span className="truncate">
              Đang xem: <strong className="font-bold text-ink-800">{currentStep.name}</strong>
              {!currentStep.explored && " (chưa thử)"}
            </span>
          </span>
        ) : (
          <span>Mỗi nhóm có bài ngắn 3–5 phút để em thử dần.</span>
        )}
        <span className="nums shrink-0 font-bold text-ink-600">
          {remaining > 0 ? `Còn ${remaining} nhóm chưa thử` : "Đã khám phá đủ 8 nhóm"}
        </span>
      </div>

      {open && (
        <div id={panelId} className="mt-4 border-t border-clay-line pt-4">
          <div className="clay-sunken px-3.5 py-3">
            <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-brand-700">
              <span className="nums">
                Chặng {termStepIndex}/{totalTerms}
              </span>{" "}
              · {termLabel}
            </p>
            <p className="pretty mt-1 text-sm font-medium text-ink-700">Trọng tâm: {termFocus}.</p>
          </div>

          <ol className="mt-3 space-y-2">
            {steps.map((step) => {
              const statusLabel = step.explored
                ? `✓ ${step.completedCount} lượt`
                : step.isCurrent
                  ? "Đang mở"
                  : "Chưa thử";
              const statusClass = step.explored
                ? "text-status-success"
                : step.isCurrent
                  ? "text-terracotta-700"
                  : "text-ink-500";

              const content = (
                <>
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    <span
                      className="mt-1.5 h-2.5 w-2.5 shrink-0 rotate-45"
                      style={{ backgroundColor: step.colorHex }}
                      aria-hidden
                    />
                    <div className="min-w-0">
                      <p className="pretty text-sm font-bold leading-snug text-ink-800">
                        <span className="mr-1" aria-hidden>
                          {step.icon}
                        </span>
                        {step.name}
                      </p>
                      <p className="pretty mt-0.5 text-xs font-medium text-ink-500">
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
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className={`nums text-xs font-bold ${statusClass}`}>{statusLabel}</span>
                    {step.suggestedActivityId && <LacArrow className="h-3 w-4 text-brand-600" />}
                  </div>
                </>
              );

              if (step.suggestedActivityId) {
                return (
                  <li key={step.code}>
                    <Link
                      href={`/hoc-sinh/hoat-dong/${step.suggestedActivityId}`}
                      onClick={() => setOpen(false)}
                      className={`clay-press focus-ring flex items-center justify-between gap-3 rounded-clay-sm border px-3.5 py-3
                        ${
                          step.isCurrent
                            ? "border-brand-400 bg-brand-50"
                            : "border-clay-line bg-clay-surface hover:border-brand-400 hover:bg-clay-sunken"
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
                  className={`flex items-center justify-between gap-3 rounded-clay-sm border px-3.5 py-3
                    ${step.isCurrent ? "border-brand-300 bg-brand-100" : "border-clay-line bg-clay-surface"}`}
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
