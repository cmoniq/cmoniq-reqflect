---
title: "UC-RFL-002 — Review a requirement where it is used"
draft_state: ai-generated
verified: 2026-12-04
ai_reason: "Written from the rows that the developer approved on 2026-12-04, but not yet reviewed as a page."
---

# UC-RFL-002 — Review a requirement where it is used

> **Status:** Implemented.
>
> **Required by:** [PRQ-RFL-001](../intent/PRQ-RFL-001-requirements-can-be-seen-and-reviewed-where-they-are-used.md)
>
> **Realised by:** `src/sink.ts`, `src/overlay.ts`, `src/overlay-dom.ts`, `src/overlay-request.ts`, `src/overlay-forms.ts`, `src/overlay-component.ts`, `src/records.ts`, `src/http.ts`

## Actors

developer

## Trigger

The developer wants to judge a shown system requirement.

## Basic flow

1. The developer opens a shown system requirement.
2. reqflect shows its reviews.
3. The developer records a human requirement review or a human alignment review.
4. reqflect hands the review to the reqcoon records service.

## Alternative flows

- **3a. The developer is not logged in:** reqflect records no review. Ends without a review.

## Postcondition

**After success:** The review is recorded. **If it fails:** The earlier review has not changed.
