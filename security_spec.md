# Firestore Security Specification

## 1. Data Invariants
- **UserProfile (`/users/{userId}`)**:
  - Can only be read, created, updated, or deleted by the authenticated owner whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
  - `uid` in the document body must always match both `request.auth.uid` and `{userId}`, and is immutable after creation.
  - `createdAt` is server-authored (`request.time`) on creation and immutable on update; `updatedAt` must always equal `request.time`.
  - `providerId` is strictly constrained to `['google.com', 'microsoft.com', 'apple.com']`; `theme` to `['light', 'dark']`; `language` to `['en', 'id', 'es', 'fr']`.
  - No unauthenticated or cross-user reads (`get` or `list`) are permitted (PII isolation).

- **WorkspaceState (`/users/{userId}/workspace/{stateId}`)**:
  - Canonical document ID is constrained to `'state'`.
  - Protected by the Master Gate: parent `/users/{userId}` document must exist and have `uid == request.auth.uid`.
  - `ownerId` must match both `request.auth.uid` and `{userId}` and is immutable after creation.
  - Stores only `initialized` (`bool`) and `notificationPrefs` (4 boolean flags) plus server timestamps `createdAt` and `updatedAt`.

- **ContentItem (`/users/{userId}/contents/{contentId}`)**:
  - Protected by the Master Gate: parent `/users/{userId}` document must exist and have `uid == request.auth.uid`.
  - Document ID `{contentId}` must match `^[a-zA-Z0-9_\-]+$` (1–128 chars) and equal `incoming().id`.
  - `ownerId` must equal `request.auth.uid` and `{userId}` and remain immutable; `clientCreatedAt` and `createdAt` are immutable.
  - All enum fields (`platform`, `category`, `status`, `plannerStage`, `format`) are strictly allowlisted; all strings have strict `.size()` bounds; `date` (`YYYY-MM-DD`) and `time` (`HH:mm`) match strict regex patterns.
  - `metrics` must be a flat map of 7 non-negative numbers (`reach`, `impressions`, `likes`, `comments`, `shares`, `saves`, `engagementRate`).
  - `uploadedVideo` is explicitly `null` or a validated metadata map (`fileName`, `mimeType`, `size`, `updatedAt`); raw binary/base64 blobs are never stored in Firestore.
  - List queries require `isOwner(userId) && resource.data.ownerId == request.auth.uid`.

- **NotificationItem (`/users/{userId}/notifications/{notificationId}`)**:
  - Protected by the Master Gate: parent `/users/{userId}` document must exist and have `uid == request.auth.uid`.
  - `id == notificationId`, `ownerId == request.auth.uid && ownerId == userId` (immutable).
  - Updates are restricted solely to `read` and `updatedAt`.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated `get` on `/users/user_123/contents/pw-01` (`request.auth == null`).
2. Unverified email write (`request.auth.token.email_verified == false`) on `/users/user_123/contents/pw-01`.
3. Cross-user `get` or `list` on `/users/victim_uid/contents` while signed in as `attacker_uid`.
4. Orphaned subcollection write: creating `/users/attacker_uid/contents/pw-01` when parent `/users/attacker_uid` does not exist.
5. Identity spoofing on `create`: writing `ownerId: "victim_uid"` under `/users/attacker_uid/contents/pw-01`.
6. Path poisoning: creating `/users/user_123/contents/../../bad$id!` or a 1,500-character document ID, or `/users/user_123/workspace/arbitrary_id` (`!= 'state'`).
7. Ghost/shadow field injection on `create`: adding `isAdmin: true` or `extraBlob: "..."` to `/users/user_123/contents/pw-01`.
8. Ghost/shadow field injection on `update`: modifying `status` plus `ownerId` or `secretFlag: true`.
9. Immutable field tampering on `update`: changing `id`, `ownerId`, `clientCreatedAt`, or `createdAt`.
10. Timestamp spoofing: passing a client-supplied `Date` for `createdAt` or `updatedAt` instead of `request.time`.
11. Invalid enum / value poisoning: setting `platform: "YouTube"` or `status: "Hacked"` or negative `metrics.reach: -10`.
12. Oversized string exhaustion: sending a 20,000-character `caption` or `uploadedVideo.fileName` on `create` or `update`.
