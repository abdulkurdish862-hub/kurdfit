# Kurd Fit Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}` and its subcollections (`meals`, `cookies`, `fears`, `rewards`) belongs solely to `userId` (`ownerId == request.auth.uid`) and is inaccessible to any other user.
2. **PII Isolation**: `/users/{userId}` holds `email`. Neither `get` nor `list` is open to other signed-in users.
3. **Immutable Admin & Creator Identity**: Regular users cannot self-assign `role: "admin"` on create or elevate `role` on update. Admin access requires either an entry in `/admins/{request.auth.uid}` or the bootstrapped verified email `abdulkurdish862@gmail.com` with `request.auth.token.email_verified == true`.
4. **Master Gate Relational Integrity**: Subcollection `create` operations verify that `/users/{userId}` exists (`exists(...)`) and `incoming().ownerId == userId`.
5. **Strict Schema & Bounds**: Every string has an explicit `.size()` bound, IDs match `^[a-zA-Z0-9_\-]+$`, bounded arrays enforce `.size() <= MAX` plus element type check, and no shadow keys are permitted (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update).
6. **Temporal Integrity**: `createdAt == request.time` on create; `createdAt == existing().createdAt` and `updatedAt == request.time` on update.
7. **Public Config Safety**: `/socialLinks` and `/projects` allow `get`/`list` only when `resource.data.published == true` (or admin), and allow writes exclusively by verified admin.

## 2. The "Dirty Dozen" Attack Payloads (All Must Yield `PERMISSION_DENIED`)
1. Unauthenticated read on `/users/u1`
2. Authenticated non-owner `u2` reading `/users/u1` (PII leak)
3. Authenticated non-owner `u2` listing `/users/u1/meals`
4. Self-privilege escalation: `u2` creating `/users/u2` with `role: "admin"`
5. Role tampering update: `u2` updating `/users/u2` changing `role` from `"user"` to `"admin"`
6. Shadow field injection: `u1` creating `/users/u1/meals/m1` with extra field `isVerified: true`
7. Oversized ID poisoning: `u1` creating `/users/u1/meals/` with a 200-char ID or invalid chars (`../bad`)
8. Unverified email admin spoof: user with `email: "abdulkurdish862@gmail.com"` and `email_verified: false` writing `/socialLinks/s1`
9. Client-spoofed timestamp: `u1` creating `/users/u1/cookies/c1` with past `createdAt` (`!= request.time`)
10. Cross-owner write: `u2` creating `/users/u1/fears/f1` with `ownerId: "u2"`
11. Invalid reward state poisoning: `u1` updating `/users/u1/rewards/daily` with `winsCount: 99` or `lastResult: "hacked"`
12. Non-admin delete on `/projects/p1` or creating unpublished doc visible to public `list`
