import { describe, expect, it, vi } from 'vitest';
import {
  buildTutorSystemInstruction,
  generateTutorReply,
  TUTOR_MODELS,
  TutorApiError,
  validateTutorRequest,
} from '../lib/geminiTutor';
import {
  getSuggestedQuestions,
  inferLearningLevel,
  parseInlineTokens,
  parseTutorMarkdown,
  tokenizePythonLine,
  type TutorLearningLevel,
} from '../lib/tutorMarkdown';

describe('CODE QUEST Gemini AI Tutor — Validation, Privacy & Pedagogy', () => {
  it('validates requests, caps history at 12 turns, and strips PII fields from context', () => {
    const longHistory = Array.from({ length: 16 }, (_, idx) => ({
      role: idx % 2 === 0 ? 'user' : 'model',
      text: `Message ${idx}`,
    }));

    const validated = validateTutorRequest({
      message: '  How do Python dictionaries work?  ',
      level: 'elementary',
      mode: 'fast',
      history: longHistory,
      context: {
        activeView: 'lesson',
        currentDayNumber: 8,
        currentDayTitle: 'Dictionaries',
        completedDaysCount: 7,
        currentStreak: 4,
        // Attempted PII injection — must be dropped completely
        email: 'student@example.com',
        fullName: 'Ada Lovelace',
        uid: 'secret-uid-123',
      },
    });

    expect(validated.message).toBe('How do Python dictionaries work?');
    expect(validated.level).toBe('elementary');
    expect(validated.mode).toBe('fast');
    expect(validated.history).toHaveLength(12);
    expect(validated.context.currentDayNumber).toBe(8);
    expect(validated.context.currentDayTitle).toBe('Dictionaries');
    expect(validated.context.completedDaysCount).toBe(7);
    expect('email' in validated.context).toBe(false);
    expect('fullName' in validated.context).toBe(false);
    expect('uid' in validated.context).toBe(false);
  });

  it('rejects empty or oversized questions with TutorApiError(400)', () => {
    expect(() => validateTutorRequest({ message: '   ' })).toThrowError(TutorApiError);
    try {
      validateTutorRequest({ message: '' });
    } catch (err) {
      expect(err).toBeInstanceOf(TutorApiError);
      expect((err as TutorApiError).status).toBe(400);
    }

    expect(() => validateTutorRequest({ message: 'a'.repeat(2001) })).toThrowError(TutorApiError);
  });

  it('adapts system instructions across all 6 learning levels and enforces hint-first pedagogy', () => {
    const levels: TutorLearningLevel[] = [
      'absolute_beginner',
      'beginner',
      'elementary',
      'intermediate',
      'advanced',
      'professional',
    ];

    for (const lvl of levels) {
      const prompt = buildTutorSystemInstruction(lvl, {
        activeView: 'lesson',
        currentDayNumber: 5,
        currentDayTitle: 'Lists',
        completedDaysCount: 4,
        totalDays: 30,
        currentStreak: 3,
      });

      expect(prompt).toContain('CODE QUEST AI Tutor');
      expect(prompt).toContain('DO NOT immediately give away the complete final solution');
      expect(prompt).toContain('Day 5 — Lists');
      expect(prompt).toContain('4/30 days completed');
    }

    const absPrompt = buildTutorSystemInstruction('absolute_beginner', {});
    const proPrompt = buildTutorSystemInstruction('professional', {});
    expect(absPrompt).toContain('ABSOLUTE BEGINNER');
    expect(proPrompt).toContain('PROFESSIONAL developer');
    expect(absPrompt).not.toEqual(proPrompt);
  });

  it('routes standard mode to gemini-4-hydrogen and fast mode to gemini-3.1-flash-lite', async () => {
    const generateContent = vi.fn().mockResolvedValue({ text: 'Here is a hint: check your list index.' });
    const mockClient = { models: { generateContent } };

    const standardReq = validateTutorRequest({
      message: 'Why am I getting IndexError?',
      level: 'beginner',
      mode: 'standard',
    });
    const standardRes = await generateTutorReply(standardReq, mockClient);

    expect(standardRes.model).toBe(TUTOR_MODELS.standard);
    expect(standardRes.model).toBe('gemini-4-hydrogen');
    expect(standardRes.reply).toContain('hint');

    const fastReq = validateTutorRequest({
      message: 'Syntax for list slicing?',
      level: 'intermediate',
      mode: 'fast',
    });
    const fastRes = await generateTutorReply(fastReq, mockClient);

    expect(fastRes.model).toBe(TUTOR_MODELS.fast);
    expect(fastRes.model).toBe('gemini-3.1-flash-lite');
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it('maps upstream 429 quota errors cleanly without fabricating fake responses', async () => {
    const mockClient = {
      models: {
        generateContent: vi.fn().mockRejectedValue({ status: 429, message: 'RESOURCE_EXHAUSTED' }),
      },
    };

    const req = validateTutorRequest({ message: 'Explain loops', level: 'beginner' });
    await expect(generateTutorReply(req, mockClient)).rejects.toMatchObject({
      status: 429,
      code: 'GEMINI_QUOTA_EXCEEDED',
    });
  });

  it('retries transient upstream 5xx failures and succeeds when recovered', async () => {
    const generateContent = vi
      .fn()
      .mockRejectedValueOnce({ status: 503, message: 'Service temporarily unavailable' })
      .mockResolvedValueOnce({ text: 'A `for` loop iterates over each element in a sequence.' });

    const req = validateTutorRequest({ message: 'What is a for loop?', level: 'beginner' });
    const res = await generateTutorReply(req, { models: { generateContent } });

    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(res.reply).toContain('for');
  });
});

describe('CODE QUEST AI Tutor — Safe Markdown & Python Syntax Highlighting', () => {
  it('parses fenced Python code blocks, headings, lists, and inline formatting safely', () => {
    const md = [
      '### Tracing a loop',
      'Use `range(3)` to repeat **three times**:',
      '- Starts at `0`',
      '- Stops before `3`',
      '```python',
      '# Print numbers 0..2',
      'for i in range(3):',
      '    print("Step", i)',
      '```',
    ].join('\n');

    const blocks = parseTutorMarkdown(md);
    expect(blocks.map((b) => b.type)).toEqual(['heading', 'paragraph', 'list', 'code']);

    const codeBlock = blocks[3];
    expect(codeBlock.type).toBe('code');
    if (codeBlock.type === 'code') {
      expect(codeBlock.language).toBe('python');
      expect(codeBlock.content).toContain('for i in range(3):');
    }

    const inline = parseInlineTokens('Use `range(3)` to repeat **three times**:');
    expect(inline).toEqual([
      { type: 'text', value: 'Use ' },
      { type: 'code', value: 'range(3)' },
      { type: 'text', value: ' to repeat ' },
      { type: 'bold', value: 'three times' },
      { type: 'text', value: ':' },
    ]);
  });

  it('tokenizes Python syntax accurately for keywords, builtins, strings, numbers, and comments', () => {
    const tokens = tokenizePythonLine('for i in range(5): print("hi") # loop');
    expect(tokens.some((t) => t.type === 'keyword' && t.value === 'for')).toBe(true);
    expect(tokens.some((t) => t.type === 'builtin' && t.value === 'range')).toBe(true);
    expect(tokens.some((t) => t.type === 'number' && t.value === '5')).toBe(true);
    expect(tokens.some((t) => t.type === 'string' && t.value === '"hi"')).toBe(true);
    expect(tokens.some((t) => t.type === 'comment' && t.value === '# loop')).toBe(true);
  });

  it('infers learning level from progress and produces view-specific suggested questions', () => {
    expect(inferLearningLevel(0, 0)).toBe('absolute_beginner');
    expect(inferLearningLevel(3, 300)).toBe('beginner');
    expect(inferLearningLevel(10, 1400)).toBe('elementary');
    expect(inferLearningLevel(18, 2800)).toBe('intermediate');
    expect(inferLearningLevel(27, 4800)).toBe('advanced');

    const zeroPrompts = getSuggestedQuestions('zero', null, 0);
    expect(zeroPrompts.length).toBeGreaterThanOrEqual(4);
    expect(zeroPrompts[0].toLowerCase()).toContain('variable');
  });
});
