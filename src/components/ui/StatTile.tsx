export function StatTile({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="panel p-5 md:p-6">
      <p className="text-xs font-medium uppercase tracking-wider text-[#6E6E73]">{label}</p>
      <p className="nums mt-2 text-3xl font-semibold tracking-tight text-[#1D1D1F]">{value}</p>
      {hint && <p className="mt-1.5 text-xs text-[#6E6E73]">{hint}</p>}
    </div>
  );
}
