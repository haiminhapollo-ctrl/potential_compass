"use client";

import { useState } from "react";

const LABELS: Record<number, string> = {
  1: "Không thích",
  2: "Bình thường",
  3: "Khá thích",
  4: "Thích",
  5: "Rất thích",
};

export function StarRating({ name, defaultValue = 0 }: { name: string; defaultValue?: number }) {
  const [value, setValue] = useState(defaultValue);

  return (
    <div>
      <input type="hidden" name={name} value={value} />

      <div
        className="flex flex-wrap gap-2"
        role="radiogroup"
        aria-label="Mức độ hứng thú"
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const selected = value === star;
          const filled = star <= value;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${star} trên 5 - ${LABELS[star]}`}
              onClick={() => setValue(star)}
              className={`focus-ring inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border px-3 text-sm font-semibold ${
                filled
                  ? "border-brand-800 bg-brand-600 text-white"
                  : "border-border-interactive bg-surface-card text-ink-800 hover:bg-surface-sunken"
              }`}
            >
              {star}
            </button>
          );
        })}
      </div>

      <p className="mt-2 min-h-[1.5rem] text-sm font-semibold text-ink-700">
        {value ? `${value}/5 · ${LABELS[value]}` : "Chọn mức độ hứng thú từ 1 đến 5"}
      </p>
    </div>
  );
}
