"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import type {
  CashflowWorkbenchConfig,
  CircuitLoadWorkbenchConfig,
  DialogueWorkbenchConfig,
  ForensicsWorkbenchConfig,
  GridStressWorkbenchConfig,
  PrintStudioWorkbenchConfig,
  WorkstationWorkbenchConfig,
} from "@/lib/work-samples/workstations";
import { AudioMixerSim, DiagnosticLabSim, RuleSchedulerSim } from "./WorkstationWorkbenchV32";

export interface WorkbenchSimResult {
  passed: boolean | null;
  interactionsCompleted: number;
  summary: string;
}

export function WorkstationWorkbench({
  config,
  twistUnlocked,
  onSimulateRun,
}: {
  config: WorkstationWorkbenchConfig;
  twistUnlocked: boolean;
  onSimulateRun: (result: WorkbenchSimResult) => void;
}) {
  switch (config.kind) {
    case "wood_grid_stress":
      return (
        <WoodGridStressLab
          config={config}
          twistUnlocked={twistUnlocked}
          onSimulateRun={onSimulateRun}
        />
      );
    case "circuit_load_sim":
      return (
        <CircuitLoadLab
          config={config}
          twistUnlocked={twistUnlocked}
          onSimulateRun={onSimulateRun}
        />
      );
    case "document_forensics":
      return <DocumentForensicsLab config={config} onSimulateRun={onSimulateRun} />;
    case "dialogue_sim":
      return <HumanDialogueLab config={config} onSimulateRun={onSimulateRun} />;
    case "cashflow_3day_sim":
      return <Cashflow3DayLab config={config} onSimulateRun={onSimulateRun} />;
    case "print_studio_sim":
      return (
        <PrintStudioLab
          config={config}
          twistUnlocked={twistUnlocked}
          onSimulateRun={onSimulateRun}
        />
      );
    case "diagnostic_lab_sim":
      return (
        <DiagnosticLabSim
          config={config}
          twistUnlocked={twistUnlocked}
          onSimulateRun={onSimulateRun}
        />
      );
    case "rule_scheduler_sim":
      return (
        <RuleSchedulerSim
          config={config}
          twistUnlocked={twistUnlocked}
          onSimulateRun={onSimulateRun}
        />
      );
    case "audio_mixer_sim":
      return (
        <AudioMixerSim
          config={config}
          twistUnlocked={twistUnlocked}
          onSimulateRun={onSimulateRun}
        />
      );
  }
}

// ============================================================================
// 1) WOOD GRID STRESS LAB (Tap-to-Select + Rotate 90° + Tap-to-Place, ZERO drag)
// ============================================================================

interface PlacedPieceState {
  pieceId: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

function WoodGridStressLab({
  config,
  twistUnlocked,
  onSimulateRun,
}: {
  config: GridStressWorkbenchConfig;
  twistUnlocked: boolean;
  onSimulateRun: (res: WorkbenchSimResult) => void;
}) {
  const [selectedPieceId, setSelectedPieceId] = useState<string>(config.pieces[0]?.id ?? "");
  const [rotated, setRotated] = useState(false);
  const [placed, setPlaced] = useState<PlacedPieceState[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{
    passed: boolean;
    wastePercent: number;
    message: string;
  } | null>(null);

  const defectKeys = useMemo(
    () => new Set(config.defectCells.map((d) => `${d.x},${d.y}`)),
    [config.defectCells]
  );

  const cellOwnerMap = useMemo(() => {
    const map = new Map<string, PlacedPieceState>();
    for (const p of placed) {
      for (let dx = 0; dx < p.w; dx++) {
        for (let dy = 0; dy < p.h; dy++) {
          map.set(`${p.x + dx},${p.y + dy}`, p);
        }
      }
    }
    return map;
  }, [placed]);

  const activePiece = config.pieces.find((p) => p.id === selectedPieceId) ?? null;
  const activeW = activePiece ? (rotated ? activePiece.h : activePiece.w) : 1;
  const activeH = activePiece ? (rotated ? activePiece.w : activePiece.h) : 1;

  function handleCellTap(x: number, y: number) {
    setErrorMsg(null);
    setTestResult(null);

    const existing = cellOwnerMap.get(`${x},${y}`);
    if (existing) {
      setPlaced((prev) => prev.filter((p) => p.pieceId !== existing.pieceId));
      setSelectedPieceId(existing.pieceId);
      return;
    }

    if (!activePiece) return;
    if (x + activeW > config.cols || y + activeH > config.rows) {
      setErrorMsg(
        `Mảnh "${activePiece.label}" (${activeW}×${activeH}) bị tràn mép tấm ván tại ô (${x + 1},${y + 1}). Em thử xoay 90° hoặc chọn ô khác nhé.`
      );
      return;
    }

    for (let dx = 0; dx < activeW; dx++) {
      for (let dy = 0; dy < activeH; dy++) {
        const key = `${x + dx},${y + dy}`;
        if (defectKeys.has(key)) {
          setErrorMsg("Ô này nằm trúng vùng gỗ NỨT! Phải đặt né vùng lỗi để không gãy khi dùng.");
          return;
        }
        const conflict = cellOwnerMap.get(key);
        if (conflict && conflict.pieceId !== activePiece.id) {
          setErrorMsg("Vị trí này bị đè lên mảnh khác. Chạm vào mảnh cũ để gỡ hoặc chọn ô trống.");
          return;
        }
      }
    }

    const nextPlaced = [
      ...placed.filter((p) => p.pieceId !== activePiece.id),
      { pieceId: activePiece.id, x, y, w: activeW, h: activeH },
    ];
    setPlaced(nextPlaced);

    const nextUnplaced = config.pieces.find(
      (pc) => !nextPlaced.some((pl) => pl.pieceId === pc.id)
    );
    if (nextUnplaced) {
      setSelectedPieceId(nextUnplaced.id);
      setRotated(false);
    }
  }

  function handleRunStressTest() {
    const usableCells = config.cols * config.rows - config.defectCells.length;
    const usedCells = placed.reduce((acc, p) => acc + p.w * p.h, 0);
    const wastePercent = Math.max(0, Math.round(((usableCells - usedCells) / usableCells) * 100));
    const missingCount = config.pieces.length - placed.length;

    if (missingCount > 0) {
      const msg = `Chưa đặt đủ vật tư: còn thiếu ${missingCount}/${config.pieces.length} mảnh cần cắt. Hao hụt hiện tại ${wastePercent}%.`;
      setTestResult({ passed: false, wastePercent, message: msg });
      onSimulateRun({ passed: false, interactionsCompleted: placed.length, summary: msg });
      return;
    }

    const passed = wastePercent <= config.maxWastePercent;
    const msg = passed
      ? `Đạt chuẩn cắt xưởng! Xếp đủ ${config.pieces.length}/${config.pieces.length} mảnh né hoàn toàn vùng nứt, hao hụt chỉ ${wastePercent}% (<= ${config.maxWastePercent}%).`
      : `Đã xếp đủ mảnh nhưng hao hụt ${wastePercent}% (> ${config.maxWastePercent}%).`;
    setTestResult({ passed, wastePercent, message: msg });
    onSimulateRun({ passed, interactionsCompleted: placed.length, summary: msg });
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[#D2D2D7]/80 bg-[#F5F5F7] p-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0071E3]">
          Bàn thao tác · Chạm để đặt (không cần kéo thả)
        </p>
        <h3 className="mt-1 text-base font-semibold text-[#1D1D1F]">{config.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[#6E6E73]">{config.subtitle}</p>
      </div>

      {twistUnlocked && (
        <div
          role="status"
          className="rounded-xl border border-[#92400E]/40 bg-[#FEF3C7] px-3 py-2 text-xs font-medium text-[#92400E]"
        >
          {config.twistNote}
        </div>
      )}

      {/* Danh sach manh vat tu (cham chon >= 44px) */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#1D1D1F]">
            1. Chọn mảnh cần đặt ({placed.length}/{config.pieces.length} đã xếp):
          </span>
          <button
            type="button"
            onClick={() => setRotated((r) => !r)}
            className="focus-ring min-h-[36px] rounded-full border border-[#0071E3] bg-white px-3 py-1 text-xs font-semibold text-[#0071E3]"
          >
            ↻ Xoay 90° ({activeW}×{activeH})
          </button>
        </div>

        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {config.pieces.map((pc) => {
            const isPlaced = placed.some((p) => p.pieceId === pc.id);
            const isSelected = selectedPieceId === pc.id;
            return (
              <button
                key={pc.id}
                type="button"
                onClick={() => {
                  setSelectedPieceId(pc.id);
                  setRotated(false);
                }}
                className={`focus-ring flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                  isSelected
                    ? "border-[#0071E3] bg-[#0071E3]/10 text-[#1D1D1F]"
                    : isPlaced
                      ? "border-status-success/50 bg-status-success-wash text-status-success-deep"
                      : "border-[#D2D2D7] bg-white text-[#1D1D1F]"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className="inline-block h-3 w-3 shrink-0 rounded-sm"
                    style={{ backgroundColor: pc.color }}
                    aria-hidden
                  />
                  {pc.label}
                </span>
                <span className="shrink-0 text-[11px]">{isPlaced ? "✓ Đã đặt" : "Chưa đặt"}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Luoi tam van 6x4 (moi o >= 44px) */}
      <div>
        <p className="mb-1.5 text-xs font-semibold text-[#1D1D1F]">
          2. Chạm ô góc trên-trái trên tấm vật tư để đặt (chạm lại mảnh đã đặt để gỡ):
        </p>
        <div
          className="grid gap-1 rounded-xl border border-[#D2D2D7] bg-white p-2"
          style={{ gridTemplateColumns: `repeat(${config.cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: config.rows }).map((_, y) =>
            Array.from({ length: config.cols }).map((__, x) => {
              const key = `${x},${y}`;
              const defect = config.defectCells.find((d) => d.x === x && d.y === y);
              const owner = cellOwnerMap.get(key);
              const pieceDef = owner
                ? config.pieces.find((p) => p.id === owner.pieceId)
                : null;
              const isOrigin = owner && owner.x === x && owner.y === y;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleCellTap(x, y)}
                  aria-label={
                    defect
                      ? `Ô ${x + 1}-${y + 1} bị ${defect.label}`
                      : owner
                        ? `Ô ${x + 1}-${y + 1} đang đặt ${pieceDef?.label}`
                        : `Ô trống ${x + 1}-${y + 1}`
                  }
                  style={
                    pieceDef
                      ? { backgroundColor: pieceDef.color, borderColor: pieceDef.color }
                      : undefined
                  }
                  className={`focus-ring flex min-h-[46px] flex-col items-center justify-center rounded-lg border text-[11px] font-semibold ${
                    defect
                      ? "border-[#B91C1C] bg-[#FEE2E2] text-[#991B1B]"
                      : pieceDef
                        ? "text-white"
                        : "border-[#D2D2D7] bg-[#F8F8F6] text-[#6E6E73]"
                  }`}
                >
                  {defect ? (
                    <span>✕ {defect.label}</span>
                  ) : isOrigin && pieceDef ? (
                    <span className="truncate px-0.5 text-[10px]">
                      {pieceDef.label.split(" ")[0]}
                    </span>
                  ) : owner ? (
                    <span>▪</span>
                  ) : (
                    <span className="nums opacity-60">
                      {x + 1},{y + 1}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {errorMsg && (
        <p role="alert" className="rounded-xl border border-[#B91C1C]/40 bg-[#FEE2E2] px-3 py-2 text-xs font-semibold text-[#991B1B]">
          {errorMsg}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="primary" onClick={handleRunStressTest} className="flex-1">
          Chạy máy cắt thử &amp; kiểm tra hao hụt
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            setPlaced([]);
            setTestResult(null);
            setErrorMsg(null);
          }}
        >
          Xếp lại
        </Button>
      </div>

      {testResult && (
        <div
          role="status"
          className={`rounded-xl border p-3 text-xs font-semibold leading-relaxed ${
            testResult.passed
              ? "border-status-success bg-status-success-wash text-status-success-deep"
              : "border-[#92400E] bg-[#FEF3C7] text-[#92400E]"
          }`}
        >
          {testResult.message}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 2) CIRCUIT LOAD / RESOURCE VALVE SIMULATOR (Live hourly stress-test)
// ============================================================================

function CircuitLoadLab({
  config,
  twistUnlocked,
  onSimulateRun,
}: {
  config: CircuitLoadWorkbenchConfig;
  twistUnlocked: boolean;
  onSimulateRun: (res: WorkbenchSimResult) => void;
}) {
  const [assignments, setAssignments] = useState<Record<string, string>>(() =>
    Object.fromEntries(config.devices.map((d) => [d.id, d.defaultBranchId]))
  );
  const [simReport, setSimReport] = useState<{
    passed: boolean;
    peakByBranch: Record<string, { peak: number; peakHour: string; overloaded: boolean }>;
    message: string;
  } | null>(null);

  function handleRunSimulation() {
    const peakByBranch: Record<string, { peak: number; peakHour: string; overloaded: boolean }> = {};
    let anyTrip = false;

    for (const branch of config.branches) {
      let peak = 0;
      let peakHour = config.hours[0] ?? "";
      for (let hIdx = 0; hIdx < config.hours.length; hIdx++) {
        const load = config.devices
          .filter((d) => assignments[d.id] === branch.id && d.activeHours.includes(hIdx))
          .reduce((sum, d) => sum + d.watts, 0);
        if (load > peak) {
          peak = load;
          peakHour = config.hours[hIdx] ?? "";
        }
      }
      const overloaded = peak > branch.maxWatts;
      if (overloaded) anyTrip = true;
      peakByBranch[branch.id] = { peak, peakHour, overloaded };
    }

    const message = anyTrip
      ? "CẢNH BÁO QUÁ TẢI! Ít nhất 1 nhánh vượt ngưỡng an toàn (xem thanh đỏ bên dưới). Em hãy chuyển bớt thiết bị sang nhánh khác rồi chạy thử lại!"
      : "Mô phỏng chạy mượt qua toàn bộ các khung giờ — không nhánh nào vượt ngưỡng an toàn!";

    setSimReport({ passed: !anyTrip, peakByBranch, message });
    onSimulateRun({
      passed: !anyTrip,
      interactionsCompleted: config.devices.length,
      summary: message,
    });
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[#D2D2D7]/80 bg-[#F5F5F7] p-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0071E3]">
          Bàn mô phỏng vận hành thực tế
        </p>
        <h3 className="mt-1 text-base font-semibold text-[#1D1D1F]">{config.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[#6E6E73]">{config.subtitle}</p>
      </div>

      {/* Phan bo tung thiet bi bang nut cham >= 44px */}
      <div className="space-y-2.5">
        {config.devices.map((dev) => {
          const currentBranch = assignments[dev.id];
          return (
            <div key={dev.id} className="rounded-xl border border-[#D2D2D7]/80 bg-white p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-1">
                <p className="text-sm font-semibold text-[#1D1D1F]">{dev.label}</p>
                <span className="nums text-xs font-semibold text-[#0071E3]">
                  {dev.watts.toLocaleString("vi-VN")} {config.unit}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#6E6E73]">{dev.note}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {config.branches.map((br) => {
                  const active = currentBranch === br.id;
                  return (
                    <button
                      key={br.id}
                      type="button"
                      onClick={() => {
                        setAssignments((prev) => ({ ...prev, [dev.id]: br.id }));
                        setSimReport(null);
                      }}
                      className={`focus-ring min-h-[40px] flex-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                        active
                          ? "border-[#0071E3] bg-[#0071E3] text-white"
                          : "border-[#D2D2D7] bg-[#F5F5F7] text-[#1D1D1F]"
                      }`}
                    >
                      {br.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <Button type="button" variant="primary" onClick={handleRunSimulation} className="w-full">
        Chạy mô phỏng toàn bộ khung giờ →
      </Button>

      {simReport && (
        <div className="space-y-2.5">
          <div
            role="status"
            className={`rounded-xl border p-3 text-xs font-semibold leading-relaxed ${
              simReport.passed
                ? "border-status-success bg-status-success-wash text-status-success-deep"
                : "border-[#B91C1C] bg-[#FEE2E2] text-[#991B1B]"
            }`}
          >
            {simReport.message}
          </div>

          <div className="space-y-2">
            {config.branches.map((br) => {
              const info = simReport.peakByBranch[br.id];
              const pct = info ? Math.min(100, Math.round((info.peak / Math.max(1, br.maxWatts)) * 100)) : 0;
              return (
                <div key={br.id} className="rounded-xl border border-[#D2D2D7]/70 bg-white p-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                    <span className="font-semibold text-[#1D1D1F]">{br.label}</span>
                    <span
                      className={`nums font-semibold ${
                        info?.overloaded ? "text-[#B91C1C]" : "text-status-success-deep"
                      }`}
                    >
                      Đỉnh: {(info?.peak ?? 0).toLocaleString("vi-VN")} / {br.maxWatts.toLocaleString("vi-VN")}{" "}
                      {config.unit} ({info?.peakHour})
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#E5E5EA]">
                    <div
                      className={`h-full rounded-full ${
                        info?.overloaded ? "bg-[#B91C1C]" : "bg-[#0071E3]"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-[#6E6E73]">{br.ampLabel}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {twistUnlocked && (
        <div className="rounded-xl border border-[#92400E]/40 bg-[#FEF3C7] p-3 text-xs font-medium leading-relaxed text-[#92400E]">
          {config.twistSummary}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 3) DOCUMENT FORENSICS LAB (Papers, Please style cross-examination)
// ============================================================================

function DocumentForensicsLab({
  config,
  onSimulateRun,
}: {
  config: ForensicsWorkbenchConfig;
  onSimulateRun: (res: WorkbenchSimResult) => void;
}) {
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [foundGroups, setFoundGroups] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  function handleCheckPair() {
    if (!selectedLeft || !selectedRight) return;
    const left = config.leftLines.find((l) => l.id === selectedLeft);
    const right = config.rightLines.find((r) => r.id === selectedRight);
    if (!left || !right) return;

    if (left.contradictionGroup && left.contradictionGroup === right.contradictionGroup) {
      const grp = left.contradictionGroup;
      const nextFound = foundGroups.includes(grp) ? foundGroups : [...foundGroups, grp];
      setFoundGroups(nextFound);
      const note =
        config.contradictionNotes[grp] ?? "Chính xác! Hai nguồn dữ kiện này đang đối lập nhau.";
      setFeedback({ ok: true, text: note });
      setSelectedLeft(null);
      setSelectedRight(null);
      onSimulateRun({
        passed: nextFound.length >= config.targetContradictions,
        interactionsCompleted: nextFound.length,
        summary: `Đã phát hiện ${nextFound.length}/${config.targetContradictions} cặp chứng cứ mâu thuẫn.`,
      });
    } else {
      const text =
        "Hai dòng này chưa tạo ra mâu thuẫn trực tiếp. Em thử đối chiếu lại mốc ngày/chỉ số giữa hai cột rồi ghép cặp khác nhé.";
      setFeedback({ ok: false, text });
      onSimulateRun({
        passed: foundGroups.length >= config.targetContradictions,
        interactionsCompleted: foundGroups.length,
        summary: text,
      });
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[#D2D2D7]/80 bg-[#F5F5F7] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0071E3]">
            Bàn soi chứng cứ · Đối chiếu 2 nguồn
          </p>
          <h3 className="mt-1 text-base font-semibold text-[#1D1D1F]">{config.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-[#6E6E73]">{config.subtitle}</p>
        </div>
        <span className="nums rounded-full border border-[#0071E3]/30 bg-white px-3 py-1 text-xs font-semibold text-[#0071E3]">
          Đã bắt: {foundGroups.length}/{config.targetContradictions}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6E73]">
            1. {config.leftTitle}
          </p>
          {config.leftLines.map((line) => {
            const matched = Boolean(line.contradictionGroup && foundGroups.includes(line.contradictionGroup));
            const active = selectedLeft === line.id;
            return (
              <button
                key={line.id}
                type="button"
                disabled={matched}
                onClick={() => setSelectedLeft(line.id)}
                className={`focus-ring w-full rounded-xl border p-3 text-left text-xs leading-relaxed ${
                  matched
                    ? "border-status-success bg-status-success-wash text-status-success-deep"
                    : active
                      ? "border-[#0071E3] bg-[#0071E3]/10 text-[#1D1D1F]"
                      : "border-[#D2D2D7] bg-white text-[#1D1D1F]"
                }`}
              >
                <span className="block text-[11px] font-semibold opacity-75">{line.sourceLabel}</span>
                <span className="mt-0.5 block font-medium">{line.text}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6E73]">
            2. {config.rightTitle}
          </p>
          {config.rightLines.map((line) => {
            const matched = Boolean(line.contradictionGroup && foundGroups.includes(line.contradictionGroup));
            const active = selectedRight === line.id;
            return (
              <button
                key={line.id}
                type="button"
                disabled={matched}
                onClick={() => setSelectedRight(line.id)}
                className={`focus-ring w-full rounded-xl border p-3 text-left text-xs leading-relaxed ${
                  matched
                    ? "border-status-success bg-status-success-wash text-status-success-deep"
                    : active
                      ? "border-[#0071E3] bg-[#0071E3]/10 text-[#1D1D1F]"
                      : "border-[#D2D2D7] bg-white text-[#1D1D1F]"
                }`}
              >
                <span className="block text-[11px] font-semibold opacity-75">{line.sourceLabel}</span>
                <span className="mt-0.5 block font-medium">{line.text}</span>
              </button>
            );
          })}
        </div>
      </div>

      <Button
        type="button"
        variant="primary"
        disabled={!selectedLeft || !selectedRight}
        onClick={handleCheckPair}
        className="w-full"
      >
        Đối chiếu cặp dòng đã chọn
      </Button>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border p-3 text-xs font-semibold leading-relaxed ${
            feedback.ok
              ? "border-status-success bg-status-success-wash text-status-success-deep"
              : "border-[#92400E] bg-[#FEF3C7] text-[#92400E]"
          }`}
        >
          {feedback.text}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4) HUMAN DIALOGUE LAB (Multi-turn listening & empathy, ZERO puzzle!)
// ============================================================================

function HumanDialogueLab({
  config,
  onSimulateRun,
}: {
  config: DialogueWorkbenchConfig;
  onSimulateRun: (res: WorkbenchSimResult) => void;
}) {
  const [turnIdx, setTurnIdx] = useState(0);
  const [gaugeA, setGaugeA] = useState(config.initialGaugeA);
  const [gaugeB, setGaugeB] = useState(config.initialGaugeB);
  const [history, setHistory] = useState<
    { speaker: string; chosen: string; reply: string; toneNote: string }[]
  >([]);

  const done = turnIdx >= config.turns.length;
  const currentTurn = config.turns[turnIdx] ?? null;

  function handlePickOption(optIdx: number) {
    if (!currentTurn) return;
    const opt = currentTurn.options[optIdx];
    if (!opt) return;
    const nextA = Math.max(0, Math.min(100, gaugeA + opt.gaugeADelta));
    const nextB = Math.max(0, Math.min(100, gaugeB + opt.gaugeBDelta));
    setGaugeA(nextA);
    setGaugeB(nextB);
    const nextHist = [
      ...history,
      {
        speaker: currentTurn.speaker,
        chosen: opt.label,
        reply: opt.reply,
        toneNote: opt.toneNote,
      },
    ];
    setHistory(nextHist);
    const nextIdx = turnIdx + 1;
    setTurnIdx(nextIdx);

    const healthy = nextA >= 60 && nextB >= 60;
    onSimulateRun({
      passed: nextIdx >= config.turns.length ? healthy : null,
      interactionsCompleted: nextHist.length,
      summary: `Lượt ${nextHist.length}/${config.turns.length}: ${config.gaugeALabel} ${nextA}%, ${config.gaugeBLabel} ${nextB}%.`,
    });
  }

  function handleRestart() {
    setTurnIdx(0);
    setGaugeA(config.initialGaugeA);
    setGaugeB(config.initialGaugeB);
    setHistory([]);
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[#D2D2D7]/80 bg-[#F5F5F7] p-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0071E3]">
          Mô phỏng hội thoại nghề nghiệp · Nhịp lắng nghe ({Math.min(turnIdx + 1, config.turns.length)}/{config.turns.length})
        </p>
        <h3 className="mt-1 text-base font-semibold text-[#1D1D1F]">{config.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[#6E6E73]">{config.subtitle}</p>
      </div>

      {/* 2 thanh trang thai cam xuc / chuyen mon */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {[
          { label: config.gaugeALabel, val: gaugeA },
          { label: config.gaugeBLabel, val: gaugeB },
        ].map((g) => (
          <div key={g.label} className="rounded-xl border border-[#D2D2D7]/70 bg-white p-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#1D1D1F]">{g.label}</span>
              <span className="nums font-semibold text-[#0071E3]">{g.val}%</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E5E5EA]">
              <div
                className={`h-full rounded-full ${g.val < 40 ? "bg-[#B91C1C]" : "bg-[#0071E3]"}`}
                style={{ width: `${g.val}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Nhat ky hoi thoai da dien ra */}
      {history.length > 0 && (
        <div className="space-y-2">
          {history.map((h, i) => (
            <div key={i} className="space-y-1.5 rounded-xl border border-[#D2D2D7]/70 bg-white p-3 text-xs">
              <p className="font-semibold text-[#0071E3]">Lượt {i + 1} · Em đã nói:</p>
              <p className="text-[#1D1D1F]">“{h.chosen}”</p>
              <p className="rounded-lg bg-[#F5F5F7] p-2 text-[#1D1D1F]">
                <span className="font-semibold">Phản ứng ({h.speaker}): </span>
                {h.reply}
              </p>
              <p className="text-[11px] font-medium text-[#6E6E73]">Ghi nhận: {h.toneNote}</p>
            </div>
          ))}
        </div>
      )}

      {/* Luot hoi thoai hien tai */}
      {!done && currentTurn ? (
        <div className="space-y-3 rounded-xl border border-[#0071E3]/40 bg-white p-3.5">
          <div>
            <p className="text-xs font-semibold text-[#0071E3]">{currentTurn.speaker}</p>
            <p className="text-[11px] text-[#6E6E73]">{currentTurn.role}</p>
            <p className="mt-2 rounded-xl bg-[#F5F5F7] p-3 text-sm font-medium leading-relaxed text-[#1D1D1F]">
              “{currentTurn.message}”
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#6E6E73]">Em sẽ đáp lại như thế nào?</p>
            {currentTurn.options.map((opt, idx) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handlePickOption(idx)}
                className="focus-ring flex min-h-[46px] w-full items-start rounded-xl border border-[#D2D2D7] bg-[#F8F8F6] px-3.5 py-2.5 text-left text-xs font-semibold leading-relaxed text-[#1D1D1F] hover:border-[#0071E3]"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-2 rounded-xl border border-status-success bg-status-success-wash p-3.5 text-xs text-status-success-deep">
          <p className="font-semibold">
            Đã hoàn tất {config.turns.length} lượt đối thoại ca trực!
          </p>
          <p>
            Em vừa cảm nhận trực tiếp cách lời nói ảnh hưởng đến cảm xúc và sự an toàn của người đối diện. Em có thể thử cách nói khác hoặc tiếp tục các bước chốt bên dưới.
          </p>
          <Button type="button" variant="secondary" onClick={handleRestart} className="mt-1">
            Thử lại cách trò chuyện khác
          </Button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 5) 3-DAY CASHFLOW & INVENTORY SIMULATOR (Multi-day loop)
// ============================================================================

interface DayLedgerEntry {
  day: number;
  title: string;
  ordered: number;
  priceK: number;
  sold: number;
  spoiled: number;
  revenueK: number;
  costK: number;
  netK: number;
  endingCashK: number;
}

function Cashflow3DayLab({
  config,
  onSimulateRun,
}: {
  config: CashflowWorkbenchConfig;
  onSimulateRun: (res: WorkbenchSimResult) => void;
}) {
  const [dayIdx, setDayIdx] = useState(0);
  const [cashK, setCashK] = useState(config.startingCashK);
  const [carryOverQty, setCarryOverQty] = useState(0);
  const [orderQty, setOrderQty] = useState(50);
  const [priceK, setPriceK] = useState(config.priceChoicesK[1] ?? 12);
  const [ledger, setLedger] = useState<DayLedgerEntry[]>([]);

  const done = dayIdx >= config.days.length;
  const currentDay = config.days[dayIdx] ?? null;
  const orderCostK = orderQty * config.unitCostK;
  const canAfford = orderCostK <= cashK;

  function handleOpenDay() {
    if (!currentDay || !canAfford) return;
    const priceDiff = priceK - currentDay.sweetPrice;
    const demandMultiplier = priceDiff <= 0 ? 1.12 : priceDiff <= 2 ? 0.88 : 0.58;
    const demand = Math.max(8, Math.round(currentDay.baseDemand * demandMultiplier));
    const available = carryOverQty + orderQty;
    const sold = Math.min(available, demand);
    const leftover = available - sold;
    const spoiled = Math.round(leftover * currentDay.spoilRate);
    const nextCarry = leftover - spoiled;

    const revenueK = sold * priceK;
    const netK = revenueK - orderCostK;
    const endingCashK = cashK - orderCostK + revenueK;

    const entry: DayLedgerEntry = {
      day: currentDay.day,
      title: currentDay.title,
      ordered: orderQty,
      priceK,
      sold,
      spoiled,
      revenueK,
      costK: orderCostK,
      netK,
      endingCashK,
    };

    const nextLedger = [...ledger, entry];
    setLedger(nextLedger);
    setCashK(endingCashK);
    setCarryOverQty(nextCarry);
    const nextDay = dayIdx + 1;
    setDayIdx(nextDay);

    const totalProfitK = endingCashK - config.startingCashK;
    onSimulateRun({
      passed: nextDay >= config.days.length ? totalProfitK > 0 : null,
      interactionsCompleted: nextLedger.length,
      summary: `Ngày ${currentDay.day}: bán ${sold}/${available} ly, hỏng ${spoiled} ly, tiền mặt còn ${endingCashK}k.`,
    });
  }

  function handleReset() {
    setDayIdx(0);
    setCashK(config.startingCashK);
    setCarryOverQty(0);
    setOrderQty(50);
    setPriceK(config.priceChoicesK[1] ?? 12);
    setLedger([]);
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[#D2D2D7]/80 bg-[#F5F5F7] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0071E3]">
            Mô phỏng dòng tiền &amp; tồn kho 3 ngày
          </p>
          <h3 className="mt-1 text-base font-semibold text-[#1D1D1F]">{config.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-[#6E6E73]">{config.subtitle}</p>
        </div>
        <div className="rounded-xl border border-[#0071E3]/30 bg-white px-3 py-1.5 text-right">
          <p className="text-[11px] text-[#6E6E73]">Tiền mặt hiện có</p>
          <p className="nums text-sm font-bold text-[#0071E3]">{cashK}k</p>
        </div>
      </div>

      {!done && currentDay ? (
        <div className="space-y-3 rounded-xl border border-[#D2D2D7] bg-white p-3.5">
          <div>
            <p className="text-sm font-semibold text-[#1D1D1F]">{currentDay.title}</p>
            <p className="mt-0.5 text-xs text-[#6E6E73]">{currentDay.weatherNote}</p>
            <p className="mt-1.5 rounded-lg border border-[#92400E]/30 bg-[#FEF3C7] px-2.5 py-1.5 text-xs font-medium text-[#92400E]">
              {currentDay.eventAlert}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-[#1D1D1F]">
                Số ly nhập sáng nay (vốn {config.unitCostK}k/ly):
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOrderQty((q) => Math.max(config.minOrderQty, q - config.stepQty))}
                  className="focus-ring min-h-[44px] min-w-[44px] rounded-xl border border-[#D2D2D7] bg-[#F5F5F7] text-base font-bold text-[#1D1D1F]"
                >
                  −
                </button>
                <div className="flex-1 rounded-xl border border-[#D2D2D7] bg-[#F8F8F6] py-2 text-center">
                  <span className="nums text-sm font-bold text-[#1D1D1F]">{orderQty} ly</span>
                  <span className="nums block text-[11px] text-[#6E6E73]">
                    Vốn: {orderCostK}k {carryOverQty > 0 ? `(+${carryOverQty} ly tồn)` : ""}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setOrderQty((q) => Math.min(config.maxOrderQty, q + config.stepQty))}
                  className="focus-ring min-h-[44px] min-w-[44px] rounded-xl border border-[#D2D2D7] bg-[#F5F5F7] text-base font-bold text-[#1D1D1F]"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#1D1D1F]">Chọn giá bán hôm nay:</p>
              <div className="mt-1.5 flex gap-1.5">
                {config.priceChoicesK.map((p) => {
                  const active = priceK === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriceK(p)}
                      className={`focus-ring min-h-[44px] flex-1 rounded-xl border text-xs font-semibold ${
                        active
                          ? "border-[#0071E3] bg-[#0071E3] text-white"
                          : "border-[#D2D2D7] bg-[#F5F5F7] text-[#1D1D1F]"
                      }`}
                    >
                      {p}k/ly
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {!canAfford && (
            <p className="text-xs font-semibold text-[#B91C1C]">
              Không đủ tiền mặt nhập {orderQty} ly (cần {orderCostK}k &gt; quỹ {cashK}k). Giảm số lượng nhập nhé!
            </p>
          )}

          <Button
            type="button"
            variant="primary"
            disabled={!canAfford}
            onClick={handleOpenDay}
            className="w-full"
          >
            Mở cửa bán Ngày {currentDay.day} →
          </Button>
        </div>
      ) : (
        <div
          className={`space-y-2 rounded-xl border p-3.5 text-xs ${
            cashK > config.startingCashK
              ? "border-status-success bg-status-success-wash text-status-success-deep"
              : "border-[#92400E] bg-[#FEF3C7] text-[#92400E]"
          }`}
        >
          <p className="text-sm font-semibold">
            Tổng kết 3 ngày: Tiền mặt cuối {cashK}k (
            {cashK >= config.startingCashK
              ? `Lãi +${cashK - config.startingCashK}k`
              : `Lỗ ${cashK - config.startingCashK}k`}
            )
          </p>
          <p>
            Em vừa tự điều phối vốn, giá bán và hàng tồn hỏng qua biến cố mưa + đối thủ giảm giá.
          </p>
          <Button type="button" variant="secondary" onClick={handleReset} className="mt-1">
            Chạy lại 3 ngày để tối ưu hơn
          </Button>
        </div>
      )}

      {ledger.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#6E6E73]">Sổ thu – chi thực tế:</p>
          {ledger.map((row) => (
            <div
              key={row.day}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D2D2D7]/70 bg-white px-3 py-2 text-xs"
            >
              <span className="font-semibold text-[#1D1D1F]">
                Ngày {row.day}: nhập {row.ordered} · bán {row.sold} (@{row.priceK}k) · hỏng {row.spoiled}
              </span>
              <span
                className={`nums font-bold ${row.netK >= 0 ? "text-status-success-deep" : "text-[#B91C1C]"}`}
              >
                {row.netK >= 0 ? `+${row.netK}k` : `${row.netK}k`} → Quỹ {row.endingCashK}k
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 6) LIVE PRINT & 1-BIT PHOTOCOPY STUDIO (Real CSS grayscale/contrast preview)
// ============================================================================

function PrintStudioLab({
  config,
  twistUnlocked,
  onSimulateRun,
}: {
  config: PrintStudioWorkbenchConfig;
  twistUnlocked: boolean;
  onSimulateRun: (res: WorkbenchSimResult) => void;
}) {
  const [highContrast, setHighContrast] = useState(false);
  const [topHierarchy, setTopHierarchy] = useState(false);
  const [conciseCopy, setConciseCopy] = useState(false);
  const [updatedTwistInfo, setUpdatedTwistInfo] = useState(false);
  const [photocopyFilter, setPhotocopyFilter] = useState(false);
  const [auditMsg, setAuditMsg] = useState<{ ok: boolean; lines: string[] } | null>(null);

  function handleInspectPrint() {
    const issues: string[] = [];
    if (!highContrast) issues.push("Chữ màu vàng nhạt trên nền trắng sẽ MỜ TỊT khi in máy photocopy đen trắng.");
    if (!topHierarchy) issues.push("Giờ & địa điểm đang bị chôn ở cuối trang — người đi ngang 1 mét không thấy.");
    if (!conciseCopy) issues.push("Đoạn chữ quá dài và dày đặc, khi photo dễ bết mực khó đọc.");
    if (twistUnlocked && !updatedTwistInfo) {
      issues.push("Chưa cập nhật địa điểm mới (Nhà đa năng · 07:30 · tối đa 3 cuốn) theo tin Cô TPT!");
    }

    const ok = issues.length === 0;
    setAuditMsg({
      ok,
      lines: ok
        ? ["Đạt chuẩn in photocopy A4! Bản in rõ nét từ xa 1 mét, đủ tương phản đen trắng và đúng thông tin mới nhất."]
        : issues,
    });
    onSimulateRun({
      passed: ok,
      interactionsCompleted:
        Number(highContrast) + Number(topHierarchy) + Number(conciseCopy) + Number(updatedTwistInfo),
      summary: ok ? "Đạt kiểm định bản in photocopy." : `Còn ${issues.length} lỗi chế bản.`,
    });
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[#D2D2D7]/80 bg-[#F5F5F7] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0071E3]">
            Xưởng chế bản · Xem trước máy Photocopy
          </p>
          <h3 className="mt-1 text-base font-semibold text-[#1D1D1F]">{config.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-[#6E6E73]">{config.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setPhotocopyFilter((v) => !v)}
          className={`focus-ring min-h-[40px] rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
            photocopyFilter
              ? "border-[#1D1D1F] bg-[#1D1D1F] text-white"
              : "border-[#D2D2D7] bg-white text-[#1D1D1F]"
          }`}
        >
          {photocopyFilter ? "🖨️ Đang bật Photocopy Đen Trắng" : "🖨️ Bật chế độ Photocopy"}
        </button>
      </div>

      {/* Ban xem truoc to roi A5 truc tiep voi CSS filter photocopy that */}
      <div
        style={{
          filter: photocopyFilter ? "grayscale(100%) contrast(215%) brightness(110%)" : "none",
        }}
        className="rounded-xl border-2 border-dashed border-[#86868B] bg-white p-4 transition-all"
      >
        <p className="text-[10px] font-semibold uppercase tracking-widest text-[#6E6E73]">
          Bản xem trước khổ A4 {photocopyFilter ? "(Mô phỏng in photo 200dpi)" : "(Bản màu màn hình)"}
        </p>

        <div className="mt-2 space-y-2.5">
          <div
            className={`rounded-lg p-3 ${
              highContrast ? "bg-[#1D1D1F] text-white" : "bg-[#FEF9C3] text-[#EAB308]"
            }`}
          >
            <p className="text-base font-extrabold tracking-tight">{config.headlineText}</p>
            {topHierarchy && (
              <p className={`mt-1 text-xs font-bold ${highContrast ? "text-white" : "text-[#CA8A04]"}`}>
                {updatedTwistInfo ? config.eventTimeTwist : config.eventTimeOriginal}
              </p>
            )}
          </div>

          {conciseCopy ? (
            <ul className="space-y-1 text-xs font-medium text-[#1D1D1F]">
              <li>• Đổi 1 cuốn sách cũ lấy 1 phiếu chọn sách mới.</li>
              <li>• Sách sạch, đủ trang, không rách gáy.</li>
              <li>• Mang theo thẻ học sinh hoặc báo tên lớp tại bàn CLB.</li>
            </ul>
          ) : (
            <p className="text-[11px] leading-snug text-[#4B5563]">
              Hưởng ứng phong trào văn hóa đọc toàn trường năm học mới, Câu lạc bộ Sách thân mời tất cả các bạn học sinh khối 6, 7, 8, 9 cùng tham gia ngày hội giao lưu trao đổi sách cũ đầy ý nghĩa nhằm lan tỏa tri thức, tiết kiệm chi phí mua sách mới và xây dựng tủ sách thân thiện cho toàn trường, lưu ý các bạn nhớ giữ gìn vệ sinh chung và xếp hàng trật tự khi tới bàn đổi sách...
            </p>
          )}

          {!topHierarchy && (
            <p className="border-t border-[#E5E5EA] pt-2 text-[11px] font-medium text-[#9CA3AF]">
              Thời gian &amp; địa điểm: {updatedTwistInfo ? config.eventTimeTwist : config.eventTimeOriginal}
            </p>
          )}
        </div>
      </div>

      {/* 4 nut dieu chinh thiet ke (tap-only >= 44px) */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => {
            setHighContrast((v) => !v);
            setAuditMsg(null);
          }}
          className={`focus-ring min-h-[44px] rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
            highContrast
              ? "border-[#0071E3] bg-[#0071E3]/10 text-[#1D1D1F]"
              : "border-[#D2D2D7] bg-white text-[#1D1D1F]"
          }`}
        >
          {highContrast ? "✓ Tương phản cao (Đen/Trắng)" : "○ Đổi chữ vàng → Tương phản cao"}
        </button>

        <button
          type="button"
          onClick={() => {
            setTopHierarchy((v) => !v);
            setAuditMsg(null);
          }}
          className={`focus-ring min-h-[44px] rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
            topHierarchy
              ? "border-[#0071E3] bg-[#0071E3]/10 text-[#1D1D1F]"
              : "border-[#D2D2D7] bg-white text-[#1D1D1F]"
          }`}
        >
          {topHierarchy ? "✓ Giờ & Địa điểm ở 1/3 trên" : "○ Đưa Giờ & Địa điểm lên đầu"}
        </button>

        <button
          type="button"
          onClick={() => {
            setConciseCopy((v) => !v);
            setAuditMsg(null);
          }}
          className={`focus-ring min-h-[44px] rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
            conciseCopy
              ? "border-[#0071E3] bg-[#0071E3]/10 text-[#1D1D1F]"
              : "border-[#D2D2D7] bg-white text-[#1D1D1F]"
          }`}
        >
          {conciseCopy ? "✓ Đã rút gọn 3 gạch đầu dòng" : "○ Cắt đoạn văn dài → 3 ý gọn"}
        </button>

        <button
          type="button"
          onClick={() => {
            setUpdatedTwistInfo((v) => !v);
            setAuditMsg(null);
          }}
          className={`focus-ring min-h-[44px] rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
            updatedTwistInfo
              ? "border-[#0071E3] bg-[#0071E3]/10 text-[#1D1D1F]"
              : "border-[#D2D2D7] bg-white text-[#1D1D1F]"
          }`}
        >
          {updatedTwistInfo ? "✓ Đã cập nhật tin mới Cô TPT" : "○ Cập nhật lịch mới (Nhà đa năng)"}
        </button>
      </div>

      <Button type="button" variant="primary" onClick={handleInspectPrint} className="w-full">
        Kiểm định bản in (đọc từ xa 1 mét)
      </Button>

      {auditMsg && (
        <div
          role="status"
          className={`space-y-1 rounded-xl border p-3 text-xs font-semibold ${
            auditMsg.ok
              ? "border-status-success bg-status-success-wash text-status-success-deep"
              : "border-[#92400E] bg-[#FEF3C7] text-[#92400E]"
          }`}
        >
          {auditMsg.lines.map((line, i) => (
            <p key={i}>• {line}</p>
          ))}
        </div>
      )}
    </div>
  );
}
