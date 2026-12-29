"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

interface MediaTapCardProps {
  kind: "video" | "image";
  title: string;
  embedUrl?: string;
  imageUrl?: string;
  externalUrl: string;
}

/**
 * Zero-auto-load media card with fixed aspect ratio (no CLS).
 * Nothing is fetched from YouTube or remote image hosts until the student taps to load.
 * Always keeps a lightweight external link fallback for low-RAM Android WebViews.
 */
export function MediaTapCard({ kind, title, embedUrl, imageUrl, externalUrl }: MediaTapCardProps) {
  const [loaded, setLoaded] = useState(false);

  if (kind === "video" && embedUrl) {
    return (
      <div className="space-y-2">
        <div className="aspect-video w-full overflow-hidden rounded border border-border-passive bg-surface-sunken">
          {loaded ? (
            <iframe
              src={embedUrl}
              title={`Video: ${title}`}
              className="h-full w-full"
              allow="accelerometer; clipboard-write; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-4 text-center">
              <p className="text-sm font-semibold text-ink-800">
                Video minh họa chưa được tải để tiết kiệm dung lượng mạng.
              </p>
              <Button type="button" variant="secondary" onClick={() => setLoaded(true)}>
                Xem video
              </Button>
            </div>
          )}
        </div>
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="focus-ring inline-block text-sm font-semibold text-brand-600 underline hover:text-brand-800"
        >
          Mở video trên YouTube (nhẹ hơn cho máy yếu) ↗
        </a>
      </div>
    );
  }

  if (kind === "image" && imageUrl) {
    return (
      <div className="space-y-2">
        <div className="aspect-video w-full overflow-hidden rounded border border-border-passive bg-surface-sunken">
          {loaded ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={`Hình minh họa: ${title}`}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-4 text-center">
              <p className="text-sm font-semibold text-ink-800">
                Ảnh minh họa chưa được tải để tiết kiệm dung lượng mạng.
              </p>
              <Button type="button" variant="secondary" onClick={() => setLoaded(true)}>
                Xem ảnh
              </Button>
            </div>
          )}
        </div>
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="focus-ring inline-block text-sm font-semibold text-brand-600 underline hover:text-brand-800"
        >
          Mở ảnh trong tab mới ↗
        </a>
      </div>
    );
  }

  return (
    <a
      href={externalUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="focus-ring flex min-h-[44px] items-center justify-between gap-2 rounded border border-border-interactive bg-surface-card px-4 py-2.5 text-sm font-semibold text-brand-600 hover:bg-surface-sunken"
    >
      <span>Mở tài liệu minh họa</span>
      <span aria-hidden="true">↗</span>
    </a>
  );
}
