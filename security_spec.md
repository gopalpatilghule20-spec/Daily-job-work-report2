# Security Specification: Daily Job Work Report

## 1. Data Invariants
1. Every job document lives at `/users/{userId}/jobs/{jobId}` and belongs strictly to `userId`.
2. Only the authenticated owner with a verified email (`request.auth.uid == userId && request.auth.token.email_verified == true`) can read, list, create, update, or delete their own jobs.
3. No user can enumerate or access another user's `/users/{otherUid}/jobs` collection.
4. `ownerId` is immutable and must equal `request.auth.uid` and the path `{userId}`.
5. `createdAt` is immutable and must equal `request.time` on creation; `updatedAt` must equal `request.time` on creation and update.
6. Strict schema validation enforces allowed keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update) with bounded string lengths, positive weight (`> 0 && <= 1000000`), valid `DD-MM-YY` date pattern, and `dispatch` enum (`'done' | 'pending'`).
7. Path variables (`userId`, `jobId`) are validated with `isValidId()` on single-document operations to block ID poisoning.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-user read**: Signed-in user `alice` tries to read `/users/bob/jobs/job1` -> DENIED.
2. **Unauthenticated write**: Guest (`auth == null`) tries to create `/users/alice/jobs/job1` -> DENIED.
3. **Unverified email write**: User with `email_verified: false` tries to create a job -> DENIED.
4. **Owner spoofing**: `alice` creates `/users/alice/jobs/job1` with `ownerId: "bob"` -> DENIED.
5. **Shadow / ghost field injection**: `alice` adds `isAdmin: true` to job create or update -> DENIED.
6. **Oversized string poisoning**: `alice` sets `name` to a 5,000-character string -> DENIED.
7. **Oversized ID poisoning**: `alice` writes to `/users/alice/jobs/<200-char-id>` -> DENIED.
8. **Invalid date format**: `alice` sets `date: "2026-12-31"` instead of `DD-MM-YY` -> DENIED.
9. **Negative or zero weight**: `alice` sets `weight: -10` or `weight: 0` -> DENIED.
10. **Invalid dispatch status**: `alice` sets `dispatch: "shipped"` -> DENIED.
11. **Timestamp tampering**: `alice` passes a client timestamp for `createdAt` or `updatedAt` not matching `request.time` -> DENIED.
12. **Immutable field mutation**: `alice` attempts to change `ownerId` or `createdAt` during update -> DENIED.
