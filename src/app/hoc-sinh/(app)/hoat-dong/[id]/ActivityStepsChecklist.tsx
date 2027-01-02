"use client";

import { useEffect, useState } from "react";
import { todayISOVN } from "@/lib/date";
import { hash32 } from "@/lib/survey";

// ============================================================================
// DANH SACH BUOC THUC HANH DIY (tich ✓ tung buoc, luu rieng theo ma hoc sinh)
// ----------------------------------------------------------------------------
// - Khoa localStorage gom studentId + activityId => an toan tren may dung chung.
// - Luu kem ngay + dau van tay noi dung buoc => tu dong don khi giao vien sua
//   buoc, khi em da lam xong vao ngay cu, hoac sau 7 ngay (giu duoc khi De danh).
// - KHONG chan nut nop phan hoi: day la cong cu ho tro em theo doi nhip lam.
// ============================================================================

const PREFIX = "pc_steps:";
const STEPS_MAX_DAYS = 7;

interface StoredSteps {
  t: number;
  d: string;
  h: string;
  c: number[];
}

function readStored(key: string): StoredSteps | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSteps>;
    if (
      typeof parsed.t !== "number" ||
      typeof parsed.d !== "string" ||
      typeof parsed.h !== "string" ||
      !Array.isArray(parsed.c)
    ) {
      return null;
    }
    return {
      t: parsed.t,
      d: parsed.d,
      h: parsed.h,
      c: parsed.c.filter((i): i is number => typeof i === "number" && Number.isInteger(i)),
    };
  } catch {
    return null;
  }
}

export function ActivityStepsChecklist({
  studentId,
  activityId,
  instructions,
  lastCompletedBeforeToday,
}: {
  studentId: string;
  activityId: string;
  instructions: string[];
  lastCompletedBeforeToday: string | null;
}) {
  const [checked, setChecked] = useState<number[]>([]);
  const storageKey = `${PREFIX}${studentId}:${activityId}`;
  const stepsHash = hash32(JSON.stringify(instructions)).toString(16);
  const total = instructions.length;

  useEffect(() => {
    try {
      const now = Date.now();
      for (const k of Object.keys(localStorage)) {
        if (!k.startsWith(PREFIX)) continue;
        const item = readStored(k);
        if (!item || !(now - item.t < STEPS_MAX_DAYS * 86_400_000)) {
          localStorage.removeItem(k);
        }
      }
    } catch {
      // localStorage bi chan -> van cho tich tam trong bo nho
    }

    const saved = readStored(storageKey);
    if (!saved || saved.h !== stepsHash) {
      setChecked([]);
      return;
    }
    if (lastCompletedBeforeToday && saved.d <= lastCompletedBeforeToday) {
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // bo qua
      }
      setChecked([]);
      return;
    }
    const valid = [...new Set(saved.c.filter((i) => i >= 0 && i < total))].sort((a, b) => a - b);
    setChecked(valid);
  }, [storageKey, stepsHash, total, lastCompletedBeforeToday]);

  function persist(next: number[]) {
    try {
      if (next.length === 0) {
        localStorage.removeItem(storageKey);
      } else {
        const payload: StoredSteps = { t: Date.now(), d: todayISOVN(), h: stepsHash, c: next };
        localStorage.setItem(storageKey, JSON.stringify(payload));
      }
    } catch {
      // het dung luong / bi chan -> bo qua
    }
  }

  function toggle(idx: number) {
    setChecked((prev) => {
      const next = prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx].sort((a, b) => a - b);
      persist(next);
      return next;
    });
  }

  function reset() {
    setChecked([]);
    persist([]);
  }

  if (total === 0) return null;

  const checkedCount = checked.length;
  const pct = Math.round((checkedCount / total) * 100);

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-500">Các bước thực hiện</p>
        <div className="flex items-center gap-3">
          <span className="nums text-xs font-semibold text-brand-700" aria-live="polite">
            Đã xong {checkedCount}/{total} bước
          </span>
          {checkedCount > 0 && (
            <button
              type="button"
              onClick={reset}
              className="focus-ring rounded-full px-2.5 py-1 text-xs font-medium text-[#1E3A5F] transition-colors duration-200 hover:underline"
            >
              Đặt lại
            </button>
          )}
        </div>
      </div>

      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E8E8ED]" aria-hidden>
        <div className="h-full rounded-full bg-[#1E3A5F] transition-[width] duration-200" style={{ width: `${pct}%` }} />
      </div>

      <p className="mt-2.5 text-sm text-[#6E6E73]">
        Bấm vào từng bước khi em làm xong (tự lưu riêng cho mã học sinh của em).
      </p>

      <ol className="mt-3 space-y-2.5">
        {instructions.map((step, idx) => {
          const isChecked = checked.includes(idx);
          return (
            <li key={idx}>
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4
                            text-sm leading-relaxed transition-all duration-200
                            has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#1E3A5F]
                            has-[:focus-visible]:ring-offset-2
                            ${
                              isChecked
                                ? "border-[#1E3A5F] bg-[#1E3A5F]/[0.05] font-medium text-[#1D1D1F]"
                                : "border-[#D2D2D7]/80 bg-[#FFFFFF] font-normal text-[#1D1D1F] hover:border-[#1D1D1F]/40 hover:bg-[#F5F5F7]/60"
                            }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggle(idx)}
                  className="sr-only"
                />
                <span
                  aria-hidden
                  className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors duration-200
                              ${
                                isChecked
                                  ? "border-[#1E3A5F] bg-[#1E3A5F] text-white"
                                  : "border-[#D2D2D7] bg-[#FFFFFF] text-transparent"
                              }`}
                >
                  <svg
                    viewBox="0 0 12 12"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-3 w-3"
                  >
                    <path d="M2.2 6.3 4.9 9l4.9-5.8" />
                  </svg>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="nums mr-1.5 font-semibold text-[#1E3A5F]">{idx + 1}.</span>
                  {step}
                </span>
              </label>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
