import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  Copy,
  GraduationCap,
  Maximize2,
  Minimize2,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiUrl } from '../lib/apiClient';
import {
  getSuggestedQuestions,
  inferLearningLevel,
  LEARNING_LEVEL_OPTIONS,
  parseInlineTokens,
  parseTutorMarkdown,
  tokenizePythonLine,
  type PythonTokenType,
  type TutorChatMessage,
  type TutorLearningLevel,
  type TutorSpeedMode,
} from '../lib/tutorMarkdown';

const STORAGE_HISTORY_KEY = 'codequest_ai_tutor_history_v1';
const STORAGE_LEVEL_KEY = 'codequest_ai_tutor_level_v1';

const PYTHON_TOKEN_CLASSES: Record<PythonTokenType, string> = {
  comment: 'text-slate-400 italic',
  string: 'text-[#5FFFA8]',
  keyword: 'text-[#F5C76B] font-semibold',
  builtin: 'text-sky-300',
  number: 'text-amber-300',
  plain: 'text-slate-100',
};

function readSavedHistory(): TutorChatMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(STORAGE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is TutorChatMessage =>
          Boolean(
            m &&
              typeof m === 'object' &&
              (m as TutorChatMessage).id &&
              ((m as TutorChatMessage).role === 'user' || (m as TutorChatMessage).role === 'model') &&
              typeof (m as TutorChatMessage).text === 'string'
          )
      )
      .slice(-24);
  } catch {
    return [];
  }
}

function writeSavedHistory(messages: TutorChatMessage[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(messages.slice(-24)));
  } catch {
    // Ignore sessionStorage quota issues
  }
}

function readSavedLevel(): TutorLearningLevel | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_LEVEL_KEY);
    if (!raw) return null;
    if (LEARNING_LEVEL_OPTIONS.some((o) => o.value === raw)) {
      return raw as TutorLearningLevel;
    }
    return null;
  } catch {
    return null;
  }
}

const InlineMarkdown: React.FC<{ text: string }> = ({ text }) => {
  const tokens = useMemo(() => parseInlineTokens(text), [text]);
  return (
    <>
      {tokens.map((tok, idx) => {
        if (tok.type === 'code') {
          return (
            <code
              key={idx}
              className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-[#0A1931] dark:text-[#5FFFA8] font-mono text-[0.82em]"
            >
              {tok.value}
            </code>
          );
        }
        if (tok.type === 'bold') {
          return (
            <strong key={idx} className="font-semibold text-[#0A1931] dark:text-white">
              {tok.value}
            </strong>
          );
        }
        return <React.Fragment key={idx}>{tok.value}</React.Fragment>;
      })}
    </>
  );
};

const CodeBlock: React.FC<{ language: string; content: string }> = ({ language, content }) => {
  const [copied, setCopied] = useState(false);
  const isPython = !language || language === 'py' || language === 'python' || language === 'python3';
  const lines = useMemo(() => content.split('\n'), [content]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="my-2 rounded-lg overflow-hidden border border-slate-700/80 bg-[#071122] text-slate-100">
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#0D1E3A] border-b border-slate-700/70">
        <span className="text-[11px] font-mono uppercase tracking-wider text-slate-300">
          {language || 'python'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300 hover:text-[#5FFFA8] transition-colors"
          aria-label="Copy code snippet"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#5FFFA8]" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-xs leading-relaxed font-mono">
        <code>
          {lines.map((line, lineIdx) => (
            <div key={lineIdx} className="min-h-[1.25em]">
              {isPython
                ? tokenizePythonLine(line).map((tok, tokIdx) => (
                    <span key={tokIdx} className={PYTHON_TOKEN_CLASSES[tok.type]}>
                      {tok.value}
                    </span>
                  ))
                : line}
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
};

const TutorMessageContent: React.FC<{ text: string }> = ({ text }) => {
  const blocks = useMemo(() => parseTutorMarkdown(text), [text]);

  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {blocks.map((block, idx) => {
        if (block.type === 'code') {
          return <CodeBlock key={idx} language={block.language} content={block.content} />;
        }
        if (block.type === 'heading') {
          return (
            <h4 key={idx} className="font-semibold text-[#0A1931] dark:text-[#F5C76B] text-sm pt-1">
              <InlineMarkdown text={block.text} />
            </h4>
          );
        }
        if (block.type === 'list') {
          const ListTag = block.ordered ? 'ol' : 'ul';
          return (
            <ListTag
              key={idx}
              className={`space-y-1 pl-5 ${block.ordered ? 'list-decimal' : 'list-disc'}`}
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="text-slate-700 dark:text-slate-200">
                  <InlineMarkdown text={item} />
                </li>
              ))}
            </ListTag>
          );
        }
        return (
          <p key={idx} className="whitespace-pre-wrap text-slate-700 dark:text-slate-200">
            <InlineMarkdown text={block.text} />
          </p>
        );
      })}
    </div>
  );
};

const VIEW_LABELS: Record<string, string> = {
  home: 'Home',
  academy: 'Academy Hub',
  zero: 'Python From Zero',
  map: 'Mission Map',
  curriculum: '30-Day Curriculum',
  lesson: 'Lesson Workspace',
  practice: 'Practice Arena',
  projects: 'Project Lab',
  mastery: 'Python Mastery',
  resources: 'Resources & Careers',
  sandbox: 'Python Sandbox',
  leaderboard: 'Leaderboard',
  dashboard: 'Student Dashboard',
  capstone: 'Day 30 Capstone',
  verify: 'Certificate Verification',
  admin: 'Admin Console',
};

export const AiTutorWidget: React.FC = () => {
  const {
    activeView,
    selectedDay,
    curriculum,
    progressMap,
    myLeaderboard,
    firebaseUser,
    isOnline,
    openAuthModal,
  } = useApp();

  const completedDaysCount = useMemo(
    () => Object.values(progressMap).filter((p) => p.status === 'completed').length,
    [progressMap]
  );

  const currentDay = useMemo(
    () => curriculum.find((d) => d.dayNumber === selectedDay) || null,
    [curriculum, selectedDay]
  );

  const inferredLevel = useMemo(
    () => inferLearningLevel(completedDaysCount, myLeaderboard?.totalXp ?? 0),
    [completedDaysCount, myLeaderboard?.totalXp]
  );

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<TutorChatMessage[]>(() => readSavedHistory());
  const [level, setLevel] = useState<TutorLearningLevel>(() => readSavedLevel() ?? inferredLevel);
  const [hasManualLevel, setHasManualLevel] = useState<boolean>(() => Boolean(readSavedLevel()));
  const [speedMode, setSpeedMode] = useState<TutorSpeedMode>('standard');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  // Sync automatic level with learner progress unless the learner picked one manually
  useEffect(() => {
    if (!hasManualLevel) {
      setLevel(inferredLevel);
    }
  }, [hasManualLevel, inferredLevel]);

  // Persist conversation history per browser session
  useEffect(() => {
    writeSavedHistory(messages);
  }, [messages]);

  // Auto-scroll to newest message or typing indicator
  useEffect(() => {
    if (!isOpen) return;
    const container = scrollRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, sending, isOpen]);

  // Focus composer when opening and close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 80);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  const suggestedQuestions = useMemo(
    () => getSuggestedQuestions(activeView, activeView === 'lesson' ? currentDay : null, completedDaysCount),
    [activeView, currentDay, completedDaysCount]
  );

  const contextSubtitle = useMemo(() => {
    if (activeView === 'lesson' && currentDay) {
      return `Day ${currentDay.dayNumber} · ${currentDay.title}`;
    }
    return VIEW_LABELS[activeView] || 'Code Quest Academy';
  }, [activeView, currentDay]);

  const handleLevelChange = (nextLevel: TutorLearningLevel) => {
    setLevel(nextLevel);
    setHasManualLevel(true);
    try {
      window.localStorage.setItem(STORAGE_LEVEL_KEY, nextLevel);
    } catch {
      // Ignore storage errors
    }
  };

  const handleClearConversation = () => {
    setMessages([]);
    setErrorMsg(null);
    setLastFailedPrompt(null);
    writeSavedHistory([]);
    inputRef.current?.focus();
  };

  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || sending) return;

      if (!isOnline) {
        setErrorMsg('You are currently offline. Reconnect to the internet to ask the AI Tutor.');
        setLastFailedPrompt(trimmed);
        return;
      }

      setErrorMsg(null);
      setLastFailedPrompt(null);

      const userMessage: TutorChatMessage = {
        id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        role: 'user',
        text: trimmed,
        createdAt: Date.now(),
      };

      const historyPayload = messages.slice(-10).map((m) => ({
        role: m.role,
        text: m.text,
      }));

      setMessages((prev) => [...prev, userMessage]);
      setInput('');
      setSending(true);

      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };

        if (firebaseUser) {
          const idToken = await firebaseUser.getIdToken();
          headers.Authorization = `Bearer ${idToken}`;
        }

        // Send strictly anonymous learning context — never email, name, uid, or personal data
        const learningContext = {
          activeView,
          currentDayNumber: activeView === 'lesson' && currentDay ? currentDay.dayNumber : undefined,
          currentDayTitle: activeView === 'lesson' && currentDay ? currentDay.title : undefined,
          currentModuleName: activeView === 'lesson' && currentDay ? currentDay.moduleName : undefined,
          completedDaysCount,
          totalDays: curriculum.length || 30,
          currentStreak: myLeaderboard?.currentStreak ?? 0,
        };

        const response = await fetch(apiUrl('/api/tutor/chat'), {
          method: 'POST',
          headers,
          body: JSON.stringify({
            message: trimmed,
            level,
            mode: speedMode,
            history: historyPayload,
            context: learningContext,
          }),
        });

        const payload = (await response.json().catch(() => ({}))) as {
          reply?: string;
          model?: string;
          error?: string;
          code?: string;
        };

        if (!response.ok || !payload.reply) {
          throw new Error(
            payload.error || 'The AI Tutor could not answer right now. Please try again in a moment.'
          );
        }

        const assistantMessage: TutorChatMessage = {
          id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          role: 'model',
          text: payload.reply,
          createdAt: Date.now(),
          model: payload.model,
        };

        setMessages((prev) => [...prev, assistantMessage]);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to reach the AI Tutor right now. Please try again.';
        setErrorMsg(message);
        setLastFailedPrompt(trimmed);
      } finally {
        setSending(false);
      }
    },
    [
      sending,
      isOnline,
      messages,
      firebaseUser,
      activeView,
      currentDay,
      completedDaysCount,
      curriculum.length,
      myLeaderboard?.currentStreak,
      level,
      speedMode,
    ]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  return (
    <div className="no-print">
      {/* Expandable AI Tutor Drawer / Panel */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="CODE QUEST AI Tutor"
          className={`fixed z-40 flex flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700/90 bg-white dark:bg-[#0B162C] shadow-2xl transition-all ${
            isExpanded
              ? 'bottom-20 right-4 sm:right-5 w-[min(640px,calc(100vw-2rem))] h-[min(760px,calc(100vh-6.5rem))]'
              : 'bottom-20 right-4 sm:right-5 w-[min(420px,calc(100vw-2rem))] h-[min(620px,calc(100vh-6.5rem))]'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#0A1931] text-white border-b border-slate-700/80">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#D4A84B] to-[#B8892B] text-[#0A1931] flex items-center justify-center shrink-0 shadow-sm">
                <Bot className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-bold tracking-tight truncate">CODE QUEST AI Tutor</h2>
                  <Sparkles className="w-3.5 h-3.5 text-[#5FFFA8] shrink-0" />
                </div>
                <p className="text-[11px] text-slate-300 truncate">{contextSubtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearConversation}
                  title="Clear conversation"
                  aria-label="Clear conversation"
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                title={isExpanded ? 'Compact size' : 'Expand window'}
                aria-label={isExpanded ? 'Compact AI Tutor window' : 'Expand AI Tutor window'}
                className="hidden sm:inline-flex p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close AI Tutor"
                aria-label="Close AI Tutor"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Learning Level & Speed Mode Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-slate-50 dark:bg-[#081224] border-b border-slate-200 dark:border-slate-800 text-xs">
            <label className="flex items-center gap-1.5 min-w-0">
              <GraduationCap className="w-3.5 h-3.5 text-[#D4A84B] shrink-0" />
              <span className="text-slate-500 dark:text-slate-400 font-medium">Level:</span>
              <select
                aria-label="Select learning level"
                value={level}
                onChange={(e) => handleLevelChange(e.target.value as TutorLearningLevel)}
                className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1E38] px-2 py-1 text-xs font-medium text-[#0A1931] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#D4A84B]"
              >
                {LEARNING_LEVEL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <div
              role="group"
              aria-label="Tutor response mode"
              className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1E38] p-0.5"
            >
              <button
                type="button"
                onClick={() => setSpeedMode('standard')}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors ${
                  speedMode === 'standard'
                    ? 'bg-[#0A1931] text-[#F5C76B] dark:bg-[#D4A84B] dark:text-[#0A1931]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0A1931] dark:hover:text-white'
                }`}
              >
                Tutor
              </button>
              <button
                type="button"
                onClick={() => setSpeedMode('fast')}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors ${
                  speedMode === 'fast'
                    ? 'bg-[#0A1931] text-[#5FFFA8] dark:bg-[#5FFFA8] dark:text-[#0A1931]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0A1931] dark:hover:text-white'
                }`}
              >
                <Zap className="w-3 h-3" />
                Fast
              </button>
            </div>
          </div>

          {/* Conversation Body */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {messages.length === 0 ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#0F1E38]/70 p-3.5 space-y-1.5">
                  <p className="text-sm font-semibold text-[#0A1931] dark:text-white">
                    Ask anything about Python
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    I adapt explanations to your{' '}
                    <span className="font-semibold text-[#0A1931] dark:text-[#F5C76B]">
                      {LEARNING_LEVEL_OPTIONS.find((o) => o.value === level)?.label}
                    </span>{' '}
                    level, debug tracebacks, explain code line by line, and guide you with hints before spoiling answers.
                  </p>
                  {!firebaseUser && (
                    <button
                      type="button"
                      onClick={openAuthModal}
                      className="mt-1 inline-flex items-center text-[11px] font-semibold text-[#B8892B] dark:text-[#F5C76B] hover:underline"
                    >
                      Sign in for higher free tutor limits & synced progress →
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Suggested questions
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {suggestedQuestions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        disabled={sending}
                        onClick={() => void sendMessage(q)}
                        className="text-left text-xs px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0F1E38]/60 hover:border-[#D4A84B] dark:hover:border-[#D4A84B] text-slate-700 dark:text-slate-200 transition-colors leading-snug"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 ${
                      msg.role === 'user'
                        ? 'bg-[#0A1931] text-white dark:bg-[#D4A84B] dark:text-[#0A1931] rounded-br-sm'
                        : 'bg-slate-100 dark:bg-[#112240] border border-slate-200/80 dark:border-slate-700/80 rounded-bl-sm'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                    ) : (
                      <TutorMessageContent text={msg.text} />
                    )}
                  </div>
                </div>
              ))
            )}

            {/* Typing Indicator */}
            {sending && (
              <div className="flex items-start" aria-live="polite" aria-label="AI Tutor is typing">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm bg-slate-100 dark:bg-[#112240] border border-slate-200/80 dark:border-slate-700/80 px-3.5 py-2.5">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-300">
                    Thinking
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D4A84B] animate-bounce [animation-delay:-0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D4A84B] animate-bounce [animation-delay:-0.1s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#5FFFA8] animate-bounce" />
                  </span>
                </div>
              </div>
            )}

            {/* Inline Error Banner */}
            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-rose-300 dark:border-rose-700/80 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200 space-y-2"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                  <span className="leading-relaxed">{errorMsg}</span>
                </div>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => void sendMessage(lastFailedPrompt)}
                    className="inline-flex items-center gap-1.5 font-semibold text-rose-700 dark:text-rose-300 hover:underline"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retry last question
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Input Composer */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#081224] space-y-1.5"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                rows={2}
                maxLength={2000}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={sending}
                placeholder="Ask a Python question, paste an error, or request a hint..."
                aria-label="Ask the CODE QUEST AI Tutor"
                className="flex-1 resize-none rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1E38] px-3 py-2 text-sm text-[#0A1931] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D4A84B] disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="h-10 w-10 shrink-0 rounded-xl bg-[#0A1931] dark:bg-[#D4A84B] text-white dark:text-[#0A1931] hover:opacity-95 disabled:opacity-40 flex items-center justify-center transition-opacity"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-0.5">
              <span>Enter to send · Shift+Enter for new line</span>
              {input.length > 1500 && (
                <span className={input.length >= 1950 ? 'text-rose-500 font-semibold' : ''}>
                  {input.length}/2000
                </span>
              )}
            </div>
          </form>
        </section>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close CODE QUEST AI Tutor' : 'Open CODE QUEST AI Tutor'}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-2xl px-4 py-3 bg-[#0A1931] dark:bg-[#D4A84B] text-white dark:text-[#0A1931] border border-[#D4A84B]/60 dark:border-[#F5C76B] shadow-xl hover:brightness-110 transition-all focus:outline-none focus:ring-2 focus:ring-[#5FFFA8] focus:ring-offset-2 dark:focus:ring-offset-[#060E1F]"
      >
        {isOpen ? (
          <>
            <X className="w-5 h-5" />
            <span className="text-sm font-bold hidden sm:inline">Close Tutor</span>
          </>
        ) : (
          <>
            <Bot className="w-5 h-5 text-[#5FFFA8] dark:text-[#0A1931]" />
            <span className="text-sm font-bold">AI Tutor</span>
          </>
        )}
      </button>
    </div>
  );
};
