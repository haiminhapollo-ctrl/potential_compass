"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import type {
  AudioMixerWorkbenchConfig,
  DiagnosticLabWorkbenchConfig,
  RuleSchedulerWorkbenchConfig,
} from "@/lib/work-samples/workstations";
import type { WorkbenchSimResult } from "./WorkstationWorkbench";

function clampPct(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function LiveGaugesRow({
  gauges,
}: {
  gauges: { label: string; value: number; inverseDanger?: boolean }[];
}) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {gauges.map((g) => {
        const danger = g.inverseDanger ? g.value >= 65 : g.value < 45;
        return (
          <div key={g.label} className="rounded-xl border border-[#D2D2D7]/70 bg-white p-2.5">
            <div className="flex items-center justify-between gap-1 text-xs">
              <span className="truncate font-medium text-[#1D1D1F]">{g.label}</span>
              <span className={`nums font-bold ${danger ? "text-[#B91C1C]" : "text-[#0071E3]"}`}>
                {g.value}%
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E5E5EA]">
              <div
                className={`h-full rounded-full ${danger ? "bg-[#B91C1C]" : "bg-[#0071E3]"}`}
                style={{ width: `${g.value}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ============================================================================
// 7) DIAGNOSTIC LAB SIM (Tap-to-Inspect Units + Action Chips + Safety Gate)
// ============================================================================

export function DiagnosticLabSim({
  config,
  twistUnlocked,
  onSimulateRun,
}: {
  config: DiagnosticLabWorkbenchConfig;
  twistUnlocked: boolean;
  onSimulateRun: (res: WorkbenchSimResult) => void;
}) {
  const [inspectedIds, setInspectedIds] = useState<string[]>([]);
  const [selectedActionByUnit, setSelectedActionByUnit] = useState<Record<string, string>>({});
  const [runReport, setRunReport] = useState<{
    passed: boolean;
    message: string;
    blockedBySafety: boolean;
  } | null>(null);

  const computed = (() => {
    let [a, b, c] = config.initialGauges;
    let safetyFailures = 0;
    for (const u of config.units) {
      const actId = selectedActionByUnit[u.id];
      if (!actId) continue;
      const act = u.actions.find((x) => x.id === actId);
      if (!act) continue;
      a += act.gaugeADelta;
      b += act.gaugeBDelta;
      c += act.gaugeCDelta;
      if (act.safetyRisk) safetyFailures++;
    }
    return {
      a: clampPct(a),
      b: clampPct(b),
      c: clampPct(c),
      safetyFailures,
      decidedCount: Object.keys(selectedActionByUnit).length,
    };
  })();

  function handleInspect(unitId: string) {
    setInspectedIds((prev) => (prev.includes(unitId) ? prev : [...prev, unitId]));
  }

  function handleSelectAction(unitId: string, actionId: string) {
    setSelectedActionByUnit((prev) => ({ ...prev, [unitId]: actionId }));
    setRunReport(null);
  }

  function handleRunCheck() {
    if (computed.decidedCount < config.units.length) {
      const msg = `Còn ${config.units.length - computed.decidedCount}/${config.units.length} hạng mục chưa chọn hướng xử lý. Em chạm kiểm tra và chọn đủ trước khi chạy nghiệm thu nhé.`;
      setRunReport({ passed: false, message: msg, blockedBySafety: false });
      onSimulateRun({ passed: false, interactionsCompleted: computed.decidedCount, summary: msg });
      return;
    }

    if (computed.safetyFailures > 0) {
      const msg = `KHÓA NGHIỆM THU AN TOÀN: Phát hiện ${computed.safetyFailures} hạng mục đang chọn hướng xử lý tiềm ẩn rủi ro nghiêm trọng (${config.gaugeALabel}: ${computed.a}%). Hãy kiểm tra lại thông số đo và điều chỉnh trước khi bàn giao!`;
      setRunReport({ passed: false, message: msg, blockedBySafety: true });
      onSimulateRun({
        passed: false,
        interactionsCompleted: computed.decidedCount + inspectedIds.length,
        summary: msg,
      });
      return;
    }

    const passed = computed.a >= config.passMinGaugeA;
    const msg = passed
      ? `Đạt chuẩn nghiệm thu! ${config.gaugeALabel}: ${computed.a}% · ${config.gaugeBLabel}: ${computed.b}% · ${config.gaugeCLabel}: ${computed.c}%.`
      : `Chưa đạt ngưỡng chuẩn (${config.gaugeALabel} hiện ${computed.a}% < ${config.passMinGaugeA}%). Em xem lại kết quả đo từng hạng mục để tối ưu thêm.`;
    setRunReport({ passed, message: msg, blockedBySafety: false });
    onSimulateRun({
      passed,
      interactionsCompleted: computed.decidedCount + inspectedIds.length,
      summary: msg,
    });
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[#D2D2D7]/80 bg-[#F5F5F7] p-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0071E3]">
          Bàn kiểm tra &amp; chẩn đoán thực địa (100% chạm)
        </p>
        <h3 className="mt-1 text-base font-semibold text-[#1D1D1F]">{config.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[#6E6E73]">{config.subtitle}</p>
      </div>

      <LiveGaugesRow
        gauges={[
          { label: config.gaugeALabel, value: computed.a },
          { label: config.gaugeBLabel, value: computed.b },
          { label: config.gaugeCLabel, value: computed.c },
        ]}
      />

      {twistUnlocked && (
        <div
          role="status"
          className="rounded-xl border border-[#92400E]/40 bg-[#FEF3C7] px-3 py-2 text-xs font-medium text-[#92400E]"
        >
          {config.twistNote}
        </div>
      )}

      <div className="space-y-2.5">
        {config.units.map((unit) => {
          const isInspected = inspectedIds.includes(unit.id);
          const chosenId = selectedActionByUnit[unit.id];
          const chosenAction = unit.actions.find((a) => a.id === chosenId) ?? null;

          return (
            <div key={unit.id} className="space-y-2.5 rounded-xl border border-[#D2D2D7]/80 bg-white p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="inline-block rounded-full bg-[#F5F5F7] px-2 py-0.5 text-[10px] font-semibold text-[#6E6E73]">
                    {unit.badge}
                  </span>
                  <p className="mt-0.5 text-sm font-semibold text-[#1D1D1F]">{unit.title}</p>
                  <p className="text-xs text-[#6E6E73]">{unit.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleInspect(unit.id)}
                  className={`focus-ring min-h-[40px] shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${
                    isInspected
                      ? "border-status-success/50 bg-status-success-wash text-status-success-deep"
                      : "border-[#0071E3] bg-[#0071E3]/[0.06] text-[#0071E3]"
                  }`}
                >
                  {isInspected ? "✓ Đã đo thông số" : "🔍 Đo / Kiểm tra"}
                </button>
              </div>

              {isInspected && (
                <div className="rounded-lg border border-[#0071E3]/25 bg-[#0071E3]/[0.04] px-3 py-2 text-xs font-medium text-[#1D1D1F]">
                  <span className="font-bold text-[#0071E3]">Kết quả đo: </span>
                  {unit.inspectionReading}
                </div>
              )}

              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {unit.actions.map((act) => {
                  const active = chosenId === act.id;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => handleSelectAction(unit.id, act.id)}
                      className={`focus-ring min-h-[44px] rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                        active
                          ? "border-[#0071E3] bg-[#0071E3] text-white"
                          : "border-[#D2D2D7] bg-[#F8F8F6] text-[#1D1D1F]"
                      }`}
                    >
                      {act.label}
                    </button>
                  );
                })}
              </div>

              {chosenAction && (
                <p className="rounded-lg bg-[#F5F5F7] px-2.5 py-1.5 text-[11px] font-medium text-[#1D1D1F]">
                  → {chosenAction.finding}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <Button type="button" variant="primary" onClick={handleRunCheck} className="w-full">
        {config.runButtonLabel}
      </Button>

      {runReport && (
        <div
          role="status"
          className={`rounded-xl border p-3 text-xs font-semibold leading-relaxed ${
            runReport.passed
              ? "border-status-success bg-status-success-wash text-status-success-deep"
              : runReport.blockedBySafety
                ? "border-[#B91C1C] bg-[#FEE2E2] text-[#991B1B]"
                : "border-[#92400E] bg-[#FEF3C7] text-[#92400E]"
          }`}
        >
          {runReport.message}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 8) RULE & SCHEDULER SIM (PLC/IoT Rules, SysAdmin, Ao Tom, STEM, Logistics)
// ============================================================================

export function RuleSchedulerSim({
  config,
  twistUnlocked,
  onSimulateRun,
}: {
  config: RuleSchedulerWorkbenchConfig;
  twistUnlocked: boolean;
  onSimulateRun: (res: WorkbenchSimResult) => void;
}) {
  const [selectedBySlot, setSelectedBySlot] = useState<Record<string, string>>(() =>
    Object.fromEntries(config.slots.map((s) => [s.id, s.defaultChoiceId]))
  );
  const [report, setReport] = useState<{
    passed: boolean;
    summary: string;
    notes: string[];
  } | null>(null);

  const computed = (() => {
    let [a, b, c] = config.initialGauges;
    let criticalCount = 0;
    const notes: string[] = [];
    for (const slot of config.slots) {
      const choiceId = selectedBySlot[slot.id] ?? slot.defaultChoiceId;
      const ch = slot.choices.find((x) => x.id === choiceId);
      if (!ch) continue;
      a += ch.gaugeADelta;
      b += ch.gaugeBDelta;
      c += ch.gaugeCDelta;
      if (ch.criticalFailure) criticalCount++;
      notes.push(`${slot.label}: ${ch.feedbackNote}`);
    }
    return {
      a: clampPct(a),
      b: clampPct(b),
      c: clampPct(c),
      criticalCount,
      notes,
    };
  })();

  function handleRun() {
    const passed =
      computed.criticalCount === 0 &&
      computed.a >= config.passMinGaugeA &&
      computed.b >= config.passMinGaugeB;
    const summary = passed
      ? `Mô phỏng vận hành ổn định! ${config.gaugeALabel}: ${computed.a}% · ${config.gaugeBLabel}: ${computed.b}% · ${config.gaugeCLabel}: ${computed.c}%.`
      : computed.criticalCount > 0
        ? `CẢNH BÁO SỰ CỐ HỆ THỐNG: Có ${computed.criticalCount} thiết lập gây lỗi nghiêm trọng (xem ghi nhận bên dưới). Hãy chỉnh lại và chạy mô phỏng lần nữa!`
        : `Hệ thống chạy được nhưng chưa tối ưu (${config.gaugeALabel}: ${computed.a}%, ${config.gaugeBLabel}: ${computed.b}%). Thử điều chỉnh lại các thông số bên trên nhé.`;
    setReport({ passed, summary, notes: computed.notes });
    onSimulateRun({
      passed,
      interactionsCompleted: config.slots.length,
      summary,
    });
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[#D2D2D7]/80 bg-[#F5F5F7] p-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0071E3]">
          Bảng điều khiển &amp; Mô phỏng vận hành (100% chạm)
        </p>
        <h3 className="mt-1 text-base font-semibold text-[#1D1D1F]">{config.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[#6E6E73]">{config.subtitle}</p>
      </div>

      <LiveGaugesRow
        gauges={[
          { label: config.gaugeALabel, value: computed.a },
          { label: config.gaugeBLabel, value: computed.b },
          { label: config.gaugeCLabel, value: computed.c },
        ]}
      />

      {twistUnlocked && (
        <div
          role="status"
          className="rounded-xl border border-[#92400E]/40 bg-[#FEF3C7] px-3 py-2 text-xs font-medium text-[#92400E]"
        >
          {config.twistNote}
        </div>
      )}

      <div className="space-y-2.5">
        {config.slots.map((slot) => {
          const activeId = selectedBySlot[slot.id] ?? slot.defaultChoiceId;
          return (
            <div key={slot.id} className="rounded-xl border border-[#D2D2D7]/80 bg-white p-3">
              <p className="text-sm font-semibold text-[#1D1D1F]">{slot.label}</p>
              <p className="mt-0.5 text-xs text-[#6E6E73]">{slot.description}</p>
              <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                {slot.choices.map((ch) => {
                  const active = activeId === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setSelectedBySlot((prev) => ({ ...prev, [slot.id]: ch.id }));
                        setReport(null);
                      }}
                      className={`focus-ring min-h-[44px] rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                        active
                          ? "border-[#0071E3] bg-[#0071E3] text-white"
                          : "border-[#D2D2D7] bg-[#F8F8F6] text-[#1D1D1F]"
                      }`}
                    >
                      {ch.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <Button type="button" variant="primary" onClick={handleRun} className="w-full">
        {config.runButtonLabel}
      </Button>

      {report && (
        <div
          role="status"
          className={`space-y-1.5 rounded-xl border p-3 text-xs ${
            report.passed
              ? "border-status-success bg-status-success-wash text-status-success-deep"
              : "border-[#92400E] bg-[#FEF3C7] text-[#92400E]"
          }`}
        >
          <p className="font-bold leading-relaxed">{report.summary}</p>
          {report.notes.map((n, i) => (
            <p key={i} className="leading-relaxed">
              • {n}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 9) STAGE AUDIO MIXER SIM (#19 — 4 Channels + Offline Web Audio API Preview)
// ============================================================================

function playStagePreviewTone(hasFeedbackHowl: boolean, balanced: boolean) {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = hasFeedbackHowl ? "sawtooth" : "sine";
    osc.frequency.setValueAtTime(hasFeedbackHowl ? 2450 : balanced ? 440 : 330, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(hasFeedbackHowl ? 0.045 : 0.06, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.48);

    if (!hasFeedbackHowl && balanced) {
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(554.37, now + 0.12);
      gain2.gain.setValueAtTime(0.001, now + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.04, now + 0.18);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.55);
    }
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 650);
  } catch {
    // Graceful fallback when autoplay/audio context is blocked
  }
}

export function AudioMixerSim({
  config,
  twistUnlocked,
  onSimulateRun,
}: {
  config: AudioMixerWorkbenchConfig;
  twistUnlocked: boolean;
  onSimulateRun: (res: WorkbenchSimResult) => void;
}) {
  const [volumes, setVolumes] = useState<Record<string, number>>(() =>
    Object.fromEntries(config.channels.map((ch) => [ch.id, ch.defaultVolume]))
  );
  const [gains, setGains] = useState<Record<string, number>>(() =>
    Object.fromEntries(config.channels.map((ch) => [ch.id, ch.defaultGain]))
  );
  const [highCutOn, setHighCutOn] = useState(false);
  const [speakerSafeAngle, setSpeakerSafeAngle] = useState(false);
  const [soundReport, setSoundReport] = useState<{ passed: boolean; text: string } | null>(null);

  const mcVol = volumes.mic_mc ?? 65;
  const singerVol = volumes.mic_singer ?? 70;
  const bgmVol = volumes.bgm ?? 60;
  const instVol = volumes.instrument ?? 55;
  const maxMicGain = Math.max(gains.mic_mc ?? 50, gains.mic_singer ?? 50);

  const feedbackRisk = clampPct(
    (maxMicGain - 50) * 1.4 +
      (Math.max(mcVol, singerVol) - 65) * 1.2 +
      (speakerSafeAngle ? -22 : 18) +
      (highCutOn ? -18 : 12) +
      (twistUnlocked ? 10 : 0) +
      35
  );

  const speechClarity = clampPct(
    60 +
      (mcVol >= 60 && mcVol <= 80 ? 22 : mcVol < 50 ? -20 : 8) +
      (bgmVol <= mcVol - 10 ? 18 : -22) +
      (highCutOn ? 6 : 0) -
      (feedbackRisk >= 70 ? 28 : 0)
  );

  const balanceScore = clampPct(
    72 -
      Math.abs(singerVol - 70) * 0.6 -
      Math.abs(bgmVol - 50) * 0.7 -
      Math.abs(instVol - 52) * 0.6 +
      (speakerSafeAngle ? 12 : -8)
  );

  function adjustVal(
    setter: React.Dispatch<React.SetStateAction<Record<string, number>>>,
    id: string,
    delta: number
  ) {
    setter((prev) => ({ ...prev, [id]: Math.max(20, Math.min(100, (prev[id] ?? 50) + delta)) }));
    setSoundReport(null);
  }

  function handleSoundCheck() {
    const howling = feedbackRisk >= 65;
    const passed = !howling && speechClarity >= 75 && balanceScore >= 70;
    playStagePreviewTone(howling, passed);

    const text = howling
      ? `HÚ MICRO (Nguy cơ hú ${feedbackRisk}%)! Gain micro quá cao hoặc loa trái đang hướng thẳng vào micro. Hãy giảm Gain, bật cắt tần hú (EQ High-Cut) hoặc xoay góc loa ra ngoài!`
      : passed
        ? `Âm thanh sân khấu sạch và cân bằng! Độ rõ lời ${speechClarity}%, Nguy cơ hú chỉ ${feedbackRisk}%, Cân bằng ${balanceScore}%.`
        : `Chưa hú nhưng lời nói bị nhạc nền lấn (${speechClarity}%). Hãy hạ Nhạc nền xuống thấp hơn Micro MC ít nhất 10–15 nấc rồi thử lại.`;

    setSoundReport({ passed, text });
    onSimulateRun({
      passed,
      interactionsCompleted: config.channels.length + Number(highCutOn) + Number(speakerSafeAngle),
      summary: text,
    });
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[#D2D2D7]/80 bg-[#F5F5F7] p-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#0071E3]">
          Bàn Mixer 4 kênh · Web Audio offline
        </p>
        <h3 className="mt-1 text-base font-semibold text-[#1D1D1F]">{config.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[#6E6E73]">{config.subtitle}</p>
      </div>

      <LiveGaugesRow
        gauges={[
          { label: "Độ rõ lời nói", value: speechClarity },
          { label: "Nguy cơ hú (Feedback)", value: feedbackRisk, inverseDanger: true },
          { label: "Độ cân bằng", value: balanceScore },
        ]}
      />

      {twistUnlocked && (
        <div
          role="status"
          className="rounded-xl border border-[#92400E]/40 bg-[#FEF3C7] px-3 py-2 text-xs font-medium text-[#92400E]"
        >
          {config.twistNote}
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {config.channels.map((ch) => (
          <div key={ch.id} className="space-y-2 rounded-xl border border-[#D2D2D7]/80 bg-white p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#1D1D1F]">{ch.label}</span>
              {ch.nearLeftSpeaker && (
                <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-semibold text-[#92400E]">
                  Gần loa trái
                </span>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[#6E6E73]">Volume</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustVal(setVolumes, ch.id, -10)}
                  className="focus-ring min-h-[38px] min-w-[38px] rounded-lg border border-[#D2D2D7] bg-[#F5F5F7] font-bold"
                >
                  −
                </button>
                <span className="nums w-9 text-center font-bold">{volumes[ch.id]}</span>
                <button
                  type="button"
                  onClick={() => adjustVal(setVolumes, ch.id, 10)}
                  className="focus-ring min-h-[38px] min-w-[38px] rounded-lg border border-[#D2D2D7] bg-[#F5F5F7] font-bold"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[#6E6E73]">Gain đầu vào</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustVal(setGains, ch.id, -10)}
                  className="focus-ring min-h-[38px] min-w-[38px] rounded-lg border border-[#D2D2D7] bg-[#F5F5F7] font-bold"
                >
                  −
                </button>
                <span className="nums w-9 text-center font-bold">{gains[ch.id]}</span>
                <button
                  type="button"
                  onClick={() => adjustVal(setGains, ch.id, 10)}
                  className="focus-ring min-h-[38px] min-w-[38px] rounded-lg border border-[#D2D2D7] bg-[#F5F5F7] font-bold"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => {
            setHighCutOn((v) => !v);
            setSoundReport(null);
          }}
          className={`focus-ring min-h-[44px] rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
            highCutOn
              ? "border-[#0071E3] bg-[#0071E3]/10 text-[#1D1D1F]"
              : "border-[#D2D2D7] bg-white text-[#1D1D1F]"
          }`}
        >
          {highCutOn ? "✓ Đang bật EQ cắt tần hú (2–4kHz)" : "○ Bật EQ cắt tần hú (High-Cut)"}
        </button>
        <button
          type="button"
          onClick={() => {
            setSpeakerSafeAngle((v) => !v);
            setSoundReport(null);
          }}
          className={`focus-ring min-h-[44px] rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
            speakerSafeAngle
              ? "border-[#0071E3] bg-[#0071E3]/10 text-[#1D1D1F]"
              : "border-[#D2D2D7] bg-white text-[#1D1D1F]"
          }`}
        >
          {speakerSafeAngle ? "✓ Đã xoay loa trái ra phía khán giả" : "○ Xoay góc loa trái tránh dội micro"}
        </button>
      </div>

      <Button type="button" variant="primary" onClick={handleSoundCheck} className="w-full">
        🔊 Chạy thử sân khấu (nghe mô phỏng ngắn)
      </Button>

      {soundReport && (
        <div
          role="status"
          className={`rounded-xl border p-3 text-xs font-semibold leading-relaxed ${
            soundReport.passed
              ? "border-status-success bg-status-success-wash text-status-success-deep"
              : "border-[#B91C1C] bg-[#FEE2E2] text-[#991B1B]"
          }`}
        >
          {soundReport.text}
        </div>
      )}
    </div>
  );
}
