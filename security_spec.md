# PupMatch NZ Firestore Security Specification

## 1. Data Invariants
- `products/{productId}`: Readable by anyone for storefront browsing; writable only by verified admins (`isAdmin()`).
- `orders/{orderId}`: Contains customer PII (`fullName`, `email`, `phone`, `address`, `suburb`, `postcode`). Only the owning authenticated verified user (`userId == request.auth.uid`) or an admin can read/list an order. Only the owning user can create an order with initial status `'Confirmed'` and server timestamp `createdAt == request.time`. Only admins can advance order `status` (`Confirmed` -> `Packing` -> `Dispatched` -> `Delivered`).
- `workspaces/{userId}`: Only the owning authenticated verified user (`userId == request.auth.uid`) can read or write their family workspace. Lists (`favorites`, `botLogs`, `kidNames`) are strictly size-bounded.
- `customDogs/{dogId}`: Only the owning authenticated verified user (`ownerId == request.auth.uid`) can read, list, create, update, or delete their logged dog listings.
- Document IDs are validated with `isValidId()` (`^[a-zA-Z0-9_-]+$`, `<= 128` chars) on all single-document targets.

## 2. Adversarial Payloads Guarded Against
1. Unauthenticated order read/list (PII protection) -> `PERMISSION_DENIED`
2. Cross-user order `get` or `list` without matching `userId` -> `PERMISSION_DENIED`
3. Order creation with forged `userId` != `request.auth.uid` -> `PERMISSION_DENIED`
4. Order creation with pre-approved `status: "Delivered"` -> `PERMISSION_DENIED`
5. Order creation with extra ghost field `isPaidOverride: true` -> `PERMISSION_DENIED`
6. Non-admin updating an existing order status -> `PERMISSION_DENIED`
7. Order update after terminal `'Delivered'` state by non-admin -> `PERMISSION_DENIED`
8. Unverified email admin spoof (`email_verified: false`) -> `PERMISSION_DENIED`
9. Workspace write to another user's `{userId}` path -> `PERMISSION_DENIED`
10. CustomDog creation with 1MB `bio` string -> `PERMISSION_DENIED`
11. Oversized `favorites` array (`> 50`) in workspace -> `PERMISSION_DENIED`
12. Forged `createdAt` timestamp not equal to `request.time` -> `PERMISSION_DENIED`
