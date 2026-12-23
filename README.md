<!-- generated: public-kit.readme-header -->
<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/lockup-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/lockup-light.svg" />
    <img src="./assets/lockup-light.svg" alt="reqflect by Cmoniq — In-context requirement lookup, human review, and proposal handoff" width="640" height="110" />
  </picture>
</p>

<p align="center"><strong>Surface the governing requirements right inside your CLI, routes, and UI — and send human reviews and wording proposals straight back to reqcoon.</strong></p>

<p align="center">
  <img src="./assets/badges.svg" alt="Apache-2.0 · Node.js >= 22 · Web Overlay · Offline Outbox" width="592" />
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@cmoniq/cmoniq-reqflect"><img src="https://img.shields.io/npm/v/%40cmoniq%2Fcmoniq-reqflect?style=flat-square&amp;color=0EB39C&amp;label=npm" alt="npm version" /></a>
  &nbsp;
  <a href="https://github.com/cmoniq/cmoniq-reqflect/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/cmoniq/cmoniq-reqflect/ci.yml?branch=main&amp;style=flat-square&amp;label=CI" alt="CI status" /></a>
</p>

<p align="center">
  <a href="docs/quickstart.md"><strong>Quickstart</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="docs/reference.md"><strong>Technical Reference</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="llms.txt"><strong><code>llms.txt</code> (For Agents)</strong></a>
</p>
<!-- /generated -->

---

**reqflect** (`@cmoniq/cmoniq-reqflect`) is the companion CLI, transport-agnostic HTTP handler, and `<reqflect-srq>` web component overlay for `reqcoon`. It displays the governing requirements behind a command, HTTP route, or UI region — and hands human requirement reviews, alignment reviews, and wording proposals back to `reqcoon`'s records service or durable offline outbox.

<!-- generated: public-kit.readme-glance -->
- **Why** — Stdout stays pipe-safe · Transport-agnostic HTTP handler & web component · Durable offline handoff to `reqcoon` · One ecosystem config & clean kill-switch → [more](#why-reqflect)
- **Better with** — <img src="./assets/companions/reqcoon.svg" alt="" width="20" height="20" align="absmiddle" /> reqcoon · <img src="./assets/companions/rattorney.svg" alt="" width="20" height="20" align="absmiddle" /> rattorney · <img src="./assets/companions/tracehound.svg" alt="" width="20" height="20" align="absmiddle" /> tracehound → [gains](#better-with-cmoniq)
- **Start** — `npm install -g @cmoniq/cmoniq-reqflect` then `reqflect lookup SRQ-APP-001 --json` → [Get Started](#get-started)
- **Surface** — `reqflect init [--yes] [--force] [--json]` · `reqflect update [--json]` · `reqflect doctor [--json]` · `reqflect uninstall [--purge] [--json]` · `reqflect lookup <ID...> [--json]` · `reqflect annotate <ID...>` · `reqflect feedback <target> --kind <kind> ...` · `reqflect overlay` · `reqflect version` / `help` · `GET /reqflect/overlay.js` · `GET /reqflect/srq/:id` · `POST /reqflect/feedback` → [Interface Surface](#interface-surface)
<!-- /generated -->

<!-- diagram-spec: ./assets/architecture.json -->
<p align="center">
  <img src="./assets/architecture.svg" alt="CLI and Host UI Overlay -> reqflect Stateless Companion Bridge -> reqcoon Records Service and Durable Local Outbox" width="840" />
</p>

```text
WITHOUT reqflect — switching away from your CLI or app UI to inspect specs:
  spot wrong behaviour -> hunt down SRQ files -> manually copy hashes and edit review records

WITH reqflect — requirements surfaced right where the work happens:
  1. lookup / annotate   resolve full VIS -> PRQ -> UC -> SRQ chains from reqcoon (notes stay on stderr)
  2. HTTP + web overlay  mount /reqflect/* routes and <reqflect-srq ref="SRQ-..."> chips in any host UI
  3. feedback            submit human reviews or change proposals to reqcoon (or queue offline in outbox)
  4. single switch       toggle enabled: false in cmoniq-tools.json to turn reqflect cleanly off
```

<p align="center"><sub><em>In-context requirement lookup, review overlay, and durable proposal handoff to reqcoon.</em></sub></p>

## Why reqflect

- **Stdout stays pipe-safe** — `reqflect annotate` writes governing requirement notes exclusively to `stderr`, so piped command output is never polluted.
- **Transport-agnostic HTTP handler & web component** — mount `GET /reqflect/overlay.js`, `GET /reqflect/srq/:id`, and `POST /reqflect/feedback` inside any host server alongside `X-Reqflect-Srqs` headers and `<reqflect-srq>` chips (`display: contents`), leaving non-reqflect routes untouched.
- **Durable offline handoff to `reqcoon`** — holds no requirement database of its own; routes human requirement reviews, alignment reviews, and wording proposals to `reqcoon`'s records service and queues them in `reqcoon`'s local outbox whenever the service is unreachable.
- **One ecosystem config & clean kill-switch** — reads settings via `@cmoniq/cmoniq-config` with strict precedence (`CLI flag > env var > config file > default`) and shuts off cleanly with zero side effects when `enabled: false` is set in `cmoniq-tools.json`.

<!-- generated: public-kit.readme-companions -->
## Better with Cmoniq

reqflect runs on its own. Each tool below adds a gain when it runs next to it.

<details>
<summary><img src="./assets/companions/reqcoon.svg" alt="" width="20" height="20" align="absmiddle" />&nbsp; <strong>+ reqcoon</strong> — Resolve full VIS → PRQ → UC → SRQ requirement chains and store human reviews and wording proposals durably.</summary>

reqflect holds no requirement store of its own: it reads chains from reqcoon and hands human requirement reviews, alignment reviews, and change proposals to reqcoon's records service or local outbox.

```bash
npm install -g @cmoniq/cmoniq-reqcoon
```

→ [github.com/cmoniq/cmoniq-reqcoon](https://github.com/cmoniq/cmoniq-reqcoon)

</details>

<details>
<summary><img src="./assets/companions/rattorney.svg" alt="" width="20" height="20" align="absmiddle" />&nbsp; <strong>+ rattorney</strong> — Embed the reqflect HTTP handler and web overlay inside rattorney's UI to inspect and review governing requirements in place.</summary>

reqflect's transport-agnostic HTTP handler mounts cleanly under any host prefix without disturbing non-reqflect routes, exposing X-Reqflect-Srqs headers and the reqflect-srq overlay chip.

```bash
npm install -g @cmoniq/cmoniq-rattorney
rattorney init --yes
```

→ [github.com/cmoniq/cmoniq-rattorney](https://github.com/cmoniq/cmoniq-rattorney)

</details>

<details>
<summary><img src="./assets/companions/tracehound.svg" alt="" width="20" height="20" align="absmiddle" />&nbsp; <strong>+ tracehound</strong> — Inspect reqflect lookup, records-delivery, and outbox-queue archives read-only.</summary>

reqflect logs every boundary event (reqcoon_show, reqcoon_report, records_put, outbox_queue) and refusal through cmon-logging for read-only cross-tool inspection in tracehound.

```bash
npm install -g @cmoniq/cmoniq-tracehound
tracehound problems --program reqflect --json
```

→ [github.com/cmoniq/cmoniq-tracehound](https://github.com/cmoniq/cmoniq-tracehound)

</details>

<sub>All Cmoniq tools: <a href="https://cmoniq.eu">cmoniq.eu</a></sub>
<!-- /generated -->

## Get Started

Requires **Node.js >= 22** and `@cmoniq/cmoniq-reqcoon` installed on your machine.

```bash
npm install -g @cmoniq/cmoniq-reqflect                                   # 1. Install reqflect globally
reqflect lookup SRQ-APP-001 --json                                       # 2. Fetch requirement + full chain
reqflect annotate SRQ-APP-001                                            # 3. Print governing notes to stderr
reqflect feedback SRQ-APP-001 --kind proposal --text "..." --reason "..." # 4. Hand a wording proposal to reqcoon
```

> [!TIP]
> Want to mount the `<reqflect-srq>` overlay in your web UI or wire `reqflect` into a tool's HTTP server? See the **[5-Minute Quickstart](docs/quickstart.md)** for a copy-paste agent prompt and integration recipes.

## Interface Surface

| Command / Surface | Purpose |
| :--- | :--- |
| `reqflect init [--yes] [--force] [--json]` | Write the starter config, register `tools.reqflect`, and install the bundled skills (refuses without `--yes`) |
| `reqflect update [--json]` | Validate the config, refresh `tools.reqflect`, and sync the bundled skills |
| `reqflect doctor [--json]` | Verify the config, the `tools.reqflect` registry entry, the `reqcoon` binary, and the bundled skills |
| `reqflect uninstall [--purge] [--json]` | Remove the bundled skills and unregister `tools.reqflect` (`--purge` also deletes the config file) |
| `reqflect lookup <ID...> [--json]` | Resolve a requirement and its full `VIS → PRQ → UC → SRQ` chain from `reqcoon` |
| `reqflect annotate <ID...>` | Emit governing requirement notes to `stderr` without disturbing `stdout` |
| `reqflect feedback <target> --kind <kind> ...` | Submit a `requirement` review, `alignment` review, or wording `proposal` to `reqcoon` |
| `reqflect overlay` | Output the standalone `<reqflect-srq>` web component script |
| `reqflect version` / `help` | Print package version or per-level CLI usage |
| `GET /reqflect/overlay.js` · `GET /reqflect/srq/:id` · `POST /reqflect/feedback` | Transport-agnostic HTTP routes mountable in any host web UI |

<!-- generated: public-kit.readme-footer -->
## Documentation

| Document | What's Inside |
| :--- | :--- |
| **[Quickstart Guide](docs/quickstart.md)** | 5-minute install, copy-paste agent prompt, CLI lookup and annotation, feedback submission, and embedding the web component overlay |
| **[Technical Reference](docs/reference.md)** | Complete CLI commands and flags, transport-agnostic HTTP routes, configuration precedence, cmoniq-tools.json switch, reqflect-srq overlay, and feedback payloads |
| **[`llms.txt`](llms.txt)** | Compact machine-friendly entry point for coding agents |

## License

> [!NOTE]
> Licensed under **Apache License 2.0 (`Apache-2.0`)** — free, local, open source software running on your machine.

---

<p align="center">
  <img src="./assets/cmoniq-wordmark.svg" alt="Cmoniq" height="24" />
  <br />
  <sub>Part of the <strong>Cmoniq</strong> modular AI-engineering toolset &middot; <code>@cmoniq/cmoniq-reqflect</code></sub>
</p>
<!-- /generated -->
