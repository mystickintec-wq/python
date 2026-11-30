import type { AppView, LessonDay } from '../types';

export type TutorLearningLevel =
  | 'absolute_beginner'
  | 'beginner'
  | 'elementary'
  | 'intermediate'
  | 'advanced'
  | 'professional';

export type TutorSpeedMode = 'standard' | 'fast';

export interface TutorChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  createdAt: number;
  model?: string;
}

export interface LearningLevelOption {
  value: TutorLearningLevel;
  label: string;
  shortLabel: string;
  description: string;
}

export const LEARNING_LEVEL_OPTIONS: LearningLevelOption[] = [
  {
    value: 'absolute_beginner',
    label: 'Absolute Beginner',
    shortLabel: 'Absolute Beginner',
    description: 'Zero coding background — plain English analogies and tiny step-by-step examples',
  },
  {
    value: 'beginner',
    label: 'Beginner',
    shortLabel: 'Beginner',
    description: 'Variables, loops, and functions with gentle guided hints',
  },
  {
    value: 'elementary',
    label: 'Elementary',
    shortLabel: 'Elementary',
    description: 'Data structures, strings, files, and clean problem decomposition',
  },
  {
    value: 'intermediate',
    label: 'Intermediate',
    shortLabel: 'Intermediate',
    description: 'OOP, comprehensions, modules, debugging, and Pythonic idioms',
  },
  {
    value: 'advanced',
    label: 'Advanced',
    shortLabel: 'Advanced',
    description: 'Architecture, testing, performance, typing, and edge-case analysis',
  },
  {
    value: 'professional',
    label: 'Professional',
    shortLabel: 'Professional',
    description: 'Production-grade patterns, maintainability, concurrency, and design trade-offs',
  },
];

export function inferLearningLevel(completedDaysCount: number, totalXp: number): TutorLearningLevel {
  if (completedDaysCount >= 26 || totalXp >= 4500) return 'advanced';
  if (completedDaysCount >= 16 || totalXp >= 2500) return 'intermediate';
  if (completedDaysCount >= 8 || totalXp >= 1100) return 'elementary';
  if (completedDaysCount >= 2 || totalXp >= 250) return 'beginner';
  return 'absolute_beginner';
}

export function getSuggestedQuestions(
  activeView: AppView,
  currentDay?: LessonDay | null,
  completedDaysCount = 0
): string[] {
  if (activeView === 'lesson' && currentDay) {
    return [
      `Explain Day ${currentDay.dayNumber} (${currentDay.title}) in simple terms with a small example.`,
      `Give me a hint for the Day ${currentDay.dayNumber} coding challenge without giving away the full answer.`,
      `Create a quick practice question to test my understanding of ${currentDay.title}.`,
      `What common Python mistakes should I watch out for in ${currentDay.title}?`,
    ];
  }

  if (activeView === 'projects' || activeView === 'capstone') {
    return [
      'Help me break my Python project into small, testable milestones.',
      'How do I structure functions and modules cleanly in a Python project?',
      'What edge cases should I test before submitting my project?',
      'Explain how to debug a Python traceback step by step.',
    ];
  }

  if (activeView === 'practice') {
    return [
      'Give me a beginner-friendly Python practice problem with a hidden hint.',
      'Explain the difference between a list, tuple, set, and dictionary.',
      'Walk me through how to trace a for-loop line by line.',
      'Help me understand why I keep getting an IndexError or TypeError.',
    ];
  }

  if (activeView === 'mastery') {
    return [
      'Explain Python decorators and generators with practical examples.',
      'When should I use a dataclass vs a regular class in Python?',
      'How do list comprehensions compare to generator expressions for memory?',
      'Give me an intermediate refactoring challenge to practice Pythonic code.',
    ];
  }

  if (activeView === 'zero') {
    return [
      'What is a variable in Python? Explain it like I am completely new to coding.',
      'How does Python run my code from top to bottom?',
      'Explain print(), input(), and strings with a 3-line example.',
      'Give me my very first tiny Python warm-up exercise.',
    ];
  }

  const nextRecommendation =
    completedDaysCount > 0
      ? `I have completed ${completedDaysCount} of 30 days. What should I focus on next?`
      : 'Where should I start in Code Quest as a new Python learner?';

  return [
    nextRecommendation,
    'Explain Python functions and return values line by line.',
    'Help me understand common Python error messages like SyntaxError and TypeError.',
    'Generate a short Python practice question matched to my level.',
  ];
}

// ── Safe Markdown Block & Inline Parsers (Zero raw HTML / dangerouslySetInnerHTML) ──

export type MarkdownBlock =
  | { type: 'code'; language: string; content: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string };

export function parseTutorMarkdown(rawText: string): MarkdownBlock[] {
  const text = rawText.replace(/\r\n/g, '\n').trim();
  if (!text) return [];

  const blocks: MarkdownBlock[] = [];
  const fenceRegex = /```([a-zA-Z0-9_+-]*)\n?([\s\S]*?)```/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const pushProseSegment = (segment: string) => {
    const lines = segment.split('\n');
    let paragraphLines: string[] = [];
    let listItems: string[] = [];
    let listOrdered = false;

    const flushParagraph = () => {
      const joined = paragraphLines.join('\n').trim();
      if (joined) {
        blocks.push({ type: 'paragraph', text: joined });
      }
      paragraphLines = [];
    };

    const flushList = () => {
      if (listItems.length > 0) {
        blocks.push({ type: 'list', ordered: listOrdered, items: [...listItems] });
      }
      listItems = [];
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        flushParagraph();
        flushList();
        continue;
      }

      const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
      if (headingMatch) {
        flushParagraph();
        flushList();
        blocks.push({ type: 'heading', text: headingMatch[1].trim() });
        continue;
      }

      const ulMatch = line.match(/^[-*•]\s+(.+)$/);
      if (ulMatch) {
        flushParagraph();
        if (listItems.length > 0 && listOrdered) {
          flushList();
        }
        listOrdered = false;
        listItems.push(ulMatch[1].trim());
        continue;
      }

      const olMatch = line.match(/^\d+[.)]\s+(.+)$/);
      if (olMatch) {
        flushParagraph();
        if (listItems.length > 0 && !listOrdered) {
          flushList();
        }
        listOrdered = true;
        listItems.push(olMatch[1].trim());
        continue;
      }

      flushList();
      paragraphLines.push(rawLine.trimEnd());
    }

    flushParagraph();
    flushList();
  };

  while ((match = fenceRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      pushProseSegment(text.slice(lastIndex, match.index));
    }
    const language = (match[1] || 'python').trim().toLowerCase();
    const content = match[2].replace(/\n$/, '');
    blocks.push({ type: 'code', language, content });
    lastIndex = fenceRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    pushProseSegment(text.slice(lastIndex));
  }

  return blocks;
}

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'code'; value: string }
  | { type: 'bold'; value: string };

export function parseInlineTokens(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const regex = /(`[^`\n]+`|\*\*[^*\n]+\*\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push({ type: 'code', value: token.slice(1, -1) });
    } else if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push({ type: 'bold', value: token.slice(2, -2) });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return tokens;
}

// ── Lightweight Safe Python Syntax Tokenizer ────────────────────────────────

export type PythonTokenType = 'comment' | 'string' | 'keyword' | 'builtin' | 'number' | 'plain';

export interface PythonToken {
  type: PythonTokenType;
  value: string;
}

const PYTHON_KEYWORDS = new Set([
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class',
  'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global',
  'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise',
  'return', 'try', 'while', 'with', 'yield', 'match', 'case',
]);

const PYTHON_BUILTINS = new Set([
  'print', 'len', 'range', 'int', 'float', 'str', 'bool', 'list', 'dict', 'set', 'tuple',
  'input', 'type', 'isinstance', 'enumerate', 'zip', 'map', 'filter', 'sum', 'min', 'max',
  'sorted', 'abs', 'round', 'open', 'super', 'self', 'Exception', 'ValueError', 'TypeError',
  'KeyError', 'IndexError', 'ZeroDivisionError',
]);

export function tokenizePythonLine(line: string): PythonToken[] {
  const tokens: PythonToken[] = [];
  const regex = /(#.*$|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'plain', value: line.slice(lastIndex, match.index) });
    }
    const val = match[0];
    if (val.startsWith('#')) {
      tokens.push({ type: 'comment', value: val });
    } else if (val.startsWith('"') || val.startsWith("'")) {
      tokens.push({ type: 'string', value: val });
    } else if (/^\d/.test(val)) {
      tokens.push({ type: 'number', value: val });
    } else if (PYTHON_KEYWORDS.has(val)) {
      tokens.push({ type: 'keyword', value: val });
    } else if (PYTHON_BUILTINS.has(val)) {
      tokens.push({ type: 'builtin', value: val });
    } else {
      tokens.push({ type: 'plain', value: val });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: 'plain', value: line.slice(lastIndex) });
  }

  return tokens.length > 0 ? tokens : [{ type: 'plain', value: '' }];
}
