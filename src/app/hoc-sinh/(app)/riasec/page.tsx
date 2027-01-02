import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { RIASEC_ITEMS, RIASEC_SCALE } from "@/lib/content/riasec-items";
import { isRiasecPending } from "@/lib/profile-service";
import { RIASEC_NOTICE } from "@/lib/riasec";
import { Button } from "@/components/ui/Button";
import { submitRiasecAction } from "./actions";

// Bai doi chieu RIASEC (O*NET Mini-IP, de xuat B1) - hoc sinh KHONG nhan ket qua; chi de kiem dinh bo khao sat.
export default async function RiasecPage({ searchParams }: { searchParams: Promise<{ loi?: string }> }) {
  const { loi } = await searchParams;
  const session = await getSession();
  if (!session) redirect("/hoc-sinh/dang-nhap");
  if (!(await isRiasecPending(session.id))) redirect("/hoc-sinh/ho-so");

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-[#1D1D1F]">Em thích những công việc nào?</h1>
        <p className="text-base leading-relaxed text-[#6E6E73]">
          Với mỗi việc, chọn mức em thích. Không cần nghĩ em có làm giỏi hay không, cũng không cần nghĩ đến tiền lương
          hay học bao lâu. Không có đúng sai. (30 câu, khoảng 5 phút)
        </p>
      </div>
      <form action={submitRiasecAction} className="space-y-4">
        <input type="hidden" name="startedAt" value={new Date().toISOString()} />
        {RIASEC_ITEMS.map((item, idx) => (
          <fieldset key={item.id} className="panel p-6">
            <legend className="mb-3.5 text-base font-semibold tracking-tight text-[#1D1D1F]">
              {idx + 1}. {item.text}
            </legend>
            <div className="flex flex-wrap gap-2">
              {RIASEC_SCALE.map((label, i) => (
                <label
                  key={label}
                  className="flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-[#D2D2D7] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#1D1D1F] transition-all duration-200
                              hover:border-[#1E3A5F] has-[:checked]:border-[#1E3A5F] has-[:checked]:bg-[#1E3A5F] has-[:checked]:text-white"
                >
                  <input type="radio" name={`r_${item.id}`} value={i + 1} required className="sr-only" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        {loi && (
          <p role="alert" className="notice-error">
            Em chọn đủ 30 câu rồi bấm nộp nhé.
          </p>
        )}
        <Button type="submit" variant="primary" className="w-full">
          Nộp bài
        </Button>
      </form>
      <footer className="space-y-1.5 text-xs leading-relaxed text-[#6E6E73]">
        <p>{RIASEC_NOTICE.vi}</p>
        <p lang="en">{RIASEC_NOTICE.en}</p>
        <details>
          <summary className="cursor-pointer font-medium text-[#1D1D1F]">Điều chỉnh và miễn trừ (modifications and disclaimers)</summary>
          <p className="mt-1">{RIASEC_NOTICE.modifications}</p>
          <a href={RIASEC_NOTICE.licenseUrl} className="apple-link" target="_blank" rel="noreferrer">
            O*NET Tools Developer License
          </a>
        </details>
      </footer>
    </div>
  );
}
