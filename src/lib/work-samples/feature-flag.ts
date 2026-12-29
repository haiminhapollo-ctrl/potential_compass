/**
 * Feature flag bat/tat phan he trai nghiem nghe nghiep High-Friction Work Samples
 * tai route rieng `/hoc-sinh/trai-nghiem` (chay song song voi hoat dong 3-5 phut cu).
 *
 * Mac dinh BAT (`true`) khi bien moi truong chua dat de ban pilot chay ngay tren
 * Vercel sau khi merge; co the tat tuc thi bang `NEXT_PUBLIC_ENABLE_WORK_SAMPLES=false`.
 */
export function isWorkSamplesEnabled(
  envValue: string | undefined = process.env.NEXT_PUBLIC_ENABLE_WORK_SAMPLES
): boolean {
  if (envValue === undefined || envValue.trim() === "") return true;
  const normalized = envValue.trim().toLowerCase();
  return normalized !== "false" && normalized !== "0" && normalized !== "off";
}
