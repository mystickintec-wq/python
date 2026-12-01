export interface AutoIndentResult {
  nextCode: string;
  nextCursor: number;
}

export interface CompletionCandidate {
  label: string;
  insertText: string;
  kind: 'keyword' | 'builtin' | 'method' | 'snippet';
}

const PYTHON_COMPLETION_BANK: CompletionCandidate[] = [
  // Common Python keywords & snippets
  { label: 'def', insertText: 'def name(param):\n    ', kind: 'snippet' },
  { label: 'return', insertText: 'return ', kind: 'keyword' },
  { label: 'if', insertText: 'if condition:\n    ', kind: 'snippet' },
  { label: 'elif', insertText: 'elif condition:\n    ', kind: 'snippet' },
  { label: 'else', insertText: 'else:\n    ', kind: 'snippet' },
  { label: 'for', insertText: 'for item in items:\n    ', kind: 'snippet' },
  { label: 'while', insertText: 'while condition:\n    ', kind: 'snippet' },
  { label: 'class', insertText: 'class Name:\n    def __init__(self):\n        ', kind: 'snippet' },
  { label: 'import', insertText: 'import ', kind: 'keyword' },
  { label: 'from', insertText: 'from ', kind: 'keyword' },
  { label: 'try', insertText: 'try:\n    ', kind: 'snippet' },
  { label: 'except', insertText: 'except Exception as e:\n    ', kind: 'snippet' },
  { label: 'with', insertText: 'with open("file.txt") as f:\n    ', kind: 'snippet' },
  { label: 'lambda', insertText: 'lambda x: ', kind: 'keyword' },
  { label: 'True', insertText: 'True', kind: 'keyword' },
  { label: 'False', insertText: 'False', kind: 'keyword' },
  { label: 'None', insertText: 'None', kind: 'keyword' },
  // Built-in functions
  { label: 'print()', insertText: 'print()', kind: 'builtin' },
  { label: 'input()', insertText: 'input()', kind: 'builtin' },
  { label: 'len()', insertText: 'len()', kind: 'builtin' },
  { label: 'range()', insertText: 'range()', kind: 'builtin' },
  { label: 'enumerate()', insertText: 'enumerate()', kind: 'builtin' },
  { label: 'sorted()', insertText: 'sorted()', kind: 'builtin' },
  { label: 'sum()', insertText: 'sum()', kind: 'builtin' },
  { label: 'min()', insertText: 'min()', kind: 'builtin' },
  { label: 'max()', insertText: 'max()', kind: 'builtin' },
  { label: 'round()', insertText: 'round()', kind: 'builtin' },
  { label: 'abs()', insertText: 'abs()', kind: 'builtin' },
  { label: 'int()', insertText: 'int()', kind: 'builtin' },
  { label: 'float()', insertText: 'float()', kind: 'builtin' },
  { label: 'str()', insertText: 'str()', kind: 'builtin' },
  { label: 'list()', insertText: 'list()', kind: 'builtin' },
  { label: 'dict()', insertText: 'dict()', kind: 'builtin' },
  { label: 'set()', insertText: 'set()', kind: 'builtin' },
  { label: 'tuple()', insertText: 'tuple()', kind: 'builtin' },
  { label: 'zip()', insertText: 'zip()', kind: 'builtin' },
  { label: 'isinstance()', insertText: 'isinstance()', kind: 'builtin' },
  { label: 'any()', insertText: 'any()', kind: 'builtin' },
  { label: 'all()', insertText: 'all()', kind: 'builtin' },
];

const PYTHON_METHOD_BANK: CompletionCandidate[] = [
  { label: '.append()', insertText: '.append()', kind: 'method' },
  { label: '.extend()', insertText: '.extend()', kind: 'method' },
  { label: '.pop()', insertText: '.pop()', kind: 'method' },
  { label: '.sort()', insertText: '.sort()', kind: 'method' },
  { label: '.strip()', insertText: '.strip()', kind: 'method' },
  { label: '.lower()', insertText: '.lower()', kind: 'method' },
  { label: '.upper()', insertText: '.upper()', kind: 'method' },
  { label: '.split()', insertText: '.split()', kind: 'method' },
  { label: '.join()', insertText: '.join()', kind: 'method' },
  { label: '.replace()', insertText: '.replace()', kind: 'method' },
  { label: '.startswith()', insertText: '.startswith()', kind: 'method' },
  { label: '.endswith()', insertText: '.endswith()', kind: 'method' },
  { label: '.get()', insertText: '.get()', kind: 'method' },
  { label: '.items()', insertText: '.items()', kind: 'method' },
  { label: '.keys()', insertText: '.keys()', kind: 'method' },
  { label: '.values()', insertText: '.values()', kind: 'method' },
  { label: '.update()', insertText: '.update()', kind: 'method' },
  { label: '.add()', insertText: '.add()', kind: 'method' },
  { label: '.count()', insertText: '.count()', kind: 'method' },
  { label: '.index()', insertText: '.index()', kind: 'method' },
];

/**
 * Extracts the 1-based Python line number from a traceback or syntax error message.
 * Prefers user-code frames (`<exec>`, `<string>`, `<module>`, `student.py`, `main.py`).
 */
export function extractPythonErrorLine(errorText: string | null | undefined): number | null {
  if (!errorText || typeof errorText !== 'string') return null;

  // Prefer user-script frames when multiple lines appear in a traceback
  const userFrameMatches = [
    ...errorText.matchAll(/File\s+"(?:<exec>|<string>|[^"]*student[^"]*|[^"]*main\.py)",\s+line\s+(\d+)/gi),
  ];
  if (userFrameMatches.length > 0) {
    const lastMatch = userFrameMatches[userFrameMatches.length - 1];
    const parsed = Number(lastMatch[1]);
    if (Number.isInteger(parsed) && parsed > 0) return parsed;
  }

  // Fallback to the last "line N" occurrence in the error message
  const genericMatches = [...errorText.matchAll(/\bline\s+(\d+)\b/gi)];
  if (genericMatches.length > 0) {
    const lastMatch = genericMatches[genericMatches.length - 1];
    const parsed = Number(lastMatch[1]);
    if (Number.isInteger(parsed) && parsed > 0) return parsed;
  }

  return null;
}

/**
 * Translates common Python exception types into clear, beginner-friendly troubleshooting tips.
 */
export function explainPythonErrorForBeginners(errorText: string | null | undefined): string | null {
  if (!errorText || typeof errorText !== 'string') return null;

  if (/IndentationError|TabError/i.test(errorText)) {
    return 'Python uses indentation (4 spaces) to group code blocks. Check that every line inside your if/for/def block lines up consistently and click Format to convert tabs to spaces.';
  }
  if (/SyntaxError/i.test(errorText)) {
    return 'Python could not read the grammar of this line. Check for a missing colon (:) after if/for/while/def, unclosed quotes (" or \'), or a missing closing parenthesis ).';
  }
  if (/NameError/i.test(errorText)) {
    return 'You referenced a variable or function name before defining it — or there is a small spelling/capitalization typo (Python is case-sensitive).';
  }
  if (/TypeError/i.test(errorText)) {
    return 'An operation combined incompatible data types (for example adding a string and an integer, or calling a function with the wrong number of arguments). Use int() or str() to convert when needed.';
  }
  if (/IndexError/i.test(errorText)) {
    return 'Your code tried to access a list or string index that is past the end. Remember Python starts counting at 0, so the last item is at index len(items) - 1 (or -1).';
  }
  if (/KeyError/i.test(errorText)) {
    return 'That key does not exist in the dictionary yet. Use my_dict.get("key", default) or check `if "key" in my_dict:` before reading it.';
  }
  if (/ZeroDivisionError/i.test(errorText)) {
    return 'Your program divided by zero. Guard the calculation with `if divisor != 0:` before dividing.';
  }
  if (/ValueError/i.test(errorText)) {
    return 'A function received the right type of value, but an invalid content (for example int("hello") or unpacking the wrong number of items).';
  }
  if (/AttributeError/i.test(errorText)) {
    return 'That method or property does not exist on this object type (for instance calling .append() on a string or None). Print type(value) to inspect what you actually have.';
  }
  if (/RecursionError/i.test(errorText)) {
    return 'A recursive function called itself too many times without reaching a base case. Check your stopping condition.';
  }
  if (/AssertionError/i.test(errorText)) {
    return 'One of the automated checks got a different return value or output than expected. Compare your function return value (using `return`, not just `print`) with the test expectation.';
  }
  if (/ModuleNotFoundError|ImportError/i.test(errorText)) {
    return 'Python could not find that module or symbol. Check the spelling of the import name, and remember the browser sandbox includes the Python standard library (like math, random, json, datetime, collections) rather than external pip packages.';
  }
  if (/UnboundLocalError/i.test(errorText)) {
    return 'A variable was read inside a function before it was assigned a local value. Initialize the variable before modifying it (e.g. `total = 0` before `total += x`) or pass it in as a function parameter.';
  }
  if (/FileNotFoundError/i.test(errorText)) {
    return 'Python could not locate the file path you tried to open. Double-check the filename spelling, or create the file with `open("name.txt", "w")` before reading it back.';
  }
  if (/StopIteration/i.test(errorText)) {
    return 'An iterator or generator reached its end and had no more items to return with `next()`. Use a `for` loop or pass a default fallback like `next(it, None)`.';
  }
  if (/OverflowError/i.test(errorText)) {
    return 'A floating-point calculation produced a number too large for Python to represent. Check for accidental huge exponents or runaway multiplication inside a loop.';
  }
  if (/TimeoutError|timed out|execution time limit/i.test(errorText)) {
    return 'Your program took too long to finish — usually caused by an infinite `while` loop whose condition never becomes False. Make sure your loop counter or exit condition updates on every pass.';
  }

  return null;
}

/**
 * Computes smart Python auto-indentation when pressing Enter:
 * - Preserves the current line's leading whitespace.
 * - Adds 4 spaces when the trimmed prefix before the cursor ends with a colon (:),
 *   ignoring trailing comments.
 */
export function computeAutoIndentOnEnter(code: string, cursorPos: number): AutoIndentResult {
  const safeCursor = Math.max(0, Math.min(cursorPos, code.length));
  const lineStart = code.lastIndexOf('\n', safeCursor - 1) + 1;
  const beforeCursorOnLine = code.slice(lineStart, safeCursor);

  const indentMatch = beforeCursorOnLine.match(/^([ \t]*)/);
  const currentIndent = (indentMatch ? indentMatch[1] : '').replace(/\t/g, '    ');

  // Strip inline comment before checking for trailing colon
  const codeWithoutComment = beforeCursorOnLine.replace(/#.*$/, '').trimEnd();
  const opensBlock = codeWithoutComment.endsWith(':');

  const nextIndent = opensBlock ? `${currentIndent}    ` : currentIndent;
  const insertion = `\n${nextIndent}`;
  const nextCode = code.slice(0, safeCursor) + insertion + code.slice(safeCursor);
  return {
    nextCode,
    nextCursor: safeCursor + insertion.length,
  };
}

/**
 * Returns up to 6 lightweight Python autocomplete candidates matching the token right before the cursor.
 */
export function getPythonCompletions(code: string, cursorPos: number): CompletionCandidate[] {
  const safeCursor = Math.max(0, Math.min(cursorPos, code.length));
  const lineStart = code.lastIndexOf('\n', safeCursor - 1) + 1;
  const beforeCursor = code.slice(lineStart, safeCursor);

  // Do not suggest inside comments
  if (beforeCursor.includes('#')) return [];

  // Check dot-method completion (e.g. `items.ap` or `text.`)
  const methodMatch = beforeCursor.match(/(\.[A-Za-z_]*)$/);
  if (methodMatch) {
    const prefix = methodMatch[1].toLowerCase();
    return PYTHON_METHOD_BANK.filter((item) => item.label.toLowerCase().startsWith(prefix)).slice(0, 6);
  }

  // Check identifier prefix (minimum 2 characters so typing stays unobtrusive)
  const wordMatch = beforeCursor.match(/(?:^|[^A-Za-z0-9_.])([A-Za-z_][A-Za-z0-9_]{1,})$/);
  if (!wordMatch) return [];
  const prefix = wordMatch[1].toLowerCase();

  return PYTHON_COMPLETION_BANK.filter(
    (item) =>
      item.label.toLowerCase().startsWith(prefix) &&
      item.label.toLowerCase() !== prefix
  ).slice(0, 6);
}

/**
 * Inserts a chosen completion candidate replacing the active prefix token before the cursor.
 */
export function applyPythonCompletion(
  code: string,
  cursorPos: number,
  candidate: CompletionCandidate
): AutoIndentResult {
  const safeCursor = Math.max(0, Math.min(cursorPos, code.length));
  const lineStart = code.lastIndexOf('\n', safeCursor - 1) + 1;
  const beforeCursor = code.slice(lineStart, safeCursor);

  let replaceLen = 0;
  if (candidate.kind === 'method') {
    const m = beforeCursor.match(/(\.[A-Za-z_]*)$/);
    replaceLen = m ? m[1].length : 0;
  } else {
    const w = beforeCursor.match(/([A-Za-z_][A-Za-z0-9_]*)$/);
    replaceLen = w ? w[1].length : 0;
  }

  const startReplace = safeCursor - replaceLen;
  const nextCode = code.slice(0, startReplace) + candidate.insertText + code.slice(safeCursor);
  // Place cursor inside `()` when inserting a zero-arg function/method call
  const insideParensOffset = candidate.insertText.endsWith('()') ? -1 : 0;
  const nextCursor = startReplace + candidate.insertText.length + insideParensOffset;
  return { nextCode, nextCursor };
}
