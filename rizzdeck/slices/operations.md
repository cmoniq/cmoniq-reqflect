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
