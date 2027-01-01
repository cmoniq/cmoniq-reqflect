<!-- generated: public-kit.docs-breadcrumb -->
<p align="left">
  <img src="../assets/icon.svg" alt="reqflect" width="28" height="28" align="absmiddle" />
  &nbsp;&nbsp;
  <a href="../README.md">README</a> &nbsp;/&nbsp; <strong>Quickstart</strong> &nbsp;/&nbsp; <a href="reference.md">Technical Reference</a> &nbsp;/&nbsp; <a href="../llms.txt"><code>llms.txt</code></a>
</p>
<!-- /generated -->

# reqflect Quickstart

Look up governing requirements from the command line, submit human reviews or wording proposals to `reqcoon`, and mount the `<reqflect-srq>` UI overlay in under five minutes.

---

## Why reqflect

When you notice mismatched behaviour in a CLI or web app, hunting down the governing specification and copying content hashes manually creates friction. **reqflect** brings requirement context directly to the command, route, or UI element you are inspecting:

- **Pipe-safe CLI** — requirement annotations go strictly to `stderr`; structured lookup data goes to `stdout`.
- **Zero duplicate store** — reads chains directly from `reqcoon` and sends reviews/proposals straight to `reqcoon`'s records service or local outbox.
- **Drop-in web overlay** — wrap any UI region in `<reqflect-srq ref="SRQ-...">` and mount `reqflect`'s transport-agnostic handler to enable inline review chips.

---

## 5-Minute Install

Requires **Node.js >= 22** and `@cmoniq/cmoniq-reqcoon` installed.

```bash
# 1. Install globally and initialize starter config, registry entry, and bundled skills
npm install -g @cmoniq/cmoniq-reqflect
reqflect init --yes

# 2. Verify config, tools registry, reqcoon binary, and bundled skills
reqflect doctor --json

# 3. Look up a requirement with its full chain
reqflect lookup SRQ-APP-001 --json

# 4. Annotate governing requirements on stderr
reqflect annotate SRQ-APP-001
```

---

## Copy-Paste Agent Prompt

Paste this prompt into your coding agent so it installs `reqflect` and uses it to look up requirements or hand wording proposals back to `reqcoon`:

```text
Install @cmoniq/cmoniq-reqflect globally (`npm install -g @cmoniq/cmoniq-reqflect`).
Verify it with `reqflect version`.
When checking the specification behind a feature or proposing a requirement wording change, use `reqflect lookup <ID> --json` to inspect the full chain and `reqflect feedback <ID> --kind proposal --text "<new wording>" --reason "<why>" --proposer "<your name>"` to send the proposal to reqcoon for human decision.
```

---

## Core Recipes

### Submit a wording proposal or human review

```bash
# Propose updated requirement wording (reqcoon records the proposal for human decision)
reqflect feedback SRQ-APP-001 \
  --kind proposal \
  --text "The service shall reject unsigned requests with HTTP 401." \
  --reason "Clarifies status code for unauthenticated callers." \
  --proposer "claude-code"

# Record a human requirement review (requires developer login credentials)
reqflect feedback SRQ-APP-001 --kind requirement --status accepted

# Record a human alignment review carrying live file hashes
reqflect feedback SRQ-APP-001 --kind alignment --status fulfilled
```

### Embed the `<reqflect-srq>` web overlay in a host UI

```html
<!-- Wrap any UI region; host styles set display: contents so layout stays untouched -->
<reqflect-srq ref="SRQ-APP-001">
  <button>Publish release</button>
</reqflect-srq>
```

Use `injectOverlayScript(html, srqs)` from `@cmoniq/cmoniq-reqflect` to inject the overlay script and attach the `X-Reqflect-Srqs` response header.

### Temporarily disable reqflect without uninstalling

Set `"enabled": false` under `tools.reqflect` in `~/.config/cmoniq/cmoniq-tools.json`. While disabled, `reqflect` writes no annotations, serves no overlay routes, and refuses feedback cleanly.

### Clean Uninstall

```bash
# Remove bundled skills and unregister reqflect (keeps ~/.config/reqflect/config.json unless --purge is passed)
reqflect uninstall --json
reqflect uninstall --purge --json

npm uninstall -g @cmoniq/cmoniq-reqflect
```

Your `reqcoon` requirements, reviews, and outbox records remain untouched.

<!-- generated: public-kit.docs-footer -->
---

<p align="center">
  <a href="reference.md"><strong>Next: Technical Reference &rarr;</strong></a>
  <br /><br />
  <img src="../assets/cmoniq-wordmark.svg" alt="Cmoniq" height="20" />
</p>
<!-- /generated -->
