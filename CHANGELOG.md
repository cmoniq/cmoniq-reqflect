# Changelog

All notable changes to `@cmoniq/cmoniq-reqflect` are documented in this file.

## 0.2.2 - 2026-12-22

### changed

- ship verbatim FSL-1.1-ALv2 LICENSE, align @cmoniq/cmoniq-logging to ^0.5.0, and add GitHub Actions OIDC publish workflow (SRQ-HRN-116, SRQ-HRN-117)

### fixed

- support --version and -V in the reqflect CLI (SRQ-HRN-093)

## 0.2.1 - 2026-12-22

### fixed

- resolve npm bin symlinks in isMain() and add regression test (SRQ-RFL-014)

## 0.2.0 - 2026-12-21

### Added

- Companion CLI (`lookup`, `annotate`, `feedback`, `overlay`, `version`, `help`) reading full requirement chains from `reqcoon` with pipe-safe `stderr`-only annotations and strict per-level `--help` and unknown-word refusals.
- Transport-agnostic HTTP routes (`GET /reqflect/overlay.js`, `GET /reqflect/srq/:id`, `POST /reqflect/feedback`) with `X-Reqflect-Srqs` headers and the `<reqflect-srq>` web component overlay for human requirement reviews, alignment reviews, and wording proposals.
- Durable offline queueing in `reqcoon`'s local outbox whenever the records service is unreachable, plus public Tier 2 kit (`README.md`, `docs/quickstart.md`, `docs/reference.md`, `llms.txt`, and `assets/`).

### Changed

- Resolved config, config root, and `cmoniq-tools.json` enable/disable switch via `@cmoniq/cmoniq-config` and structured boundary logs via `@cmoniq/cmoniq-logging`.
- Strict JSON validation and explicit refusal messages for unreadable `reqcoon` responses and invalid feedback inputs.
