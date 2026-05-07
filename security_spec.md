# Security Specification for MindMate AI

## Data Invariants
1. A mood log must always be associated with a valid user and cannot be modified after creation (to preserve historical integrity).
2. Chat messages are private to the user who created them.
3. Community posts are anonymous but must be created by a verified user.
4. Users cannot modify other users' profiles or data.

## The Dirty Dozen (Attack Scenarios)
1. **Identity Spoofing**: Attempt to create a mood log with another user's `userId`.
2. **PII Leak**: Attempt to read another user's private settings or chat history.
3. **Ghost Field Injection**: Attempt to add an `isAdmin` field to a user profile.
4. **Timestamp Manipulation**: Sending a `createdAt` value from the future.
5. **Orphaned Writes**: Creating a sub-collection document for a non-existent user profile.
6. **Query Scraping**: Attempting to list ALL `users` without a specific `uid` filter.
7. **Negative Stress**: Sending a stress score of -100.
8. **Massive ID**: Injecting a 2MB string as a document ID.
9. **Role Escalation**: Attempting to update own `streak` to 9999999.
10. **Community Spam**: Creating posts without a verified email status.
11. **Chat Interception**: Trying to listen to another user's `onSnapshot` for chats.
12. **Status Locking Bypass**: Modifying a historical mood log.

## Test Runner (Logic)
The `firestore.rules.test.ts` (not physically implemented here but conceptualized) would simulate these payloads and expect `PERMISSION_DENIED`.
