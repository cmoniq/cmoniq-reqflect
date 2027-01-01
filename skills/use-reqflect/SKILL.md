---
name: "use-reqflect"
description: "Use the reqflect CLI to manage its lifecycle (init, update, doctor, uninstall), look up governing requirement chains from reqcoon, emit pipe-safe stderr annotations, submit human reviews or wording proposals, and output the web overlay script."
license: "Apache-2.0"
---

# Using `reqflect`

## What `reqflect` is

`reqflect` is the companion CLI, transport-agnostic HTTP handler, and `<reqflect-srq>` web component overlay for `reqcoon`. It holds no requirement database of its own: it resolves `VIS → PRQ → UC → SRQ` chains directly from `reqcoon` and routes human requirement reviews, alignment reviews, and wording proposals back to `reqcoon`'s records service or durable local outbox.

## Lifecycle commands

Pass `--json` when calling lifecycle commands from an agent so machine-readable JSON stays on `stdout` and diagnostics stay on `stderr`.

```bash
reqflect init [--yes] [--force] [--json]
reqflect update [--json]
reqflect doctor [--json]
reqflect uninstall [--purge] [--json]
```

- **`init`**: without `--yes`, refuses safely (exit `1`) and prints the exact `wayOut` command without modifying disk. With `--yes`, writes starter `~/.config/reqflect/config.json` (preserving an existing file unless `--force` is passed), registers `tools.reqflect` in `~/.config/cmoniq/cmoniq-tools.json`, and installs bundled skills through `rizzler`.
- **`update`**: validates config, refreshes `tools.reqflect` in `cmoniq-tools.json`, and refreshes installed skills without overwriting user settings.
- **`doctor`**: read-only diagnostic check covering `config`, `registry`, `reqcoon` binary resolution, and `skills` drift. Exits `1` if any check fails and prints its `remediation` command.
- **`uninstall`**: removes rizzler-managed skills and rizzplays, unregisters `tools.reqflect` from `cmoniq-tools.json`, and keeps `~/.config/reqflect/config.json` unless `--purge` is passed. `reqcoon` specifications and records stay untouched.

## Lookup, annotation, feedback, and overlay

```bash
reqflect lookup <ID...> [--json] [--root <dir>]
reqflect annotate <ID...> [--root <dir>]
reqflect feedback <target> --kind <requirement|alignment|proposal> [--status <status>] [--text <text>] [--reason <text>] [--note <text>] [--proposer <name>] [--json]
reqflect overlay
```

- **`lookup <ID...>`**: fetches one or more requirement records and their upward `VIS → PRQ → UC` chains from `reqcoon`. Pass `--json` for structured output on `stdout`.
- **`annotate <ID...>`**: writes governing requirement notes exclusively to `stderr` so piped `stdout` stays clean. Silently skips when `reqflect` is disabled in `cmoniq-tools.json`.
- **`feedback <target>`**: submits a `requirement` review (`accepted` or `disputed`), an `alignment` review (`fulfilled` or `violated`), or a wording `proposal` (`--text`, `--reason`, and `--proposer` with your own name) to `reqcoon`'s records service — queuing into `reqcoon`'s durable local outbox when offline.
- **`overlay`**: prints the standalone `<reqflect-srq>` custom-element JavaScript for host UI embedding (refuses cleanly with exit `1` when `reqflect` is disabled).

Exit codes: `0` on success, `1` on runtime failure, disabled overlay, or failing `doctor` check, and `2` on invalid CLI usage.

## Configuration, HTTP handler, and off-switch

Configuration precedence: **CLI flag (`--reqcoon-bin`, `--records-url`, `--records-access-dir`) > environment variable (`REQFLECT_REQCOON_BIN`, `REQCOON_RECORDS_URL`, `REQCOON_RECORDS_ACCESS_DIR`) > config file (`~/.config/reqflect/config.json`) > default**.

- **Transport-agnostic HTTP surface**: `GET /reqflect/overlay.js`, `GET /reqflect/srq/:id`, and `POST /reqflect/feedback`, carrying `X-Reqflect-Srqs` headers while leaving non-`/reqflect/*` routes untouched.
- **Ecosystem kill-switch**: set `tools.reqflect.enabled` to `false` in `~/.config/cmoniq/cmoniq-tools.json` to silence annotations and disable overlay/feedback without uninstalling.
