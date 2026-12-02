# CODE QUEST — Frontend-First Architecture Migration (Firebase Spark)

## 1. Architecture Overview

CODE QUEST now runs as a **frontend-first React + Vite + TypeScript application** capable of deploying directly to **Firebase Hosting on the free Spark plan**, with **zero required always-running Express server**, **zero paid Blaze upgrades**, and **zero private API keys in browser code**.

The entire existing Express backend (`server.ts`, `src/lib/serverGrader.ts`, `src/lib/examEngine.ts`, `src/lib/geminiTutor.ts`) and optional Cloudflare Worker (`cloudflare/worker.ts`) remain **100% intact and un-deleted** in the repository. When an optional backend is connected (`VITE_API_BASE_URL` or same-origin Express dev server), the frontend automatically detects `/api/health` capabilities and uses server endpoints seamlessly.

### Core Runtime Stack (Spark Frontend-First Mode)
- **Hosting:** Firebase Hosting (`dist/` static SPA with `!/api/**` rewrite)
- **Authentication:** Firebase Authentication (Google Sign-In / Email & Password, invite-only controls preserved)
- **Database:** Cloud Firestore (`ai-studio-66108e8c-6824-48c8-a53f-bc3408517709`) governed by `firestore.rules`
- **Python Runtime:** Browser-side isolated **Pyodide Web Worker** (`src/lib/pythonSandbox.ts`)
- **AI Features (Tutor, Code Review, Learning Coach):** Hybrid adapter (`src/lib/aiService.ts`) using **Firebase AI Logic (`firebase/ai` with `GoogleAIBackend`)** on Spark free tier when no backend is attached, or `/api/tutor/*` when an optional backend is online.

---

## 2. Feature-to-Backend Dependency Map

| Feature | Legacy Backend Endpoint | Spark Frontend-First Path | Trust / Capability Notes |
|---|---|---|---|
| Runtime Discovery | `GET /api/health` | `src/lib/apiClient.ts` (`mode: 'frontend-spark'`) | Validates JSON content-type; HTML fallback never crashes or spams errors. |
| AI Tutor Chat | `POST /api/tutor/chat` | `src/lib/aiService.ts` → `firebase/ai` (`GoogleAIBackend`) | Uses `gemini-4-hydrogen` (Tutor) / `gemini-3.1-flash-lite` (Fast); zero private API keys in frontend. |
| AI Code Review | `POST /api/tutor/review-code` | `src/lib/aiService.ts` → `firebase/ai` structured JSON | Hint-first pedagogy preserved; soft client sliding-window rate limits (UX guardrail). |
| AI Learning Coach | `POST /api/tutor/recommendations` | `src/lib/aiService.ts` + `src/lib/learningCoachService.ts` | Computes analytics locally from Firestore progress; falls back transparently to a labeled rule-based study plan if Gemini is unreachable. |
| Smart Exams | `GET /api/exams/*`, `POST /api/exams/:id/submit` | `src/lib/examService.ts` → `examCatalog.ts` + Pyodide Web Worker | Both objective & `code_writing` questions run in browser; explicitly badged `browser-educational` (not tamper-proof). |
| Python Code Runner & Lessons | Local Pyodide + optional `POST /api/grade/python` | Browser Pyodide Web Worker (`src/lib/pythonSandbox.ts`) | All 30 Days, Practice Arena, Python From Zero, Project Lab, Mastery, and Capstone execute natively in browser. |
| Server-Proctored Python Grading | `POST /api/grade/python` | Honest notice via `serverGraderClient.ts` | Clearly states trusted server Python grading requires the optional backend. |
| Certificate Cryptographic Seal | `POST /api/certificates/sign`, `/verify-signature` | Firestore public registry + honest seal status (`backend-unavailable`) | Never puts HMAC secrets in browser. Public registry status still verifies via Firestore; HMAC seal verification requires the optional signing backend. |
| XP Ledger & Anti-Cheat | `POST /api/xp/verify-award` | Firestore security rules + deterministic `uid_sourceKey` doc IDs | Short-circuits `/api/xp/verify-award` in Spark mode (no 404 console spam). |
| Admin XP Audit | `POST /api/admin/audit-xp` | `src/lib/xpAuditClient.ts` (`client-structural`) | Audits deterministic IDs, canonical `sourceKey`s, per-activity XP caps, and duplicates in browser; notes HMAC verification requires optional backend. |
| Admin Telemetry & Client Errors | `GET /api/admin/telemetry`, `POST /api/telemetry/client-error` | `AdminTelemetryCard.tsx` Spark status panel + local `sessionStorage` error buffer | Zero broken fetch errors or noisy 404 telemetry POSTs on Spark. |

---

## 3. Firebase AI Logic Setup (Spark Free Tier — Zero Private Keys)

CODE QUEST uses Firebase's official **Firebase AI Logic SDK (`firebase/ai`)** with **`GoogleAIBackend()`** (Gemini Developer API provider), which operates on the **Firebase Spark Plan** without upgrading to Blaze or embedding a private `GEMINI_API_KEY` in client code.

Before inviting learners on Spark Hosting:
1. Open the **Firebase Console** for project `gen-lang-client-0924729560`.
2. Navigate to **AI Logic** (Gemini Developer API) and click **Get Started** to enable the Gemini Developer API backend on the Spark free tier.
3. **(Strongly Recommended)** Enable **Firebase App Check** (reCAPTCHA Enterprise or reCAPTCHA v3) for your web app to protect your free-tier Gemini quota against automated abuse. Client-side rate limits in `src/lib/aiService.ts` are UX guardrails only and cannot prevent determined quota abuse on their own.
4. Confirm Authorized Domains in **Authentication → Settings → Authorized domains** include:
   - `gen-lang-client-0924729560.web.app`
   - `gen-lang-client-0924729560.firebaseapp.com`

---

## 4. Honest Limitations & Free-Tier Boundaries

1. **Free-Tier Quotas Are Not Unlimited:** Firebase Hosting, Firestore, Auth, and Firebase AI Logic (`GoogleAIBackend`) have daily/monthly free-tier quotas on Spark. Exceeding quotas causes temporary errors (`429`) rather than automatic billing on Spark, and provider policies/quotas can change.
2. **Browser-Side Exam & Python Execution Is Educational, Not Tamper-Proof:** Running Pyodide and `examCatalog.ts` in the browser allows full self-paced learning and immediate code feedback on Spark, but a motivated user can inspect client memory/code. High-stakes proctored grading requires re-attaching the preserved Express backend (`server.ts`).
3. **Cryptographic HMAC Seals Cannot Run in Frontend Code:** Putting `ASSESSMENT_SIGNING_SECRET` in browser JavaScript would destroy its security. On Spark-only hosting, Capstone code is saved to Firestore and public certificate registry records remain verifiable via Firestore, while HMAC seal minting/verification explicitly requires the optional backend.
4. **Client-Side AI Rate Limits Are UX Guardrails:** `src/lib/aiService.ts` enforces sliding-window per-tab limits (`chat: 15/5m`, `review: 8/5m`, `plan: 5/5m`) to prevent accidental rapid clicks, not as cryptographic abuse prevention. Enable Firebase App Check in Console for real quota protection.

---

## 5. Preserved Optional Backend

None of the backend source files were deleted or stripped:
- `server.ts`
- `src/lib/serverGrader.ts`
- `src/lib/examEngine.ts`
- `src/lib/geminiTutor.ts`
- `cloudflare/worker.ts` & `cloudflare/wrangler.toml.example`
- `firestore.rules` & `firebase-blueprint.json`

To re-enable server-side grading, HMAC certificate sealing, and server-proxied Gemini at any time, simply run `server.ts` (same-origin) or set `VITE_API_BASE_URL` to a deployed API URL and rebuild.

---

## 6. Deployment Guide (Firebase Hosting — Spark Plan)

> **Do NOT deploy to production or merge to `main` without project owner approval.**

```bash
# 1. Verify code quality, security rules, tests, and production bundle
npm run lint
npx eslint firestore.rules
npm test
npm run build

# 2. Preview locally before deployment
npx firebase-tools hosting:channel:deploy preview-frontend-first

# 3. Deploy Hosting only (Spark-compatible; does NOT touch Firestore data or deploy paid Functions)
npx firebase-tools deploy --only hosting
```
