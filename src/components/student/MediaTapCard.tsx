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
      <div className="space-y-2.5">
        <div className="aspect-video w-full overflow-hidden rounded-2xl border border-[#D2D2D7]/80 bg-[#F5F5F7]">
          {loaded ? (
            <iframe
              src={embedUrl}
              title={`Video: ${title}`}
              className="h-full w-full"
              allow="accelerometer; clipboard-write; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-5 text-center">
              <p className="text-sm font-medium text-[#1D1D1F]">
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
          className="focus-ring apple-link inline-block text-sm font-medium"
        >
          Mở video trên YouTube (nhẹ hơn cho máy yếu) ↗
        </a>
      </div>
    );
  }

  if (kind === "image" && imageUrl) {
    return (
      <div className="space-y-2.5">
        <div className="aspect-video w-full overflow-hidden rounded-2xl border border-[#D2D2D7]/80 bg-[#F5F5F7]">
          {loaded ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={`Hình minh họa: ${title}`}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-5 text-center">
              <p className="text-sm font-medium text-[#1D1D1F]">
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
          className="focus-ring apple-link inline-block text-sm font-medium"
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
      className="focus-ring inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#1E3A5F] bg-transparent px-6 py-2.5 text-sm font-medium text-[#1E3A5F] transition-all duration-200 hover:bg-[#1E3A5F] hover:text-white"
    >
      <span>Mở tài liệu minh họa</span>
      <span aria-hidden="true">↗</span>
    </a>
  );
}
