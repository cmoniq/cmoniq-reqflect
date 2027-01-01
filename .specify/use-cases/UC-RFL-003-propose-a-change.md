---
title: "UC-RFL-003 — Propose a change"
draft_state: ai-generated
verified: 2026-12-04
ai_reason: "Written from the rows that the developer approved on 2026-12-04, but not yet reviewed as a page."
---

# UC-RFL-003 — Propose a change

> **Status:** Implemented.
>
> **Required by:** [PRQ-RFL-002](../intent/PRQ-RFL-002-agents-and-the-developer-propose-only-the-developer-decides.md)
>
> **Realised by:** `src/sink.ts`, `src/overlay.ts`, `src/overlay-dom.ts`, `src/overlay-request.ts`, `src/overlay-forms.ts`, `src/overlay-component.ts`, `src/records.ts`, `src/hash.ts`, `src/http.ts`

## Actors

agent · developer

## Trigger

An agent or the developer finds that the text of a requirement should change.

## Basic flow

1. The proposer opens a shown requirement.
2. The proposer writes the exact new text and the reason.
3. reqflect records the facts the proposal was made on.
4. reqflect hands the proposal to the reqcoon records service, where the developer decides it (UC-REQ-003).

## Alternative flows

- **4a. The proposal comes from an agent:** It waits, and interrupts and blocks nothing.

## Postcondition

**After success:** The proposal waits for the developer's decision in reqcoon.
