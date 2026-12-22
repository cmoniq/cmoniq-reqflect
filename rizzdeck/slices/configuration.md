Configuration precedence: **CLI flag (`--reqcoon-bin`, `--records-url`, `--records-access-dir`) > environment variable (`REQFLECT_REQCOON_BIN`, `REQCOON_RECORDS_URL`, `REQCOON_RECORDS_ACCESS_DIR`) > config file (`~/.config/reqflect/config.json`) > default**.

- **Transport-agnostic HTTP surface**: `GET /reqflect/overlay.js`, `GET /reqflect/srq/:id`, and `POST /reqflect/feedback`, carrying `X-Reqflect-Srqs` headers while leaving non-`/reqflect/*` routes untouched.
- **Ecosystem kill-switch**: set `tools.reqflect.enabled` to `false` in `~/.config/cmoniq/cmoniq-tools.json` to silence annotations and disable overlay/feedback without uninstalling.
