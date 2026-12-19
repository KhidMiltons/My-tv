# Security Specification & TDD Plan — TCL 55T6D Google TV Home

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections belongs strictly to the authenticated user whose `request.auth.uid == userId`.
2. Users must have `request.auth.token.email_verified == true` to write or update any record.
3. PII (`email`) is strictly isolated under `/users/{userId}/private/info` and never exposed to any other user or list query.
4. No collection supports blanket `allow list` queries.
5. Every `create` verifies `createdAt == request.time && updatedAt == request.time`; every `update` enforces `createdAt == existing().createdAt && ownerId == existing().ownerId && updatedAt == request.time`.
6. Every `create` enforces exact required/allowed keys (`hasAll` + `hasOnly`); every `update` enforces `isValid[Entity](incoming())` and `affectedKeys().hasOnly(...)`.
7. Path variables pass `isValidId(userId)` on single-document operations (`get`, `create`, `update`, `delete`).
8. All numeric TV ranges (`brightness`: 15..100, `volume`: 0..100, `autoStandbyMinutes`: 0..480) and enums (`pictureMode`, `soundMode`, `tempUnit`, `powerMode`) are strictly bounded.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with `PERMISSION_DENIED`)
1. Unauthenticated read of `/users/alice` (`request.auth == null`).
2. Cross-user read of `/users/alice/private/info` by `bob`.
3. Cross-user write to `/users/alice/settings/dashboard` by `bob`.
4. Unverified email write (`email_verified: false`) to `/users/alice`.
5. Shadow field injection on create: `{ ..., "isAdmin": true }` to `/users/alice`.
6. Shadow field injection on update: `{ ..., "role": "superadmin" }` to `/users/alice/settings/dashboard`.
7. Identity spoofing: `ownerId: "bob"` inside `/users/alice`.
8. Client-spoofed timestamp: `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
9. Immutable field overwrite: changing `createdAt` or `ownerId` during `update`.
10. Resource poisoning / oversized ID: `/users/` + 200-char ID string.
11. Value poisoning on settings: `brightness: 9999` or `pictureMode: "hacked"`.
12. Blanket list scrape: `list` on `/users` collection.

## 3. Verification Note
Rules are statically linted with `@firebase/eslint-plugin-security-rules`, manually audited against all 8 pillars, and deployed via `fax.DeployRules`.
