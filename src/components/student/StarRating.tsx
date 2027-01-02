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
              className={`focus-ring inline-flex h-11 w-11 items-center justify-center rounded-full border text-sm font-medium transition-all duration-200 ${
                filled
                  ? "border-[#0071E3] bg-[#0071E3] text-white hover:bg-[#0077ED]"
                  : "border-[#D2D2D7] bg-[#FFFFFF] text-[#1D1D1F] hover:border-[#0071E3] hover:text-[#0071E3]"
              }`}
            >
              {star}
            </button>
          );
        })}
      </div>

      <p className="mt-2.5 min-h-[1.5rem] text-sm font-medium text-[#6E6E73]">
        {value ? `${value}/5 · ${LABELS[value]}` : "Chọn mức độ hứng thú từ 1 đến 5"}
      </p>
    </div>
  );
}
