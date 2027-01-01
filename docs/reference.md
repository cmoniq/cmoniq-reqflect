<!-- generated: public-kit.docs-breadcrumb -->
<p align="left">
  <img src="../assets/icon.svg" alt="reqflect" width="28" height="28" align="absmiddle" />
  &nbsp;&nbsp;
  <a href="../README.md">README</a> &nbsp;/&nbsp; <a href="quickstart.md">Quickstart</a> &nbsp;/&nbsp; <strong>Technical Reference</strong> &nbsp;/&nbsp; <a href="../llms.txt"><code>llms.txt</code></a>
</p>
<!-- /generated -->

# reqflect Technical Reference

Complete CLI commands, transport-agnostic HTTP routes, configuration precedence, `cmoniq-tools.json` toggle, `<reqflect-srq>` web component overlay, and feedback payloads for `@cmoniq/cmoniq-reqflect`.

<!-- generated: public-kit.reference-jump -->
> **Jump to:** [CLI Commands](#cli-commands) · [HTTP Routes](#http-routes) · [Configuration & Precedence](#configuration--precedence) · [Web Overlay (<reqflect-srq>)](#web-overlay-reqflect-srq) · [Offline Outbox & Logging](#offline-outbox--logging)
<!-- /generated -->

---

## CLI Commands

```text
reqflect <command> [options]
```

| Command | Arguments & flags | Description |
| :--- | :--- | :--- |
| `reqflect init` | `[--yes] [--force] [--json]` | Write starter `~/.config/reqflect/config.json` (when absent or `--force`), register `tools.reqflect` in `cmoniq-tools.json`, and install bundled skills (refuses without `--yes`) |
| `reqflect update` | `[--json]` | Validate config, refresh `tools.reqflect` in `cmoniq-tools.json`, and sync bundled skills |
| `reqflect doctor` | `[--json]` | Verify config validity, `tools.reqflect` registry entry, `reqcoon` binary resolution, and bundled skills |
| `reqflect uninstall` | `[--purge] [--json]` | Remove bundled skills and unregister `tools.reqflect` from `cmoniq-tools.json` (`--purge` also deletes `~/.config/reqflect/config.json`) |
| `reqflect telemetry` | `[status\|preview\|enable\|mute\|disable\|reset-id] [--json]` / `feedback [--rating 1-5] [--category <cat>] [--summary <text>] [--origin human\|agent_assisted] [--dry-run\|--send] [--json]` | Inspect, preview, toggle optional anonymous telemetry (`dailyPulse` defaults to off) or preview/send redacted voluntary product feedback while keeping `reqflect feedback` for requirement reviews |
| `reqflect lookup <ID...>` | `[--json] [--root <dir>]` | Fetch a requirement and its full `VIS → PRQ → UC → SRQ` chain from `reqcoon` |
| `reqflect annotate <ID...>` | `[--root <dir>]` | Write governing requirement summaries to `stderr` only (keeps `stdout` pipe-safe) |
| `reqflect feedback <target>` | `--kind <requirement\|alignment\|proposal>` (`--status <accepted\|disputed\|fulfilled\|violated>`, `--text <text>`, `--reason <text>`, `--note <text>`, `--proposer <name>`, required for a `proposal`) | Send a human review or wording proposal to `reqcoon`'s records service or local outbox |
| `reqflect overlay` | — | Print the standalone `<reqflect-srq>` web component JavaScript |
| `reqflect version` | `--version` / `-V` | Print the package version from `package.json` |
| `reqflect help` | `--help` / `-h` | Print the usage of the tool or of one of its commands (supported at every level) |

### Exit Codes

| Exit code | Meaning |
| :--- | :--- |
| `0` | Success — structured output on `stdout` (or notes on `stderr` for `annotate`) |
| `1` | Runtime failure (disabled tool, unreadable config/registry, `reqcoon` lookup failure, refused delivery) |
| `2` | Invalid CLI usage (unknown command, unknown flag, missing required option) |

---

## HTTP Routes

The HTTP handler exported by `@cmoniq/cmoniq-reqflect` is transport-agnostic and mounts under any host server prefix. Requests outside `/reqflect/*` receive no response so host routing stays undisturbed.

| Route | Response |
| :--- | :--- |
| `GET /reqflect/overlay.js` | JavaScript defining the `<reqflect-srq>` custom element |
| `GET /reqflect/srq/:id` | JSON payload with the requirement and its upward `VIS → PRQ → UC` chain |
| `POST /reqflect/feedback` | Accepts a review or proposal payload and routes it to `reqcoon`'s records service or outbox |

Every response carries `X-Reqflect-Srqs` as a JSON array naming the governing requirement IDs.

---

## Configuration & Precedence

`reqflect` reads settings via `@cmoniq/cmoniq-config` with one strict precedence order:
**CLI flag > environment variable > config file (`<config root>/reqflect/config.json`) > default** (where `<config root>` is `$XDG_CONFIG_HOME` or `~/.config`).

| Setting | CLI flag | Environment variable | Config key | Default |
| :--- | :--- | :--- | :--- | :--- |
| `reqcoon` binary | `--reqcoon-bin` | `REQFLECT_REQCOON_BIN` | `reqcoonBin` | Sibling `reqcoon` build, then `reqcoon` on `PATH` |
| Records service URL | `--records-url` | `REQCOON_RECORDS_URL` | `recordsServiceUrl` | None (records queue in `reqcoon`'s durable outbox) |
| Records access directory | `--records-access-dir` | `REQCOON_RECORDS_ACCESS_DIR` | `recordsAccessDir` | `<config root>/reqcoon/records/access` |

An unreadable or invalid JSON config file or tools registry fails loudly with the file path, cause, and recovery command; a missing config file cleanly falls back to defaults.

### Ecosystem Switch (`cmoniq-tools.json`)

Setting `tools.reqflect.enabled` to `false` in `<config root>/cmoniq/cmoniq-tools.json` disables `reqflect` across CLI annotations, HTTP overlay routes, and feedback submission without changing host behaviour.

---

## Web Overlay (`<reqflect-srq>`)

`injectOverlayScript(html, srqs)` inserts the `<reqflect-srq>` overlay script into an HTML response. Host pages wrap relevant UI sections in `<reqflect-srq ref="SRQ-...">...</reqflect-srq>` styled with `display: contents` so layout is unaffected when `reqflect` is absent or turned off.

When active, each `<reqflect-srq>` element renders a requirement chip that opens the full requirement chain and three actions:

1. **`human-requirement-review`** (`accepted` or `disputed`, requiring a reason when disputed and developer login).
2. **`human-alignment-review`** (`fulfilled` or `violated`, attaching live hashes of the requirement and linked files).
3. **`proposal`** (`target`, exact new wording, source text hash, proposer, and reason — forwarded to `reqcoon` for human decision without opening tasks or mutating files).

---

## Offline Outbox & Logging

- **Offline handoff:** when `reqcoon`'s records service is unreachable, accepted feedback records queue in `reqcoon`'s durable local outbox for automatic replay. Records explicitly refused by the service are never queued.
- **Logging:** structured run archives write through `@cmoniq/cmoniq-logging` under `$CMON_LOG_DIR` or `~/.local/state/cmon-logging/reqflect/`, recording boundary events (`reqcoon_show`, `reqcoon_report`, `records_put`, `outbox_queue`) and typed refusals (`reqflect.*.refused`).

<!-- generated: public-kit.docs-footer -->
---

<p align="center">
  <a href="quickstart.md">&larr; Back to Quickstart</a> &nbsp;&middot;&nbsp; <a href="../README.md">README</a>
  <br /><br />
  <img src="../assets/cmoniq-wordmark.svg" alt="Cmoniq" height="20" />
</p>
<!-- /generated -->
