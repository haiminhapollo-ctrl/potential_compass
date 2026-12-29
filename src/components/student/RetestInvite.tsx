import { LinkButton } from "@/components/ui/Button";

export function RetestInvite({ wave }: { wave: string }) {
  return (
    <div className="rounded border border-brand-600 bg-brand-50 p-4">
      <p className="text-sm leading-[1.6] text-ink-900">
        Thầy cô mời em làm bài khảo sát lần {wave.slice(1)}. Em chọn theo suy nghĩ hiện tại, không
        cần nhớ lần trước đã chọn gì.
      </p>
      <LinkButton href={`/hoc-sinh/khao-sat?dot=${wave}`} className="mt-3 w-full">
        Làm khảo sát lần {wave.slice(1)}
      </LinkButton>
    </div>
  );
}
