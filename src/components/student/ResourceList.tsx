import { webSearchUrl, youtubeSearchUrl } from "@/lib/media";
import type { Resource } from "@/lib/types";

const TYPE_LABEL: Record<Resource["type"], string> = {
  video: "Video",
  bai_viet: "Bài viết",
  khoa_hoc: "Khóa học",
  khac: "Khác",
};

export function ResourceList({ resources }: { resources: Resource[] }) {
  return (
    <ul className="mt-4 space-y-2">
      {resources.map((r) => {
        const href = r.url ?? (r.type === "video" ? youtubeSearchUrl(r.title) : webSearchUrl(r.title));
        return (
          <li key={r.id}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring block min-h-[44px] rounded border border-border-interactive bg-surface-card px-4 py-3 hover:bg-surface-sunken"
            >
              <p className="text-sm font-semibold text-ink-900">{r.title}</p>
              <p className="mt-0.5 text-sm leading-[1.6] text-ink-500">{r.description}</p>
              <p className="mt-1.5 text-xs font-semibold text-ink-500">
                {r.durationLabel} · {TYPE_LABEL[r.type]} ·{" "}
                <span className="text-brand-600 underline">
                  {r.url ? "Mở tài liệu ↗" : r.type === "video" ? "Tìm trên YouTube ↗" : "Tìm trên Google ↗"}
                </span>
              </p>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
