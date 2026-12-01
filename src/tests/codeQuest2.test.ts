import { describe, expect, it, vi } from 'vitest';
import {
  getPublicExamDetail,
  gradeExamSubmission,
  listPublicExams,
} from '../lib/examEngine';
import {
  generateLearningRecommendations,
  reviewPythonCode,
  TutorApiError,
  validateCodeReviewRequest,
  validateRecommendationRequest,
} from '../lib/geminiTutor';
import {
  applyPythonCompletion,
  computeAutoIndentOnEnter,
  explainPythonErrorForBeginners,
  extractPythonErrorLine,
  getPythonCompletions,
} from '../lib/pythonIdeHelpers';

describe('Smart 6-Level Examination Engine', () => {
  it('exposes all 6 progressive Python levels without leaking answers or hidden tests', () => {
    const exams = listPublicExams();
    expect(exams).toHaveLength(6);
    expect(exams.map((e) => e.level)).toEqual([
      'absolute_beginner',
      'beginner',
      'elementary',
      'intermediate',
      'advanced',
      'professional',
    ]);

    for (const summary of exams) {
      const detail = getPublicExamDetail(summary.id);
      expect(detail).not.toBeNull();
      expect(detail?.questions.length).toBeGreaterThanOrEqual(4);
      for (const q of detail!.questions) {
        expect('correctIndex' in q).toBe(false);
        expect('codeTests' in q).toBe(false);
        expect('explanation' in q).toBe(false);
      }
    }
  });

  it('grades objective and isolated Python code-writing questions accurately and signs passing proofs', async () => {
    const result = await gradeExamSubmission({
      examId: 'exam_absolute_beginner',
      durationSeconds: 185,
      uid: 'student-test-uid-001',
      answers: [
        { questionId: 'ab_q1', selectedIndex: 1 },
        { questionId: 'ab_q2', selectedIndex: 1 },
        { questionId: 'ab_q3', selectedIndex: 0 },
        { questionId: 'ab_q4', selectedIndex: 0 },
        {
          questionId: 'ab_q5',
          code: 'def greet_learner(name):\n    return f"Welcome to Python, {name}!"\n',
        },
      ],
    });

    expect(result).not.toBeNull();
    expect(result!.passed).toBe(true);
    expect(result!.percentage).toBe(100);
    expect(result!.xpAwarded).toBeGreaterThan(0);
    expect(result!.weakTopics).toEqual([]);
    expect(result!.verificationSignature).toMatch(/^[a-f0-9]{64}$/);
  });

  it('identifies weak topics and fails hardcoding or wrong answers without signing proof', async () => {
    const result = await gradeExamSubmission({
      examId: 'exam_absolute_beginner',
      durationSeconds: 90,
      uid: 'student-test-uid-002',
      answers: [
        { questionId: 'ab_q1', selectedIndex: 0 }, // wrong (Variables)
        { questionId: 'ab_q2', selectedIndex: 0 }, // wrong (Data Types)
        { questionId: 'ab_q3', selectedIndex: 1 }, // wrong (Arithmetic)
        { questionId: 'ab_q4', selectedIndex: 0 }, // right (Debugging)
        {
          questionId: 'ab_q5',
          code: 'def greet_learner(name):\n    return "Welcome to Python, Ada!"\n', // fails hidden test
        },
      ],
    });

    expect(result).not.toBeNull();
    expect(result!.passed).toBe(false);
    expect(result!.xpAwarded).toBe(0);
    expect(result!.verificationSignature).toBeUndefined();
    expect(result!.weakTopics).toContain('Variables');
    expect(result!.weakTopics).toContain('Strings');
  });
});

describe('Gemini AI Code Reviewer & Personalized Learning Engine', () => {
  it('validates code review requests and rejects empty or oversized payloads', () => {
    expect(() => validateCodeReviewRequest({ code: '   ' })).toThrowError(TutorApiError);
    expect(() => validateCodeReviewRequest({ code: 'x = 1\n'.repeat(2000) })).toThrowError(TutorApiError);

    const validated = validateCodeReviewRequest({
      code: 'def add(a, b):\n    return a + b',
      level: 'intermediate',
      goal: 'Sum two numbers',
      lastError: 'NameError: name x is not defined',
    });
    expect(validated.level).toBe('intermediate');
    expect(validated.goal).toBe('Sum two numbers');
  });

  it('parses structured JSON AI code review feedback cleanly using free-tier model', async () => {
    const mockClient = {
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            summary: 'This function sums a list of numbers using a loop.',
            errorsAndBugs: ['Returns 0 if the input is None instead of guarding against it.'],
            readabilityFeedback: ['Use a descriptive parameter name such as `numbers`.'],
            bestPractices: ['Consider Python built-in `sum()` for readability.'],
            complexityAnalysis: 'O(n) time and O(1) extra space.',
            alternativeApproach: 'You can accumulate values using Python built-in aggregation helpers.',
            nextHint: 'Test your function with an empty list `[]` to verify the base case.',
          }),
        }),
      },
    };

    const review = await reviewPythonCode(
      { code: 'def total(nums):\n    s = 0\n    for n in nums:\n        s += n\n    return s', level: 'beginner' },
      mockClient
    );

    expect(review.model).toBe('gemini-4-hydrogen');
    expect(review.summary).toContain('sums a list');
    expect(review.errorsAndBugs).toHaveLength(1);
    expect(review.nextHint).toContain('empty list');
  });

  it('validates recommendation payloads and returns structured personalized study plans', async () => {
    const validated = validateRecommendationRequest({
      level: 'elementary',
      completedDaysCount: 9,
      currentStreak: 4,
      averageQuizScore: 76,
      codingPassRate: 82,
      strugglingTopics: ['Dictionaries', 'List Comprehensions'],
      recentPassedTopics: ['Loops', 'Strings'],
      completedProjectCount: 1,
    });
    expect(validated.completedDaysCount).toBe(9);
    expect(validated.strugglingTopics).toEqual(['Dictionaries', 'List Comprehensions']);

    const mockClient = {
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            learnerSummary: 'Strong loop fundamentals; next focus is dictionary lookups.',
            recommendedDifficulty: 'elementary',
            focusTopics: ['Dictionaries', 'List Comprehensions'],
            recommendedLessons: [
              { dayNumber: 8, title: 'Dictionaries', reason: 'Reinforces key/value lookup patterns.' },
            ],
            recommendedProject: {
              title: 'Contact Book CLI',
              difficulty: 'elementary',
              reason: 'Applies dictionary CRUD operations in a real mini-app.',
            },
            revisionExercise: {
              title: 'Word Frequency Counter',
              topic: 'Dictionaries',
              difficulty: 'elementary',
              prompt: 'Count how many times each word appears in a sentence.',
              starterCode: 'def count_words(sentence):\n    pass\n',
              hint: 'Use dict.get(word, 0) + 1 inside a loop.',
            },
          }),
        }),
      },
    };

    const plan = await generateLearningRecommendations(validated, mockClient);
    expect(plan.model).toBe('gemini-4-hydrogen');
    expect(plan.focusTopics).toContain('Dictionaries');
    expect(plan.revisionExercise.title).toBe('Word Frequency Counter');
  });
});

describe('Python IDE Helper Utilities', () => {
  it('extracts user-script line numbers from Python tracebacks and syntax errors', () => {
    const traceback =
      'Traceback (most recent call last):\n  File "<exec>", line 7, in <module>\n    print(total / 0)\nZeroDivisionError: division by zero';
    expect(extractPythonErrorLine(traceback)).toBe(7);
    expect(extractPythonErrorLine('SyntaxError: invalid syntax (line 3)')).toBe(3);
    expect(extractPythonErrorLine(null)).toBeNull();
  });

  it('produces beginner-friendly troubleshooting tips for common Python exceptions', () => {
    expect(explainPythonErrorForBeginners('IndentationError: expected an indented block')).toContain('4 spaces');
    expect(explainPythonErrorForBeginners('NameError: name "totl" is not defined')).toContain('spelling');
    expect(explainPythonErrorForBeginners('ZeroDivisionError: division by zero')).toContain('divisor != 0');
    expect(explainPythonErrorForBeginners("ModuleNotFoundError: No module named 'pandas'")).toContain('standard library');
    expect(explainPythonErrorForBeginners("UnboundLocalError: cannot access local variable 'count'")).toContain('Initialize');
    expect(explainPythonErrorForBeginners("FileNotFoundError: [Errno 2] No such file: 'notes.txt'")).toContain('open(');
    expect(explainPythonErrorForBeginners('Execution timed out after 4500ms')).toContain('infinite `while` loop');
    expect(explainPythonErrorForBeginners('Everything succeeded')).toBeNull();
  });

  it('computes smart Python auto-indentation after colons and preserves existing indentation', () => {
    const afterColon = computeAutoIndentOnEnter('def greet(name):', 16);
    expect(afterColon.nextCode).toBe('def greet(name):\n    ');
    expect(afterColon.nextCursor).toBe(21);

    const nestedBlock = computeAutoIndentOnEnter('    if x > 0: # check', 21);
    expect(nestedBlock.nextCode).toBe('    if x > 0: # check\n        ');

    const regularLine = computeAutoIndentOnEnter('    x = 10', 10);
    expect(regularLine.nextCode).toBe('    x = 10\n    ');
  });

  it('provides keyword, builtin, and dot-method Python completions and applies them cleanly', () => {
    const builtinMatches = getPythonCompletions('pri', 3);
    expect(builtinMatches.some((c) => c.label === 'print()')).toBe(true);

    const methodMatches = getPythonCompletions('items.ap', 8);
    expect(methodMatches.some((c) => c.label === '.append()')).toBe(true);

    const appendCand = methodMatches.find((c) => c.label === '.append()')!;
    const applied = applyPythonCompletion('items.ap', 8, appendCand);
    expect(applied.nextCode).toBe('items.append()');
    expect(applied.nextCursor).toBe('items.append('.length);
  });
});
