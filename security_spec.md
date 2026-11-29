# Code Quest Firestore Security Specification & RBAC Matrix

## 1. Role-Based Access Control (RBAC) Matrix

| Collection | Unauthenticated | Student | Instructor (`isStaff()`) | Administrator (`isAdmin()`) |
|---|---|---|---|---|
| `users/{uid}` | Denied | Get/Update own profile (non-role) | Same as Student (No PII list/role edits) | Full Get/List/Create/Update(role)/Delete |
| `leaderboard/{uid}` | Get/List (non-PII) | Create 0-XP / Update own (`+<=500` XP monotonic) | Same as Student | Full Manage |
| `courses/{id}` | Get/List | Read only | Read only | Full Manage |
| `lessons/{id}` | Get/List | Read only | Create/Update/Delete overrides | Full Manage |
| `customQuizzes/{id}` | Get/List | Read only | Create/Update/Delete quizzes | Full Manage |
| `customExercises/{id}` | Get/List | Read only | Create/Update/Delete exercises | Full Manage |
| `projects/{id}` | Get/List (`published==true`) | Read only | Create/Update/Delete projects | Full Manage |
| `projectProgress/{id}` | Denied | Own Get/List/Create/Update (no score/approve) | Get/List all, Grade (`status`/`score`/`feedback`) | Full Manage + Delete |
| `finalProjects/{uid}` | Denied | Own Get/Create/Update (locked once `approved`) | Get/List all, Grade (`status`/`score`/`feedback`) | Full Manage + Delete |
| `userProgress/{id}` | Denied | Own Get/List/Create/Update (monotonic XP flags) | Same as Student | Full Manage |
| `xpTransactions/{id}` | Denied | Own Get/List/Create (immutable, `update: false`) | Same as Student | Create/Delete (immutable updates) |
| `certificates/{id}` | Denied | Own Get/List/Create (immutable) | Same as Student | Full Create/Delete |
| `publicCertificates/{id}` | Public `get` only | Create own (`status=='valid'`), no list/revoke | Same as Student | List/Revoke/Delete |
| `announcements/{id}` | Get/List | Read only | Create/Update/Delete | Full Manage |
| `discussions/{id}` | Denied | Get/List/Create/Delete own, mark own best answer, report | Moderate `bestAnswerReplyId`/`reported`/Delete | Full Manage |
| `discussionReplies/{id}` | Denied | Create (`role=='student'`, `isVerifiedAnswer==false`) | Verify answers (`isVerifiedAnswer`), Delete | Full Manage |
| `admins/{uid}` | Denied | Get own only | Get own only | Full Manage |
| `auditLogs/{id}` | Denied | Denied | Append-only Create (`actorRole=='instructor'`) | Get/List/Append-only Create (Update/Delete = `false`) |
| `backupSnapshots/{id}` | Denied | Denied | Denied | Get/List/Create (Update/Delete = `false`) |

## 2. Adversarial "Dirty Dozen" Payloads Verified Denied

1. **Self-Privilege Escalation on Create**: Student creates `/users/{uid}` with `role: "admin"` -> Denied.
2. **Role Tampering on Update**: Student updates `/users/{uid}` modifying `role` -> Denied via `affectedKeys().hasOnly(...)` & `incoming().role == existing().role`.
3. **Spoofed Unverified Admin Email**: Caller sets `email: "mystickintec@gmail.com"` with `email_verified: false` -> Denied by `isVerified()`.
4. **Cross-User PII Read**: Student reads `/users/{otherUid}` or lists `/users` -> Denied.
5. **Instructor Privilege Escalation**: Instructor attempts to update `/courses/python-30`, revoke `/publicCertificates/{id}`, list `/users`, or create `/backupSnapshots/{id}` -> Denied (`isAdmin()` required).
6. **XP Farming / Massive Jump**: Student updates `/leaderboard/{uid}` jumping `+5000` XP in one write -> Denied (`<= 500` delta cap).
7. **XP Ledger Replay Tampering**: Student updates an existing `/xpTransactions/{id}` -> Denied (`allow update: if false`).
8. **XP Flag Reset Attack**: Student resets `xpChallengeAwarded: false` in `/userProgress/{id}` -> Denied by monotonic check `(!existing().xpChallengeAwarded || incoming().xpChallengeAwarded)`.
9. **Self-Approval of Capstone/Project**: Student writes `status: "approved", score: 100` on `/finalProjects/{uid}` or `/projectProgress/{id}` -> Denied.
10. **Shadow Field Injection**: Attacker adds `isSuperAdmin: true` to any document -> Denied by strict `keys().hasOnly(...)` on every blueprint.
11. **Path ID Poisoning**: Attacker writes document ID containing `../` or >128 chars -> Denied by `isValidId()`.
12. **Audit Trail Tampering**: Even an Admin attempts to `update` or `delete` an `/auditLogs/{id}` or `/backupSnapshots/{id}` record -> Denied (`allow update: if false; allow delete: if false;`).
