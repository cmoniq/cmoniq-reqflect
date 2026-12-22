---
name: "install-reqflect"
description: "Install, initialize, verify, update, or uninstall @cmoniq/cmoniq-reqflect on a developer machine using non-interactive CLI commands with --json output."
license: "Apache-2.0"
---

# Install reqflect

## Bootstrap

Use this skill when installing, initializing, diagnosing, updating, or removing `@cmoniq/cmoniq-reqflect`.

## Safety Invariants

- Always pass `--json` to lifecycle commands so machine-readable results stay on `stdout` and diagnostics stay on `stderr`.
- Never pass `--force` to `init` or `--purge` to `uninstall` unless the user explicitly asks to overwrite or delete `~/.config/reqflect/config.json`.
- `reqflect` holds no requirement database of its own; neither `init` nor `uninstall [--purge]` ever modifies `reqcoon` specifications, reviews, or outbox records.

## 1. Install

Requires **Node.js >= 22** and `@cmoniq/cmoniq-reqcoon` installed.

```bash
node --version
npm install -g @cmoniq/cmoniq-reqflect
reqflect version
```

## 2. Preview and Initialize

```bash
# Safe refusal preview without --yes (writes nothing, exit 1)
reqflect init --json

# Write starter ~/.config/reqflect/config.json (if absent), register reqflect, and install bundled skills
reqflect init --yes --json
```

## 3. Verify with Doctor

```bash
reqflect doctor --json
```

Inspect every entry in `checks[]` (`config`, `registry`, `reqcoon`, `skills`). If any check reports `ok: false`, run its `remediation` command (for example, installing `@cmoniq/cmoniq-reqcoon`) and re-run `reqflect doctor --json`.

## 4. Update

```bash
npm update -g @cmoniq/cmoniq-reqflect
reqflect update --json
reqflect doctor --json
```

`update` validates `~/.config/reqflect/config.json`, refreshes `tools.reqflect` in `cmoniq-tools.json`, and syncs bundled skills without overwriting user settings.

## 5. Uninstall

```bash
# Remove bundled skills and unregister reqflect (keeps ~/.config/reqflect/config.json)
reqflect uninstall --json

# Remove bundled skills, unregister reqflect, and delete ~/.config/reqflect/config.json
reqflect uninstall --purge --json
```
