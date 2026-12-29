"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { quizOptionOrder, quizVersion } from "@/lib/quiz";
import { todayISOVN } from "@/lib/date";
import type { Activity, QuizAttempt } from "@/lib/types";
import { saveQuizAttemptAction } from "../actions";

// ============================================================================
// CAU HOI ON NHANH sau hoat dong (de xuat A5 buoc 2): danh cho hoc sinh, CO hien
// diem, nhung noi ro KHONG phai bai kiem tra va khong tinh vao ho so so thich.
// - Bam chon 1 dap an -> KHOA lua chon dau tien & phan hoi tuc thi + giai thich.
// - Luu tam theo ma hoc sinh + ngay + phien ban quiz trong localStorage de
//   khong mat khi tai lai trang / mat mang giua chung.
// ============================================================================

const QUIZ_DRAFT_PREFIX = "pc_quiz:";
const QUIZ_DRAFT_MAX_DAYS = 2;

interface StoredQuizDraft {
  t: number;
  startedAt: string;
  answers: Record<string, number>;
}

function readQuizDraft(key: string): StoredQuizDraft | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredQuizDraft>;
    if (
      typeof parsed.t !== "number" ||
      typeof parsed.startedAt !== "string" ||
      !parsed.answers ||
      typeof parsed.answers !== "object"
    ) {
      return null;
    }
    const answers: Record<string, number> = {};
    for (const [qId, val] of Object.entries(parsed.answers)) {
      if (typeof val === "number" && Number.isInteger(val) && val >= 0) {
        answers[qId] = val;
      }
    }
    return { t: parsed.t, startedAt: parsed.startedAt, answers };
  } catch {
    return null;
  }
}

function removeQuizDraft(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // localStorage bi chan - bo qua
  }
}

export function QuizSection({
  activity,
  studentId,
  attempt,
  openedAt,
  invalid = false,
}: {
  activity: Activity;
  studentId: string;
  attempt: QuizAttempt | null;
  openedAt: string;
  invalid?: boolean;
}) {
  const quiz = activity.quiz;
  const version = quizVersion(quiz);
  const storageKey = `${QUIZ_DRAFT_PREFIX}${studentId}:${activity.id}:${todayISOVN()}:${version}`;

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [startedAt, setStartedAt] = useState<string>(openedAt);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const savingRef = useRef(false);
  const hydratedRef = useRef(false);

  const persistSave = useCallback(
    async (finalAnswers: Record<string, number>, startIso: string) => {
      if (savingRef.current) return;
      savingRef.current = true;
      setSaveStatus("saving");
      try {
        const res = await saveQuizAttemptAction({
          activityId: activity.id,
          startedAt: startIso,
          answers: finalAnswers,
        });
        if (res.ok) {
          setSaveStatus("saved");
          removeQuizDraft(storageKey);
        } else {
          setSaveStatus("error");
        }
      } catch {
        setSaveStatus("error");
      } finally {
        savingRef.current = false;
      }
    },
    [activity.id, storageKey]
  );

  // Khoi phuc lua chon dang do sau khi mount (tranh lech hydration SSR/CSR).
  useEffect(() => {
    if (attempt || hydratedRef.current) return;
    hydratedRef.current = true;

    try {
      const now = Date.now();
      for (const k of Object.keys(localStorage)) {
        if (!k.startsWith(QUIZ_DRAFT_PREFIX)) continue;
        const item = readQuizDraft(k);
        if (!item || !(now - item.t < QUIZ_DRAFT_MAX_DAYS * 86_400_000)) {
          localStorage.removeItem(k);
        }
      }
    } catch {
      // localStorage bi chan -> bo qua
    }

    const saved = readQuizDraft(storageKey);
    if (!saved) return;

    const validIds = new Map(quiz.map((q) => [q.id, q.options.length] as const));
    const filtered: Record<string, number> = {};
    for (const [qId, chosen] of Object.entries(saved.answers)) {
      const len = validIds.get(qId);
      if (len !== undefined && chosen >= 0 && chosen < len) {
        filtered[qId] = chosen;
      }
    }
    if (Object.keys(filtered).length === 0) return;

    setAnswers(filtered);
    setStartedAt(saved.startedAt);
    if (Object.keys(filtered).length === quiz.length) {
      void persistSave(filtered, saved.startedAt);
    }
  }, [attempt, quiz, storageKey, persistSave]);

  function handleSelect(questionId: string, optionIndex: number) {
    // Khoa lua chon dau tien cho moi cau de giu nguyen do chinh xac du lieu QuizAttempt.
    if (answers[questionId] !== undefined) return;
    const next = { ...answers, [questionId]: optionIndex };
    setAnswers(next);

    try {
      const payload: StoredQuizDraft = { t: Date.now(), startedAt, answers: next };
      localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // het dung luong / bi chan -> bo qua
    }

    if (Object.keys(next).length === quiz.length) {
      void persistSave(next, startedAt);
    }
  }

  const answeredCount = quiz.filter((q) => answers[q.id] !== undefined).length;
  const allAnswered = quiz.length > 0 && answeredCount === quiz.length;
  const nCorrect = quiz.filter((q) => answers[q.id] === q.correct).length;

  return (
    <Card className="p-6" id="quiz">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <CardTitle>Câu hỏi ôn nhanh ({quiz.length} câu)</CardTitle>
        {!attempt && (
          <span className="nums text-xs font-extrabold text-brand-700" aria-live="polite">
            Đã trả lời {answeredCount}/{quiz.length}
          </span>
        )}
      </div>
      <p className="pretty mt-1 text-sm font-medium text-ink-500">
        Đây không phải bài kiểm tra. Điểm không tính vào hồ sơ sở thích, chỉ để em nhớ lại điều vừa làm.
      </p>

      {attempt ? (
        <QuizResult activity={activity} studentId={studentId} attempt={attempt} />
      ) : (
        <div className="mt-4 space-y-4">
          {invalid && (
            <p role="alert" className="text-sm font-semibold text-status-error">
              Em chọn đủ một đáp án cho mỗi câu rồi xem kết quả nhé.
            </p>
          )}

          {quiz.map((q, qi) => {
            const chosen = answers[q.id];
            const isAnswered = chosen !== undefined;
            const isCorrect = isAnswered && chosen === q.correct;

            return (
              <div key={q.id} className="clay-sunken p-4">
                <p className="pretty mb-3 text-sm font-bold text-ink-900">
                  {qi + 1}. {q.prompt}
                </p>

                {!isAnswered ? (
                  <div className="space-y-2.5">
                    {quizOptionOrder(q, studentId).map((oi) => (
                      <button
                        key={oi}
                        type="button"
                        onClick={() => handleSelect(q.id, oi)}
                        className="clay-press focus-ring group flex w-full items-start gap-3 rounded-clay-sm border border-clay-line
                                   bg-clay-surface p-3.5 text-left text-sm font-medium text-ink-800
                                   hover:border-brand-400 hover:bg-clay-sunken"
                      >
                        <span
                          aria-hidden
                          className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-ink-300
                                     bg-clay-sunken group-hover:border-brand-600"
                        />
                        <span className="pretty leading-relaxed">{q.options[oi]}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <>
                    <ul className="space-y-2.5">
                      {quizOptionOrder(q, studentId).map((oi) => {
                        const optionIsCorrect = oi === q.correct;
                        const optionIsWrongChosen = oi === chosen && !isCorrect;
                        const cardClass = optionIsCorrect
                          ? "border-status-success bg-status-success-wash font-bold text-status-success-deep"
                          : optionIsWrongChosen
                            ? "border-status-error bg-status-error-wash font-semibold text-status-error-deep"
                            : "border-clay-line bg-clay-surface font-medium text-ink-500";
                        const marker = optionIsCorrect ? "✅ " : optionIsWrongChosen ? "✗ " : "• ";
                        const tag = optionIsCorrect
                          ? chosen === q.correct
                            ? " (em chọn · đúng)"
                            : " (đáp án đúng)"
                          : optionIsWrongChosen
                            ? " (em chọn)"
                            : "";

                        return (
                          <li key={oi} className={`pretty rounded-clay-sm border p-3.5 text-sm leading-relaxed ${cardClass}`}>
                            {marker}
                            {q.options[oi]}
                            {tag}
                          </li>
                        );
                      })}
                    </ul>

                    <div className="mt-3" aria-live="polite">
                      <p className={`text-sm font-bold ${isCorrect ? "text-status-success-deep" : "text-status-error-deep"}`}>
                        {isCorrect
                          ? "Đúng rồi! Em nhớ rất tốt."
                          : "Chưa đúng — em xem đáp án đúng và giải thích bên dưới nhé."}
                      </p>
                      {q.explanation && (
                        <p className="pretty mt-1.5 text-sm font-medium leading-relaxed text-ink-700">
                          💡 {q.explanation}
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}

          {allAnswered && (
            <div className="mt-4 rounded-clay-sm border border-brand-300 bg-brand-100 p-4" aria-live="polite">
              <p className="nums text-lg font-extrabold text-brand-800">
                Em đúng {nCorrect}/{quiz.length} câu
              </p>
              <p className="pretty mt-0.5 text-sm font-semibold text-brand-800">
                {getEncouragementMessage(nCorrect, quiz.length)}
              </p>

              {saveStatus === "saving" && (
                <p className="mt-2 text-xs font-bold text-ink-600">Đang lưu kết quả ôn nhanh...</p>
              )}
              {saveStatus === "saved" && (
                <p className="mt-2 text-xs font-bold text-status-success">Đã lưu kết quả ôn nhanh ✓</p>
              )}
              {saveStatus === "error" && (
                <div className="mt-2.5">
                  <p className="pretty text-sm font-medium text-status-warning">
                    Chưa lưu được kết quả lên máy chủ (có thể mạng đang yếu). Em vẫn xem được giải thích ở trên nhé.
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => void persistSave(answers, startedAt)}
                    className="mt-2.5 w-full"
                  >
                    Lưu kết quả ôn nhanh
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

function getEncouragementMessage(nCorrect: number, nQuestions: number): string {
  if (nCorrect === nQuestions) return "Giỏi lắm! Em nhớ hết rồi.";
  if (nCorrect > 0) return "Em đã nhớ được một phần. Xem lại câu chưa đúng bên trên nhé.";
  return "Không sao, em đọc giải thích bên trên để hiểu thêm nhé.";
}

function QuizResult({ activity, studentId, attempt }: { activity: Activity; studentId: string; attempt: QuizAttempt }) {
  const { nCorrect, nQuestions } = attempt;
  const message = getEncouragementMessage(nCorrect, nQuestions);
  // Giao vien da sua cau hoi sau khi em lam => khong ghep dap an cu voi cau hoi moi.
  const sameVersion = attempt.quizVersion === quizVersion(activity.quiz);
  const chosenOf = new Map(attempt.answers.map((a) => [a.questionId, a.chosen] as const));
  return (
    <div className="mt-4">
      <p className="nums text-lg font-extrabold text-brand-700">
        Em đúng {nCorrect}/{nQuestions} câu
      </p>
      <p className="pretty mt-0.5 text-sm font-semibold text-ink-600">{message}</p>
      {sameVersion ? (
        <ol className="mt-4 space-y-3">
          {activity.quiz.map((q, qi) => {
            const chosen = chosenOf.get(q.id);
            const isCorrect = chosen === q.correct;
            return (
              <li key={q.id} className="clay-sunken p-4">
                <p className="pretty mb-2.5 text-sm font-bold text-ink-900">
                  {qi + 1}. {q.prompt}
                </p>
                <ul className="space-y-2">
                  {quizOptionOrder(q, studentId).map((oi) => {
                    const optionIsCorrect = oi === q.correct;
                    const optionIsWrongChosen = oi === chosen && !isCorrect;
                    const cardClass = optionIsCorrect
                      ? "border-status-success bg-status-success-wash font-bold text-status-success-deep"
                      : optionIsWrongChosen
                        ? "border-status-error bg-status-error-wash font-semibold text-status-error-deep"
                        : "border-clay-line bg-clay-surface font-medium text-ink-500";
                    return (
                      <li key={oi} className={`pretty rounded-clay-sm border p-3 text-sm leading-relaxed ${cardClass}`}>
                        {optionIsCorrect ? "✅ " : optionIsWrongChosen ? "✗ " : "• "}
                        {q.options[oi]}
                        {oi === chosen && " (em chọn)"}
                      </li>
                    );
                  })}
                </ul>
                {q.explanation && (
                  <p className="pretty mt-2.5 text-sm font-medium leading-relaxed text-ink-700">💡 {q.explanation}</p>
                )}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="pretty mt-3 text-sm font-medium text-ink-500">Thầy cô đã sửa câu hỏi sau khi em làm nên không hiện lại từng câu.</p>
      )}
    </div>
  );
}
