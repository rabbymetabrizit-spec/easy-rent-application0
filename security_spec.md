# LeaseFlow Studio — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Workspace Isolation (Master Gate)**: Every Copy Admin workspace (`workspaces/{workspaceId}`) is strictly isolated. Subcollections `workspaces/{workspaceId}/privateForms/{formId}` and `workspaces/{workspaceId}/inquiries/{inquiryId}` enforce parent-bound `canAccessWorkspace(workspaceId)`. Only `isMainAdmin()` (`rabbymetabrizit@gmail.com` with `email_verified == true` or trusted `/admins/{uid}`) can create, list, update, or delete Copy Admin workspaces.
2. **PII Isolation (`fullAddress` & Client Inquiries)**: `publicForms/{slug}` MUST NEVER contain `fullAddress` (`hasOnly` rejects it). Client PII (`workspaces/{workspaceId}/inquiries/{inquiryId}` containing `clientName` and `clientPhone`) is write-only (`create`) for unauthenticated clients and strictly `read`/`delete` restricted to `canAccessWorkspace(workspaceId)`.
3. **Public Form Integrity**: A public `Inquiry` cannot exist without referencing an existing `publicForms/{formSlug}` document whose `workspaceId` matches the parent `workspaceId`, AND atomically creating two distinct `inquiryLocks` (`phoneLockId` and `nameLockId`) via `existsAfter`.
4. **Immutable Lock & Timestamp Integrity**: `inquiryLocks/{lockId}` cannot be updated once created (`allow update: if false;`), enforcing duplicate phone & name protection at the database layer. Every `createdAt` and `updatedAt` timestamp MUST equal `request.time`.
5. **Anti-Shadow-Field & Size Bounds**: Every document enforces strict `keys().hasAll(...) && keys().hasOnly(...)` and bounded `.size()` checks on every string.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Private Form Read**: Unauthenticated client attempts `get` / `list` on `/workspaces/main/privateForms/{formId}` to steal `fullAddress`. -> **PERMISSION_DENIED**
2. **Unauthenticated Inquiry Scrape**: Unauthenticated client attempts `get` / `list` on `/workspaces/main/inquiries` to dump client names and phones. -> **PERMISSION_DENIED**
3. **Unauthenticated Public Forms List Scrape**: Unauthenticated client attempts `list` on `/publicForms` instead of single-slug `get`. -> **PERMISSION_DENIED**
4. **Ghost/Shadow Field Injection on PublicForm**: Admin or attacker injects `fullAddress: "123 Secret St"` or `isAdmin: true` into `/publicForms/{slug}`. -> **PERMISSION_DENIED**
5. **Email Spoofing Attack**: Attacker signs in with `email: "rabbymetabrizit@gmail.com"` where `email_verified: false` and tries to read `/workspaces/main`. -> **PERMISSION_DENIED**
6. **Self-Assigned Admin Escalation**: Regular user tries to create `/admins/{theirUid}` with `role: "main"`. -> **PERMISSION_DENIED**
7. **Cross-Workspace Spoofing on Inquiry**: Client submits an `Inquiry` under `/workspaces/ca-other/inquiries/inq-spoof` referencing `formSlug: "main-form"` (whose `workspaceId` is `"main"`). -> **PERMISSION_DENIED**
8. **Orphaned Inquiry Without Locks**: Client attempts to create `/workspaces/main/inquiries/{id}` without atomically creating both `/inquiryLocks/{phoneLockId}` and `/inquiryLocks/{nameLockId}` in the same batch. -> **PERMISSION_DENIED**
9. **Duplicate Lock Overwrite**: Client attempts to `update` an existing `/inquiryLocks/{lockId}` to bypass duplicate phone/name rejection. -> **PERMISSION_DENIED**
10. **ID Poisoning Attack**: Attacker uses a 200-char or regex-invalid document ID (`"../../evil"` or >128 chars) on `/publicForms/{slug}` or `/workspaces/main/inquiries/{id}`. -> **PERMISSION_DENIED**
11. **Backdated Timestamp Attack**: Client sends a custom past/future timestamp for `createdAt` instead of `request.time` on `/workspaces/main/inquiries/{id}`. -> **PERMISSION_DENIED**
12. **Copy Admin Privilege Escalation**: Copy Admin attempts to `update` `/workspaces/{copyId}` to change `role` from `"copy"` to `"main"` or hijack `ownerEmail`/`ownerUid`. -> **PERMISSION_DENIED**
