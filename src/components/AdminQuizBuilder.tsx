import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { CustomQuizRecord, QuizQuestion, QuizQuestionType } from '../types';

function createBlankQuestion(): QuizQuestion {
  return {
    id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: 'multiple_choice',
    question: '',
    codeSnippet: '',
    options: ['Option A', 'Option B', 'Option C', 'Option D'],
    correctIndex: 0,
    explanation: '',
  };
}

export const AdminQuizBuilder: React.FC = () => {
  const { customQuizzes, saveCustomQuiz, deleteCustomQuiz, curriculum } = useApp();

  const [scopeType, setScopeType] = useState<'day' | 'practice'>('day');
  const [dayNumber, setDayNumber] = useState<number>(1);
  const [quizId, setQuizId] = useState<string>('day_1_quiz');
  const [title, setTitle] = useState<string>('Day 1 Custom Python Quiz');
  const [description, setDescription] = useState<string>('Test your Day 1 Python fundamentals.');
  const [passingScore, setPassingScore] = useState<number>(70);
  const [xpReward, setXpReward] = useState<number>(60);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number>(0);
  const [questions, setQuestions] = useState<QuizQuestion[]>([createBlankQuestion()]);
  const [previewMode, setPreviewMode] = useState(false);

  const loadExistingQuiz = (q: CustomQuizRecord) => {
    setScopeType(q.scopeType);
    setDayNumber(q.dayNumber);
    setQuizId(q.id);
    setTitle(q.title);
    setDescription(q.description);
    setPassingScore(q.passingScore);
    setXpReward(q.xpReward);
    setTimeLimitMinutes(q.timeLimitMinutes || 0);
    setQuestions(q.questions.length ? q.questions : [createBlankQuestion()]);
    setPreviewMode(false);
  };

  const loadDefaultDayQuestions = (dayNum: number) => {
    const day = curriculum.find((d) => d.dayNumber === dayNum);
    if (!day) return;
    setScopeType('day');
    setDayNumber(dayNum);
    setQuizId(`day_${dayNum}_quiz`);
    setTitle(`Day ${dayNum} · ${day.title} Quiz`);
    setDescription(`Knowledge assessment for Day ${dayNum}: ${day.title}`);
    setQuestions(
      day.quiz.map((q) => ({
        ...q,
        type: q.type || 'multiple_choice',
        codeSnippet: q.codeSnippet || '',
      }))
    );
  };

  const updateQuestion = (index: number, patch: Partial<QuizQuestion>) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== index) return q;
        const next = { ...q, ...patch };
        if (patch.type === 'true_false') {
          next.options = ['True', 'False'];
          if (next.correctIndex > 1) next.correctIndex = 0;
        } else if (patch.type && next.options.length < 3) {
          next.options = ['Option A', 'Option B', 'Option C', 'Option D'];
        }
        return next;
      })
    );
  };

  const moveQuestion = (index: number, dir: -1 | 1) => {
    setQuestions((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedQuestions = questions.filter((q) => q.question.trim().length > 0);
    if (cleanedQuestions.length === 0) return;

    const finalId =
      scopeType === 'day'
        ? `day_${dayNumber}_quiz`
        : quizId.trim().replace(/[^a-zA-Z0-9_-]/g, '_') || `practice_quiz_${Date.now()}`;

    await saveCustomQuiz({
      id: finalId,
      scopeType,
      dayNumber: scopeType === 'day' ? dayNumber : 0,
      title: title.trim() || 'Custom Python Quiz',
      description: description.trim(),
      passingScore: Math.max(10, Math.min(100, Number(passingScore) || 70)),
      xpReward: Math.max(10, Math.min(500, Number(xpReward) || 60)),
      timeLimitMinutes: Math.max(0, Math.min(120, Number(timeLimitMinutes) || 0)),
      questions: cleanedQuestions,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Saved Custom Quizzes Sidebar */}
      <div className="lg:col-span-4 space-y-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-[#0A1931] dark:text-white">
              Published Custom Quizzes ({customQuizzes.length})
            </h3>
            <button
              type="button"
              onClick={() => {
                setScopeType('practice');
                setDayNumber(0);
                setQuizId(`practice_quiz_${Date.now()}`);
                setTitle('New Practice Speed Quiz');
                setDescription('Multi-topic Python assessment');
                setQuestions([createBlankQuestion()]);
                setPreviewMode(false);
              }}
              className="px-2.5 py-1 rounded-lg bg-[#D4A84B] text-[#060E1F] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New
            </button>
          </div>

          {customQuizzes.length === 0 ? (
            <p className="text-xs text-slate-500">
              No custom quizzes published yet. Load any day below or create a new Practice Arena quiz.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {customQuizzes.map((qz) => (
                <div
                  key={qz.id}
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => loadExistingQuiz(qz)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-[#0A1931] dark:text-white truncate">
                      {qz.title}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {qz.scopeType === 'day' ? `Day ${qz.dayNumber}` : 'Practice Arena'} ·{' '}
                      {qz.questions.length} Qs · +{qz.xpReward} XP
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteCustomQuiz(qz.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                    title="Delete custom quiz"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Clone & Customize an Existing Day Quiz
            </label>
            <select
              value={dayNumber}
              onChange={(e) => loadDefaultDayQuestions(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs"
            >
              {curriculum.map((d) => (
                <option key={d.dayNumber} value={d.dayNumber}>
                  Day {String(d.dayNumber).padStart(2, '0')} · {d.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Quiz Builder Form / Live Preview */}
      <form
        onSubmit={(e) => void handleSave(e)}
        className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <h2 className="font-display text-lg font-bold text-[#0A1931] dark:text-white">
            Quiz Builder Studio
          </h2>
          <button
            type="button"
            onClick={() => setPreviewMode((v) => !v)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            {previewMode ? 'Back to Editor' : 'Preview Quiz'}
          </button>
        </div>

        {previewMode ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#071022] border border-slate-200 dark:border-slate-800">
              <h3 className="font-display font-bold text-lg text-[#0A1931] dark:text-white">
                {title}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Pass: {passingScore}% · Reward: +{xpReward} XP
                {timeLimitMinutes > 0 ? ` · Timer: ${timeLimitMinutes} min` : ' · Untimed'}
              </p>
            </div>
            {questions.map((q, idx) => (
              <div
                key={q.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5"
              >
                <p className="text-sm font-semibold text-[#0A1931] dark:text-white">
                  {idx + 1}. {q.question || '(Untitled question)'}
                </p>
                {q.codeSnippet && (
                  <pre className="p-3 rounded-lg bg-[#050B18] font-mono text-xs text-[#5FFFA8]">
                    {q.codeSnippet}
                  </pre>
                )}
                <ul className="space-y-1 text-xs">
                  {q.options.map((opt, oIdx) => (
                    <li
                      key={oIdx}
                      className={`px-3 py-1.5 rounded border ${
                        oIdx === q.correctIndex
                          ? 'border-emerald-500 text-emerald-700 dark:text-[#5FFFA8] font-semibold'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {opt} {oIdx === q.correctIndex ? ' (Correct Answer)' : ''}
                    </li>
                  ))}
                </ul>
                {q.explanation && (
                  <p className="text-xs text-slate-500">Explanation: {q.explanation}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="text-xs text-slate-500">Target Area</label>
                <select
                  value={scopeType}
                  onChange={(e) => setScopeType(e.target.value as 'day' | 'practice')}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs"
                >
                  <option value="day">30-Day Lesson Quiz</option>
                  <option value="practice">Practice Arena Quiz</option>
                </select>
              </div>

              {scopeType === 'day' && (
                <div>
                  <label className="text-xs text-slate-500">Day (1–30)</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={dayNumber}
                    onChange={(e) => setDayNumber(Number(e.target.value))}
                    className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs font-mono"
                  />
                </div>
              )}

              <div>
                <label className="text-xs text-slate-500">Passing Score (%)</label>
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={passingScore}
                  onChange={(e) => setPassingScore(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs font-mono"
                />
              </div>

              <div>
                <label className="text-xs text-slate-500">XP Reward</label>
                <input
                  type="number"
                  min={10}
                  max={500}
                  value={xpReward}
                  onChange={(e) => setXpReward(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs font-mono"
                />
              </div>

              <div>
                <label className="text-xs text-slate-500">Time Limit (min, 0=none)</label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={timeLimitMinutes}
                  onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-500">Quiz Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-slate-500">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071022] text-sm"
                />
              </div>
            </div>

            {/* Questions List */}
            <div className="space-y-4">
              {questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#071022] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-mono font-semibold text-[#B48425] dark:text-[#E4BA5E]">
                      Question #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={q.type || 'multiple_choice'}
                        onChange={(e) =>
                          updateQuestion(idx, { type: e.target.value as QuizQuestionType })
                        }
                        className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1730] text-xs"
                      >
                        <option value="multiple_choice">Multiple Choice</option>
                        <option value="true_false">True / False</option>
                        <option value="code_output">Code Output</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => moveQuestion(idx, -1)}
                        className="p-1 text-slate-400 hover:text-white"
                        title="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveQuestion(idx, 1)}
                        className="p-1 text-slate-400 hover:text-white"
                        title="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setQuestions((prev) =>
                            prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
                          )
                        }
                        className="p-1 text-slate-400 hover:text-rose-500"
                        title="Delete question"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    required
                    value={q.question}
                    onChange={(e) => updateQuestion(idx, { question: e.target.value })}
                    placeholder="Question prompt..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1730] text-sm"
                  />

                  {q.type === 'code_output' && (
                    <textarea
                      rows={3}
                      value={q.codeSnippet || ''}
                      onChange={(e) => updateQuestion(idx, { codeSnippet: e.target.value })}
                      placeholder="Optional Python code snippet shown to students..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#050B18] font-mono text-xs text-[#5FFFA8]"
                    />
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => (
                      <div key={oIdx} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`correct_${q.id}`}
                          checked={q.correctIndex === oIdx}
                          onChange={() => updateQuestion(idx, { correctIndex: oIdx })}
                          className="accent-[#D4A84B]"
                          title="Mark as correct option"
                        />
                        <input
                          type="text"
                          value={opt}
                          disabled={q.type === 'true_false'}
                          onChange={(e) => {
                            const copy = [...q.options];
                            copy[oIdx] = e.target.value;
                            updateQuestion(idx, { options: copy });
                          }}
                          className="flex-1 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1730] text-xs"
                        />
                      </div>
                    ))}
                  </div>

                  <input
                    type="text"
                    value={q.explanation}
                    onChange={(e) => updateQuestion(idx, { explanation: e.target.value })}
                    placeholder="Explanation shown after student submits..."
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1730] text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setQuestions((prev) => [...prev, createBlankQuestion()])}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Question
              </button>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#D4A84B] hover:bg-[#E4BA5E] text-[#060E1F] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" /> Save & Publish Quiz
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
};
