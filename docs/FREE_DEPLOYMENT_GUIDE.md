# CODE QUEST — Free-Tier Deployment & Rollback Guide

This guide explains how to deploy **CODE QUEST** within Firebase Spark and Cloudflare Workers Free-Tier limits while preserving all existing student accounts, Firestore progress, XP, achievements, and certificates.

---

## Important Note on Free-Tier Limits (No Guaranteed "$0 Forever")

This architecture is designed to operate within current provider free tiers and to **avoid accidentally triggering a paid upgrade**, but **$0 forever is not guaranteed**:

- **Usage quotas apply**: Firebase Hosting (Spark), Cloud Firestore (Spark), Gemini API free tier, and Cloudflare Workers Free Plan all enforce daily/monthly request, bandwidth, read/write, and CPU limits.
- **Browser resource dependency**: Pyodide WebAssembly runs Python inside the student's browser, so execution speed and memory reliability depend on the student's device and browser.
- **Provider policies can change**: Free-tier quotas, eligible models, and pricing terms may change at any time.
- **Exceeding limits causes failures, not silent overages (when configured properly)**: If you keep Firebase on the **Spark plan with no billing account linked** and Cloudflare on the **Free plan with no credit card on file**, exceeding free-tier limits will return quota errors or make requests temporarily unavailable rather than generating surprise charges.

### Mandatory Guardrails Against Accidental Paid Upgrades
1. Keep the Firebase project (`gen-lang-client-0924729560`) strictly on the **Spark** plan — do **not** link a Cloud Billing account or upgrade to Blaze.
2. Keep `firebase.json` strictly to static `"hosting"` (`dist/`) and `"firestore"` (`firestore.rules`) — never add `"functions"`, `"apphosting"`, or Cloud Run rewrites.
3. Keep Cloudflare on the **Workers Free** plan with no payment method required — never add Durable Objects, paid KV/R2/Queues bindings, or Workers Paid to `cloudflare/wrangler.toml`.
4. Always deploy Hosting only (`--only hosting`) unless you have explicitly reviewed and approved a `firestore.rules` update.

---

## 1. Free-Tier Architecture Overview

| Layer | Service | Current Free-Tier Scope | What Runs Here |
|---|---|---|---|
| **Frontend SPA** | Firebase Hosting (Spark) | 10 GB storage, 360 MB/day transfer | Vite React bundle (`dist/`), 6-Level Academy, 30 Days of Python, Python From Zero, Project Lab, Admin Dashboard |
| **Auth & Database** | Firebase Auth + Cloud Firestore (Spark) | 50k reads/day, 20k writes/day, 1 GiB storage | Existing student accounts, progress, XP ledger, beta invites, feedback, certificates, `firestore.rules` |
| **Edge API** | Cloudflare Workers (Free) | 100,000 requests/day | Groq-first AI Tutor / Code Reviewer / Coach (encrypted Worker Secret; optional Gemini emergency fallback), Smart Exams (answer keys off frontend), Certificate HMAC verify/sign, XP receipt signing & Admin XP Audit, zero-PII client telemetry |
| **Python Execution** | Pyodide (WebAssembly in Browser) | Runs on student's device/browser | CPython 3 execution, `input()`, unit tests, tracebacks, and beginner error hints |

### Honest Runtime Limitations (Transparent in the UI)
1. **No OS-level Server Python 3 Subprocess Grading (`POST /api/grade/python`)**: Cloudflare Workers runs a V8 isolate and cannot spawn `python3`. The Worker returns `HTTP 501`, and `PythonEditor` checks `/api/health` and switches cleanly to **Browser Pyodide Mode**.
2. **Smart Exam `code_writing` Questions on Edge**: Objective exam questions are graded authoritatively on the Worker with answer keys never sent to the browser. `code_writing` questions on the Worker are excluded from the edge denominator with an inline notice telling students to verify code in the browser Pyodide IDE.
3. **Stateless Per-Isolate Rate Limiting & XP Replay Cache**: Without paid Workers KV or Durable Objects, Worker rate limits and replay caches are best-effort per isolate. Hardened Firestore Security Rules + Admin Server XP Audit remain the durable integrity layers.
4. **Capstone Certificate Auto-Signing on Edge**: Students who need an official HMAC certificate seal on Workers supply a prior server-signed `capstoneProof` or receive Verified Admin verification.

---

## 2. Pre-Deployment Checklist (Required Before Any Deploy)

1. Confirm all tests and security checks pass on `migration/free-deployment-upgrade`:
   ```bash
   npx vitest run
   npx eslint firestore.rules
   npm run lint
   npm run build
   ```
2. Export a fresh **v2 Full Backup** (`code-quest-backup-v2`) from the Admin Dashboard and verify its SHA-256 hash.
3. Verify Firebase Console → Authentication → Settings → **Authorized domains** includes:
   - `gen-lang-client-0924729560.web.app`
   - `gen-lang-client-0924729560.firebaseapp.com`
4. Verify in a **real browser** (desktop + mobile): Google Sign-In popup, Pyodide Python run, Gemini AI Tutor reply, Smart Exam submit, and AI Learning Coach.

---

## 3. Production CORS & API URL Verification

- In `cloudflare/wrangler.toml`, set `ALLOWED_ORIGINS` strictly to your production Firebase Hosting origins (no `*`, no `localhost`):
  ```toml
  ALLOWED_ORIGINS = "https://gen-lang-client-0924729560.web.app,https://gen-lang-client-0924729560.firebaseapp.com"
  ```
- When building the static frontend for Firebase Hosting, set `VITE_API_BASE_URL` to your deployed HTTPS Worker URL (no trailing slash):
  ```bash
  VITE_API_BASE_URL="https://code-quest-api.<your-subdomain>.workers.dev" npm run build
  ```
- Leave `VITE_API_BASE_URL` unset when running same-origin Express / AI Studio.

---

## 4. Step-by-Step Deployment (Only After Owner Approval)

### Step A — Deploy the Cloudflare Worker API
```bash
cp cloudflare/wrangler.toml.example cloudflare/wrangler.toml
npx wrangler login
npx wrangler secret put GROQ_API_KEY --config cloudflare/wrangler.toml
# Optional: retain Gemini as emergency fallback
npx wrangler secret put GEMINI_API_KEY --config cloudflare/wrangler.toml
npx wrangler secret put ASSESSMENT_SIGNING_SECRET --config cloudflare/wrangler.toml
npx wrangler deploy --config cloudflare/wrangler.toml
```
*(Use the exact same `ASSESSMENT_SIGNING_SECRET` previously configured on Express — or also set `ASSESSMENT_SIGNING_PREVIOUS_SECRETS` if rotating — so all previously issued certificates and XP receipts continue to verify.)*

Verify live health & CORS:
```bash
curl -i -H "Origin: https://gen-lang-client-0924729560.web.app" \
  https://code-quest-api.<your-subdomain>.workers.dev/api/health
```

### Step B — Deploy Hardened `firestore.rules` (If Approved) & Firebase Hosting
```bash
VITE_API_BASE_URL="https://code-quest-api.<your-subdomain>.workers.dev" npm run build
npx firebase deploy --only hosting --project gen-lang-client-0924729560
# Only if you reviewed and approved the hardened firestore.rules:
npx firebase deploy --only firestore:rules --project gen-lang-client-0924729560
```

---

## 5. Instant Rollback Procedure

- **Git code rollback**: `git checkout main` restores the untouched Beta 1.0 baseline (`7943620`).
- **Firebase Hosting rollback**: Firebase Console → Hosting → Release history → **Rollback** previous release.
- **Cloudflare Worker rollback**: `npx wrangler rollback --config cloudflare/wrangler.toml`.
- **Firestore data rollback**: Restore from your verified `code-quest-backup-v2` JSON export via Admin → Operations if ever needed.
