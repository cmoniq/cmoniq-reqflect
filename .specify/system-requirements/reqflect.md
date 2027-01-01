---
title: "System requirements — reqflect"
draft_state: ai-generated
verified: 2026-12-04
ai_reason: "Written from the rows that the developer approved on 2026-12-04, but not yet reviewed as a page."
---

# System requirements — reqflect (`reqflect`)

These rows say what the developer wants, **also when it is not built yet**. They cover expected usage and
common failures rather than rare edge failures. The developer approved them on 2026-12-04.

**`implemented`** means completely built, but with missing or incomplete proof. **`violated`** means
built in a way that breaks the row. **`open`** means not built, also when that is not confirmed.
**`partial`** means required, and only partly built: the verification then starts with "Partly built:"
and says what is missing. On 2026-12-05 the suite of the package ran with a private home and invented
data, without a network: 19 tests passed, 0 failed, and none was skipped.

reqflect shows, reviews and proposes; **reqcoon stores and decides** (UC-REQ-003). Carrying out an
accepted change is not reqflect's part.

## UC-RFL-001 — See the requirements behind what a tool does

| ID | Requirement | Verification | Serves | State |
|---|---|---|---|---|
| SRQ-RFL-001 | WHEN a tool declares the requirements of a command, a route or a part of its interface, reqflect shall show each requirement with its chain of product requirement, epic and use case. | Test — TST-RFL-001: `test/lookup.test.ts` covers that a requirement is shown with its chain of product requirement, epic and use case; TST-RFL-004: `test/http.test.ts` covers that the overlay defines the element that shows the chain; TST-RFL-005: `test/http.test.ts` covers that the requirements of a route are named in the header of the answer | UC-RFL-001 | implemented |
| SRQ-RFL-002 | reqflect shall read requirements and their chains only from reqcoon, failing closed and naming the command that ran when reqcoon returns an unreadable answer rather than falling back to another requirement. | Test — TST-RFL-001: `test/lookup.test.ts` covers that a requirement and its chain come from reqcoon; TST-RFL-003: `test/sink.test.ts` covers that the wording of a requirement is hashed as reqcoon hashes it | UC-RFL-001 | implemented |
| SRQ-RFL-003 | A tool shall work the same when reqflect is not installed. | Test — TST-RFL-005: `test/http.test.ts` covers that the handler answers nothing for a route that is not its own. `test/reqflect-ui.test.ts` in reqcoon and `test/reqflect-cli.test.ts` in rattorney cover that the tools keep their own behaviour when reqflect is not installed | UC-RFL-001 | implemented |
| SRQ-RFL-004 | reqflect shall write its notes about a command only to the error output. | Test — TST-RFL-002: `test/annotate.test.ts` covers that the requirements of a command go to the error output only, and that the normal output of a lookup stays free of notes | UC-RFL-001 | implemented |

## UC-RFL-002 — Review a requirement where it is used

| ID | Requirement | Verification | Serves | State |
|---|---|---|---|---|
| SRQ-RFL-005 | WHEN the developer records a human requirement review or a human alignment review where reqflect shows a system requirement, reqflect shall validate that the review status is one of `accepted`, `disputed`, `fulfilled`, or `violated` (refusing any other status) and hand the review with its kind to the reqcoon records service (non-SRQ targets are changed via proposals under SRQ-RFL-008). | Test — TST-RFL-003: `test/sink.test.ts` covers that a review is recorded, that a dispute needs a reason, that a review needs a system requirement, and that a review reaches the reqcoon records service with its kind; TST-RFL-004: `test/http.test.ts` covers that the overlay offers the two kinds of review; TST-RFL-006: `test/http.test.ts` covers that a piece of feedback is handed over with its kind through the route of reqflect | UC-RFL-002 | implemented |
| SRQ-RFL-006 | reqflect shall record a human review only with the login of the developer. | Test — TST-RFL-003: `test/sink.test.ts` covers that no review is recorded without the login of the developer | UC-RFL-002 | implemented |

## UC-RFL-003 — Propose a change

| ID | Requirement | Verification | Serves | State |
|---|---|---|---|---|
| SRQ-RFL-008 | WHEN a change to a product requirement, an epic, a use case or a system requirement is proposed where reqflect shows it, reqflect shall hand the proposal—carrying its target, the exact new text, the facts it was made on, its proposer (explicitly supplied by programmatic callers, or the active configured client identity when submitted from the browser overlay) and its reason—to the reqcoon records service. | Test — TST-RFL-003: `test/sink.test.ts` covers that a proposal carries its target, the new text, the facts, the new hash, the proposer and the reason, and reaches the reqcoon records service (or waits in the outbox while the service is away); TST-RFL-004: `test/http.test.ts` covers that the overlay offers a proposal | UC-RFL-003 | implemented |
| SRQ-RFL-010 | A proposal by an agent shall interrupt nothing and block nothing. | Test — TST-RFL-003: `test/sink.test.ts` covers that a proposal is queued in the outbox and never carried out; TST-RFL-006: `test/http.test.ts` covers that the route of the feedback offers no action and no task | UC-RFL-003 | implemented |

## UC-RFL-002 and UC-RFL-003

| ID | Requirement | Verification | Serves | State |
|---|---|---|---|---|
| SRQ-RFL-012 | WHILE the reqcoon records service cannot be reached, reqflect shall queue reviews and proposals in the outbox of reqcoon, and hand them over when the service returns. | Test — TST-RFL-003: `test/sink.test.ts` covers that a review waits in the outbox of reqcoon while the service cannot be reached | UC-RFL-002, UC-RFL-003 | implemented |

## UC-RFL-001, UC-RFL-002 and UC-RFL-003

| ID | Requirement | Verification | Serves | State |
|---|---|---|---|---|
| SRQ-RFL-013 | WHEN reqflect runs, reqflect shall write the log of the run through cmon-logging into an archive of the run, with the start of the run, one line for every boundary to reqcoon and the end of the run with its exit code, while a refusal is one line that names the event of the step that refused and its cause. | Test — TST-RFL-013: `test/logging-archive.test.ts` covers that the archive of a failed run names the failure with its event and its cause, and that the archive of a run that worked tells the start, the boundaries and the end | UC-RFL-001, UC-RFL-002, UC-RFL-003 | implemented |
| SRQ-RFL-014 | WHEN reqflect resolves the reqcoon binary path, the reqcoon records service URL, the reqcoon records access directory, or the `reqflect` entry in the tools registry, reqflect shall read the configuration file of reqflect, the user config root, and the tools registry through cmoniq-config and fall back to default paths when no configuration file or tools registry file exists; AND WHILE the `reqflect` entry in the tools registry sets `enabled` to `false`, reqflect shall suppress reqflect command annotations, overlay routes, and feedback submission while leaving non-reqflect command output and HTTP routes unchanged. | Test — TST-RFL-019: `test/config.test.ts` covers that `reqflect` reads `<config root>/reqflect/config.json` and the config root of the user through `@cmoniq/cmoniq-config`, and that the defaults apply when the file is not there; TST-RFL-020: `test/config.test.ts` covers that every setting is resolved with the precedence CLI flag > environment variable > config file > default; TST-RFL-021: `test/config.test.ts` covers that a config file and a registry of the tools that cannot be read are refused with the file, the cause and the way out; TST-RFL-022: `test/config.test.ts` covers that a `reqflect` that is turned off serves no route of the overlay, hands no feedback over and leaves the output and the routes of the host as they were; TST-RFL-023: `test/config.test.ts` covers that the command line of a `reqflect` that is turned off writes no note and refuses the overlay | UC-RFL-001, UC-RFL-002, UC-RFL-003 | implemented |

## UC-RFL-004 — Install, check, uninstall, and manage optional telemetry for reqflect

| ID | Requirement | Verification | Serves | State |
|---|---|---|---|---|
| SRQ-RFL-015 | reqflect shall expose `reqflect telemetry [status\|preview\|enable\|mute\|disable\|reset-id] [--json]` and `reqflect telemetry feedback [--rating 1-5] [--category <cat>] [--summary <text>] [--origin human\|agent_assisted] [--dry-run\|--send] [--json]` delegating to `cmoniq-config` and redacting summaries through `cmon-logging` while keeping top-level `reqflect feedback` unchanged for requirement reviews, shall report `telemetry` status (`dailyPulse`, `checkIns`) in `reqflect doctor --json`, shall opportunistically dispatch a `daily_pulse` when opted in and one opted-in `uninstall` pulse on `reqflect uninstall` without ever sending network requests while `dailyPulse` is `false`, shall clear `installId` when `reqflect uninstall --purge` removes the last registered Cmoniq tool, and shall record local command, refusal, and error counts in `$XDG_STATE_HOME/cmoniq/usage-state.json`. | Test — `test/telemetry-cli.test.ts` covers `reqflect telemetry` and `reqflect telemetry feedback` subcommands, unchanged `reqflect feedback`, `doctor --json` telemetry field, opt-in daily and uninstall pulses with zero network when off, `--purge` cleanup, and local usage recording. | UC-RFL-004 | implemented |

## Reasons and limits

- **SRQ-RFL-004:** writing notes to stderr keeps stdout (and machine-readable command output) unchanged.
