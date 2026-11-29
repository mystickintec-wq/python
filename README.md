# 30 Days of Python — Code Quest

**Subtitle:** The Python Developer Journey  
**Tagline:** Learn. Practice. Build. Master Python.

A complete gamified Python learning, practice, and project development platform integrating three MIT-licensed open-source repositories into one cohesive interactive experience with in-browser WebAssembly CPython execution, automated unit-test grading, multi-tier coding challenges, Project Lab milestones, community Q&A, an Admin & Quiz Studio, and verifiable graduation certificates.

## Four Core Learning Pillars

1. **Learning Path (30-Day Curriculum)**: Powered by [Asabeneh/30-Days-Of-Python](https://github.com/Asabeneh/30-Days-Of-Python) (MIT). Every day features learning objectives, interactive briefings, **3 difficulty tiers** (Level 1 Beginner, Level 2 Intermediate, Level 3 Advanced) with visible + hidden Python unit tests, customizable knowledge-check quizzes, bookmarks, and study notes.
2. **Practice Arena**: Dedicated algorithm challenges, debugging missions, code completion drills, and a timed multi-topic Python Speed Quiz with automated XP rewards.
3. **Project Lab**: Python-only guided projects inspired by [practical-tutorials/project-based-learning](https://github.com/practical-tutorials/project-based-learning) (MIT) spanning 9 categories (Beginner, Intermediate, Advanced, Automation, Web, Data Science, API, Database, Portfolio), each with starter code, milestone checklists, automated unit tests, and GitHub/Demo submission tracking.
4. **Python Mastery**: Assertion-driven supplementary deep dives mapped to [trekhleb/learn-python](https://github.com/trekhleb/learn-python) (MIT) covering Getting Started, Operators, Data Types, Control Flow, Functions, Classes & OOP, Modules, Files & Context, and Standard Libraries.

## Platform Capabilities

- **Upgraded In-Browser Python IDE**: Runs real CPython 3.12 via Pyodide `0.26.4` in an isolated Web Worker with background runtime warm-up, on-demand `numpy` & `pandas` package loading, interactive `input()` stdin queue, auto-saved local + Firestore cloud code drafts, hidden + visible unit-test runner, code formatting, fullscreen mode, and separate Output & Error consoles.
- **Gamification & Analytics**: Atomic Firestore transactions prevent duplicate XP awards across lessons, tiers, quizzes, projects, practice drills, and 8 unlockable achievement badges. Tracks 6 rank tiers (`Beginner` -> `Python Master`), daily streaks, GitHub-style activity heatmaps (`30 Days`, `90 Days`, `Full Year`), and All-Time / Weekly / Monthly leaderboards.
- **Authentication & Public Verification**: Supports Google Sign-In alongside optional Email/Password authentication and password reset. Graduating learners generate printable certificates with a public `/verify?certificate=<ID>` verification page backed by a non-PII Firestore index.
- **Community Q&A & Admin/Quiz Studio**: Categorized Q&A with search, threaded replies, Best Answer and Verified Instructor badges, plus a full Admin & Quiz Studio for managing custom quizzes (multiple-choice, true/false, code-output), custom multi-tier exercises, Project Lab items, curriculum overrides, student roles (`student`, `instructor`, `admin`), capstone reviews, and announcements.

## Local Development & Verification

```bash
npm install
npm run dev
```

Run automated tests, type-checking, and production builds:

```bash
npm test
npm run lint
npm run build
```

## Documentation & Attribution

- See [`docs/CONTENT_ATTRIBUTION.md`](docs/CONTENT_ATTRIBUTION.md) for complete MIT license attribution and repository scope.
- See [`docs/database-schema.sql`](docs/database-schema.sql) for the portable 24-table PostgreSQL reference schema (live persistence runs on Firebase Auth & Cloud Firestore via `firebase-blueprint.json` and `firestore.rules`).
