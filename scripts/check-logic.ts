/**
 * KIEM TRA LOGIC THUAN (khong phu thuoc Next.js/React/Supabase) bang tsx.
 * Chay: npx tsx scripts/check-logic.ts
 *
 * Muc dich: xac minh phan "nao" cua he thong (tinh diem ho so, sinh nhan xet
 * template, du lieu noi dung) hoat dong DUNG truoc khi can toi ca bo may
 * Next.js/Supabase (thu tot cho moi truong sandbox khong the `npm install`
 * cac package UI/backend).
 */
import { DOMAINS } from "../src/lib/domains";
import { SURVEY_QUESTIONS as ALL_SURVEY_QUESTIONS } from "../src/lib/content/survey-questions";
import { CURRICULUM_TERMS, forTerm, surveyQuestionsFor, TERM_INFO } from "../src/lib/curriculum";
import { buildExplorationPath } from "../src/lib/exploration-path";
import { ACTIVITIES } from "../src/lib/content/activities";
import { RESOURCES } from "../src/lib/content/resources";
import {
  buildRatingStats,
  computeContentHash,
  computePotentialProfile,
  isSurveyComplete,
  NOTABLE_ALPHA,
  recommendTrack,
  TRACK_ALPHA,
  TRACK_CUTOFF,
  notableDomains,
  notableThreshold,
  SCORING_VERSION,
  SHIFT_MAX,
} from "../src/lib/recommendation/scoring";
import {
  latestAttempts,
  MAX_SAME_POSITION_RUN,
  nextRetestWave,
  optionsInDisplayOrder,
  parseAnswerTimes,
  pendingRetestWave,
  questionsInDisplayOrder,
  surveyAttemptFlags,
} from "../src/lib/survey";
import { activityTiming } from "../src/lib/activity-timing";
import { clrPca, itemRestCorrelations, pearson, seededRandom, spearman, surveyOpenSessions, symmetricEigen } from "./lib/stats";
import { auc, fitCox, fitForcedChoice, fitLogistic, highestRatedCandidate, invert, ipsEstimate } from "./lib/models";
import { candidatePools } from "../src/lib/recommendation/daily-pick";
import { parseQuizText, quizOptionOrder, quizToText, quizVersion, scoreQuiz } from "../src/lib/quiz";
import { DOMAIN_TO_RIASEC, MAPPING_APPROVAL, MAPPING_HASH, RIASEC_READY, RIASEC_TYPES, riasecScores } from "../src/lib/riasec";
import { RIASEC_ITEMS } from "../src/lib/content/riasec-items";
import { parseDomainCodes } from "../src/lib/domains";
import { buildTemplateInsight, buildWeeklyReviewTemplate, checkInsightText } from "../src/lib/recommendation/insight-templates";
import { pickDailyActivity, pickExtraActivities } from "../src/lib/recommendation/daily-pick";
import { buildActivityFeedback, FEELING_OPTIONS, isMixedSignal, noteTone } from "../src/lib/recommendation/feedback";
import { normalizeMediaUrl, youtubeEmbedUrl } from "../src/lib/media";
import {
  generateTempPassword,
  hashPassword,
  isLocked,
  MAX_FAILED_LOGINS,
  nextLoginState,
  validateNewPassword,
  verifyPassword,
} from "../src/lib/auth/password";
import { bootstrapMedianCI, MIN_N_FOR_CI, MIN_N_FOR_STATS, summarizeDomainScores, weeklyDomainMedians } from "../src/lib/recommendation/aggregate";
import { isInRange, weekRangeVN } from "../src/lib/date";
import { buildLeaderboardBundle, computeActivityLeaderboard, taskAttemptDateISOVN } from "../src/lib/leaderboard";
import type { ActivityLog, DomainCode, PotentialProfile, ProfileSnapshot, SurveyAttemptWithResponses } from "../src/lib/types";
import { EXPLORATION_TASKS, PILOT_RAIN_LOG_TASK } from "../src/lib/content/exploration-tasks";
import {
  checkAntiSpamGuard,
  evaluateScoringSignals,
  evaluateStructuredStep,
  HINT_POTENTIAL_LABEL,
  meaningfulCharCount,
  recommendContrastingTasks,
  suggestCalibrationFromRubric,
  validateExplorationTask,
} from "../src/lib/work-samples/engine";
import {
  countLegacyUntaggedForUser,
  createInitialAttemptDraft,
  enqueuePendingTaskAttempt,
  flushPendingTaskAttempts,
  listPendingTaskAttempts,
  loadAttemptDraft,
  loadDebriefCache,
  saveAttemptDraft,
  saveDebriefCache,
  type StorageLike,
} from "../src/lib/work-samples/offline-storage";
import { toPublicExplorationTask, workSampleAttemptPayloadSchema } from "../src/lib/work-samples/contracts";
import { buildWidgetsForTask } from "../src/lib/work-samples/widgets";
import { buildDeliverableCard } from "../src/lib/work-samples/deliverables";
import { isWorkSamplesEnabled } from "../src/lib/work-samples/feature-flag";
import { getWorkstationSpec, listAllWorkstationSpecs } from "../src/lib/work-samples/workstations";
import {
  computeTwoAxisProfile,
  fitSingleStudentForcedChoicePrior,
  normalCdf,
} from "../src/lib/work-samples/bayesian-profile";
import {
  expectedInfoGainBits,
  rankNextExplorationTasks,
} from "../src/lib/work-samples/task-bandit";
import {
  buildTaskQualityAlerts,
  computeAttemptVote,
  evaluateDomainEvidence,
  resolveNextStepTarget,
  selectPendingPairwisePrompt,
} from "../src/lib/work-samples/attitude-engine";
import { taskAttemptSchema, type ExplorationTask, type PairwiseComparison, type TaskAttempt, type TaskStep } from "../src/lib/work-samples/types";

/** Bo cau mot em lop 9 HK1 thay (cau neo + goi G9_HK1, bo cau da thay) - cac kiem thu cham diem dung bo nay. */
const TERM = "G9_HK1" as const;
const SURVEY_QUESTIONS = surveyQuestionsFor(ALL_SURVEY_QUESTIONS, TERM);
/** Noi dung mac dinh (giong local repo khi chua co data/) - production lay tu repository. */
const CONTENT = { questions: SURVEY_QUESTIONS, activities: ACTIVITIES };

/** Hoat dong duoc chon (bo qua propensity) - cho cac kiem thu chi quan tam hoat dong nao. */
const pickActivity = (...args: Parameters<typeof pickDailyActivity>) => pickDailyActivity(...args)?.activity ?? null;

let failures = 0;
function assert(cond: boolean, msg: string) {
  if (!cond) {
    failures++;
    console.error(`❌ FAIL: ${msg}`);
  } else {
    console.log(`✅ ${msg}`);
  }
}

console.log("\n=== 1) Kiem tra du lieu noi dung ===");
assert(DOMAINS.length === 8, `co dung 8 nhom linh vuc (thuc te: ${DOMAINS.length})`);
assert(new Set(DOMAINS.map((d) => d.code)).size === 8, "8 ma nhom linh vuc khong trung nhau");

assert(SURVEY_QUESTIONS.length >= 12, `du >=12 cau khao sat (thuc te: ${SURVEY_QUESTIONS.length})`);
assert(new Set(ALL_SURVEY_QUESTIONS.map((q) => q.id)).size === ALL_SURVEY_QUESTIONS.length, "id cau hoi khong trung (ke ca cau da thay)");
const allOptionIds = new Set<string>();
let optionCount = 0;
for (const q of ALL_SURVEY_QUESTIONS) {
  assert(q.options.length >= 3, `cau ${q.id} co >=3 lua chon`);
  for (const opt of q.options) {
    optionCount++;
    assert(!allOptionIds.has(opt.id), `optionId ${opt.id} khong bi trung`);
    allOptionIds.add(opt.id);
    for (const domain of Object.keys(opt.domainWeights)) {
      assert(
        DOMAINS.some((d) => d.code === domain),
        `domain "${domain}" trong cau ${q.id} phai ton tai trong DOMAINS`
      );
    }
  }
}
console.log(`   -> tong ${optionCount} lua chon tren ${SURVEY_QUESTIONS.length} cau hoi`);

// Bao cao DS loi 6: moi nhom phai co du cau de do. Tu 11/2026 moi lop thay bo cau RIENG theo hoc ky
// (cau neo + goi cua ky) => kiem tra TUNG hoc ky. Chenh lech con lai do scoring.ts bu (muc 2).
for (const term of CURRICULUM_TERMS) {
  const domainAppearance = new Map<string, number>();
  for (const q of surveyQuestionsFor(ALL_SURVEY_QUESTIONS, term)) {
    for (const opt of q.options) {
      for (const domain of Object.keys(opt.domainWeights)) domainAppearance.set(domain, (domainAppearance.get(domain) ?? 0) + 1);
    }
  }
  console.log(`   ${term}: ` + DOMAINS.map((d) => `${d.code.slice(0, 8)}=${domainAppearance.get(d.code) ?? 0}`).join(", "));
  for (const d of DOMAINS) {
    assert((domainAppearance.get(d.code) ?? 0) >= 10, `${term}: nhom ${d.name} xuat hien >=10 lan (do duoc dang tin)`);
  }
}

assert(ACTIVITIES.length >= 24, `du >=24 hoat dong trai nghiem (thuc te: ${ACTIVITIES.length})`);
for (const d of DOMAINS) {
  // Hoat dong DANG DUNG cho moi hoc ky: moi nhom van du bai de goi y du lop dang o ky nao.
  const count = ACTIVITIES.filter((a) => a.domain === d.code && a.active && a.curriculumTerm === "ALL").length;
  assert(count >= 6, `nhom ${d.name} co >=6 hoat dong dang dung cho moi hoc ky (thuc te: ${count})`);
  assert(
    ACTIVITIES.filter((a) => a.domain === d.code).every((a) => a.durationMinutes >= 3 && a.durationMinutes <= 5),
    `hoat dong nhom ${d.name} deu trong khoang 3-5 phut`
  );
}

assert(new Set(ACTIVITIES.map((a) => a.id)).size === ACTIVITIES.length, "id hoat dong khong trung nhau");
assert(ACTIVITIES.every((a) => a.example.trim().length > 0), "moi hoat dong deu co vi du tham khao");
assert(
  ACTIVITIES.every((a) => a.secondaryDomain === null || (a.secondaryDomain !== a.domain && DOMAINS.some((d) => d.code === a.secondaryDomain))),
  "nhom phu (neu co) hop le va khac nhom chinh"
)
assert(RESOURCES.length >= 50, `du >=50 tai nguyen hoc tap theo ke hoach (thuc te: ${RESOURCES.length})`);
assert(new Set(RESOURCES.map((r) => r.id)).size === RESOURCES.length, "id tai nguyen khong trung nhau");
for (const d of DOMAINS) {
  const count = RESOURCES.filter((r) => r.domain === d.code).length;
  assert(count >= 5, `nhom ${d.name} co >=5 tai nguyen (thuc te: ${count})`);
}

console.log("\n=== 2) Kiem tra scoring engine (v3: phan vi so voi nguoi chon ngau nhien + co/can giua) ===");
const scoreOf = (r: ReturnType<typeof computePotentialProfile>, d: DomainCode) => r.scores.find((s) => s.domain === d)!.score;
const valueOf = (r: ReturnType<typeof computePotentialProfile>, d: DomainCode) => {
  const c = r.components.find((x) => x.domain === d)!;
  return c.surveyScore + c.activityShift;
};
const ALL_A = SURVEY_QUESTIONS.map((q) => ({ questionId: q.id, optionId: q.options[0]!.id }));
const logsOf = (activityId: string, rating: 1 | 2 | 3 | 4 | 5, n: number) =>
  Array.from({ length: n }, () => ({ activityId, interestRating: rating }));

// 1) Chua co du lieu: 8 nhom deu 50 (= "khong co tin hieu", ngang nguoi chon ngau nhien)
{
  const r = computePotentialProfile(CONTENT, "hs-test", [], []);
  assert(r.scores.length === 8 && r.scores.every((s) => s.score === 50), "chua co du lieu: du 8 nhom, deu 50 (trung tinh)");
  assert(!isSurveyComplete(SURVEY_QUESTIONS, []), "0 cau tra loi => khao sat CHUA hoan thanh");
}
// 2) Tra loi du => hoan thanh, co top 3
{
  const r = computePotentialProfile(CONTENT, "hs-test", ALL_A, []);
  assert(isSurveyComplete(SURVEY_QUESTIONS, ALL_A), "tra loi du so cau => khao sat hoan thanh");
  assert(r.topDomains.length === 3, "co du 3 top domain");
  console.log(`   -> "chon toan dap an A": ${r.scores.map((s) => `${s.domain.slice(0, 8)}=${s.score}`).join(", ")}`);
}
// 3) BAT BIEN (bao cao DS loi 5): doi dap an chi anh huong nhom khac KHONG doi diem Suc khoe
{
  // Cau khong cham nhom Suc khoe, va dap an A / C cham Ky thuat khac nhau.
  const kt = (o: (typeof SURVEY_QUESTIONS)[number]["options"][number]) => o.domainWeights.KY_THUAT_CONG_NGHE ?? 0;
  const q01 = SURVEY_QUESTIONS.find((q) => q.options.every((o) => !o.domainWeights.SUC_KHOE_CONG_DONG) && kt(q.options[0]!) !== kt(q.options[2]!))!;
  assert(!!q01, "co cau khong cham nhom Suc khoe ma A/C cham Ky thuat khac nhau (tien de kiem thu)");
  const alt = ALL_A.map((x, i) => (i === SURVEY_QUESTIONS.indexOf(q01) ? { ...x, optionId: q01.options[2]!.id } : x));
  const a = computePotentialProfile(CONTENT, "hs-test", ALL_A, []);
  const b = computePotentialProfile(CONTENT, "hs-test", alt, []);
  assert(scoreOf(a, "SUC_KHOE_CONG_DONG") === scoreOf(b, "SUC_KHOE_CONG_DONG"), "doi diem nhom khac KHONG lam doi diem Suc khoe (het bap benh min-max)");
  assert(scoreOf(a, "KY_THUAT_CONG_NGHE") !== scoreOf(b, "KY_THUAT_CONG_NGHE"), "...nhung co doi diem nhom bi anh huong (Ky thuat)");
}
// 4) SO SANH DUOC GIUA HOC SINH: cung diem tho 1 nhom => cung diem, du cac nhom khac khac nhau
{
  const x = computePotentialProfile(CONTENT, "hs-x", ALL_A, []);
  const alt = ALL_A.map((r, i) => (i === 0 ? { ...r, optionId: SURVEY_QUESTIONS[0]!.options[3]!.id } : r));
  const y = computePotentialProfile(CONTENT, "hs-y", alt, []);
  assert(
    x.rawTotals.SUC_KHOE_CONG_DONG === y.rawTotals.SUC_KHOE_CONG_DONG && scoreOf(x, "SUC_KHOE_CONG_DONG") === scoreOf(y, "SUC_KHOE_CONG_DONG"),
    "2 hoc sinh cung diem tho nhom Suc khoe => cung diem hien thi (thang co dinh)"
  );
}
// 5) CONG BANG (bao cao DS loi 6): 4000 nguoi chon ngau nhien => moi nhom dung dau gan 12,5%
{
  let seed = 42;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const top = new Map<string, number>();
  const N = 4000;
  for (let i = 0; i < N; i++) {
    const resp = SURVEY_QUESTIONS.map((q) => ({ optionId: q.options[Math.floor(rnd() * q.options.length)]!.id }));
    const t = computePotentialProfile(CONTENT, `rand${i}`, resp, []).topDomains[0]!;
    top.set(t, (top.get(t) ?? 0) + 1);
  }
  const pct = DOMAINS.map((d) => ((top.get(d.code) ?? 0) / N) * 100);
  console.log(`   -> % dung dau khi chon ngau nhien: ${pct.map((p) => p.toFixed(1)).join(" | ")}`);
  assert(pct.every((p) => p >= 8.5 && p <= 17), "moi nhom dung dau 8,5%-17% khi chon ngau nhien (min-max cu: 1%-39%)");
}
// 6) Dat diem tho toi da cua 1 nhom => ~100
{
  const best = SURVEY_QUESTIONS.map((q) => ({
    optionId: q.options.reduce((b, o) => ((o.domainWeights.SUC_KHOE_CONG_DONG ?? 0) > (b.domainWeights.SUC_KHOE_CONG_DONG ?? 0) ? o : b)).id,
  }));
  assert(scoreOf(computePotentialProfile(CONTENT, "hs-test", best, []), "SUC_KHOE_CONG_DONG") >= 99, "dat diem khao sat toi da nhom Suc khoe => ~100");
}
// 7) activity_logs cu (archive) KHONG con dich diem 0-100; CHI evidenceLedger (TaskAttempt + Pairwise) dich diem
{
  const before = computePotentialProfile(CONTENT, "hs-test", ALL_A, []);
  const withLegacyLogs = computePotentialProfile(CONTENT, "hs-test", ALL_A, logsOf("act_sk_01", 5, 6));
  assert(
    DOMAINS.every((d) => valueOf(before, d.code) === valueOf(withLegacyLogs, d.code)),
    "activity_logs cu (archive) KHONG lam thay doi diem 0-100"
  );
  const mkLedger = (netWeight: number) =>
    Object.fromEntries(
      DOMAINS.map((d) => [
        d.code,
        {
          domainCode: d.code,
          status:
            d.code === "SUC_KHOE_CONG_DONG" && netWeight > 0
              ? "confirmed_positive"
              : d.code === "SUC_KHOE_CONG_DONG" && netWeight < 0
                ? "confirmed_negative"
                : "none",
          netWeight: d.code === "SUC_KHOE_CONG_DONG" ? netWeight : 0,
          label: "test",
          positiveSources: 0,
          negativeSources: 0,
          hasDeepConfirmation: false,
          hasPairwiseConfirmation: false,
          totalAttempts: 0,
          distinctDays: 0,
          distinctFormats: 0,
        },
      ])
    ) as unknown as Parameters<typeof computePotentialProfile>[6];

  const high = computePotentialProfile(CONTENT, "hs-test", ALL_A, [], undefined, {}, mkLedger(2));
  const low = computePotentialProfile(CONTENT, "hs-test", ALL_A, [], undefined, {}, mkLedger(-2));
  assert(valueOf(high, "SUC_KHOE_CONG_DONG") > valueOf(before, "SUC_KHOE_CONG_DONG"), "evidenceLedger duong nhom Suc khoe => diem tang");
  assert(valueOf(low, "SUC_KHOE_CONG_DONG") < valueOf(before, "SUC_KHOE_CONG_DONG"), "evidenceLedger am nhom Suc khoe => diem giam");
  assert(
    DOMAINS.filter((d) => d.code !== "SUC_KHOE_CONG_DONG").every((d) => scoreOf(before, d.code) === scoreOf(high, d.code)),
    "evidenceLedger nhom Suc khoe KHONG doi diem cac nhom khac"
  );

  // 8) CO (shrinkage): bao nhieu bang chung duong cung khong vuot SHIFT_MAX, cang nhieu bang chung cang tang
  const shift = (w: number) =>
    computePotentialProfile(CONTENT, "hs-test", ALL_A, [], undefined, {}, mkLedger(w)).components.find(
      (c) => c.domain === "SUC_KHOE_CONG_DONG"
    )!.activityShift;
  const s1 = shift(1), s2 = shift(2), s10 = shift(10);
  console.log(`   -> diem cong theo evidenceLedger: w=1 +${s1.toFixed(1)}, w=2 +${s2.toFixed(1)}, w=10 +${s10.toFixed(1)} (tran ${SHIFT_MAX})`);
  assert(s1 > 0 && s2 > s1 && s10 > s2 && s10 < SHIFT_MAX, `diem cong tang dan theo bang chung nhung luon < ${SHIFT_MAX}`);

  // 12) DO NHAY (loi 2, 7): tham so SHIFT_MAX doi duoc khi phan tich; lon hon => anh huong lon hon
  const at = (m: number) =>
    computePotentialProfile(CONTENT, "hs-test", ALL_A, [], undefined, { shiftMax: m }, mkLedger(2)).components.find(
      (c) => c.domain === "SUC_KHOE_CONG_DONG"
    )!.activityShift;
  assert(at(10) < at(20) && at(20) < at(40) && at(40) < at(80), "do nhay: SHIFT_MAX 10 < 20 < 40 < 80 => diem cong tang dan");
}
// 13) KHONG BO QUA IM LANG (loi 17): dap an khao sat khong hop le duoc dem
{
  const r = computePotentialProfile(CONTENT, "hs-test", [...ALL_A, { optionId: "khong_ton_tai" }], []);
  assert(r.skipped.responses === 1, "dap an khao sat khong ton tai duoc DEM (skipped.responses), khong im lang");
}
// 14) PHIEN BAN NOI DUNG (loi 10): doi trong so hoac van ban => contentHash doi; khong doi => giu nguyen
{
  const h0 = computeContentHash(CONTENT);
  assert(h0 === computeContentHash({ questions: [...SURVEY_QUESTIONS], activities: [...ACTIVITIES].reverse() }), "contentHash khong phu thuoc thu tu");
  const qs = structuredClone(SURVEY_QUESTIONS);
  qs[0]!.options[0]!.text += " (sua)";
  assert(computeContentHash({ questions: qs, activities: ACTIVITIES }) !== h0, "sua van ban dap an => contentHash doi");
  const qw = structuredClone(SURVEY_QUESTIONS);
  qw[0]!.options[0]!.domainWeights = { KHOA_HOC_KHAM_PHA: 2 };
  assert(computeContentHash({ questions: qw, activities: ACTIVITIES }) !== h0, "sua trong so => contentHash doi");
}
// 16) "Hoan thanh khao sat" theo bo cau hoi HIEN CO
{
  const all = SURVEY_QUESTIONS.map((q) => ({ questionId: q.id }));
  assert(!isSurveyComplete(SURVEY_QUESTIONS, all.slice(1)), "thieu 1 cau => CHUA hoan thanh");
  assert(!isSurveyComplete(SURVEY_QUESTIONS, [...all.slice(1), { questionId: "cau_da_bi_xoa" }]), "tra loi cau DA BI XOA khong bu cho cau con thieu");
  assert(isSurveyComplete(SURVEY_QUESTIONS.slice(1), all.slice(1)), "bo cau hoi bot 1 cau => tra loi het phan con lai la hoan thanh");
  assert(!isSurveyComplete([], []), "bo cau hoi rong => khong coi la hoan thanh");
}
// 17) Hoa diem KHONG xep theo A-Z; co dinh voi 1 hoc sinh
{
  const winners = new Set<string>();
  for (let i = 0; i < 200; i++) winners.add(computePotentialProfile(CONTENT, `hs${i}`, [], []).topDomains[0]!);
  assert(winners.size === DOMAINS.length, `8 nhom hoa nhau => moi nhom deu co luc dung dau (thuc te: ${winners.size}/8)`);
  const a = computePotentialProfile(CONTENT, "hs-on-dinh", [], []).topDomains.join();
  assert(a === computePotentialProfile(CONTENT, "hs-on-dinh", [], []).topDomains.join(), "cung 1 hoc sinh => thu tu pha hoa co dinh (F5 khong doi)");
}
// 18) TAI LAP: cung du lieu + cung phien ban => cung ket qua (snapshot tinh lai duoc)
{
  const a = computePotentialProfile(CONTENT, "hs-test", ALL_A, logsOf("act_sk_01", 4, 2));
  const b = computePotentialProfile(CONTENT, "hs-test", ALL_A, logsOf("act_sk_01", 4, 2));
  assert(JSON.stringify(a) === JSON.stringify(b), "cung dau vao => ket qua giong het (tai lap duoc)");
}

console.log("\n=== 3) Kiem tra sinh nhan xet template (fallback khong AI key) ===");
{
  const result = computePotentialProfile(CONTENT, "hs-test",
    SURVEY_QUESTIONS.map((q) => ({ optionId: q.options[0]!.id })),
    []
  );
  const insight = buildTemplateInsight({ studentId: "test-student-1", ...result, term: TERM });
  assert(insight.length > 20, "nhan xet template co noi dung (khong rong)");
  assert(!insight.includes("undefined"), "nhan xet template khong bi loi 'undefined'");
  console.log(`   -> Nhan xet mau: "${insight}"`);

  const weekly = buildWeeklyReviewTemplate({ studentId: "test-student-1", ...result, activitiesCompleted: 5, term: TERM });
  assert(weekly.includes("5"), "tong ket tuan nhac dung so hoat dong da hoan thanh");
  console.log(`   -> Tong ket tuan mau: "${weekly}"`);
}

console.log("\n=== 4) Kiem tra chon hoat dong hang ngay (daily-pick) ===");
{
  const studentId = "student-daily-pick-test";
  const day1 = "2026-08-17";
  const day2 = "2026-08-18";

  const pick1 = pickActivity(ACTIVITIES, [], studentId, day1);
  assert(pick1 !== null, "co hoat dong duoc chon khi chua co lich su");

  const pick1Again = pickActivity(ACTIVITIES, [], studentId, day1);
  assert(pick1?.id === pick1Again?.id, "chon lai cung 1 ngay -> tra ve CUNG 1 hoat dong (deterministic)");

  // Neu hoc sinh da hoan thanh hoat dong hom nay, phai tra ve DUNG hoat dong da lam (khong doi random khac)
  const logToday: ActivityLog = {
    id: "log1",
    studentId,
    activityId: pick1!.id,
    date: day1,
    interestRating: 5,
    reflectionText: "",
    confidence: null,
    difficulty: null,
    note: "",
    isExtra: false,
    source: "online",
    startedAt: null,
    finishedAt: null,
    createdAt: new Date().toISOString(),
    syncedAt: new Date().toISOString(),
  };
  const pickAfterDone = pickActivity(ACTIVITIES, [logToday], studentId, day1);
  assert(pickAfterDone?.id === pick1!.id, "da lam hoat dong hom nay -> tra ve dung hoat dong do khi xem lai trang");

  // Danh het 1 nhom -> nhom do khong con duoc uu tien chon nua (uu tien nhom it duoc kham pha)
  const logsAllInOneDomain: ActivityLog[] = ACTIVITIES.filter((a) => a.domain === pick1!.domain).map((a, idx) => ({
    id: `log_${idx}`,
    studentId,
    activityId: a.id,
    date: `2026-08-0${(idx % 9) + 1}`,
    interestRating: 5,
    reflectionText: "",
    confidence: null,
    difficulty: null,
    note: "",
    isExtra: false,
    source: "online",
    startedAt: null,
    finishedAt: null,
    createdAt: new Date().toISOString(),
    syncedAt: new Date().toISOString(),
  }));
  const pickAfterExhaustingDomain = pickActivity(ACTIVITIES, logsAllInOneDomain, studentId, day2);
  assert(
    pickAfterExhaustingDomain?.domain !== pick1!.domain,
    `sau khi lam het nhom "${pick1!.domain}", ngay hom sau uu tien nhom KHAC (thuc te chon: ${pickAfterExhaustingDomain?.domain})`
  );

  // "Doi hoat dong khac": loai hoat dong vua bi doi -> phai tra ve hoat dong KHAC, cung deterministic.
  const pickBeforeSwap = pickActivity(ACTIVITIES, [], studentId, day1);
  const pickAfterSwap = pickActivity(ACTIVITIES, [], studentId, day1, new Set([pickBeforeSwap!.id]));
  assert(pickAfterSwap !== null, "doi hoat dong van tra ve 1 hoat dong khac (khong bi null)");
  assert(pickAfterSwap?.id !== pickBeforeSwap!.id, "doi hoat dong -> khac hoat dong ban dau");
  const pickAfterSwapAgain = pickActivity(ACTIVITIES, [], studentId, day1, new Set([pickBeforeSwap!.id]));
  assert(pickAfterSwap?.id === pickAfterSwapAgain?.id, "doi hoat dong van deterministic (F5 lai khong doi tiep)");

  // Loai het toan bo hoat dong (truong hop cuc doan) -> fallback, khong duoc tra ve null.
  const pickAllExcluded = pickActivity(ACTIVITIES, [], studentId, day1, new Set(ACTIVITIES.map((a) => a.id)));
  assert(pickAllExcluded !== null, "loai het toan bo hoat dong -> fallback ve co hoat dong, khong crash/null");
}

console.log("\n=== 5) Thong ke ca lop & theo tuan (aggregate) ===");
{
  const mkProfile = (id: string, score: number, opts: Partial<PotentialProfile> = {}): PotentialProfile => ({
    studentId: id,
    scores: DOMAINS.map((d, idx) => ({ domain: d.code, score: idx === 0 ? score : 50, rank: idx + 1 })),
    topDomains: [],
    surveyCompleted: true,
    activitiesCompletedCount: 0,
    lastInsight: null,
    insightProvenance: null,
    components: [],
    track: null,
    scoringVersion: SCORING_VERSION,
    contentHash: null,
    updatedAt: "",
    ...opts,
  });
  assert(summarizeDomainScores([], SCORING_VERSION) === null, "khong co ho so => null ('chua du du lieu'), KHONG tra so gia");
  const four = [10, 20, 30, 40].map((s, i) => mkProfile(`p${i}`, s));
  assert(summarizeDomainScores(four, SCORING_VERSION) === null, `duoi ${MIN_N_FOR_STATS} hoc sinh => null`);
  const five = [10, 20, 30, 40, 100].map((s, i) => mkProfile(`p${i}`, s));
  const noise = [
    mkProfile("cu", 999, { scoringVersion: "v1-cu" }),
    mkProfile("chua-xong", 999, { surveyCompleted: false }),
  ];
  const sum = summarizeDomainScores([...five, ...noise], SCORING_VERSION)!;
  const first = sum.find((s) => s.domain === DOMAINS[0]!.code)!;
  assert(first.n === 5, "chi tinh ho so DA hoan thanh + DUNG phien ban cong thuc (bo ho so cu/chua xong)");
  assert(first.median === 30 && first.q1 === 20 && first.q3 === 40, `trung vi 30, Q1 20, Q3 40 (thuc te ${first.median}, ${first.q1}, ${first.q3})`);
  assert(first.mean === 40, "trung binh 40 - lech khoi trung vi vi 1 em 100 (ly do hien trung vi + IQR)");
  assert(sum.map((s) => s.domain).join() === DOMAINS.map((d) => d.code).join(), "thu tu nhom co dinh (khong xep hang, khong can pha hoa)");
  assert(first.medianCI === null, `n < ${MIN_N_FOR_CI} => chua tinh khoang tin cay (mau qua nho)`);
  const vals = Array.from({ length: 40 }, (_, i) => 30 + (i % 21));
  const ci = bootstrapMedianCI(vals);
  const med = [...vals].sort((a, b) => a - b)[19]!;
  assert(ci[0] <= med && med <= ci[1] + 1 && ci[1] - ci[0] < 15, `KTC95 bootstrap bao trung vi va hep vua phai (${ci.map((x) => x.toFixed(1)).join("-")})`);
  assert(JSON.stringify(ci) === JSON.stringify(bootstrapMedianCI(vals)), "bootstrap seed co dinh => tai lap duoc");

  const snap = (id: string, week: string, score: number, v = SCORING_VERSION): ProfileSnapshot => ({
    id: `${id}_${week}`, studentId: id, weekStartDate: week,
    scores: DOMAINS.map((d) => ({ domain: d.code, score, rank: 1 })), topDomains: [], components: [], track: null,
    scoringVersion: v, contentHash: null, reason: "cron_daily", dataCutoffAt: null, nResponses: null, nActivityLogs: null, createdAt: "",
  });
  const series = weeklyDomainMedians(
    [
      ...[1, 2, 3, 4, 5].map((i) => snap(`s${i}`, "2026-09-28", i * 10)),
      ...[1, 2].map((i) => snap(`s${i}`, "2026-10-05", 50)),
      snap("cu", "2026-09-28", 999, "v1-cu"),
    ],
    SCORING_VERSION
  );
  assert(series.length === 2 && series[0]!.weekStartDate === "2026-09-28", "chuoi theo tuan sap xep tang dan");
  assert(series[0]!.n === 5 && series[0]!.medians![DOMAINS[0]!.code] === 30, "tuan du 5 em => co trung vi; bo snapshot cong thuc cu");
  assert(series[1]!.medians === null && series[1]!.n === 2, "tuan chi 2 em => null nhung van bao n");
}
{
  // Loi 19: loc "trong tuan" phai co can tren
  const r = weekRangeVN(new Date("2026-10-07T03:00:00Z")); // Thu Tu
  assert(r.start === "2026-10-05" && r.end === "2026-10-12", `tuan [2026-10-05, 2026-10-12) (thuc te [${r.start}, ${r.end}))`);
  assert(isInRange("2026-10-11", r) && !isInRange("2026-10-12", r) && !isInRange("2026-10-04", r), "isInRange co ca can duoi lan can tren");
}

console.log("\n=== 6) Phan hoi theo ngu canh, kham pha them, kiem duyet Gemini, link minh hoa ===");
{
  const sk = { code: "SUC_KHOE_CONG_DONG" as const, name: "Sức khỏe" };
  const fb = (o: Partial<Parameters<typeof buildActivityFeedback>[0]>) =>
    buildActivityFeedback({ interestRating: 3, reflectionText: "", confidence: null, difficulty: null, ...o }, sk);
  assert(fb({ reflectionText: FEELING_OPTIONS[3] }).kind === "need_help", 'chon "Hoi kho, can huong dan" => need_help');
  assert(fb({ confidence: 1, interestRating: 5 }).kind === "need_help", "tu danh gia chua lam duoc => need_help (uu tien hon 5 sao)");
  assert(fb({ difficulty: 3, confidence: 2 }).kind === "need_help", "thay kho + chua tu tin => need_help");
  assert(fb({ difficulty: 3, confidence: 3, interestRating: 4 }).kind === "want_more", "thay kho nhung lam tot + thich => want_more");
  assert(fb({ interestRating: 2 }).kind === "not_for_me", "2 sao => goi y thu nhom khac");
  const more = fb({ reflectionText: FEELING_OPTIONS[0] });
  assert(more.kind === "want_more" && more.focusDomain === sk.code, "muon thu them => goi y CUNG nhom");
  assert(fb({ reflectionText: FEELING_OPTIONS[1] }).kind === "learned", "hoc duoc dieu moi => learned");
  assert(fb({}).kind === "neutral", "khong chon gi, 3 sao => neutral");
}
{
  const day = "2026-10-05";
  const mk = (activityId: string, isExtra: boolean): ActivityLog => ({
    id: activityId, studentId: "hs-x", activityId, date: day, interestRating: 4, reflectionText: "",
    confidence: null, difficulty: null, note: "", isExtra, source: "online", startedAt: null, finishedAt: null, createdAt: day, syncedAt: day,
  });
  const main = ACTIVITIES[0]!;
  const logs = [mk(main.id, false), mk(ACTIVITIES[10]!.id, true)];
  assert(pickActivity(ACTIVITIES, logs, "hs-x", day)?.id === main.id, "co hoat dong kham pha them => hoat dong hom nay van la hoat dong CHINH");
  const extras = pickExtraActivities(ACTIVITIES, logs, "hs-x", day, "SUC_KHOE_CONG_DONG");
  assert(extras.length === 3, `goi y du 3 hoat dong kham pha them (thuc te ${extras.length})`);
  assert(extras.every((a) => !logs.some((l) => l.activityId === a.id)), "goi y KHONG lap lai hoat dong da lam hom nay");
  assert(extras[0]!.domain === "SUC_KHOE_CONG_DONG" && extras[1]!.domain === "SUC_KHOE_CONG_DONG", "2 goi y dau thuoc nhom hoc sinh vua thich");
  const spread = pickExtraActivities(ACTIVITIES, logs, "hs-x", day, null);
  assert(new Set(spread.map((a) => a.domain)).size === spread.length, "khong co nhom uu tien => moi goi y mot nhom khac nhau");
  const off = ACTIVITIES.map((a) => ({ ...a, active: a.domain !== "SUC_KHOE_CONG_DONG" }));
  assert(pickExtraActivities(off, logs, "hs-x", day, "SUC_KHOE_CONG_DONG").every((a) => a.active), "khong goi y hoat dong da bi tat");
}
{
  const ids = ["hs001", "hs002", "test-student-1", "abc"];
  const templates = ids.map((id) =>
    buildTemplateInsight({ studentId: id, term: TERM, ...computePotentialProfile(CONTENT, id, SURVEY_QUESTIONS.map((q) => ({ optionId: q.options[1]!.id })), []) })
  );
  assert(templates.every((t) => checkInsightText(t) === null), `nhan xet template luon qua kiem duyet (${templates.map(checkInsightText).join(",")})`);
  const ok = "Em rất thích các hoạt động về nguồn nước và giúp đỡ người khác. Em hãy thử thêm vài hoạt động ở nhóm Sức khỏe để hiểu mình hơn nhé.";
  assert(checkInsightText(ok) === null, 'cau binh thuong co "nguồn", "người" KHONG bi chan nham');
  assert(checkInsightText(ok + " Xem thêm tại https://abc.vn") !== null, "chen duong link => bi chan");
  assert(checkInsightText(ok.replace("Em rất thích", "Em hơi ngu nhưng thích")) !== null, "tu che bai => bi chan");
  assert(checkInsightText(ok.replace("Em rất thích", "Là con gái, em thích")) !== null, "nhac gioi tinh => bi chan");
  assert(checkInsightText(Array(130).fill("học").join(" ") + ".") !== null, "qua 110 tu => bi chan");
  assert(checkInsightText("You should explore more science activities and keep trying every single day okay.") !== null, "khong phai tieng Viet => bi chan");
}
{
  assert(youtubeEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ") === "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ", "link youtube watch => link nhung nocookie");
  assert(youtubeEmbedUrl("https://youtu.be/dQw4w9WgXcQ?t=5")?.endsWith("/dQw4w9WgXcQ") === true, "link youtu.be => link nhung");
  assert(youtubeEmbedUrl("https://example.com/anh.jpg") === null, "link anh => khong nhung nhu video");
  assert(normalizeMediaUrl("javascript:alert(1)") === undefined, "link javascript: bi tu choi");
  assert(normalizeMediaUrl("  ") === null, "bo trong link => null");
}

{
  // Link that do nguoi chon (10/2026): phai la https; video hoat dong phai nhung duoc.
  assert(RESOURCES.every((r) => r.url === null || r.url.startsWith("https://")), "moi link tai nguyen deu la https (hoac de trong)");
  assert(RESOURCES.filter((r) => r.url).length >= 45, `da co link that cho phan lon tai nguyen (${RESOURCES.filter((r) => r.url).length}/56)`);
  assert(
    ACTIVITIES.every((a) => a.mediaUrl === null || youtubeEmbedUrl(a.mediaUrl) !== null),
    "moi video hoat dong deu la link YouTube nhung duoc"
  );
}

{
  // Loi 13: co "tin hieu trai chieu" de giao vien hoi them (quy tac tu khoa, khong cham diem)
  assert(noteTone("Em không thích lắm") === "negative", '"không thích" la tieu cuc (khong bi nham thanh "thích")');
  assert(noteTone("Em thấy rất vui") === "positive", '"vui" la tich cuc');
  assert(noteTone("Em làm xong rồi") === null, "cau trung tinh => null");
  assert(isMixedSignal({ interestRating: 5, reflectionText: "", note: "Chán quá" }), "5 sao + viet 'chán' => trai chieu");
  assert(isMixedSignal({ interestRating: 1, reflectionText: FEELING_OPTIONS[0], note: "" }), "1 sao + 'muon thu them' => trai chieu");
  assert(!isMixedSignal({ interestRating: 5, reflectionText: FEELING_OPTIONS[0], note: "Vui lắm" }), "5 sao + tich cuc => khong trai chieu");
}

console.log("\n=== 8) De xuat Data Science 10/2026 (A1-A4, B1) ===");
{
  // RNG rieng cho muc nay (khong anh huong cac kiem thu o tren).
  let seed = 2026;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const randomSurvey = () => SURVEY_QUESTIONS.map((q) => ({ optionId: q.options[Math.floor(rnd() * q.options.length)]!.id }));
  const randomLogs = (n: number) =>
    Array.from({ length: n }, (_, i) => {
      const acts = ACTIVITIES.filter((a) => a.domain === DOMAINS[i % 8]!.code); // rai deu 8 nhom nhu daily-pick
      return { activityId: acts[Math.floor(rnd() * acts.length)]!.id, interestRating: (1 + Math.floor(rnd() * 5)) as 1 | 2 | 3 | 4 | 5 };
    });
  const notableRate = (n: number, N: number) => {
    const people = Array.from({ length: N }, () => ({ responses: randomSurvey(), logs: randomLogs(n) }));
    const stats = buildRatingStats(people.flatMap((x) => x.logs));
    return people.filter((x, i) => computePotentialProfile(CONTENT, `bua${i}`, x.responses, x.logs, stats).scores.some((s) => s.notable)).length / N;
  };

  // A1: nguong theo NHOM CAO NHAT cua nguoi tra loi bua (truoc day >= 60: 100% nguoi bua co nhan)
  assert(notableThreshold(0) < notableThreshold(4) && notableThreshold(4) < notableThreshold(8) && notableThreshold(8) === notableThreshold(50), "nguong Noi bat tang theo so lan cham sao roi giu nguyen tu 8 lan");
  const r0 = notableRate(0, 3000);
  console.log(`   -> nguoi chon bua (chi khao sat) co nhan Noi bat: ${(r0 * 100).toFixed(1)}% (muc tieu ${(NOTABLE_ALPHA * 100).toFixed(0)}%; nguong cu 60: 100%)`);
  assert(Math.abs(r0 - NOTABLE_ALPHA) <= 0.05, "chi khao sat: ty le nguoi bua co nhan ~ NOTABLE_ALPHA (+-5 diem %) - bo cau hoi doi => chay analyze:scoring");
  for (const n of [5, 20]) {
    const r = notableRate(n, 1500);
    console.log(`   -> bua khao sat + ${n} lan cham sao bua: ${(r * 100).toFixed(1)}%`);
    assert(r <= NOTABLE_ALPHA + 0.06, `bua + ${n} lan cham sao: ty le co nhan khong vuot NOTABLE_ALPHA + 6 diem % (nguong co dinh 97,2 cho 31-33%)`);
  }
  {
    const r = computePotentialProfile(CONTENT, "hs-test", randomSurvey(), randomLogs(10));
    const thr = notableThreshold(10);
    assert(
      r.scores.every((s) => !s.notable || (s.rank <= 3 && r.components.find((c) => c.domain === s.domain)!.surveyScore + r.components.find((c) => c.domain === s.domain)!.activityShift > thr)),
      "nhan Noi bat chi gan cho top 3 co gia tri vuot nguong"
    );
    assert(notableDomains(r.scores).length === r.scores.filter((s) => s.notable).length, "notableDomains tra dung cac nhom co nhan");
    assert(notableDomains([{ domain: "KHOA_HOC_KHAM_PHA", score: 99, rank: 1 }]).length === 0, "ho so cong thuc cu (chua co nhan) => khong co nhom Noi bat");
  }

  // A4: thu tu dap an xao theo hoc sinh - co dinh, la hoan vi, vi tri gan nhu deu
  const q = SURVEY_QUESTIONS[0]!;
  const ids = (studentId: string) => optionsInDisplayOrder(q, studentId).map((o) => o.id).join();
  assert(ids("hs-a") === ids("hs-a"), "cung hoc sinh => cung thu tu dap an (F5, lam lai, trang xem lai)");
  assert([...optionsInDisplayOrder(q, "hs-a").map((o) => o.id)].sort().join() === q.options.map((o) => o.id).sort().join(), "thu tu xao la hoan vi cua dung 4 dap an");
  assert(new Set(Array.from({ length: 50 }, (_, i) => ids(`hs${i}`))).size >= 10, "hoc sinh khac nhau thay thu tu khac nhau");
  const atTop = Array.from({ length: 4000 }, (_, i) => optionsInDisplayOrder(q, `hs${i}`)[0]!.id).filter((id) => id === q.options[0]!.id).length / 4000;
  assert(atTop > 0.22 && atTop < 0.28, `dap an A nam tren cung ~25% so hoc sinh (thuc te ${(atTop * 100).toFixed(1)}%)`);
  {
    const ALL_TOP = (studentId: string) => SURVEY_QUESTIONS.map((x) => ({ optionId: optionsInDisplayOrder(x, studentId)[0]!.id }));
    const fixed = computePotentialProfile(CONTENT, "hs-test", SURVEY_QUESTIONS.map((x) => ({ optionId: x.options[0]!.id })), []);
    assert(fixed.scores.some((s) => s.notable), 'thu tu CO DINH: bam "toan A" van ra nhom Noi bat (ly do phai xao)');
    const n = 2000;
    const straight = Array.from({ length: n }, (_, i) => computePotentialProfile(CONTENT, `sl${i}`, ALL_TOP(`sl${i}`), []).scores.some((s) => s.notable)).filter(Boolean).length / n;
    console.log(`   -> da xao: em bam toan dap an tren cung co nhan Noi bat ${(straight * 100).toFixed(1)}%`);
    assert(straight <= NOTABLE_ALPHA + 0.06, "da xao: bam cung vi tri ~ ngau nhien, bi nguong Noi bat chan nhu nguoi bua");
  }

  // A4: co tra loi voi (chi xet bai form trong)
  const mkAttempt = (wave: string | null, seconds: number | null, positions: (number | null)[]): SurveyAttemptWithResponses => ({
    id: "att", studentId: "hs-x", measurementWave: wave, surveyVersion: null, curriculumTerm: null,
    startedAt: seconds === null ? null : "2026-10-08T03:00:00.000Z",
    completedAt: new Date(Date.parse("2026-10-08T03:00:00.000Z") + (seconds ?? 0) * 1000).toISOString(),
    responses: SURVEY_QUESTIONS.map((x, i) => ({ id: `r${i}`, studentId: "hs-x", attemptId: "att", questionId: x.id, optionId: x.options[0]!.id, surveyVersion: null, displayPosition: positions[i] ?? null, questionPosition: null, firstAnsweredMs: null, answeredAt: "" })),
  });
  const fast = surveyAttemptFlags(mkAttempt("T1", 40, SURVEY_QUESTIONS.map(() => 0)), SURVEY_QUESTIONS);
  assert(fast.tooFast && fast.samePosition && fast.longestSamePositionRun === SURVEY_QUESTIONS.length, "T1 lam 40 giay, toan vi tri 1 => co ca 2 co");
  const varied = surveyAttemptFlags(mkAttempt("T1", 600, SURVEY_QUESTIONS.map((_, i) => i % 4)), SURVEY_QUESTIONS);
  assert(!varied.tooFast && !varied.samePosition && varied.seconds === 600, "T1 lam 10 phut, vi tri doi deu => khong co co");
  const prefilled = surveyAttemptFlags(mkAttempt(null, 5, SURVEY_QUESTIONS.map(() => 0)), SURVEY_QUESTIONS);
  assert(!prefilled.tooFast && !prefilled.samePosition, "lam lai tu nguyen (dap an cu chon san) => khong gan co du bam nop ngay");
  const run = surveyAttemptFlags(mkAttempt("T2", 600, SURVEY_QUESTIONS.map((_, i) => (i < MAX_SAME_POSITION_RUN ? 2 : i % 4))), SURVEY_QUESTIONS);
  assert(run.samePosition && run.longestSamePositionRun >= MAX_SAME_POSITION_RUN, `${MAX_SAME_POSITION_RUN} cau lien cung vi tri => co "cung vi tri"`);
  assert(surveyAttemptFlags(mkAttempt("T1", null, []), SURVEY_QUESTIONS).longestSamePositionRun === 0, "du lieu cu (khong co vi tri, khong co thoi gian) => khong co, khong loi");

  // A4: thu tu CAU xao theo hoc sinh
  const qids = (sid: string) => questionsInDisplayOrder(SURVEY_QUESTIONS, sid).map((x) => x.id).join();
  assert(qids("hs-a") === qids("hs-a") && qids("hs-a") !== qids("hs-b"), "cung hoc sinh => cung thu tu cau (T1, T2, trang xem lai); hoc sinh khac => thu tu khac");
  assert(questionsInDisplayOrder(SURVEY_QUESTIONS, "hs-a").map((x) => x.id).sort().join() === SURVEY_QUESTIONS.map((x) => x.id).sort().join(), "thu tu cau la hoan vi cua du bo cau hoi");
  const firstQ = Array.from({ length: 4000 }, (_, i) => questionsInDisplayOrder(SURVEY_QUESTIONS, `hs${i}`)[0]!.id).filter((id) => id === SURVEY_QUESTIONS[0]!.id).length / 4000;
  assert(firstQ > 0.035 && firstQ < 0.065, `cau q01 dung dau trang ~1/${SURVEY_QUESTIONS.length} so hoc sinh (thuc te ${(firstQ * 100).toFixed(1)}%)`);
  {
    // cau thu i (thu tu goc) nam o vi tri interleaved[i] tren trang: cau chan truoc, cau le sau
    const interleaved = SURVEY_QUESTIONS.map((_, i) => (i % 2 === 0 ? i / 2 : SURVEY_QUESTIONS.length / 2 + (i - 1) / 2));
    const a = mkAttempt("T1", 900, SURVEY_QUESTIONS.map((_, i) => (interleaved[i]! < MAX_SAME_POSITION_RUN ? 2 : i % 2)));
    a.responses = a.responses.map((r, i) => ({ ...r, questionPosition: interleaved[i]! }));
    const asCanonical = { ...a, responses: a.responses.map((r) => ({ ...r, questionPosition: null })) };
    assert(
      surveyAttemptFlags(a, SURVEY_QUESTIONS).samePosition && !surveyAttemptFlags(asCanonical, SURVEY_QUESTIONS).samePosition,
      "co 'cung vi tri' xet theo thu tu cau EM THAY (question_position), du lieu cu theo thu tu goc"
    );
  }

  // A4: thoi gian tung cau
  const times = parseAnswerTimes(JSON.stringify({ q01: 30_000, q02: -5, q03: 1.5, q04: "7", q05: 99_000_000, q06: 0 }), 3_600_000);
  assert(times.get("q01") === 30_000 && times.get("q06") === 0 && times.size === 2, "answerTimes: chi nhan so nguyen 0..maxMs, bo gia tri am/le/chuoi/qua lon");
  assert(parseAnswerTimes("{hong", 1).size === 0 && parseAnswerTimes("[1,2]", 1).size === 0 && parseAnswerTimes(null, 1).size === 0, "answerTimes hong / mang / thieu => rong, khong loi");
  const withTimes = (msPerQuestion: (i: number) => number) => {
    const a = mkAttempt("T1", 900, SURVEY_QUESTIONS.map((_, i) => i % 4));
    let t = 0;
    a.responses = a.responses.map((r, i) => ({ ...r, firstAnsweredMs: (t += msPerQuestion(i)) }));
    return surveyAttemptFlags(a, SURVEY_QUESTIONS);
  };
  const steady = withTimes(() => 30_000);
  assert(steady.fastAnswers === 0 && !steady.tooFast, "30 giay/cau => 0 cau nhanh, khong co co");
  const slowHalf = Math.floor(SURVEY_QUESTIONS.length / 2); // bo cau co the le (25 cau tu 11/2026)
  const rushedHalf = withTimes((i) => (i < slowHalf ? 80_000 : 1_000));
  assert(
    rushedHalf.fastAnswers === SURVEY_QUESTIONS.length - slowHalf && rushedHalf.tooFast,
    "tong thoi gian binh thuong nhung nua bai bam 1 giay/cau => co 'lam rat nhanh'"
  );
  assert(varied.fastAnswers === null, "khong co thoi gian tung cau => fastAnswers null, co theo tong thoi gian nhu cu");

  // A5: thoi gian lam hoat dong (gio may em)
  const now = Date.parse("2026-10-17T05:00:00.000Z");
  const online = activityTiming({ startedAt: "2026-10-17T09:00:00.000Z", finishedAt: "2026-10-17T09:20:00.000Z" }, "online", now);
  assert(online.finishedAt === "2026-10-17T05:00:00.000Z" && online.startedAt === "2026-10-17T04:40:00.000Z", "online: giu thoi luong 20 phut, neo ket thuc vao gio server (dong ho may lech 4 tieng)");
  const offline = activityTiming({ startedAt: "2026-10-15T02:00:00.000Z", finishedAt: "2026-10-15T02:15:00.000Z" }, "offline_sync", now);
  assert(offline.startedAt === "2026-10-15T02:00:00.000Z" && offline.finishedAt === "2026-10-15T02:15:00.000Z", "offline: giu gio may em luc bam hoan thanh");
  const bad = [
    activityTiming({}, "online", now),
    activityTiming({ startedAt: "2026-10-17T05:00:00.000Z", finishedAt: "2026-10-17T04:00:00.000Z" }, "online", now),
    activityTiming({ startedAt: "2026-10-15T00:00:00.000Z", finishedAt: "2026-10-17T00:00:00.000Z" }, "online", now),
    activityTiming({ startedAt: "2026-10-18T05:00:00.000Z", finishedAt: "2026-10-18T05:10:00.000Z" }, "offline_sync", now),
    activityTiming({ startedAt: "2026-09-01T05:00:00.000Z", finishedAt: "2026-09-01T05:10:00.000Z" }, "offline_sync", now),
    activityTiming({ startedAt: 123, finishedAt: "x" }, "online", now),
  ];
  assert(bad.every((x) => x.startedAt === null && x.finishedAt === null), "thieu / nguoc chieu / qua 24h / offline o tuong lai hoac qua cu / sai kieu => ca hai null");

  // B1: lan lam & dot khao sat lai
  const att = (studentId: string, completedAt: string, measurementWave: string | null) => ({ studentId, completedAt, measurementWave });
  const latest = latestAttempts([att("a", "2026-10-01", "T1"), att("a", "2026-10-15", "T2"), att("b", "2026-10-02", "T1")]);
  assert(latest.get("a")!.measurementWave === "T2" && latest.get("b")!.measurementWave === "T1", "lan lam moi nhat cua tung em = dap an hien tai");
  assert(pendingRetestWave({ retestWave: "T2" }, [att("a", "2026-10-01", "T1")]) === "T2", "lop mo T2, em moi lam T1 => moi em lam T2");
  assert(pendingRetestWave({ retestWave: "T2" }, [att("a", "x", "T1"), att("a", "y", "T2")]) === null, "em da lam T2 => khong moi nua");
  assert(pendingRetestWave({ retestWave: "T2" }, []) === null, "em chua lam lan nao => lam khao sat binh thuong (T1) truoc");
  assert(pendingRetestWave({ retestWave: null }, [att("a", "x", "T1")]) === null, "lop khong mo dot nao => khong moi");
  assert(nextRetestWave([]) === "T2" && nextRetestWave([att("a", "x", "T1"), att("b", "y", "T2"), att("c", "z", null)]) === "T3", "dot ke tiep: T2, roi T3...");

  // A2: doc lua chon nhom tu form (du lieu client)
  assert(
    parseDomainCodes(["NGHE_THUAT_SANG_TAO", "", "khong-co", "NGHE_THUAT_SANG_TAO", "KHOA_HOC_KHAM_PHA", "SUC_KHOE_CONG_DONG", "KY_THUAT_CONG_NGHE"], 3).join() ===
      "NGHE_THUAT_SANG_TAO,KHOA_HOC_KHAM_PHA,SUC_KHOE_CONG_DONG",
    "tu chon nhom: bo rong/la/trung, giu thu tu, toi da 3"
  );

  // A3: propensity cua goi y hang ngay
  const fresh = pickDailyActivity(ACTIVITIES, [], "hs-p", "2026-10-08")!;
  const nLive = ACTIVITIES.filter((a) => a.active).length; // hoat dong da cho nghi khong duoc boc tham
  // Chon deu 1 nhom roi deu 1 hoat dong trong nhom: so hoat dong moi nhom khac nhau (11/2026) nen propensity theo nhom.
  const nInDomain = ACTIVITIES.filter((a) => a.active && a.domain === fresh.activity.domain).length;
  assert(
    fresh.nCandidates === nLive && Math.abs(fresh.propensity - 1 / (DOMAINS.length * nInDomain)) < 1e-12,
    `chua lam gi: ${nLive} hoat dong dang dung deu la ung vien, propensity = 1/(8 nhom x ${nInDomain} bai cua nhom)`
  );
  const doneToday = pickDailyActivity(ACTIVITIES, [{ ...mkLog(fresh.activity.id, "2026-10-08"), isExtra: false }], "hs-p", "2026-10-08")!;
  assert(doneToday.propensity === 1 && doneToday.activity.id === fresh.activity.id, "da lam hom nay => tra lai dung hoat dong do, propensity 1");
  // Nhom bi tat het hoat dong: truoc day luon "it kham pha nhat" (0 lan) => tra ve null
  const off = ACTIVITIES.map((a) => ({ ...a, active: a.domain !== "SUC_KHOE_CONG_DONG" }));
  const onePerOtherDomain = DOMAINS.filter((d) => d.code !== "SUC_KHOE_CONG_DONG").map((d, i) => mkLog(ACTIVITIES.find((a) => a.domain === d.code)!.id, `2026-09-0${i + 1}`));
  const pickOff = pickDailyActivity(off, onePerOtherDomain, "hs-p", "2026-10-08");
  assert(pickOff !== null && pickOff.activity.domain !== "SUC_KHOE_CONG_DONG", "nhom bi tat het hoat dong khong lam hoat dong hom nay bi trong");

  // Nhan xet template khi chua co nhom Noi bat
  const flat = computePotentialProfile(CONTENT, "hs-flat", [], []);
  const unclear = buildTemplateInsight({ studentId: "hs-flat", ...flat, term: TERM });
  assert(checkInsightText(unclear) === null && !unclear.includes("hứng thú nhất"), "chua co nhom Noi bat => nhan xet KHONG noi em thich nhat nhom nao, van qua kiem duyet");

  // A4/A5: mo roi bo do
  const opens = [
    { studentId: "a", measurementWave: "T1", openedAt: "2026-10-17T01:00:00.000Z" },
    { studentId: "a", measurementWave: "T1", openedAt: "2026-10-17T01:05:00.000Z" }, // tai lai trang
    { studentId: "a", measurementWave: "T1", openedAt: "2026-10-18T01:00:00.000Z" }, // hom sau mo lai
    { studentId: "b", measurementWave: "T1", openedAt: "2026-10-17T01:00:00.000Z" },
    { studentId: "b", measurementWave: "T2", openedAt: "2026-10-30T01:00:00.000Z" },
  ];
  const sess = surveyOpenSessions(opens, [{ studentId: "a", measurementWave: "T1" }, { studentId: "b", measurementWave: "T1" }]);
  const find = (sid: string, w: string) => sess.find((x) => x.studentId === sid && x.wave === w)!;
  assert(find("a", "T1").sessions === 2 && find("a", "T1").completed, "tai lai trang trong 6 gio khong tinh phien moi; mo lai hom sau = 2 phien, da nop");
  assert(!find("b", "T2").completed && find("b", "T1").completed && sess.length === 3, "mo T2 ma chua nop => dang bo do");
}

console.log("\n=== 9) Thong ke phan tich (scripts/lib/stats.ts) ===");
{
  assert(Math.abs(pearson([1, 2, 3, 4], [2, 4, 6, 8]) - 1) < 1e-12 && Math.abs(spearman([1, 2, 3, 4], [10, 20, 25, 100]) - 1) < 1e-12, "pearson / spearman co ban");
  const eig = symmetricEigen([[2, 1, 0], [1, 2, 0], [0, 0, 5]]);
  assert(eig.values.map((x) => x.toFixed(9)).join() === ["5", "3", "1"].map((x) => Number(x).toFixed(9)).join(), "tri rieng [[2,1,0],[1,2,0],[0,0,5]] = 5, 3, 1");
  const rnd = seededRandom(3);
  const m = Array.from({ length: 6 }, () => Array.from({ length: 6 }, () => rnd() - 0.5));
  const sym = m.map((row, i) => row.map((x, j) => x + m[j]![i]!));
  const e = symmetricEigen(sym);
  const resid = e.vectors.map((vec, k) => Math.max(...sym.map((row, i) => Math.abs(row.reduce((a, x, j) => a + x * vec[j]!, 0) - e.values[k]! * vec[i]!))));
  assert(Math.max(...resid) < 1e-9 && e.values.every((x, i) => i === 0 || x <= e.values[i - 1]!), "ma tran doi xung ngau nhien 6x6: A v = lambda v, tri rieng giam dan");
  const pca = clrPca(Array.from({ length: 50 }, (_, i) => [i % 5, 4 - (i % 5), 2, 3 + (i % 3), 1, 2, (i * 7) % 4, 5]));
  assert(Math.abs(pca.explained.reduce((a, b) => a + b, 0) - 1) < 1e-9 && pca.explained[7]! < 1e-9, "CLR -> PCA: ty le phuong sai cong lai = 1, thanh phan cuoi = 0 (rang buoc CLR tong = 0)");

  // Item-rest: em thich Ky thuat chon dap an Ky thuat o MOI cau => cau co cham Ky thuat tuong quan duong voi phan con lai
  const tech = SURVEY_QUESTIONS.map((x) => x.options.reduce((b, o) => ((o.domainWeights.KY_THUAT_CONG_NGHE ?? 0) > (b.domainWeights.KY_THUAT_CONG_NGHE ?? 0) ? o : b)));
  const people = Array.from({ length: 200 }, (_, i) => ({
    responses: SURVEY_QUESTIONS.map((x, j) => ({
      questionId: x.id,
      optionId: (i % 2 === 0 && rnd() < 0.8 ? tech[j]! : x.options[Math.floor(rnd() * x.options.length)]!).id,
    })),
  }));
  const irc = itemRestCorrelations(SURVEY_QUESTIONS, people).flatMap((x) => x.byDomain.filter((b) => b.domain === "KY_THUAT_CONG_NGHE").map((b) => b.r));
  assert(irc.length > 5 && irc.every((r) => r > 0.2), `nhom em thich Ky thuat => moi cau cham Ky thuat co item-rest duong (thap nhat ${Math.min(...irc).toFixed(2)})`);
}

function mkLog(activityId: string, date: string): ActivityLog {
  return { id: `${activityId}_${date}`, studentId: "hs-p", activityId, date, interestRating: 4, reflectionText: "", confidence: null, difficulty: null, note: "", isExtra: false, source: "online", startedAt: null, finishedAt: null, createdAt: date, syncedAt: date };
}

console.log("\n=== 10) Mo hinh sau pilot (scripts/lib/models.ts) ===");
{
  const rnd = seededRandom(11);
  const normal = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
  const m = [[4, 1, 0], [1, 3, 1], [0, 1, 2]];
  const prod = m.map((row) => invert(m)[0]!.map((_, j) => row.reduce((acc, x, l) => acc + x * invert(m)[l]![j]!, 0)));
  assert(prod.every((row, i) => row.every((x, j) => Math.abs(x - (i === j ? 1 : 0)) < 1e-12)), "invert: A x A^-1 = I");
  assert(auc([0.1, 0.4, 0.35, 0.8], [0, 0, 1, 1]) === 0.75 && auc([1, 1], [0, 1]) === 0.5, "AUC: vi du sach giao khoa 0,75; diem bang nhau = 0,5");

  // Logistic: tim lai he so da biet
  const xs = Array.from({ length: 3000 }, () => [normal(), normal()]);
  const ys = xs.map(([a, b]) => (rnd() < 1 / (1 + Math.exp(-(-0.5 + 1.2 * a! - 0.8 * b!))) ? 1 : 0));
  const lr = fitLogistic(xs, ys, 0.01).beta;
  assert(Math.abs(lr[0]! + 0.5) < 0.15 && Math.abs(lr[1]! - 1.2) < 0.15 && Math.abs(lr[2]! + 0.8) < 0.15, `logistic tim lai he so (-0,5; 1,2; -0,8): ${lr.map((x) => x.toFixed(2)).join("; ")}`);

  // Cox: nguy co theo tuan 5% x exp(0,7 x) - tim lai log HR ~ 0,7 (nguy co nho => logit ~ log HR)
  const coxRows: { cluster: string; time: number; x: number[]; event: 0 | 1 }[] = [];
  for (let i = 0; i < 800; i++) {
    const x = normal();
    for (let t = 0; t < 15; t++) {
      const event = rnd() < 0.05 * Math.exp(0.7 * x) ? 1 : 0;
      coxRows.push({ cluster: `s${i}`, time: t, x: [x], event });
      if (event) break;
    }
  }
  const cox = fitCox(coxRows);
  assert(Math.abs(cox.beta[0]! - 0.7) < 0.15 && cox.se[0]! > 0, `Cox (Efron) tim lai log HR 0,7: ${cox.beta[0]!.toFixed(2)} (SE robust ${cox.se[0]!.toFixed(3)})`);

  // IPS: chinh sach moi = chinh sach cu (q = p) => uoc luong = ty le that; candidatePools khop propensity da ghi
  const items = Array.from({ length: 500 }, (_, i) => ({ p: 0.25, q: 0.25, r: i % 3 === 0 ? 1 : 0 }));
  assert(Math.abs(ipsEstimate(items).snips - 167 / 500) < 1e-12 && Math.abs(ipsEstimate(items).ips - 167 / 500) < 1e-12, "IPS/SNIPS: chinh sach moi trung chinh sach cu => bang ty le quan sat");
  const pick = pickDailyActivity(ACTIVITIES, [], "hs-ips", "2026-10-18")!;
  const pools = candidatePools(ACTIVITIES, []);
  const pool = pools.find((p) => p.pool.some((a) => a.id === pick.activity.id))!;
  assert(Math.abs(1 / (pools.length * pool.pool.length) - pick.propensity) < 1e-12, "candidatePools dung lai dung propensity cua pickDailyActivity (dung cho IPS)");
  assert(highestRatedCandidate(["b", "a", "c"], new Map([["c", { n: 10, sum: 50 }], ["b", { n: 1, sum: 5 }]])) === "c", "chinh sach thay the: chon hoat dong co so sao (co ve 3) cao nhat");

  // Lua chon bat buoc: 2 nhom, moi cau 2 dap an cham 2 nhom khac nhau => diem chuan tuong quan voi so thich that
  const qs = Array.from({ length: 16 }, (_, i) => ({ id: `fq${i}`, options: [{ id: `fq${i}a`, weights: [1, 0] }, { id: `fq${i}b`, weights: [0, 1] }] }));
  const truthPref = Array.from({ length: 300 }, () => [normal(), normal()]);
  const people = truthPref.map((t) => ({ chosen: new Map(qs.map((q) => [q.id, rnd() < 1 / (1 + Math.exp(-(t[0]! - t[1]!))) ? q.options[0]!.id : q.options[1]!.id] as const)) }));
  const fc = fitForcedChoice(qs, people);
  const r = pearson(fc.eta.map((e) => e[0]! - e[1]!), truthPref.map((t) => t[0]! - t[1]!));
  assert(r > 0.8 && fc.reliability.every((x) => x > 0 && x < 1), `lua chon bat buoc: hieu diem chuan tuong quan voi hieu so thich that (r = ${r.toFixed(2)})`);
}

console.log("\n=== 11) Quiz on nhanh (A5 buoc 2) + doi chieu RIASEC (B1) ===");
{
  // Noi dung soan san: du 48 hoat dong, moi cau 3 dap an khac nhau, co giai thich, dap an dung hop le
  assert(ACTIVITIES.every((a) => a.quiz.length === 2), `moi hoat dong co 2 cau quiz soan san (${ACTIVITIES.filter((a) => a.quiz.length !== 2).map((a) => a.id).join(", ") || "ok"})`);
  const allQ = ACTIVITIES.flatMap((a) => a.quiz);
  assert(
    allQ.every((q) => q.options.length === 3 && new Set(q.options).size === 3 && q.correct === 0 && q.prompt && q.explanation && q.options.every(Boolean)),
    "moi cau quiz: 3 dap an khac nhau, khong trong, co giai thich"
  );
  assert(new Set(allQ.map((q) => q.id)).size === allQ.length, "id cau quiz khong trung");

  // Van ban giao vien <-> quiz: quay vong khong mat gi; loi dinh dang bao ro, khong luu nua voi
  const quiz = ACTIVITIES[0]!.quiz;
  const round = parseQuizText(ACTIVITIES[0]!.id, quizToText(quiz));
  assert(round.ok && JSON.stringify(round.quiz) === JSON.stringify(quiz), "quizToText -> parseQuizText giu nguyen quiz");
  const edited = parseQuizText("act_x", "Hỏi gì?\n- sai\n* đúng\n- sai 2\nGiải thích: vì vậy\n\n\nCâu 2?\n* a\n- b");
  assert(edited.ok && edited.quiz.length === 2 && edited.quiz[0]!.correct === 1 && edited.quiz[0]!.explanation === "vì vậy" && edited.quiz[1]!.id === "act_x_q2", "dap an dung o giua, giai thich, dong trong thua");
  const bad = ["Hỏi?\n- a\n- b", "Hỏi?\n* a\n* b", "Hỏi?\n* a", "Hỏi?\n* a\nlinh tinh", "* a\n- b", Array.from({ length: 6 }, (_, i) => `Q${i}?\n* a\n- b`).join("\n\n")];
  assert(bad.every((t) => !parseQuizText("x", t).ok), "thieu dap an dung / 2 dap an dung / 1 dap an / dong la / thieu cau hoi / qua 5 cau => bao loi");
  assert(parseQuizText("x", "  \n ").ok && (parseQuizText("x", "") as { quiz: unknown[] }).quiz.length === 0, "de trong = bo quiz");

  // Cham diem + xao dap an theo hoc sinh
  const full = new Map(quiz.map((q) => [q.id, q.correct] as const));
  const wrong = new Map(quiz.map((q) => [q.id, (q.correct + 1) % q.options.length] as const));
  assert(scoreQuiz(quiz, full)!.nCorrect === quiz.length && scoreQuiz(quiz, wrong)!.nCorrect === 0, "cham dung / sai");
  assert(scoreQuiz(quiz, new Map([[quiz[0]!.id, 0]])) === null && scoreQuiz(quiz, new Map(quiz.map((q) => [q.id, 9] as const))) === null, "thieu cau / chi so ngoai pham vi => tu choi");
  const firstPos = Array.from({ length: 3000 }, (_, i) => quizOptionOrder(allQ[0]!, `hs${i}`)[0]).filter((x) => x === allQ[0]!.correct).length / 3000;
  assert(firstPos > 0.29 && firstPos < 0.38, `dap an dung dung dau ~1/3 so hoc sinh (thuc te ${(firstPos * 100).toFixed(1)}%)`);
  assert(quizVersion(quiz) === quizVersion(quiz) && quizVersion(quiz) !== quizVersion(ACTIVITIES[1]!.quiz), "phien ban quiz doi khi noi dung doi");

  // RIASEC: cham diem, anh xa du 8 nhom, chua co ban dich => giao vien chua bat duoc
  const items = [...["R", "R", "I", "I"]].map((t, i) => ({ id: `t${i}`, type: t as "R" | "I", text: "x" }));
  const sc = riasecScores({ t0: 5, t1: 4, t2: 1, t3: 2 }, items);
  assert(sc.R === 9 && sc.I === 3 && sc.A === null, "RIASEC: tong diem tung loai; loai khong co cau => null");
  assert(riasecScores({ t0: 5, t1: 7, t2: 1, t3: 2 }, items).R === null, "RIASEC: gia tri ngoai 1-5 => loai do null");
  assert(DOMAINS.every((d) => RIASEC_TYPES.some((t) => t.code === DOMAIN_TO_RIASEC[d.code])), "bang anh xa phu du 8 nhom");
  assert(
    MAPPING_HASH === "bda22d54" && MAPPING_APPROVAL?.date === "2026-10-18",
    "bang anh xa = DUNG ban chuyen gia duyet 18/10/2026 (sua bang => phai duyet lai TRUOC khi xem du lieu, roi cap nhat hash o day + docs)"
  );
  assert(RIASEC_READY === RIASEC_ITEMS.every((i) => i.text.trim() !== ""), "RIASEC_READY chi khi du 30 cau co ban dich");
}

console.log("\n=== 12) Phan luong sau lop 9 & noi dung theo hoc ky (11/2026) ===");
{
  // --- Noi dung: khoa cung, nhanh nghe, trong so luong ---
  const locked = DOMAINS.filter((d) => d.academicOnly).map((d) => d.code).sort().join();
  assert(locked === "SUC_KHOE_CONG_DONG,XA_HOI_GIAO_DUC_NHAN_VAN", `khoa cung chi Y te + Su pham (thuc te: ${locked})`);
  assert(
    DOMAINS.every((d) => (d.vocationalBranch === null) === d.academicOnly && d.academicBranch.trim() !== ""),
    "nhom khoa cung KHONG co nhanh hoc nghe sau lop 9; nhom khac co du 2 nhanh"
  );
  assert(
    ALL_SURVEY_QUESTIONS.every((q) => q.options.every((o) => Object.keys(o.trackWeights).every((k) => k === "vocational" || k === "academic"))),
    "trackWeights chi gom vocational/academic"
  );
  for (const d of DOMAINS) {
    const opts = surveyQuestionsFor(ALL_SURVEY_QUESTIONS, TERM).flatMap((q) => q.options).filter((o) => o.domainWeights[d.code]);
    assert(
      opts.some((o) => o.trackWeights.vocational) && opts.some((o) => o.trackWeights.academic),
      `nhom ${d.name} co ca dap an thuc hanh lan hoc thuat (luong khong trung voi nhom)`
    );
  }

  // --- Bo cau / hoat dong theo hoc ky ---
  const nCore = ALL_SURVEY_QUESTIONS.filter((q) => q.active && q.curriculumTerm === "ALL").length;
  for (const t of CURRICULUM_TERMS) {
    const qs = surveyQuestionsFor(ALL_SURVEY_QUESTIONS, t);
    assert(qs.every((q) => q.active && (q.curriculumTerm === "ALL" || q.curriculumTerm === t)), `${t}: chi cau dang dung, cau neo + goi cua ky`);
    assert(qs.length > nCore, `${t}: co goi cau rieng (${qs.length - nCore} cau) ngoai ${nCore} cau neo`);
    const acts = forTerm(ACTIVITIES, t);
    assert(acts.every((a) => a.curriculumTerm === "ALL" || a.curriculumTerm === t), `${t}: khong lot hoat dong cua ky khac`);
    assert(ACTIVITIES.some((a) => a.active && a.curriculumTerm === t), `${t}: co hoat dong rieng bam bai tren lop`);
    assert(!!TERM_INFO[t].nextStep, `${t}: co buoc tiep theo cho nhan xet`);
  }
  const retired = ALL_SURVEY_QUESTIONS.filter((q) => !q.active);
  assert(retired.length > 0 && retired.every((q) => !SURVEY_QUESTIONS.includes(q)), "cau da thay (doi nghia) KHONG con trong bo cau cua em - van giu trong ngan hang");
  const answeredOld = ALL_SURVEY_QUESTIONS.filter((q) => q.active || q.id === retired[0]!.id).map((q) => ({ questionId: q.id }));
  assert(
    !isSurveyComplete(SURVEY_QUESTIONS, answeredOld.filter((r) => r.questionId !== SURVEY_QUESTIONS[0]!.id)),
    "tra loi cau da thay KHONG bu cho cau dang dung con thieu"
  );

  // --- Muc Elementary: hoat dong ngan, quiz nhan biet nghe ---
  const words = (x: string) => x.split(/\s+/).filter(Boolean).length;
  const live = ACTIVITIES.filter((a) => a.active);
  assert(live.every((a) => a.instructions.length >= 2 && a.instructions.length <= 6), "hoat dong dang dung: 2-6 buoc");
  const longStep = live.flatMap((a) => a.instructions.filter((x) => words(x) > 15).map(() => a.id));
  assert(longStep.length === 0, `moi buoc <= 15 tu (vuot: ${longStep.join(", ")})`);
  const badQuiz = live.filter((a) => a.quiz.length !== 2 || a.quiz.some((q) => words(q.prompt) > 25 || q.options.some((o) => words(o) > 12)));
  assert(badQuiz.length === 0, `moi hoat dong dang dung co 2 cau nhan biet nghe ngan gon (sai: ${badQuiz.map((a) => a.id).join(", ")})`);

  // --- Nhan luong ---
  const HK2 = surveyQuestionsFor(ALL_SURVEY_QUESTIONS, "G9_HK2");
  const content2 = { questions: HK2, activities: ACTIVITIES };
  const leanOf = (o: (typeof HK2)[number]["options"][number]) => (o.trackWeights.vocational ?? 0) - (o.trackWeights.academic ?? 0);
  const answering = (sign: 1 | -1) =>
    HK2.map((q) => ({ optionId: [...q.options].sort((a, b) => sign * (leanOf(b) - leanOf(a)))[0]!.id }));
  const handsOn = computePotentialProfile(content2, "hs-tay", answering(1), []);
  const bookish = computePotentialProfile(content2, "hs-sach", answering(-1), []);
  console.log(`   -> em luon chon thuc hanh: lean ${handsOn.trackAffinity.lean}; luon chon hoc thuat: lean ${bookish.trackAffinity.lean}`);
  const plainScores = handsOn.scores.map((x) => ({ ...x, notable: false }));
  assert(recommendTrack(plainScores, handsOn.trackAffinity, "G9_HK2").recommendedTrack === "VOCATIONAL_9PLUS", "G9_HK2: luon chon bat tay lam => nghieng hoc nghe");
  assert(
    recommendTrack(bookish.scores.map((x) => ({ ...x, notable: false })), bookish.trackAffinity, "G9_HK2").recommendedTrack === "ACADEMIC_HIGH_SCHOOL",
    "G9_HK2: luon chon tim hieu ly thuyet => nghieng THPT"
  );
  const early = recommendTrack(plainScores, handsOn.trackAffinity, "G9_HK1");
  assert(early.recommendedTrack === "DUAL_EXPLORATION" && early.reason === "chua_toi_hoc_ky_chot", "truoc G9_HK2: luon DUAL (13-14 tuoi chua chot luong)");
  const empty = computePotentialProfile(content2, "hs-0", [], []).trackAffinity;
  assert(empty.lean === 50 && empty.vocationalAffinity === 50, "chua tra loi => thien huong 50 (trung tinh)");
  assert(recommendTrack(plainScores, empty, "G9_HK2").recommendedTrack === "DUAL_EXPLORATION", "thien huong trung tinh => DUAL");

  // Khoa cung: nhom dung dau CO NHAN la Y te / Su pham => THPT du em nghieng thuc hanh, ke ca truoc G9_HK2.
  const healthTop = DOMAINS.map((d, i) => ({ domain: d.code, score: 50, rank: i + 2, notable: false }));
  const sk = healthTop.find((x) => x.domain === "SUC_KHOE_CONG_DONG")!;
  sk.rank = 1;
  sk.notable = true;
  const lockedTrack = recommendTrack(healthTop, handsOn.trackAffinity, "G8_HK1");
  assert(lockedTrack.recommendedTrack === "ACADEMIC_HIGH_SCHOOL" && lockedTrack.reason === "khoa_cung", "khoa cung: Y te noi bat => THPT, ke ca nghieng thuc hanh");
  sk.notable = false;
  assert(recommendTrack(healthTop, handsOn.trackAffinity, "G9_HK2").reason !== "khoa_cung", "Y te dung dau nhung CHUA noi bat => khong khoa cung");

  // Nguoi tra loi bua bi gan nhan luong ~ TRACK_ALPHA (nguong hieu chuan, giong nhan Noi bat).
  const rnd = seededRandom(20261104);
  const n = 3000;
  let labelled = 0;
  for (let i = 0; i < n; i++) {
    const rs = HK2.map((q) => ({ optionId: q.options[Math.floor(rnd() * q.options.length)]!.id }));
    const r = computePotentialProfile(content2, `bua${i}`, rs, []);
    const t = recommendTrack(r.scores.map((x) => ({ ...x, notable: false })), r.trackAffinity, "G9_HK2");
    if (t.recommendedTrack !== "DUAL_EXPLORATION") labelled++;
  }
  console.log(`   -> nguoi tra loi bua bi gan nhan luong: ${((labelled / n) * 100).toFixed(1)}% (muc tieu ~${TRACK_ALPHA * 100}%, nguong ${TRACK_CUTOFF}/${100 - TRACK_CUTOFF})`);
  assert(labelled / n <= TRACK_ALPHA + 0.04, "nguoi tra loi bua hiem khi bi gan nhan luong");

  // Doi hoc ky cua 1 cau => dau van tay noi dung doi (ho so biet duoc tinh tren bo cau nao).
  const moved = ALL_SURVEY_QUESTIONS.map((q, i) => (i === 0 ? { ...q, curriculumTerm: "G8_HK1" as const } : q));
  assert(
    computeContentHash({ questions: moved, activities: ACTIVITIES }) !== computeContentHash({ questions: ALL_SURVEY_QUESTIONS, activities: ACTIVITIES }),
    "doi hoc ky cua cau hoi => contentHash doi"
  );
  const tpl = buildTemplateInsight({ studentId: "hs-tpl", term: "G9_HK2", ...handsOn });
  assert(checkInsightText(tpl) === null, `nhan xet template (co nhanh nghe + buoc theo hoc ky) qua kiem duyet: ${checkInsightText(tpl)}`);
}

console.log("\n=== 13) Hanh trinh kham pha (Deep-Path toi gian theo hoc ky & 8 nhom) ===");
{
  const today = "2026-12-29";
  const emptyPath = buildExplorationPath({
    allActivities: ACTIVITIES,
    logs: [],
    term: TERM,
    studentId: "hs-path",
    todayISO: today,
  });
  assert(
    emptyPath.exploredDomainsCount === 0 &&
      emptyPath.totalDomains === 8 &&
      emptyPath.termLabel === TERM_INFO[TERM].label &&
      emptyPath.termStepIndex === CURRICULUM_TERMS.indexOf(TERM) + 1 &&
      emptyPath.totalTerms === CURRICULUM_TERMS.length,
    "chua lam bai nao: 0/8 nhom da thu, dung nhan hoc ky va so chang"
  );
  assert(
    emptyPath.steps.every((s) => s.suggestedActivityId === null),
    "allowDomainJump mac dinh false: khong gan link nhay nhanh"
  );

  // Chon 3 hoat dong thuoc 3 nhom khac nhau (uu tien gom 1 bai ngung mo hoac ky khac neu co).
  const activeTermActs = forTerm(ACTIVITIES, TERM).filter((a) => a.active);
  const firstActive = activeTermActs[0]!;
  const secondActive = activeTermActs.find((a) => a.domain !== firstActive.domain)!;
  const thirdOther =
    ACTIVITIES.find(
      (a) =>
        (!a.active || (a.curriculumTerm !== "ALL" && a.curriculumTerm !== TERM)) &&
        a.domain !== firstActive.domain &&
        a.domain !== secondActive.domain
    ) ?? activeTermActs.find((a) => a.domain !== firstActive.domain && a.domain !== secondActive.domain)!;

  const mkLog = (id: string, activityId: string, date: string): ActivityLog => ({
    id,
    studentId: "hs-path",
    activityId,
    date,
    interestRating: 4,
    reflectionText: "",
    confidence: 2,
    difficulty: 2,
    note: "",
    isExtra: false,
    source: "online",
    startedAt: null,
    finishedAt: null,
    createdAt: `${date}T08:00:00Z`,
    syncedAt: null,
  });

  const sampleLogs = [
    mkLog("l1", firstActive.id, today),
    mkLog("l2", secondActive.id, "2026-12-27"),
    mkLog("l3", thirdOther.id, "2026-12-20"),
  ];
  const filledPath = buildExplorationPath({
    allActivities: ACTIVITIES,
    logs: sampleLogs,
    term: TERM,
    studentId: "hs-path",
    todayISO: today,
    currentDomain: secondActive.domain,
    allowDomainJump: true,
  });
  const filledPathAgain = buildExplorationPath({
    allActivities: ACTIVITIES,
    logs: sampleLogs,
    term: TERM,
    studentId: "hs-path",
    todayISO: today,
    currentDomain: secondActive.domain,
    allowDomainJump: true,
  });
  assert(
    filledPath.exploredDomainsCount === 3,
    `da lam 3 nhom (ke ca bai ky khac/ngung mo) => exploredDomainsCount = 3 (thuc te: ${filledPath.exploredDomainsCount})`
  );
  assert(
    filledPath.steps.filter((s) => s.isCurrent).length === 1 &&
      filledPath.steps.find((s) => s.isCurrent)?.code === secondActive.domain,
    "isCurrent danh dau dung nhom dang xem"
  );
  assert(
    filledPath.steps.every((s) => s.suggestedActivityId !== firstActive.id),
    "bai da lam hom nay KHONG duoc de xuat lai trong goi y nhay nhanh"
  );
  assert(
    filledPath.steps.every((s, i) => s.suggestedActivityId === filledPathAgain.steps[i]!.suggestedActivityId),
    "goi y nhay nhanh theo nhom la tat dinh theo (studentId, ngay)"
  );
}

console.log("\n=== 7) Dang nhap giao vien bang tai khoan rieng ===");
async function authChecks() {
  const h = await hashPassword("matkhau-rieng-123");
  assert(h.startsWith("scrypt$") && !h.includes("matkhau"), "mat khau duoc bam scrypt, khong luu dang ro");
  assert(await verifyPassword("matkhau-rieng-123", h), "dung mat khau => dang nhap duoc");
  assert(!(await verifyPassword("matkhau-rieng-124", h)), "sai 1 ky tu => tu choi");
  assert(!(await verifyPassword("bat-ky", null)) && !(await verifyPassword("x", "rac$rac")), "chua co mat khau / chuoi hong => tu choi, khong crash");
  assert((await hashPassword("a1b2c3d4e5f6")) !== (await hashPassword("a1b2c3d4e5f6")), "moi lan bam co salt rieng");
  const temp = generateTempPassword();
  assert(temp.length === 12 && !/[0O1lI]/.test(temp), "mat khau tam 12 ky tu, khong co ky tu de nham");
  assert(validateNewPassword("ngan", "co.an@truong.edu.vn") !== null, "mat khau qua ngan bi tu choi");
  assert(validateNewPassword("co.an-2026-xyz", "co.an@truong.edu.vn") !== null, "mat khau chua ten email bi tu choi");
  assert(validateNewPassword("Hoa-ban-trang-2026", "co.an@truong.edu.vn") === null, "mat khau hop le duoc chap nhan");
  let st = { failedLoginCount: 0, lockedUntil: null as string | null };
  const now = new Date("2026-10-06T10:00:00Z");
  for (let i = 0; i < MAX_FAILED_LOGINS - 1; i++) st = nextLoginState(st, false, now);
  assert(!isLocked(st, now) && st.failedLoginCount === MAX_FAILED_LOGINS - 1, `sai ${MAX_FAILED_LOGINS - 1} lan => chua khoa`);
  st = nextLoginState(st, false, now);
  assert(isLocked(st, now), `sai ${MAX_FAILED_LOGINS} lan => khoa tam`);
  assert(!isLocked(st, new Date(now.getTime() + 16 * 60_000)), "sau 15 phut => het khoa");
  assert(nextLoginState({ failedLoginCount: 3, lockedUntil: null }, true, now).failedLoginCount === 0, "dang nhap dung => xoa dem sai");
}

console.log("\n=== 8) High-Friction Work Samples (Spec v2.0) ===");
async function workSampleChecks() {
  // 8a) Kiem tra toan bo 50 nhiem vu active (34 deep gom tron 25 ca v3.2 + 8 dilemma + 8 spot_flaw)
  assert(
    EXPLORATION_TASKS.length === 50 && EXPLORATION_TASKS[0]?.id === "task_khoa_hoc_rain_log",
    `EXPLORATION_TASKS gom 50 bai active: 34 deep (9 goc + 25 ca v3.2) + 8 dilemma + 8 spot_flaw (thuc te: ${EXPLORATION_TASKS.length})`
  );
  assert(
    EXPLORATION_TASKS.filter((t) => t.format === "deep").length === 34 &&
      EXPLORATION_TASKS.filter((t) => t.id.startsWith("task_v32_")).length === 25 &&
      EXPLORATION_TASKS.filter((t) => t.format === "dilemma").length === 8 &&
      EXPLORATION_TASKS.filter((t) => t.format === "spot_flaw").length === 8,
    "Du dung 34 deep (trong do co 25 ca v3.2 moi) + 8 dilemma + 8 spot_flaw"
  );
  assert(PILOT_RAIN_LOG_TASK.version === 2 && PILOT_RAIN_LOG_TASK.active, "pilot task la version 2 va active=true");
  for (const t of EXPLORATION_TASKS) {
    const errs = validateExplorationTask(t);
    assert(errs.length === 0, `validateExplorationTask pass cho ${t.id} (${errs.join("; ")})`);
    if (t.domainCode === "SUC_KHOE_CONG_DONG" || t.domainCode === "XA_HOI_GIAO_DUC_NHAN_VAN") {
      assert(
        t.track === "academic_only" && t.postTaskLoop.pathwayBridge.vocationalPath === null,
        `${t.id}: khoa cung academic_only va vocationalPath=null`
      );
    }
    const pub = toPublicExplorationTask(t, buildWidgetsForTask(t));
    const json = JSON.stringify(pub);
    assert(
      !json.includes("modelAnswer") &&
        !json.includes("exactValue") &&
        !json.includes("expertReasoning") &&
        !json.includes("commonMistake") &&
        !json.includes("rubricChecks") &&
        !json.includes("optionSignal") &&
        !json.includes("tradeoff_map") &&
        !json.includes("isAnswer") &&
        !json.includes("isFaulty"),
      `${t.id}: PublicExplorationTask & widget khong lo dap an hay optionSignal`
    );
    assert(json.length <= 10240, `${t.id}: JSON cong khai gui client <= 10KB (thuc te: ${json.length} bytes)`);
    const card = buildDeliverableCard(t, { stepResponses: {}, totalActiveSec: 600 }, "HS9A01");
    assert(card.fields.length === t.steps.length && card.title.length > 0, `${t.id}: tao dung deliverable card HTML`);
  }
  const widgetTypesUsed = new Set(
    EXPLORATION_TASKS.flatMap((t) =>
      Object.values(buildWidgetsForTask(t)).map((w) => w.widgetType)
    )
  );
  assert(
    widgetTypesUsed.has("anomaly_bar_table") &&
      widgetTypesUsed.has("diagnostic_checklist") &&
      widgetTypesUsed.has("data_table_svg_bar") &&
      widgetTypesUsed.has("budget_allocator") &&
      widgetTypesUsed.has("doc_rule_compare") &&
      widgetTypesUsed.has("svg_grid_toggle"),
    "7 bai active su dung du ca 6 widget dung chung (gom svg_grid_toggle)"
  );

  // 8a-v2) Kiem tra rieng 3 co che moi tren Bai #4 task_nong_lam_o_nhiem_kenh
  const v2Task = EXPLORATION_TASKS.find((t) => t.id === "task_nong_lam_o_nhiem_kenh");
  assert(v2Task !== undefined && v2Task.schemaVersion === 2, "co bai mau v2 task_nong_lam_o_nhiem_kenh");
  if (v2Task) {
    const probeStep = v2Task.steps[0]!;
    const tradeoffStep = v2Task.steps[2]!;
    assert(!checkAntiSpamGuard(probeStep, { selectedOptionIds: ["pt_1"], unlockedBlockIds: ["sample_m1"] }).ok, "info_probe thieu minProbes bi chan");
    assert(checkAntiSpamGuard(probeStep, { selectedOptionIds: ["pt_2", "pt_3"], unlockedBlockIds: ["sample_m2", "sample_m3"] }).ok, "info_probe du 2/2 hop le");
    assert(!checkAntiSpamGuard(probeStep, { selectedOptionIds: ["pt_1", "pt_2", "pt_3"], unlockedBlockIds: [] }).ok, "info_probe vuot maxProbes bi chan");
    assert(evaluateStructuredStep(probeStep, { selectedOptionIds: ["pt_2", "pt_3"], unlockedBlockIds: [] }) === null, "info_probe effort_only khong cham dung/sai");
    assert(evaluateStructuredStep(tradeoffStep, "opt_strict") === null, "buoc tradeoff khong cham dung/sai");

    const v2AttemptCheck = taskAttemptSchema.safeParse({
      attemptId: "55555555-5555-4555-8555-555555555555",
      userId: "student-v2",
      taskId: v2Task.id,
      taskVersion: v2Task.version,
      status: "completed",
      abandonedAtStepId: null,
      abandonReason: null,
      stepResponses: {
        s1_probe_points: { selectedOptionIds: ["pt_2", "pt_3"], unlockedBlockIds: ["sample_m2", "sample_m3"] },
        s2_source_conclusion: "opt_farm",
        s3_solution_tradeoff: "opt_phased",
        s4_field_note: "Mau M3 sau cong trai co DO 2.1, do duc 86 NTU, de nghi kiem tra ho bioga.",
        s_grid_place_demo: [{ itemId: "desk_a", x: 1, y: 0 }],
      },
      usedHintStepIds: [],
      timeSpentPerStepSec: { s1_probe_points: 40, s2_source_conclusion: 25, s3_solution_tradeoff: 30, s4_field_note: 50 },
      totalActiveSec: 145,
      rubricCheckResults: {},
      calibrationResults: { s2_source_conclusion: "matched" },
      reflection: {
        frictionTolerance: 5,
        perceivedDifficulty: 3,
        wouldTryAgain: true,
        fitOptionId: "energized",
        fitWeight: 2,
      },
      selectedMicroNextStep: true,
      syncedAt: null,
    });
    assert(v2AttemptCheck.success, "taskAttemptSchema (Zod) chap nhan info_probe, place_items va frictionConfig v2");

    const v2Signals = evaluateScoringSignals(v2Task, v2AttemptCheck.data as TaskAttempt);
    assert(v2Signals.calibrationSummary.total === 3, "scoringSignals loai buoc tradeoff khoi mau so total (3/4 buoc)");
  }

  // 8a-v3.1) Kiem tra Workstation v3.1 phu kin ca 8 nhom linh vuc (9 bai deep) & 4 nhip dieu nghe
  const deepTasks = EXPLORATION_TASKS.filter((t) => t.format === "deep" && t.active);
  const allWorkstations = listAllWorkstationSpecs();
  const wsDomains = new Set(allWorkstations.map((w) => w.domainCode));
  const wsRhythms = new Set(allWorkstations.map((w) => w.rhythm));
  assert(
    deepTasks.every((t) => getWorkstationSpec(t.id) !== null),
    `tat ca ${deepTasks.length} bai deep deu co Workstation v3.1 spec`
  );
  assert(wsDomains.size === 8, `Workstation v3.1 phu du 8/8 nhom linh vuc (thuc te: ${wsDomains.size})`);
  assert(
    wsRhythms.has("systems_spatial") &&
      wsRhythms.has("forensics_routine") &&
      wsRhythms.has("human_dialogue") &&
      wsRhythms.has("cycle_studio"),
    "Workstation v3.1 can bang du ca 4 nhip dieu nghe (khong chi optimization puzzle)"
  );
  for (const ws of allWorkstations) {
    assert(
      ws.facets.length === 4 && ws.facets.every((f) => f.adjacentCareers.length >= 2),
      `${ws.taskId}: co du 4 khau granularAffect + ban do re nhanh nghe lan can`
    );
    assert(
      ws.inboxMessages.some((m) => m.urgent && m.unlockAtStepIndex >= 1),
      `${ws.taskId}: co tin nhan bien co giua ca (mid-shift twist)`
    );
    assert(
      ws.voluntaryPullCards.length === 3 &&
        ws.realityCheck.offScreenReality.length >= 2 &&
        ws.realityCheck.starterIncomeRange.length > 5,
      `${ws.taskId}: co du 3 the voluntaryPull + man hinh Giai ma thuc te`
    );
    const serializedWs = JSON.stringify(ws);
    assert(
      !serializedWs.includes("modelAnswer") && !serializedWs.includes("exactValue"),
      `${ws.taskId}: Workstation spec sach dap an (zero answer leak)`
    );
  }
  const v3PayloadCheck = workSampleAttemptPayloadSchema.safeParse({
    attemptId: "66666666-6666-4666-8666-666666666666",
    studentCode: "HS9A01",
    taskId: "task_the_chat_khung_kho_mai_ton",
    taskVersion: 1,
    status: "completed",
    abandonedAtStepId: null,
    abandonReason: null,
    stepResponses: { step_1: "ok" },
    usedHintStepIds: [],
    timeSpentPerStepSec: { step_1: 45 },
    totalActiveSec: 320,
    reflection: {
      frictionTolerance: 4,
      perceivedDifficulty: 3,
      wouldTryAgain: true,
      mostEnergizingFacet: "spatial_cut",
      mostDrainingFacet: "material_calc",
      workstationMetrics: {
        simulationRuns: 3,
        stressTestPassed: true,
        inboxTwistViewed: true,
        interactionsCompleted: 5,
      },
    },
    selectedMicroNextStep: true,
    interactionEvents: [
      {
        eventId: "77777777-7777-4777-8777-777777777777",
        attemptId: "66666666-6666-4666-8666-666666666666",
        taskId: "task_the_chat_khung_kho_mai_ton",
        taskVersion: 1,
        eventType: "workbench_simulated",
        stepId: "step_1",
        durationMs: null,
        meta: { passed: true },
        occurredAt: "2027-01-02T06:00:00.000Z",
      },
      {
        eventId: "88888888-8888-4888-8888-888888888888",
        attemptId: "66666666-6666-4666-8666-666666666666",
        taskId: "task_the_chat_khung_kho_mai_ton",
        taskVersion: 1,
        eventType: "voluntary_pull_opened",
        stepId: null,
        durationMs: null,
        meta: { cardId: "day_in_life" },
        occurredAt: "2027-01-02T06:05:00.000Z",
      },
    ],
  });
  assert(
    v3PayloadCheck.success,
    "workSampleAttemptPayloadSchema chap nhan granularAffect, workstationMetrics va v3.1 events"
  );

  const healthWithoutDisclaimer: ExplorationTask = {
    ...PILOT_RAIN_LOG_TASK,
    id: "task_test_health",
    domainCode: "SUC_KHOE_CONG_DONG",
    track: "academic_only",
    safetyDisclaimer: null,
  };
  assert(
    validateExplorationTask(healthWithoutDisclaimer).some((e) => e.includes("safetyDisclaimer")),
    "nhom Y te thieu safetyDisclaimer bi validateExplorationTask tu choi"
  );

  // 8b) Anti-spam guards & structured auto-check
  const [step1, step2, step3, step4] = PILOT_RAIN_LOG_TASK.steps;
  assert(step1 !== undefined && step2 !== undefined && step3 !== undefined && step4 !== undefined, "pilot task co du 4 buoc");

  assert(
    meaningfulCharCount("   Mua     to     qua   ") === "Mua to qua".length,
    "meaningfulCharCount bo khoang trang lap"
  );
  assert(
    !checkAntiSpamGuard(step4!, "a                                           b").ok,
    "short_text don dau cach bi anti-spam chan"
  );
  const validAlertMsg =
    "Tổng mưa Ngày 5-7 đạt 200 mm, vết nứt mở rộng 4 cm, chạm Cảnh báo Đỏ. Đề nghị kiểm tra di dời các hộ dưới chân dốc.";
  assert(checkAntiSpamGuard(step4!, validAlertMsg).ok, "short_text du 40 ky tu co nghia qua anti-spam");

  const paperStep: TaskStep = {
    id: "step_paper_demo",
    order: 4,
    title: "Phac thao giay",
    prompt: "Ve ra giay",
    inputType: "offline_paper_confirm",
    modelAnswer: {
      summary: "Ban ve mau",
      expertReasoning: "Giai thich",
      commonMistake: "Loi hay gap",
      rubricChecks: [{ id: "r1", label: "Co kich thuoc?" }],
    },
  };
  assert(!checkAntiSpamGuard(paperStep, true, 19).ok, "offline_paper_confirm < 20s bi chan");
  assert(checkAntiSpamGuard(paperStep, true, 20).ok, "offline_paper_confirm >= 20s duoc mo khoa");

  assert(evaluateStructuredStep(step1!, "d4") === "matched", "step 1 chon d4 => matched");
  assert(evaluateStructuredStep(step1!, "d7") === "missed", "step 1 chon d7 => missed");
  assert(evaluateStructuredStep(step2!, 200) === "matched", "step 2 nhap 200 => matched");
  assert(evaluateStructuredStep(step2!, "200") === "matched", "step 2 nhap chuoi '200' => matched");
  assert(evaluateStructuredStep(step2!, 199) === "missed", "step 2 nhap 199 (tolerance=0) => missed");
  assert(evaluateStructuredStep(step3!, "opt_evidence") === "matched", "step 3 SJT => matched");
  assert(evaluateStructuredStep(step4!, validAlertMsg) === null, "buoc mo short_text tra null (bat buoc qua rubric)");

  const multiStep: TaskStep = {
    id: "step_multi",
    order: 1,
    title: "Multi",
    prompt: "Chon 2",
    inputType: "multi_select",
    options: [
      { id: "a", label: "A" },
      { id: "b", label: "B" },
      { id: "c", label: "C" },
    ],
    modelAnswer: { summary: "", exactValue: ["a", "b"], expertReasoning: "", commonMistake: "" },
  };
  assert(evaluateStructuredStep(multiStep, ["b", "a"]) === "matched", "multi_select dung du tap => matched");
  assert(evaluateStructuredStep(multiStep, ["a", "c"]) === "partial", "multi_select dung 1 phan => partial");
  assert(evaluateStructuredStep(multiStep, ["c"]) === "missed", "multi_select sai het => missed");

  const orderStep: TaskStep = {
    id: "step_order",
    order: 1,
    title: "Order",
    prompt: "Sap xep",
    inputType: "ordered_list",
    options: [
      { id: "s1", label: "1" },
      { id: "s2", label: "2" },
      { id: "s3", label: "3" },
    ],
    modelAnswer: { summary: "", exactValue: ["s1", "s2", "s3"], expertReasoning: "", commonMistake: "" },
  };
  assert(evaluateStructuredStep(orderStep, ["s1", "s2", "s3"]) === "matched", "ordered_list dung thu tu => matched");
  assert(evaluateStructuredStep(orderStep, ["s1", "s3", "s2"]) === "partial", "ordered_list dung 1 vi tri => partial");
  assert(evaluateStructuredStep(orderStep, ["s2", "s3", "s1"]) === "missed", "ordered_list sai moi vi tri => missed");

  // 8c) Rubric calibration suggestion
  const rubrics = step4!.modelAnswer.rubricChecks!;
  assert(
    !suggestCalibrationFromRubric(rubrics, { rc_numbers: true }).complete,
    "rubricChecks chua tick du => complete=false, chua chot calibration"
  );
  assert(
    suggestCalibrationFromRubric(rubrics, { rc_numbers: true, rc_alert_level: true, rc_no_guess: true }).suggested ===
      "matched",
    "rubricChecks dat 3/3 => goi y matched"
  );
  assert(
    suggestCalibrationFromRubric(rubrics, { rc_numbers: true, rc_alert_level: false, rc_no_guess: false }).suggested ===
      "partial",
    "rubricChecks dat 1/3 => goi y partial"
  );
  assert(
    suggestCalibrationFromRubric(rubrics, { rc_numbers: false, rc_alert_level: false, rc_no_guess: false }).suggested ===
      "missed",
    "rubricChecks dat 0/3 => goi y missed"
  );

  // 8d) scoringSignals: speed-click filter, hint separation, abandonment weighting
  const baseCompletedAttempt: TaskAttempt = {
    attemptId: "11111111-1111-4111-8111-111111111111",
    userId: "student-1",
    taskId: PILOT_RAIN_LOG_TASK.id,
    taskVersion: PILOT_RAIN_LOG_TASK.version,
    status: "completed",
    abandonedAtStepId: null,
    abandonReason: null,
    stepResponses: {
      step_1_faulty_day: "d4",
      step_2_cumulative_threshold: 200,
      step_3_tradeoff_sjt: "opt_evidence",
      step_4_alert_msg: validAlertMsg,
    },
    usedHintStepIds: [],
    timeSpentPerStepSec: {
      step_1_faulty_day: 45,
      step_2_cumulative_threshold: 60,
      step_3_tradeoff_sjt: 50,
      step_4_alert_msg: 90,
    },
    totalActiveSec: 245,
    rubricCheckResults: {
      step_4_alert_msg: { rc_numbers: true, rc_alert_level: true, rc_no_guess: true },
    },
    calibrationResults: {
      step_1_faulty_day: "matched",
      step_2_cumulative_threshold: "matched",
      step_3_tradeoff_sjt: "matched",
      step_4_alert_msg: "matched",
    },
    reflection: {
      frictionTolerance: 4,
      perceivedDifficulty: 3,
      wouldTryAgain: true,
    },
    selectedMicroNextStep: true,
    syncedAt: null,
  };

  assert(taskAttemptSchema.safeParse(baseCompletedAttempt).success, "taskAttemptSchema (Zod) chap nhan attempt hop le");

  const normalSignals = evaluateScoringSignals(PILOT_RAIN_LOG_TASK, baseCompletedAttempt);
  assert(
    normalSignals.confidence === "normal" &&
      normalSignals.hintSignal === "none" &&
      normalSignals.abandonmentSignal === "none",
    "luot lam chuan => normal confidence, khong co co bat thuong"
  );

  // Speed-click: totalActiveSec < 60
  const fastTotalSignals = evaluateScoringSignals(PILOT_RAIN_LOG_TASK, {
    ...baseCompletedAttempt,
    totalActiveSec: 55,
  });
  assert(fastTotalSignals.confidence === "low_confidence", "speed-click: totalActiveSec < 60s => low_confidence");

  // Speed-click: > 50% so buoc < 10s (3/4 buoc)
  const fastStepsSignals = evaluateScoringSignals(PILOT_RAIN_LOG_TASK, {
    ...baseCompletedAttempt,
    totalActiveSec: 120,
    timeSpentPerStepSec: {
      step_1_faulty_day: 5,
      step_2_cumulative_threshold: 6,
      step_3_tradeoff_sjt: 8,
      step_4_alert_msg: 101,
    },
  });
  assert(fastStepsSignals.confidence === "low_confidence", "speed-click: 3/4 buoc (>50%) < 10s => low_confidence");

  // Boundary: dung 50% (2/4 buoc) < 10s va total >= 60s => van la normal
  const halfFastStepsSignals = evaluateScoringSignals(PILOT_RAIN_LOG_TASK, {
    ...baseCompletedAttempt,
    totalActiveSec: 120,
    timeSpentPerStepSec: {
      step_1_faulty_day: 8,
      step_2_cumulative_threshold: 9,
      step_3_tradeoff_sjt: 40,
      step_4_alert_msg: 63,
    },
  });
  assert(halfFastStepsSignals.confidence === "normal", "speed-click boundary: dung 50% buoc < 10s => normal");

  // Hint separation
  const hintPotentialSignals = evaluateScoringSignals(PILOT_RAIN_LOG_TASK, {
    ...baseCompletedAttempt,
    usedHintStepIds: ["step_2_cumulative_threshold"],
    reflection: { frictionTolerance: 4, perceivedDifficulty: 4, wouldTryAgain: true },
  });
  assert(
    hintPotentialSignals.hintSignal === "potential_needs_foundation" &&
      hintPotentialSignals.hintSignalLabel === HINT_POTENTIAL_LABEL,
    "hint separation: dung hint + hoan thanh tot + frictionTolerance >= 4 => gan nhan to chat"
  );

  const hintLowFrictionSignals = evaluateScoringSignals(PILOT_RAIN_LOG_TASK, {
    ...baseCompletedAttempt,
    usedHintStepIds: ["step_2_cumulative_threshold"],
    reflection: { frictionTolerance: 3, perceivedDifficulty: 4, wouldTryAgain: false },
  });
  assert(hintLowFrictionSignals.hintSignal === "none", "hint separation: frictionTolerance < 4 => khong gan nhan");

  // Abandonment weighting
  const abandonedStep1 = evaluateScoringSignals(PILOT_RAIN_LOG_TASK, {
    ...baseCompletedAttempt,
    status: "abandoned",
    abandonedAtStepId: "step_1_faulty_day",
    abandonReason: "lost_interest_or_too_hard",
  });
  assert(abandonedStep1.abandonmentSignal === "neutral", "abandonment: bo o Step 1 => neutral");

  const abandonedNetwork = evaluateScoringSignals(PILOT_RAIN_LOG_TASK, {
    ...baseCompletedAttempt,
    status: "abandoned",
    abandonedAtStepId: "step_3_tradeoff_sjt",
    abandonReason: "technical_or_network_issue",
  });
  assert(abandonedNetwork.abandonmentSignal === "neutral", "abandonment: mat mang o Step 3 => neutral");

  const abandonedInterrupted = evaluateScoringSignals(PILOT_RAIN_LOG_TASK, {
    ...baseCompletedAttempt,
    status: "abandoned",
    abandonedAtStepId: "step_2_cumulative_threshold",
    abandonReason: "interrupted_or_no_time",
  });
  assert(abandonedInterrupted.abandonmentSignal === "neutral", "abandonment: bi gian doan o Step 2 => neutral");

  const abandonedHardStep2 = evaluateScoringSignals(PILOT_RAIN_LOG_TASK, {
    ...baseCompletedAttempt,
    status: "abandoned",
    abandonedAtStepId: "step_2_cumulative_threshold",
    abandonReason: "lost_interest_or_too_hard",
  });
  assert(
    abandonedHardStep2.abandonmentSignal === "soft_disconfirmation",
    "abandonment: bo o Step 2-4 vi lost_interest_or_too_hard => soft_disconfirmation"
  );

  // 8e) Contrasting domain recommendation
  const contrastingMockTasks: ExplorationTask[] = [
    PILOT_RAIN_LOG_TASK,
    { ...PILOT_RAIN_LOG_TASK, id: "task_kd", domainCode: "KINH_DOANH_DICH_VU" },
    { ...PILOT_RAIN_LOG_TASK, id: "task_nt", domainCode: "NGHE_THUAT_SANG_TAO" },
    { ...PILOT_RAIN_LOG_TASK, id: "task_kt", domainCode: "KY_THUAT_CONG_NGHE" },
  ];
  const recommended = recommendContrastingTasks("KHOA_HOC_KHAM_PHA", contrastingMockTasks);
  assert(
    recommended.length === 2 &&
      recommended[0]?.domainCode === "KINH_DOANH_DICH_VU" &&
      recommended[1]?.domainCode === "NGHE_THUAT_SANG_TAO",
    "recommendContrastingTasks uu tien dung cap domain doi lap cua KHOA_HOC_KHAM_PHA"
  );

  // 8f) Offline localStorage draft & online sync queue
  const mem = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    },
    removeItem: (k) => {
      mem.delete(k);
    },
  };

  const draftA = createInitialAttemptDraft({
    attemptId: "22222222-2222-4222-8222-222222222222",
    userId: "student-a",
    taskId: PILOT_RAIN_LOG_TASK.id,
    taskVersion: PILOT_RAIN_LOG_TASK.version,
  });
  draftA.stepResponses = { step_1_faulty_day: "d4" };
  assert(saveAttemptDraft(draftA, "HS9A01", mockStorage), "luu nhap TaskAttempt theo studentCode thanh cong");
  assert(
    loadAttemptDraft("hs9a01", PILOT_RAIN_LOG_TASK.id, PILOT_RAIN_LOG_TASK.version, mockStorage)?.stepResponses
      .step_1_faulty_day === "d4",
    "doc lai dung nhap cua hs9a01 (khong phan biet hoa/thuong)"
  );
  assert(
    loadAttemptDraft("HS9A02", PILOT_RAIN_LOG_TASK.id, PILOT_RAIN_LOG_TASK.version, mockStorage) === null,
    "nhap localStorage tach biet theo studentCode (HS9A02 khong thay bai cua HS9A01)"
  );

  // Legacy v2 untagged queue bi cach ly, khong tu dong day cho hoc sinh moi
  mockStorage.setItem("pc_ws_pending_v2:student-a", JSON.stringify([{ attemptId: "old" }]));
  assert(countLegacyUntaggedForUser("student-a", mockStorage) === 1, "phat hien ban ghi legacy chua gan studentCode");
  assert(listPendingTaskAttempts("HS9A01", mockStorage).length === 0, "ban ghi legacy khong bi tron vao hang doi v3 cua HS9A01");

  const completedOfflineA: TaskAttempt = { ...baseCompletedAttempt, attemptId: draftA.attemptId, userId: "student-a" };
  const secondOfflineA: TaskAttempt = {
    ...baseCompletedAttempt,
    attemptId: "33333333-3333-4333-8333-333333333333",
    userId: "student-a",
  };
  const rejectedOfflineA: TaskAttempt = {
    ...baseCompletedAttempt,
    attemptId: "44444444-4444-4444-8444-444444444444",
    userId: "student-a",
  };
  enqueuePendingTaskAttempt(completedOfflineA, "HS9A01", mockStorage);
  enqueuePendingTaskAttempt(secondOfflineA, "HS9A01", mockStorage);
  enqueuePendingTaskAttempt(rejectedOfflineA, "HS9A01", mockStorage);
  assert(
    loadAttemptDraft("HS9A01", PILOT_RAIN_LOG_TASK.id, PILOT_RAIN_LOG_TASK.version, mockStorage) === null,
    "sau khi nop vao hang doi offline thi xoa nhap dang do"
  );
  assert(listPendingTaskAttempts("HS9A01", mockStorage).length === 3, "hang doi offline co 3 attempt cho dong bo");
  assert(listPendingTaskAttempts("HS9A02", mockStorage).length === 0, "HS9A02 khong thay hang doi cua HS9A01");

  const flushRes = await flushPendingTaskAttempts(
    "HS9A01",
    async (item) => {
      if (item.attempt.attemptId === draftA.attemptId) {
        return { ok: true, syncedAt: "2026-12-29T09:00:00Z" };
      }
      if (item.attempt.attemptId === rejectedOfflineA.attemptId) {
        return { ok: false, retryable: false, error: "student_code_mismatch" };
      }
      return { ok: false, retryable: true };
    },
    mockStorage
  );
  assert(
    flushRes.synced.length === 1 &&
      flushRes.synced[0]?.syncedAt === "2026-12-29T09:00:00Z" &&
      flushRes.failed.length === 1 &&
      flushRes.rejected.length === 1 &&
      listPendingTaskAttempts("HS9A01", mockStorage).length === 1,
    "flushPendingTaskAttempts tach rieng synced, failed (giu lai) va rejected (khong gia bao thanh cong)"
  );

  // Debrief cache co lap nghiem ngat theo studentCode
  const sampleDebrief = {
    schemaVersion: 1 as const,
    taskId: PILOT_RAIN_LOG_TASK.id,
    taskVersion: PILOT_RAIN_LOG_TASK.version,
    attemptId: draftA.attemptId,
    studentCode: "HS9A01",
    gateStatus: "unlocked" as const,
    unlockedAt: "2026-12-29T10:00:00Z",
    fetchedAt: "2026-12-29T10:01:00Z",
    steps: [],
    calibrationSummary: { matched: 3, partial: 0, missed: 0, pendingOpenReview: 1, total: 4 },
    hintSignalLabel: null,
    postTaskSummary: {
      disconfirmationInsight: "test",
      microNextStep: "test",
      pathwayBridge: PILOT_RAIN_LOG_TASK.postTaskLoop.pathwayBridge,
      parentSummarySnippet: "test",
    },
  };
  assert(!saveDebriefCache("HS9A02", sampleDebrief, mockStorage), "khong cho luu debrief cua HS9A01 vao cache HS9A02");
  assert(saveDebriefCache("hs9a01", sampleDebrief, mockStorage), "luu debrief cache cho dung HS9A01");
  assert(
    loadDebriefCache("HS9A01", PILOT_RAIN_LOG_TASK.id, PILOT_RAIN_LOG_TASK.version, mockStorage) !== null,
    "doc lai debrief cache offline cho HS9A01"
  );
  assert(
    loadDebriefCache("HS9A02", PILOT_RAIN_LOG_TASK.id, PILOT_RAIN_LOG_TASK.version, mockStorage) === null,
    "HS9A02 khong doc duoc debrief cache cua HS9A01"
  );

  // DTO stripper & micro-widget purity: TUYET DOI khong lo modelAnswer / dap an
  const widgets = buildWidgetsForTask(PILOT_RAIN_LOG_TASK);
  const publicTask = toPublicExplorationTask(PILOT_RAIN_LOG_TASK, widgets);
  const serializedPublic = JSON.stringify(publicTask);
  assert(!serializedPublic.includes("modelAnswer"), "PublicExplorationTask cat sach key modelAnswer");
  assert(!serializedPublic.includes("exactValue"), "PublicExplorationTask cat sach key exactValue");
  assert(!serializedPublic.includes("expertReasoning"), "PublicExplorationTask cat sach key expertReasoning");
  assert(!serializedPublic.includes("commonMistake"), "PublicExplorationTask cat sach key commonMistake");
  assert(!serializedPublic.includes("rubricChecks"), "PublicExplorationTask cat sach key rubricChecks");
  assert(!serializedPublic.includes("isAnswer") && !serializedPublic.includes("isFaulty"), "widget config khong chua co dap an");
  assert(
    publicTask.steps[0]?.widget?.widgetType === "anomaly_bar_table",
    "step_1_faulty_day gan dung widget anomaly_bar_table tu registry"
  );

  assert(
    isWorkSamplesEnabled(undefined) && isWorkSamplesEnabled("true") && isWorkSamplesEnabled("1"),
    "feature flag NEXT_PUBLIC_ENABLE_WORK_SAMPLES mac dinh bat va nhan true/1"
  );
  assert(
    !isWorkSamplesEnabled("false") && !isWorkSamplesEnabled("0") && !isWorkSamplesEnabled("OFF"),
    "feature flag NEXT_PUBLIC_ENABLE_WORK_SAMPLES tat khi dat false/0/off"
  );

  // ---- DS v2.0: Telemetry Schema, Thurstonian Prior, Bayesian Updating & Bandit ----
  console.log("\n=== 9) Data Science v2.0 (Telemetry, Two-Axis Bayesian, Bandit) ===");

  // 1) Schema backward compatibility (legacy offline payload without new telemetry fields)
  const legacyPayload = {
    attemptId: "33333333-3333-4333-8333-333333333333",
    studentCode: "HS9A01",
    taskId: PILOT_RAIN_LOG_TASK.id,
    taskVersion: PILOT_RAIN_LOG_TASK.version,
    status: "completed",
    abandonedAtStepId: null,
    abandonReason: null,
    stepResponses: { step_1_faulty_day: "d4" },
    usedHintStepIds: [],
    timeSpentPerStepSec: { step_1_faulty_day: 45 },
    totalActiveSec: 180,
    reflection: { frictionTolerance: 4, perceivedDifficulty: 3, wouldTryAgain: true },
    selectedMicroNextStep: false,
  };
  assert(
    workSampleAttemptPayloadSchema.safeParse(legacyPayload).success,
    "workSampleAttemptPayloadSchema chap nhan payload offline legacy (khong co truong telemetry moi)"
  );
  const fullV2Payload = {
    ...legacyPayload,
    stepDurationsMs: [45000, 62000, 41000, 32000],
    hintClicksPerStep: [0, 2, 0, 1],
    hintTimeToClickMs: [null, 28500, null, 19000],
    revisionCount: 3,
    dropoffStep: null,
    offlineEventCount: 1,
    visibilityHiddenCount: 2,
    abandonLocalHour: null,
    recPolicy: "thompson",
    recPropensity: 0.25,
  };
  assert(
    workSampleAttemptPayloadSchema.safeParse(fullV2Payload).success,
    "workSampleAttemptPayloadSchema chap nhan day du telemetry v2.0 (co null cho buoc khong bam goi y)"
  );
  assert(
    !workSampleAttemptPayloadSchema.safeParse({ ...fullV2Payload, abandonLocalHour: 25 }).success,
    "workSampleAttemptPayloadSchema tu choi abandonLocalHour ngoai mien 0-23"
  );

  // 2) normalCdf & Thurstonian/Luce single-student prior
  assert(Math.abs(normalCdf(0) - 0.5) < 1e-6, "normalCdf(0) == 0.5");
  const neutralPrior = fitSingleStudentForcedChoicePrior(SURVEY_QUESTIONS, []);
  assert(
    neutralPrior.KHOA_HOC_KHAM_PHA.priorMean === 0 &&
      neutralPrior.KHOA_HOC_KHAM_PHA.priorVariance === 1 &&
      neutralPrior.KHOA_HOC_KHAM_PHA.interestScore === 50,
    "chua tra loi khao sat => prior trung tinh (mu=0, var=1, score=50)"
  );
  const scienceResponses = SURVEY_QUESTIONS.map((q) => {
    const bestOpt = [...q.options].sort(
      (a, b) => (b.domainWeights.KHOA_HOC_KHAM_PHA ?? 0) - (a.domainWeights.KHOA_HOC_KHAM_PHA ?? 0)
    )[0]!;
    return { questionId: q.id, optionId: bestOpt.id };
  });
  const sciencePrior = fitSingleStudentForcedChoicePrior(SURVEY_QUESTIONS, scienceResponses);
  const highestPriorDomain = Object.values(sciencePrior).sort((a, b) => b.priorMean - a.priorMean)[0]!;
  assert(
    highestPriorDomain.domainCode === "KHOA_HOC_KHAM_PHA" && highestPriorDomain.priorVariance < 1,
    "chon thien ve KHOA_HOC => priorMean cao nhat va var < 1"
  );

  // 3) Bayesian Updating invariants & 2x2 Reality Check Matrix
  const baselineProfile = computeTwoAxisProfile({
    questions: SURVEY_QUESTIONS,
    responses: scienceResponses,
    tasks: EXPLORATION_TASKS,
    attempts: [],
  });
  assert(
    baselineProfile.domains.KHOA_HOC_KHAM_PHA.quadrant === "untested",
    "chua co TaskAttempt => quadrant = untested"
  );

  const validScienceAttempt: TaskAttempt = {
    attemptId: "44444444-4444-4444-8444-444444444444",
    userId: "student-ds",
    taskId: PILOT_RAIN_LOG_TASK.id,
    taskVersion: PILOT_RAIN_LOG_TASK.version,
    status: "completed",
    abandonedAtStepId: null,
    abandonReason: null,
    stepResponses: {},
    usedHintStepIds: ["step_2_cumulative_threshold"],
    timeSpentPerStepSec: {
      step_1_faulty_day: 40,
      step_2_cumulative_threshold: 95,
      step_3_tradeoff_sjt: 50,
      step_4_alert_msg: 80,
    },
    totalActiveSec: 265,
    rubricCheckResults: {},
    calibrationResults: {
      step_1_faulty_day: "matched",
      step_2_cumulative_threshold: "matched",
      step_3_tradeoff_sjt: "matched",
      step_4_alert_msg: "partial",
    },
    reflection: { frictionTolerance: 4, perceivedDifficulty: 3, wouldTryAgain: true },
    selectedMicroNextStep: false,
    stepDurationsMs: [40000, 95000, 50000, 80000],
    hintClicksPerStep: [0, 1, 0, 0],
    hintTimeToClickMs: [null, 32000, null, null],
    revisionCount: 2,
    dropoffStep: null,
    lowConfidence: false,
    hintSeparation: true,
    softDisconfirmation: false,
    syncedAt: "2026-12-29T10:00:00Z",
  };

  const withValidProfile = computeTwoAxisProfile({
    questions: SURVEY_QUESTIONS,
    responses: scienceResponses,
    tasks: EXPLORATION_TASKS,
    attempts: [validScienceAttempt],
  });
  const sciAfterValid = withValidProfile.domains.KHOA_HOC_KHAM_PHA;
  assert(
    sciAfterValid.posteriorVariance < sciAfterValid.priorVariance,
    "TaskAttempt hop le lam giam chat posteriorVariance"
  );
  assert(
    sciAfterValid.diagnosticTag === "high_fit_needs_foundation" &&
      Boolean(sciAfterValid.teacherAlert?.includes("thiếu kiến thức nền")),
    "hintSeparation=true + frictionTolerance=4 => nhan high_fit_needs_foundation & canh bao bo tro kien thuc nen"
  );
  assert(
    sciAfterValid.interestLevel === "high" && sciAfterValid.quadrant === "deep_explore",
    "Interest cao + Friction Fit cao => deep_explore"
  );

  // low_confidence MUST produce zero shift in posteriorMean and posteriorVariance
  const speedClickAttempt: TaskAttempt = {
    ...validScienceAttempt,
    attemptId: "55555555-5555-4555-8555-555555555555",
    totalActiveSec: 20,
    reflection: { frictionTolerance: 1, perceivedDifficulty: 5, wouldTryAgain: false },
    lowConfidence: true,
    hintSeparation: false,
  };
  const withSpeedClick = computeTwoAxisProfile({
    questions: SURVEY_QUESTIONS,
    responses: scienceResponses,
    tasks: EXPLORATION_TASKS,
    attempts: [validScienceAttempt, speedClickAttempt],
  });
  const sciAfterNoise = withSpeedClick.domains.KHOA_HOC_KHAM_PHA;
  assert(
    Math.abs(sciAfterNoise.posteriorMean - sciAfterValid.posteriorMean) < 1e-12 &&
      Math.abs(sciAfterNoise.posteriorVariance - sciAfterValid.posteriorVariance) < 1e-12,
    "low_confidence=true bi loc hoan toan (khong doi posteriorMean & posteriorVariance)"
  );

  // Verify remaining 3 quadrants: recheck_expectation, hidden_potential, temporary_exclude
  const lowFitScienceAttempt: TaskAttempt = {
    ...validScienceAttempt,
    attemptId: "66666666-6666-4666-8666-666666666666",
    hintSeparation: false,
    usedHintStepIds: [],
    reflection: { frictionTolerance: 1, perceivedDifficulty: 5, wouldTryAgain: false },
  };
  const recheckProfile = computeTwoAxisProfile({
    questions: SURVEY_QUESTIONS,
    responses: scienceResponses,
    tasks: EXPLORATION_TASKS,
    attempts: [lowFitScienceAttempt],
  });
  assert(
    recheckProfile.domains.KHOA_HOC_KHAM_PHA.quadrant === "recheck_expectation",
    "Interest cao + Friction Fit thap => recheck_expectation"
  );

  const nonSciTask = EXPLORATION_TASKS.find((t) => t.domainCode !== "KHOA_HOC_KHAM_PHA")!;
  const hiddenPotAttempt: TaskAttempt = {
    ...validScienceAttempt,
    attemptId: "77777777-7777-4777-8777-777777777777",
    taskId: nonSciTask.id,
    taskVersion: nonSciTask.version,
    hintSeparation: false,
    reflection: { frictionTolerance: 5, perceivedDifficulty: 2, wouldTryAgain: true },
  };
  const tempExclAttempt: TaskAttempt = {
    ...hiddenPotAttempt,
    attemptId: "88888888-8888-4888-8888-888888888888",
    reflection: { frictionTolerance: 1, perceivedDifficulty: 5, wouldTryAgain: false },
  };
  const hiddenProfile = computeTwoAxisProfile({
    questions: SURVEY_QUESTIONS,
    responses: scienceResponses,
    tasks: EXPLORATION_TASKS,
    attempts: [hiddenPotAttempt],
  });
  assert(
    hiddenProfile.domains[nonSciTask.domainCode].quadrant === "hidden_potential",
    "Interest thap + Friction Fit cao => hidden_potential"
  );
  const exclProfile = computeTwoAxisProfile({
    questions: SURVEY_QUESTIONS,
    responses: scienceResponses,
    tasks: EXPLORATION_TASKS,
    attempts: [tempExclAttempt],
  });
  assert(
    exclProfile.domains[nonSciTask.domainCode].quadrant === "temporary_exclude",
    "Interest thap + Friction Fit thap => temporary_exclude"
  );

  // 4) Information-Gain Bandit properties
  assert(expectedInfoGainBits(0.9) > expectedInfoGainBits(0.2), "expectedInfoGainBits tang theo posteriorVariance");
  for (const policy of ["thompson", "ucb", "contrasting"] as const) {
    const r1 = rankNextExplorationTasks({
      policy,
      twoAxisProfile: withValidProfile,
      availableTasks: EXPLORATION_TASKS,
      completedTaskIds: new Set([PILOT_RAIN_LOG_TASK.id]),
      currentDomainCode: "KHOA_HOC_KHAM_PHA",
      seedKey: "student-ds:2026-12-29:1",
    });
    const r2 = rankNextExplorationTasks({
      policy,
      twoAxisProfile: withValidProfile,
      availableTasks: EXPLORATION_TASKS,
      completedTaskIds: new Set([PILOT_RAIN_LOG_TASK.id]),
      currentDomainCode: "KHOA_HOC_KHAM_PHA",
      seedKey: "student-ds:2026-12-29:1",
    });
    const propSum = r1.reduce((s, item) => s + item.propensity, 0);
    assert(
      r1.length > 0 && r1.every((item) => item.propensity > 0 && item.propensity <= 1),
      `bandit(${policy}): moi propensity nam trong (0, 1]`
    );
    assert(Math.abs(propSum - 1) < 1e-6, `bandit(${policy}): tong propensity = 1.0 (thuc te: ${propSum})`);
    assert(
      r1.map((x) => x.task.id).join(",") === r2.map((x) => x.task.id).join(",") &&
        r1.every((x, i) => Math.abs(x.propensity - r2[i]!.propensity) < 1e-12),
      `bandit(${policy}): ket qua tat dinh theo cung seedKey`
    );
  }
}

function leaderboardChecks() {
  console.log("\n=== KIEM TRA BANG XEP HANG HOAT DONG ===");
  // 2026-12-30 (Thu Tu) theo gio VN -> tuan bat dau Thu Hai 2026-12-28
  const now = new Date("2026-12-30T08:00:00Z");
  const students = [
    { id: "s1", displayName: "Bình", className: "9A1" },
    { id: "s2", displayName: "An", className: "9A1" },
    { id: "s3", displayName: "Chi", className: "9A1" },
    { id: "s4", displayName: "Dũng", className: "9A1" },
    { id: "s5", displayName: "Em Chưa Làm", className: "9A1" },
  ];
  const logs = [
    // Tuan truoc
    { studentId: "s1", date: "2026-12-27" },
    // Tuan nay (2026-12-28 .. 2027-01-03)
    { studentId: "s1", date: "2026-12-28" },
    { studentId: "s2", date: "2026-12-29" },
    { studentId: "s2", date: "2026-12-30" },
    { studentId: "s3", date: "2026-12-30" },
    { studentId: "s4", date: "2026-12-29" },
    // Ngoai pham vi lop
    { studentId: "other-class", date: "2026-12-30" },
    // Tuong lai (tuan sau)
    { studentId: "s4", date: "2027-01-04" },
  ];
  const taskAttempts = [
    // s1: 1 bai completed tuan truoc, nhung updatedAt o tuan nay -> van tinh tuan truoc!
    {
      attemptId: "a1",
      userId: "s1",
      status: "completed" as const,
      createdAt: "2026-12-27T10:00:00Z", // 17:00 VN ngay 27/12
      syncedAt: "2026-12-27T10:00:05Z",
      updatedAt: "2026-12-29T03:00:00Z",
    },
    // s1: 1 bai completed luc 18:00 UTC 27/12 = 01:00 VN ngay 28/12 (sang dau tuan nay!)
    {
      attemptId: "a2",
      userId: "s1",
      status: "completed" as const,
      createdAt: "2026-12-27T18:00:00Z",
      syncedAt: null,
      updatedAt: "2026-12-27T18:00:00Z",
    },
    // Trung attemptId -> chi dem 1 lan
    {
      attemptId: "a2",
      userId: "s1",
      status: "completed" as const,
      createdAt: "2026-12-27T18:00:00Z",
      syncedAt: null,
      updatedAt: "2026-12-27T18:00:00Z",
    },
    // in_progress va abandoned -> KHONG tinh
    {
      attemptId: "a3",
      userId: "s3",
      status: "in_progress" as const,
      createdAt: "2026-12-29T02:00:00Z",
      syncedAt: null,
      updatedAt: "2026-12-29T02:00:00Z",
    },
    {
      attemptId: "a4",
      userId: "s3",
      status: "abandoned" as const,
      createdAt: "2026-12-29T03:00:00Z",
      syncedAt: null,
      updatedAt: "2026-12-29T03:00:00Z",
    },
    // s3: 1 bai completed tuan nay
    {
      attemptId: "a5",
      userId: "s3",
      status: "completed" as const,
      createdAt: "2026-12-29T04:00:00Z",
      syncedAt: null,
      updatedAt: "2026-12-29T04:00:00Z",
    },
    // ngoai pham vi lop
    {
      attemptId: "a6",
      userId: "other-class",
      status: "completed" as const,
      createdAt: "2026-12-29T04:00:00Z",
      syncedAt: null,
      updatedAt: "2026-12-29T04:00:00Z",
    },
  ];

  assert(
    taskAttemptDateISOVN({ createdAt: "2026-12-27T18:00:00Z", syncedAt: null, updatedAt: undefined }) === "2026-12-28",
    "taskAttemptDateISOVN doi UTC 18:00 sang ngay VN hom sau"
  );

  // Student view (includeHref=false)
  const bundle = buildLeaderboardBundle({
    students,
    logs,
    taskAttempts,
    now,
    limit: 2,
    currentStudentId: "s4",
    includeHref: false,
  });
  assert(bundle.weekStartDate === "2026-12-28", `weekStartDate dung (thuc te: ${bundle.weekStartDate})`);
  // All time: s1 = 2 daily + 2 ws = 4 (#1); s2 = 2+0 = 2 (#2), s3 = 1+1 = 2 (#2), s4 = 2+0 = 2 (#2)
  assert(bundle.all.totalActive === 4, `all.totalActive = 4 (bo s5=0 va other-class)`);
  assert(bundle.all.entries.length === 2, "all.entries gioi han dung limit=2");
  assert(bundle.all.entries[0]?.displayName === "Bình" && bundle.all.entries[0]?.totalCount === 4 && bundle.all.entries[0]?.rank === 1, "Hang #1 all time la Binh (4)");
  assert(bundle.all.entries[1]?.displayName === "An" && bundle.all.entries[1]?.rank === 2, "Dong hang #2 sap theo ten tieng Viet (An truoc Chi)");
  assert(bundle.all.entries.every((e) => e.href === undefined), "Che do hoc sinh khong gan href");
  assert(bundle.all.currentStudentRow?.rank === 2 && bundle.all.currentStudentRow?.totalCount === 2, "currentStudentRow ngoai top 2 van co dung hang #2");

  // This week: s1 = 1 daily + 1 ws (a2) = 2 (#1), s2 = 2 (#1), s3 = 2 (#1), s4 = 1 (#4)
  assert(bundle.week.totalActive === 4, "week.totalActive = 4");
  const weekFull = computeActivityLeaderboard({
    students,
    logs,
    taskAttempts,
    period: "week",
    weekRange: { start: "2026-12-28", end: "2027-01-04" },
    limit: 10,
    includeHref: true,
    currentStudentId: "s5",
  });
  assert(
    weekFull.entries.map((e) => `${e.displayName}:${e.rank}:${e.totalCount}`).join(",") ===
      "An:1:2,Bình:1:2,Chi:1:2,Dũng:4:1",
    `Xep hang canh tranh tuan nay 1,1,1,4 (thuc te: ${weekFull.entries.map((e) => `${e.displayName}:${e.rank}:${e.totalCount}`).join(",")})`
  );
  assert(weekFull.entries[0]?.href === "/giao-vien/lop-hoc/hoc-sinh/s2", "Che do giao vien gan dung href chi tiet");
  assert(weekFull.currentStudentRow?.rank === 0 && weekFull.currentStudentRow?.totalCount === 0, "Hoc sinh chua lam co rank=0 va totalCount=0");
}

leaderboardChecks();

function attitudeEngineChecks() {
  console.log("\n=== 9) Revealed-Preference Attitude Engine (Spec v3.0) ===");
  const quickDilemma = EXPLORATION_TASKS.find((t) => t.id === "quick_khoa_hoc_dilemma")!;
  const quickSpot = EXPLORATION_TASKS.find((t) => t.id === "quick_khoa_hoc_spot")!;
  const deepScience = EXPLORATION_TASKS.find((t) => t.id === "task_khoa_hoc_rain_log")!;
  const quickBiz = EXPLORATION_TASKS.find((t) => t.id === "quick_kinh_doanh_dilemma")!;
  const quickElec = EXPLORATION_TASKS.find((t) => t.id === "quick_ky_thuat_dilemma")!;

  const mkAttempt = (overrides: Partial<TaskAttempt> & { taskId: string }): TaskAttempt => ({
    attemptId: "00000000-0000-4000-8000-000000000099",
    userId: "s1",
    taskVersion: 1,
    status: "completed",
    abandonedAtStepId: null,
    abandonReason: null,
    stepResponses: {},
    usedHintStepIds: [],
    timeSpentPerStepSec: {},
    totalActiveSec: 45,
    rubricCheckResults: {},
    calibrationResults: {},
    reflection: null,
    selectedMicroNextStep: false,
    nextStepChoice: "try_more_harder",
    exitReason: null,
    frictionPolarChoice: null,
    isLowConfidence: false,
    openedExtraExample: false,
    consequenceDwellSec: 5,
    syncedAt: "2026-12-20T09:00:00.000Z",
    createdAt: "2026-12-20T09:00:00.000Z",
    ...overrides,
  });

  // 1) Low confidence (< 10s quick) -> vote 0
  const lowConf = computeAttemptVote(
    quickDilemma,
    mkAttempt({ taskId: quickDilemma.id, totalActiveSec: 6, nextStepChoice: "try_more_harder" })
  );
  assert(lowConf.isLowConfidence && lowConf.vote === 0, "bai ngan < 10s bi gan low_confidence va phieu = 0");

  // 2) Fatigue / unclear / network always forces 0
  for (const r of ["tired_or_busy", "prompt_too_long_or_unclear", "technical_or_network_issue"] as const) {
    const v = computeAttemptVote(
      quickDilemma,
      mkAttempt({ taskId: quickDilemma.id, nextStepChoice: "switch_domain", exitReason: r })
    );
    assert(v.vote === 0, `ly do "${r}" ep phieu = 0 (khong lam ban tin hieu nghe)`);
  }

  // 3) Real behavior beats negative frictionPolarChoice
  const behaviorWins = computeAttemptVote(
    quickDilemma,
    mkAttempt({ taskId: quickDilemma.id, nextStepChoice: "try_more_harder", frictionPolarChoice: "negative" })
  );
  assert(behaviorWins.vote === 1, "hanh vi that try_more_harder thang phan hoi 2 cuc am");

  // 4) Strict cross-format confirmation gate
  const singleOnly = evaluateDomainEvidence({
    tasks: EXPLORATION_TASKS,
    attempts: [mkAttempt({ taskId: quickDilemma.id, nextStepChoice: "try_more_harder" })],
    pairwiseComparisons: [],
  });
  assert(
    singleOnly.KHOA_HOC_KHAM_PHA.status === "weak_single" && singleOnly.KHOA_HOC_KHAM_PHA.netWeight === 0,
    "1 nguon don le chi la weak_single (netWeight = 0)"
  );

  const conflicting = evaluateDomainEvidence({
    tasks: EXPLORATION_TASKS,
    attempts: [
      mkAttempt({ taskId: quickDilemma.id, nextStepChoice: "try_more_harder" }),
      mkAttempt({ taskId: quickSpot.id, nextStepChoice: "switch_domain", exitReason: "mismatch_work_style" }),
    ],
    pairwiseComparisons: [],
  });
  assert(
    conflicting.KHOA_HOC_KHAM_PHA.status === "conflicting" &&
      conflicting.KHOA_HOC_KHAM_PHA.netWeight === 0 &&
      conflicting.KHOA_HOC_KHAM_PHA.label === "Đang cần thử thêm",
    "tin hieu trai chieu giua dilemma va spot_flaw tu triet tieu (conflicting, netWeight = 0)"
  );

  const twoShortAgree = evaluateDomainEvidence({
    tasks: EXPLORATION_TASKS,
    attempts: [
      mkAttempt({ taskId: quickDilemma.id, nextStepChoice: "try_more_harder" }),
      mkAttempt({ taskId: quickSpot.id, nextStepChoice: "try_more_harder" }),
    ],
    pairwiseComparisons: [],
  });
  assert(
    twoShortAgree.KHOA_HOC_KHAM_PHA.status === "confirmed_positive" && twoShortAgree.KHOA_HOC_KHAM_PHA.netWeight === 1,
    "2 bai ngan khac dinh dang dong thuan => confirmed_positive, netWeight = +1"
  );

  const withDeepAgree = evaluateDomainEvidence({
    tasks: EXPLORATION_TASKS,
    attempts: [
      mkAttempt({ taskId: quickDilemma.id, nextStepChoice: "try_more_harder" }),
      mkAttempt({
        taskId: deepScience.id,
        taskVersion: 2,
        totalActiveSec: 300,
        timeSpentPerStepSec: {
          step_1_faulty_day: 60,
          step_2_cumulative_threshold: 80,
          step_3_tradeoff_sjt: 70,
          step_4_alert_msg: 90,
        },
        nextStepChoice: "try_more_harder",
      }),
    ],
    pairwiseComparisons: [],
  });
  assert(
    withDeepAgree.KHOA_HOC_KHAM_PHA.status === "confirmed_positive" && withDeepAgree.KHOA_HOC_KHAM_PHA.netWeight === 2,
    "dilemma + deep dong thuan => netWeight = +2"
  );

  // 5) Pairwise counts as independent source toward gate
  const cmp: PairwiseComparison = {
    comparisonId: "00000000-0000-4000-8000-000000000101",
    userId: "s1",
    domainA: "KHOA_HOC_KHAM_PHA",
    domainB: "KINH_DOANH_DICH_VU",
    taskAId: quickDilemma.id,
    taskBId: quickBiz.id,
    choice: "a",
    decisionMs: 4200,
    createdAt: "2026-12-22T09:00:00.000Z",
  };
  const withPairwise = evaluateDomainEvidence({
    tasks: EXPLORATION_TASKS,
    attempts: [mkAttempt({ taskId: quickDilemma.id, nextStepChoice: "try_more_harder" })],
    pairwiseComparisons: [cmp],
  });
  assert(
    withPairwise.KHOA_HOC_KHAM_PHA.status === "confirmed_positive" &&
      withPairwise.KHOA_HOC_KHAM_PHA.netWeight === 1,
    "1 dinh dang + pairwise dong thuan => vuot cong (netWeight = +1)"
  );

  // 6) Escalation ladder: try_more_harder jumps straight to deep
  const ladder = resolveNextStepTarget({
    currentTask: quickDilemma,
    allTasks: EXPLORATION_TASKS,
    completedTaskIds: new Set([quickDilemma.id]),
    choice: "try_more_harder",
  });
  assert(
    ladder.task?.id === "task_khoa_hoc_rain_log" && ladder.reason === "same_domain_deep",
    "try_more_harder tu dilemma nhay thang sang bai deep cung nhom"
  );

  // 7) Pairwise scheduler triggers after 2 completed across >=2 distinct domains & respects unclear cooldown
  const prompt = selectPendingPairwisePrompt({
    tasks: EXPLORATION_TASKS,
    attempts: [
      mkAttempt({ taskId: quickDilemma.id, createdAt: "2026-12-20T09:00:00.000Z" }),
      mkAttempt({ taskId: quickBiz.id, createdAt: "2026-12-21T09:00:00.000Z" }),
    ],
    pairwiseComparisons: [],
    nowMs: Date.parse("2026-12-22T09:00:00.000Z"),
  });
  assert(
    prompt !== null &&
      prompt.domainA === "KINH_DOANH_DICH_VU" &&
      prompt.domainB === "KHOA_HOC_KHAM_PHA",
    "selectPendingPairwisePrompt kich hoat sau 2 bai khac nhom xuyen ngay"
  );

  const blockedByCooldown = selectPendingPairwisePrompt({
    tasks: EXPLORATION_TASKS,
    attempts: [
      mkAttempt({ taskId: quickDilemma.id, createdAt: "2026-12-20T09:00:00.000Z" }),
      mkAttempt({ taskId: quickBiz.id, createdAt: "2026-12-21T09:00:00.000Z" }),
      mkAttempt({ taskId: quickElec.id, createdAt: "2026-12-23T09:00:00.000Z" }),
    ],
    pairwiseComparisons: [
      { ...cmp, choice: "unclear", createdAt: "2026-12-22T09:00:00.000Z" },
    ],
    nowMs: Date.parse("2026-12-24T09:00:00.000Z"),
  });
  assert(
    blockedByCooldown === null,
    "sau khi bam unclear chua du 2 bai moi thi khong hoi lap lai"
  );

  // 8) Task quality alerts for prompt_too_long_or_unclear
  const alerts = buildTaskQualityAlerts(EXPLORATION_TASKS, [
    mkAttempt({ taskId: quickElec.id, status: "abandoned", exitReason: "prompt_too_long_or_unclear" }),
    mkAttempt({ taskId: quickElec.id, status: "completed", nextStepChoice: "stop_today", exitReason: "prompt_too_long_or_unclear" }),
    mkAttempt({ taskId: quickElec.id, status: "completed", nextStepChoice: "try_more_harder" }),
  ]);
  assert(
    alerts.length === 1 && alerts[0]!.taskId === quickElec.id && alerts[0]!.unclearCount === 2,
    "buildTaskQualityAlerts canh bao dung bai bi bao 'De hoi dai, kho hieu'"
  );

  // 9) Scoring integration: only confirmed evidence shifts 0-100 score
  const neutralResponses = SURVEY_QUESTIONS.map((q) => ({ optionId: q.options[0]!.id }));
  const baseProfile = computePotentialProfile(CONTENT, "s1", neutralResponses, []);
  const unconfirmedProfile = computePotentialProfile(CONTENT, "s1", neutralResponses, [], undefined, {}, singleOnly);
  const confirmedProfile = computePotentialProfile(CONTENT, "s1", neutralResponses, [], undefined, {}, withDeepAgree);
  const baseSci = baseProfile.components.find((c) => c.domain === "KHOA_HOC_KHAM_PHA")!.activityShift;
  const unconfSci = unconfirmedProfile.components.find((c) => c.domain === "KHOA_HOC_KHAM_PHA")!.activityShift;
  const confSci = confirmedProfile.components.find((c) => c.domain === "KHOA_HOC_KHAM_PHA")!.activityShift;
  assert(baseSci === 0 && unconfSci === 0, "tin hieu don le khong lam thay doi diem 0-100");
  assert(confSci > 0 && confSci === 16, `dilemma+deep dong thuan (+2) dich dung +16 diem co (thuc te: ${confSci})`);

  // 10) Regression: quick task 30s (10s <= t < 60s) KHONG bi gan low_confidence trong evaluateScoringSignals
  const quick30s = mkAttempt({ taskId: quickDilemma.id, totalActiveSec: 30, nextStepChoice: "try_more_harder" });
  const quick30sSignals = evaluateScoringSignals(quickDilemma, quick30s);
  assert(quick30sSignals.confidence === "normal", "bai ngan 30s KHONG bi gan low_confidence (nguong 10s, khong phai 60s)");

  // 11) Regression: bayesian-profile anh xa bai ngan qua computeAttemptVote (duong tang mean; nhieu tired_or_busy bo qua)
  const twoAxisBase = computeTwoAxisProfile({
    questions: SURVEY_QUESTIONS,
    responses: [],
    tasks: EXPLORATION_TASKS,
    attempts: [],
  });
  const twoAxisQuickPos = computeTwoAxisProfile({
    questions: SURVEY_QUESTIONS,
    responses: [],
    tasks: EXPLORATION_TASKS,
    attempts: [quick30s],
  });
  const twoAxisQuickNoise = computeTwoAxisProfile({
    questions: SURVEY_QUESTIONS,
    responses: [],
    tasks: EXPLORATION_TASKS,
    attempts: [mkAttempt({ taskId: quickDilemma.id, totalActiveSec: 30, nextStepChoice: "stop_today", exitReason: "tired_or_busy" })],
  });
  assert(
    twoAxisQuickPos.domains.KHOA_HOC_KHAM_PHA.posteriorMean > twoAxisBase.domains.KHOA_HOC_KHAM_PHA.posteriorMean,
    "bayesian-profile: bai ngan try_more_harder lam tang posteriorMean (khong bom y=0 low_fit)"
  );
  assert(
    Math.abs(twoAxisQuickNoise.domains.KHOA_HOC_KHAM_PHA.posteriorMean - twoAxisBase.domains.KHOA_HOC_KHAM_PHA.posteriorMean) < 1e-9,
    "bayesian-profile: bai ngan co ly do nhieu tired_or_busy khong lam lech posteriorMean"
  );

  // 12) Regression: task-bandit uu tien toan bo bai ngan chua lam truoc khi goi y bai deep
  const rankedInitial = rankNextExplorationTasks({
    twoAxisProfile: twoAxisBase,
    availableTasks: EXPLORATION_TASKS,
    completedTaskIds: new Set(),
    seedKey: "quick-first-check",
  });
  assert(
    rankedInitial.length > 0 && rankedInitial.every((r) => r.task.format !== "deep"),
    "task-bandit: khi con bai ngan chua lam, chi xep hang cac bai ngan truoc bai deep"
  );
  const allQuickIds = new Set(EXPLORATION_TASKS.filter((t) => t.active && t.format !== "deep").map((t) => t.id));
  const rankedAfterQuick = rankNextExplorationTasks({
    twoAxisProfile: twoAxisBase,
    availableTasks: EXPLORATION_TASKS,
    completedTaskIds: allQuickIds,
    seedKey: "deep-after-quick-check",
  });
  assert(
    rankedAfterQuick.length > 0 && rankedAfterQuick.every((r) => r.task.format === "deep"),
    "task-bandit: sau khi lam het bai ngan moi goi y bai deep"
  );
}

// tsx chay file nay dang CommonJS (khong co top-level await) -> chay phan async roi moi tong ket.
Promise.all([authChecks(), workSampleChecks(), Promise.resolve().then(attitudeEngineChecks)])
  .catch((err) => {
    failures++;
    console.error("❌ FAIL: loi khi kiem thu async:", err);
  })
  .finally(() => {
    console.log("\n=== KET QUA ===");
    if (failures > 0) {
      console.error(`\n❌ CO ${failures} LOI - xem chi tiet o tren.`);
      process.exit(1);
    } else {
      console.log("\n✅ TAT CA KIEM TRA LOGIC DEU PASS.");
    }
  });
