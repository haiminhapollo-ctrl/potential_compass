/**
 * Feature flag bat/tat phan he trai nghiem nghe nghiep High-Friction Work Samples
 * tai route rieng `/hoc-sinh/trai-nghiem` (chay song song voi hoat dong 3-5 phut cu).
 */
export function isWorkSamplesEnabled(): boolean {
  const raw = process.env.NEXT_PUBLIC_ENABLE_WORK_SAMPLES;
  if (!raw) return false;
  const normalized = raw.trim().toLowerCase();
  return normalized === "true" || normalized === "1";
}
