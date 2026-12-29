import type { InsightProvenance } from "@/lib/types";

export function InsightSourceNote({ provenance }: { provenance: InsightProvenance | null }) {
  const by =
    provenance?.source === "gemini"
      ? `do AI (${provenance.model ?? "Gemini"}) viết lại từ điểm`
      : "viết theo mẫu có sẵn từ điểm";
  return (
    <p className="mt-3 border-t border-border-passive pt-3 text-xs leading-[1.6] text-ink-500">
      Cách có kết quả: câu trả lời khảo sát + đánh giá hoạt động → điểm tính theo quy tắc cố định →
      nhận xét {by}. Đây là hồ sơ <strong className="font-semibold">sở thích</strong> để khám phá,
      không phải bài kiểm tra năng lực hay kết luận nghề nghiệp.
    </p>
  );
}
