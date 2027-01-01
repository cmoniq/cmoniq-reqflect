# Changelog

All notable changes to `@cmoniq/cmoniq-reqflect` are documented in this file.

## 0.5.1 - 2027-01-01

### Changed

- The web review overlay now shows a clean loading indicator while looking up a requirement instead of leaving stale text visible.

### Fixed

- Preserved the optional review note when accepting a requirement, reported clearly when a review or proposal waits in the offline outbox, and required a proposer identity on the command line when submitting wording proposals.

### Documentation

- Documented the proposer requirement for proposals and added documented user workflows (`WORKFLOWS.md`).

## 0.5.0 - 2026-12-28

### Changed

- Require `@cmoniq/cmoniq-config` `^0.8.0` and `@cmoniq/cmoniq-rizzler` `^0.5.0`.

### Fixed

- Anchor the inspection popover across viewport resize and scroll, trap and restore keyboard focus, clean up chip state on teardown, disable write forms when the backend returns HTTP 502, and fold file provenance behind a disclosure.
- Gate `reqflect feedback` on `reqflectEnabled` in `cmoniq-tools.json`.

## 0.4.0 - 2026-12-24

### Added

- Add opt-in telemetry (`reqflect telemetry`), feedback submission (`reqflect telemetry feedback`), `doctor` telemetry status, opt-in lifecycle pulses, local usage recording, and `rizzplay` `pushFunction` integration.

### Changed

- Require `@cmoniq/cmoniq-config` `^0.5.0` and `@cmoniq/cmoniq-logging` `^0.7.0`.

### Documentation

- Document `reqflect telemetry`, `reqflect telemetry feedback`, and the lifecycle and CLI commands across `README.md`, `docs/reference.md`, and `llms.txt`.

## 0.3.0 - 2026-12-22

### Added

- Add `init`, `update`, `doctor`, and `uninstall` lifecycle commands with deterministic `--json` output.
- Ship bundled `use-reqflect` skill delivery via `@cmoniq/cmoniq-rizzler` across lifecycle commands and ship the compiled `install-reqflect` bootstrap skill.

### Changed

- Relicense `@cmoniq/cmoniq-reqflect` from FSL-1.1-ALv2 to Apache-2.0, update package `homepage` to `https://cmoniq.eu/#tool-reqflect`, add thin GitHub Actions CI workflow and live npm/CI badges, and require `@cmoniq/cmoniq-config` `^0.4.0` and `@cmoniq/cmoniq-rizzler` `^0.2.0`.

### Documentation

- Document lifecycle commands, bundled skill delivery, aligned Clean Uninstall instructions, and an embedded architecture diagram across `README.md`, `docs/quickstart.md`, `docs/reference.md`, and `llms.txt`.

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
