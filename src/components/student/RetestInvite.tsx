import { LinkButton } from "@/components/ui/Button";

export function RetestInvite({ wave }: { wave: string }) {
  return (
    <div className="rounded-3xl border border-[#1E3A5F]/40 bg-[#FFFFFF] p-6">
      <p className="text-sm leading-relaxed text-[#1D1D1F]">
        Thầy cô mời em làm bài khảo sát lần {wave.slice(1)}. Em chọn theo suy nghĩ hiện tại, không
        cần nhớ lần trước đã chọn gì.
      </p>
      <LinkButton href={`/hoc-sinh/khao-sat?dot=${wave}`} variant="primary" className="mt-4 w-full sm:w-auto">
        Làm khảo sát lần {wave.slice(1)}
      </LinkButton>
    </div>
  );
}
