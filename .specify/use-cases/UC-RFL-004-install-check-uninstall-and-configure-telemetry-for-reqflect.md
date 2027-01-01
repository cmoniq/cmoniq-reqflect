---
title: "UC-RFL-004 — Install, check, uninstall, and manage optional telemetry for reqflect"
draft_state: ai-generated
verified: 2026-12-27
ai_reason: "Approved by the developer (1A, 2026-12-27) from 06_agents_working_directory/process-review/drafts/2026-12-27-spec-reconciliation-cluster-requirements-v2.md."
---

# UC-RFL-004 — Install, check, uninstall, and manage optional telemetry for reqflect

> **Status:** Implemented.
>
> **Required by:** [PRQ-RFL-001](../intent/PRQ-RFL-001-requirements-can-be-seen-and-reviewed-where-they-are-used.md)
>
> **Realised by:** `src/cli.ts`, `src/telemetry.ts`, `src/lifecycle.ts`

## Actors

developer (primary) · coding agent

## Trigger

The developer or an agent runs `reqflect telemetry`, `reqflect telemetry feedback`, `reqflect doctor`, or `reqflect uninstall`.

## Basic flow

1. `reqflect` exposes `reqflect telemetry` and `reqflect telemetry feedback` (keeping top-level `reqflect feedback` unchanged for requirement reviews), delegating settings to `cmoniq-config` and redacting summaries through `cmon-logging`.
2. `reqflect doctor --json` reports `telemetry` status (`dailyPulse`, `checkIns`).
3. While `dailyPulse` is `false`, `reqflect` sends zero network requests; when opted in, `reqflect` opportunistically sends daily and `uninstall` pulses, clears `installId` when `reqflect uninstall --purge` removes the last registered Cmoniq tool, and records local usage counters.

## Postcondition

**After success:** Optional telemetry stays off by default, voluntary feedback is redacted before sending, and `uninstall --purge` cleans up `installId` when no other Cmoniq tool remains registered.

## Acceptance criteria

| # | Criterion | How it is checked |
|---|---|---|
| 1 | `reqflect telemetry` and `reqflect telemetry feedback` work without changing top-level `reqflect feedback`, `doctor --json` reports telemetry status, zero network calls occur while `dailyPulse` is `false`, opted-in daily/uninstall pulses and `--purge` cleanup work, and local usage counts are recorded | `test/telemetry-cli.test.ts` |

Covered by `SRQ-RFL-015` in [the system requirements](../system-requirements/reqflect.md).
