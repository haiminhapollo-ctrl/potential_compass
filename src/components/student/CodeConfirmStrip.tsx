export function CodeConfirmStrip({
  studentCode,
  label = "Đang nộp bài cho mã",
}: {
  studentCode: string;
  label?: string;
}) {
  return (
    <p
      className="panel-sunken px-3.5 py-2.5 text-sm text-ink-800"
      aria-live="polite"
    >
      {label}:{" "}
      <strong className="nums font-semibold text-brand-700">{studentCode}</strong>
    </p>
  );
}
