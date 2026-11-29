import type { PythonResourceItem } from '../types';

export const ROADMAP_SH_PYTHON_URL = 'https://roadmap.sh/python';

export const RESOURCE_PURPOSE_LABELS: Record<PythonResourceItem['purpose'] | 'all', string> = {
  all: 'All Resources',
  documentation: 'Official Docs & Guides',
  roadmap: 'Learning Roadmaps',
  visualizer: 'Step-by-Step Visualizers',
  compiler: 'Instant Online Compilers',
  interactive_practice: 'Guided Practice Playgrounds',
  game_sandbox: 'Creative & Game Sandboxes',
};

/**
 * Verified interactive Python learning resources and external playgrounds.
 * Every URL below was live-checked prior to inclusion.
 * Note: http://codepad.org/?lang=Python timed out during verification and is intentionally omitted.
 */
export const PYTHON_RESOURCES: PythonResourceItem[] = [
  // Official Python Documentation & Roadmaps
  {
    id: 'res-python-org',
    name: 'Python Official Website',
    url: 'https://www.python.org/',
    group: 'official',
    purpose: 'documentation',
    difficulty: 'All Levels',
    isOfficialPython: true,
    whatItDoes:
      'The official home of the Python Software Foundation, hosting official Python installers for Windows, macOS, and Linux alongside release notes and community news.',
    whenToUse:
      'Use when you are ready to install Python locally on your own computer after practicing in the Code Quest browser IDE.',
    attributionNote: 'Official Python Software Foundation website (independent of Code Quest).',
  },
  {
    id: 'res-python-docs',
    name: 'Official Python 3 Documentation',
    url: 'https://docs.python.org/3/',
    group: 'official',
    purpose: 'documentation',
    difficulty: 'All Levels',
    isOfficialPython: true,
    whatItDoes:
      'The authoritative reference manual for Python 3, including the Official Tutorial, Library Reference, and Language Reference.',
    whenToUse:
      'Use whenever you want to verify exact function signatures, built-in methods, or standard library modules like math, json, datetime, and sqlite3.',
    attributionNote: 'Official Python Software Foundation documentation.',
  },
  {
    id: 'res-beginners-guide',
    name: "Official Python Beginner's Guide",
    url: 'https://wiki.python.org/moin/BeginnersGuide',
    group: 'official',
    purpose: 'documentation',
    difficulty: 'Absolute Beginner',
    isOfficialPython: true,
    whatItDoes:
      'A curated wiki maintained by the Python community with separate tracks for Non-Programmers and Programmers migrating from other languages.',
    whenToUse:
      'Use alongside Python From Zero when you want additional beginner-friendly reading, setup troubleshooting, or glossary definitions.',
    attributionNote: 'Official Python.org community wiki.',
  },
  {
    id: 'res-roadmap-sh',
    name: 'roadmap.sh — Python Developer Roadmap',
    url: ROADMAP_SH_PYTHON_URL,
    group: 'official',
    purpose: 'roadmap',
    difficulty: 'All Levels',
    isOfficialPython: false,
    whatItDoes:
      'An interactive visual skill tree showing how Python fundamentals connect to data structures, testing, web frameworks, and modern engineering tooling.',
    whenToUse:
      'Use to see the big-picture progression of your Python career path and check off long-term milestones beyond the 30-day tracks.',
    attributionNote: 'Community open-source roadmap by roadmap.sh (independent third-party resource).',
  },

  // External Online Python Editors & Playgrounds
  {
    id: 'res-python-tutor',
    name: 'Python Tutor (Code Visualizer)',
    url: 'https://pythontutor.com/',
    group: 'playground',
    purpose: 'visualizer',
    difficulty: 'Absolute Beginner',
    isOfficialPython: false,
    whatItDoes:
      'Executes Python code one line at a time while drawing live diagrams of variables, memory frames, lists, and function calls.',
    whenToUse:
      'Use when a loop, recursion, or list reference confuses you and you want to watch what Python stores in memory at each step.',
    attributionNote: 'External educational tool created by Philip Guo (not affiliated with Code Quest).',
  },
  {
    id: 'res-python-shell',
    name: 'Python.org Interactive Shell',
    url: 'https://www.python.org/shell',
    group: 'playground',
    purpose: 'compiler',
    difficulty: 'Absolute Beginner',
    isOfficialPython: true,
    whatItDoes:
      'Official browser-accessible Python interactive REPL console hosted directly on python.org.',
    whenToUse:
      'Use for quick one-line experiments in an authentic interactive Python prompt (`>>>`) without creating a script file.',
    attributionNote: 'Official Python.org hosted shell.',
  },
  {
    id: 'res-try-python',
    name: 'Try Python (Browser REPL)',
    url: 'https://trypython.jcubic.pl/',
    group: 'playground',
    purpose: 'compiler',
    difficulty: 'Absolute Beginner',
    isOfficialPython: false,
    whatItDoes:
      'A lightweight, instant browser-based Python terminal REPL that runs directly on the client.',
    whenToUse:
      'Use for fast arithmetic, string slicing, or quick syntax checks from any device with a browser.',
    attributionNote: 'External open-source web REPL (independent of Code Quest).',
  },
  {
    id: 'res-programiz',
    name: 'Programiz Online Python Compiler',
    url: 'https://www.programiz.com/python-programming/online-compiler/',
    group: 'playground',
    purpose: 'compiler',
    difficulty: 'Beginner',
    isOfficialPython: false,
    whatItDoes:
      'A clean split-pane online Python editor and console runner with simple output display and dark mode.',
    whenToUse:
      'Use as a lightweight backup editor when testing standalone snippets or sharing a quick classroom demo.',
    attributionNote: 'External third-party compiler by Programiz.',
  },
  {
    id: 'res-online-python',
    name: 'Online-Python IDE',
    url: 'https://www.online-python.com/',
    group: 'playground',
    purpose: 'compiler',
    difficulty: 'Beginner',
    isOfficialPython: false,
    whatItDoes:
      'Multi-tab browser Python editor supporting file tabs, standard input, and downloadable `.py` scripts.',
    whenToUse:
      'Use when practicing multi-file module imports (`import helper`) before setting up a local desktop editor.',
    attributionNote: 'External third-party online IDE (independent of Code Quest).',
  },
  {
    id: 'res-onlinegdb',
    name: 'OnlineGDB Python Compiler & Debugger',
    url: 'https://www.onlinegdb.com/online_python_compiler',
    group: 'playground',
    purpose: 'visualizer',
    difficulty: 'All Levels',
    isOfficialPython: false,
    whatItDoes:
      'An online Python runner equipped with interactive breakpoints, call-stack inspection, and step-over debugging controls.',
    whenToUse:
      'Use in Level 7–8 when learning how real breakpoint debuggers pause execution and inspect local variables.',
    attributionNote: 'External third-party online debugger by OnlineGDB.',
  },
  {
    id: 'res-pynative',
    name: 'PYnative Online Python Editor',
    url: 'https://pynative.com/online-python-code-editor-to-execute-python-code/',
    group: 'playground',
    purpose: 'compiler',
    difficulty: 'Beginner',
    isOfficialPython: false,
    whatItDoes:
      'Browser-based Python 3 code editor designed for testing exercises, quizzes, and small scripts quickly.',
    whenToUse:
      'Use when cross-checking output formatting or experimenting with extra practice exercises.',
    attributionNote: 'External third-party tool by PYnative.',
  },
  {
    id: 'res-interviewbit',
    name: 'InterviewBit Online Python Compiler',
    url: 'https://www.interviewbit.com/online-python-compiler/',
    group: 'playground',
    purpose: 'compiler',
    difficulty: 'All Levels',
    isOfficialPython: false,
    whatItDoes:
      'Fast Python 3 compiler with custom standard-input panes commonly used for algorithm and coding-interview practice.',
    whenToUse:
      'Use when practicing timed algorithm problems that read multi-line test input via `input()`.',
    attributionNote: 'External third-party compiler by InterviewBit.',
  },
  {
    id: 'res-tutorialspoint',
    name: 'Tutorialspoint Online Python Compiler',
    url: 'https://www.tutorialspoint.com/online_python_compiler.php',
    group: 'playground',
    purpose: 'compiler',
    difficulty: 'Beginner',
    isOfficialPython: false,
    whatItDoes:
      'Classic side-by-side online Python compiler with command-line argument support and file tabs.',
    whenToUse:
      'Use when testing scripts that inspect command-line input or need quick shareable execution.',
    attributionNote: 'External third-party compiler by Tutorialspoint.',
  },
  {
    id: 'res-bugbotlab',
    name: 'BugBot Lab',
    url: 'https://app.bugbotlab.com/',
    group: 'playground',
    purpose: 'interactive_practice',
    difficulty: 'Absolute Beginner',
    isOfficialPython: false,
    whatItDoes:
      'Interactive browser coding lab focused on beginner-friendly experimentation and visual debugging workflows.',
    whenToUse:
      'Use for supplemental hands-on coding experiments when reinforcing early programming concepts.',
    attributionNote: 'External third-party coding playground (not owned by Code Quest).',
  },
  {
    id: 'res-coddy',
    name: 'Coddy Python Playground',
    url: 'https://coddy.tech/playground/python',
    group: 'playground',
    purpose: 'interactive_practice',
    difficulty: 'Beginner',
    isOfficialPython: false,
    whatItDoes:
      'Interactive browser Python playground paired with bite-sized coding drills and immediate run feedback.',
    whenToUse:
      'Use as a complementary browser sandbox for quick daily syntax warm-ups.',
    attributionNote: 'External third-party playground by Coddy.',
  },
  {
    id: 'res-programiz-pro',
    name: 'Programiz PRO Python IDE',
    url: 'https://programiz.pro/ide/python',
    group: 'playground',
    purpose: 'interactive_practice',
    difficulty: 'All Levels',
    isOfficialPython: false,
    whatItDoes:
      'Full-featured browser Python IDE with multi-file layout and interactive terminal output.',
    whenToUse:
      'Use when testing slightly larger multi-file scripts online before migrating to VS Code locally.',
    attributionNote: 'External third-party web IDE by Programiz PRO.',
  },
  {
    id: 'res-sololearn',
    name: 'SoloLearn Python Playground',
    url: 'https://code.sololearn.com/python',
    group: 'playground',
    purpose: 'interactive_practice',
    difficulty: 'Beginner',
    isOfficialPython: false,
    whatItDoes:
      'Community-oriented online Python code runner suited for both desktop and mobile browsers.',
    whenToUse:
      'Use when reading or testing short community snippets on mobile devices.',
    attributionNote: 'External third-party playground by SoloLearn.',
  },
  {
    id: 'res-pyxel',
    name: 'Pyxel Web Code Maker',
    url: 'https://kitao.github.io/pyxel/web/code-maker/',
    group: 'playground',
    purpose: 'game_sandbox',
    difficulty: 'Beginner',
    isOfficialPython: false,
    whatItDoes:
      'An open-source retro 2D pixel-art game engine for Python running directly inside the browser with sprite and sound editors.',
    whenToUse:
      'Use once you understand loops, functions, and classes to create playable 2D retro arcade games in pure Python.',
    attributionNote: 'Open-source Pyxel project by Takashi Kitao (MIT License, external tool).',
  },
];
