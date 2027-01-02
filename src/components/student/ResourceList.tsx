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
    <ul className="mt-4 space-y-2.5">
      {resources.map((r) => {
        const href = r.url ?? (r.type === "video" ? youtubeSearchUrl(r.title) : webSearchUrl(r.title));
        return (
          <li key={r.id}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="focus-ring block min-h-[44px] rounded-2xl border border-[#D2D2D7]/80 bg-[#FFFFFF] px-4 py-3.5 transition-all duration-200 hover:border-[#0071E3]"
            >
              <p className="text-sm font-semibold text-[#1D1D1F]">{r.title}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-[#6E6E73]">{r.description}</p>
              <p className="mt-1.5 text-xs font-medium text-[#6E6E73]">
                {r.durationLabel} · {TYPE_LABEL[r.type]} ·{" "}
                <span className="text-[#0066CC] hover:underline">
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
