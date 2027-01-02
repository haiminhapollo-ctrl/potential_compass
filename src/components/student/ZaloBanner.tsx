"use client";

import { useEffect, useState } from "react";
import { AlertIcon } from "@/components/ui/Motifs";

const DISMISS_KEY = "pc_zalo_banner_dismissed";

/**
 * Detects Zalo in-app WebView and shows a compact, dismissible static warning banner
 * advising students to open the link in Chrome so sessions and drafts persist reliably.
 */
export function ZaloBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === "1") return;
    } catch {
      // sessionStorage blocked — still show if in Zalo
    }
    const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
    if (/zalo/i.test(ua)) {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  function dismiss() {
    setVisible(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  }

  return (
    <div role="region" aria-label="Lưu ý khi mở bằng Zalo" className="border-b border-status-warning bg-status-warning-surface">
      <div className="mx-auto flex w-full max-w-lg items-start justify-between gap-3 px-4 py-2.5 text-sm text-status-warning md:max-w-2xl lg:max-w-3xl">
        <div className="flex items-start gap-2">
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="leading-[1.5]">
            Em đang mở trong Zalo. Nên chọn <strong className="font-semibold">Mở bằng trình duyệt (Chrome)</strong> để không mất bài làm nháp.
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="focus-ring min-h-[36px] shrink-0 rounded-full border border-status-warning px-4 py-1 text-xs font-medium text-status-warning transition-all duration-200 hover:bg-status-warning-wash"
        >
          Đóng
        </button>
      </div>
    </div>
  );
}
