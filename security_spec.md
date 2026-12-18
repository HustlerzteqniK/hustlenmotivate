# Security Specification & Threat Model (`security_spec.md`)

## 1. Data Invariants

1. **Identity & PII Isolation**: A user document at `/users/{userId}` may only be read, created, or updated by the authenticated, email-verified user whose `request.auth.uid == userId`, and `uid` inside the payload must equal `request.auth.uid`.
2. **Master Gate Relational Sync**: Subcollection records (`/users/{userId}/deviceProfiles/{deviceId}`, `/users/{userId}/appOverrides/{appId}`, `/users/{userId}/repositories/{repoId}`, `/users/{userId}/hashVerifications/{verificationId}`) cannot be created or modified unless the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
3. **Immutable Ownership & Creation Timestamps**: `uid`, `ownerId`, and `createdAt` are immutable after document creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time` (server timestamp).
4. **Strict Payload Boundaries (Anti-Shadow-Field)**: Every document and nested map (`accessibility`, `wellbeing`, `battery`, `homeServer`, `permissions`) enforces exact `keys().hasAll(...)` and `keys().hasOnly(...)` checks plus explicit string `.size()` and numeric range bounds.
5. **Bounded Arrays**: `wellbeing.focusModeDistractingAppIds` is strictly capped at `<= 20` items and type-checked.
6. **Verified Email Enforcement**: All write operations require `request.auth.token.email_verified == true`.
7. **Query Enforcement**: All `allow list` rules explicitly enforce `isOwner(userId) && resource.data.ownerId == request.auth.uid` on the rule side.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unauthenticated Write**: Creating `/users/u1/repositories/r1` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: Creating `/users/u1` where `request.auth.uid == 'u1'` and `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
3. **Cross-Tenant PII Read**: Reading `/users/u2` while signed in as `u1` -> `PERMISSION_DENIED`.
4. **Identity Spoofing on Create**: Creating `/users/u1/repositories/r1` with `{ ownerId: 'u2', ... }` while signed in as `u1` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: Creating `/users/u1` with `{ uid: 'u1', ..., isAdmin: true }` -> `PERMISSION_DENIED`.
6. **Nested Map Ghost Field**: Creating `/users/u1/deviceProfiles/hisense-y82-pro` with `battery: { batterySaverMode: 'off', adaptiveBattery: true, protectBatteryLimit: false, hacked: true }` -> `PERMISSION_DENIED`.
7. **1.5KB ID Poisoning**: Creating `/users/u1/repositories/<1500-char-id>` -> `PERMISSION_DENIED` (`isValidId()` rejects `> 128` chars or invalid characters).
8. **Invalid Path Characters**: Creating `/users/u1/appOverrides/bad$app!id` -> `PERMISSION_DENIED` (`isValidId()` regex rejects non-`[a-zA-Z0-9_-]`).
9. **Client-Forged Timestamp**: Creating `/users/u1/hashVerifications/v1` with `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
10. **Immutable Field Mutation**: Updating `/users/u1/repositories/r1` to change `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
11. **Unbounded Array / Type Poisoning**: Updating `wellbeing.focusModeDistractingAppIds` with 25 elements or `[123]` -> `PERMISSION_DENIED`.
12. **List Enumeration Across Tenants**: Listing `/users/u2/hashVerifications` while signed in as `u1` -> `PERMISSION_DENIED`.
