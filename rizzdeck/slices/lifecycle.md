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
