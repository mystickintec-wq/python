# CODE QUEST deployment preparation (zero-budget target)

## Current deployment status

This branch is preparation only. It does not deploy the production site, change Firebase data, enable billing, or add hosting secrets.

The app currently runs an Express server and serves the Vite build from that same server in production. Firebase Hosting's current rewrite sends unknown paths to `index.html`; it does not proxy the Express `/api/*` routes. Deploying only the static `dist` directory would therefore leave server-backed features unavailable.

## Mandatory security gate

The server-side Python grader executes learner-submitted code. It must not run unless Linux network-namespace isolation is confirmed. This branch changes the grader to fail closed when `unshare --net` is unavailable. This prevents an unsafe fallback, but it does not prove that a particular hosting provider supports the sandbox.

Before enabling server grading on a host:
1. Confirm the host supports the required Linux namespace isolation.
2. Run the grader's security and functional tests on that exact host.
3. Confirm process, memory, CPU, filesystem and network restrictions work as intended.
4. If any check fails, keep server-side grading disabled and use the browser-based Python runtime for practice. Do not describe browser execution as trusted server verification.

## Required server configuration

Set these values in the hosting provider's secret/environment settings, never in committed source files:
- `GEMINI_API_KEY`: required for Gemini-backed server features.
- `ASSESSMENT_SIGNING_SECRET`: persistent random secret, at least 16 characters; use a high-entropy value. Without a stable secret, signed assessment proofs, XP receipts and certificate seals may stop verifying after a restart.
- Firebase Admin credentials/configuration required by the existing server authentication verifier.

Do not paste secret values into issues, pull requests, chat, or source control.

## $0 hosting constraints

Firebase Spark can host static frontend assets and Firebase services, but it does not run this Express server or a Python subprocess. A static-only deployment is not a complete deployment for this app.

A separate free backend may sleep, have quotas, or prohibit the Linux isolation needed by the grader. No provider is approved by this document until the full backend and sandbox have been tested. Do not enable a billing plan or paid resource to complete this deployment.

## Release checklist

- [ ] CI passes: type-check, tests, and production build.
- [ ] Choose a backend host that remains within the $0 limit.
- [ ] Verify Express API routing and all required environment variables.
- [ ] Verify Firebase Authentication and Firestore access from the deployed origin.
- [ ] Verify Gemini Tutor, code review, Learning Coach and Smart Exams.
- [ ] Verify Pyodide/browser Python exercises.
- [ ] Verify secure server grading on the actual host; otherwise leave it unavailable.
- [ ] Verify certificate and XP signatures remain valid across a server restart.
- [ ] Verify mobile layout, error handling, and rate limits.
- [ ] Only then merge and deploy.

## Automation

The CI workflow validates pull requests and deployment-preparation branches. It does not deploy. Deployment credentials and a verified hosting target are intentionally not configured yet.
