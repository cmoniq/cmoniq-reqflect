---
title: "UC-RFL-001 — See the requirements behind what a tool does"
draft_state: ai-generated
verified: 2026-12-04
ai_reason: "Written from the rows that the developer approved on 2026-12-04, but not yet reviewed as a page."
---

# UC-RFL-001 — See the requirements behind what a tool does

> **Status:** Implemented.
>
> **Required by:** [PRQ-RFL-001](../intent/PRQ-RFL-001-requirements-can-be-seen-and-reviewed-where-they-are-used.md)
>
> **Realised by:** `src/lookup.ts`, `src/overlay.ts`, `src/overlay-dom.ts`, `src/overlay-request.ts`, `src/overlay-forms.ts`, `src/overlay-component.ts`, `src/http.ts`, `src/annotate.ts`, `src/reqcoon.ts`, `src/cli.ts`

## Actors

developer (primary) · agent

## Trigger

The developer or an agent uses a command, a route or a part of the interface of a tool.

## Basic flow

1. The tool declares the requirements of its part.
2. reqflect looks them up in reqcoon.
3. reqflect shows each requirement with its chain.

## Alternative flows

- **1a. reqflect is not installed:** The tool works the same, and shows nothing more. Ends.

## Postcondition

**After success:** The requirements of the part are visible.
