# Reqflect UI — Structural Design

## 1. Primary user jobs
- **Job 1 (primary):** Inspect the governing `PRQ → EPI → UC → SRQ` lineage and full untruncated system requirement wording behind any wrapped host UI region in 1 click without shifting host layout.
- **Job 2 (secondary):** Submit a Requirement wording review (`Accept` / `Dispute`), Alignment review (`Fulfilled` / `Violated`), or revised wording Proposal (`Use current wording` + edit) directly in place in `<= 2` interactions.

## 2. Screen archetype
- **Archetype:** `A6 — Embedded Overlay (Host-Mounted)` (`05_documentation/06_design/screen-archetypes.md`, `adoption-and-overrides.md` §4), `Operate` mode.
- **Why:** `reqflect` has no standalone page or top bar; it mounts invisibly (`display: contents`) into any Ligne Claire host UI and portals non-occluding inspection popovers above host chrome.

## 3. Screen anatomy & primary flow
- **Top bar:** None (embedded overlay inheriting the host's top bar and Light/Dark theme). Renders zero DOM chrome when `data-reqflect="off"` or disabled in tools config (`SRQ-RFL-014`).
- **Primary canvas / mount:** `<reqflect-srq ref="SRQ-...">` with `display: contents` prepends one quiet corner trigger chip (`.lc-overlay-chip.reqflect-pinned`, `top: 8px; left: 8px; z-index: 45`) into its target host element. Host containers reserve top-left clearance (`:has(> .lc-overlay-chip)`) so chips never collide with host headings or brand marks.
- **Detail / action surface:** Single portaled popover (`role="dialog"`, `.lc-popover.reqflect-popover-layout`, `z-index: 2147483000`, `width: min(448px, calc(100vw - 24px))`) anchored next to its chip and dynamically repositioned on viewport `resize` and `scroll`. Header keeps `[icon] SRQ-ID [project-badge] [×]` on one row without wrapping `×`, duplicating `reqflect` badges, or showing empty hidden pills. Body displays lineage (`lc-lineage`), full untruncated SRQ quote (`lc-quote`), and 3-tab `lc-segmented` forms (`Requirement` / `Alignment` / `Propose`).
- **Primary flow (`<= 2` interactions):**
  - *Inspect & judge:* Click `.lc-overlay-chip` (1 click) → click `Accept`/`Dispute` (or `Alignment` → `Fulfilled`/`Violated`) and submit (2nd click).
  - *Propose change:* Open chip → switch to `Propose` → click `Use current wording` → revise and submit.

### Moments

The steps and the recovery of each job are in [WORKFLOWS.md](./WORKFLOWS.md).

| Moment | First look | Linked target | Quiet | Held back |
|---|---|---|---|---|
| **1. Look closer (popover)** | Wording of the requirement | Its chain | Close | File and check details |
| **2. Judge or propose (forms)** | The two verdicts, or the new text | Note or reason, then save | The other tabs | File and check details |
| **3. Refused or waiting** | The reason, in the form or the popover | `Retry`, or save again | Close | Forms, while nothing can be read |

## 4. Disclosure budget
- **Always visible (Tier 1):** Quiet `.lc-overlay-chip` (mirror icon + `SRQ-...` ID) on each wrapped host region; once opened, lineage, SRQ wording, and primary verdict buttons stay immediately reachable without hunting.
- **On-demand pane / drawer (Tier 2):** Portaled inspection popover with `Requirement`, `Alignment`, and `Propose` segmented tabs. Opening a second chip cleanly runs `closePopover()` on the first so only one popover and one listener set remain active.
- **Folded in place (Tier 3):** Provenance metadata (`File:` source path, `Spec:` / `Check:` state tags) demotes to a compact disclosure/footer (with non-wrapping key labels and `overflow-wrap: anywhere` paths) so long paths never break labels vertically or push verdict forms below the popover fold.
- **Modal only (Tier 4):** None — the portaled popover acts as a single lightweight dialog (moves and traps keyboard focus while open, closes on `Escape` / outside click / `×`, and restores focus to its origin `.lc-overlay-chip`). **No separate `lc-info-dialog` (`i` trigger)** on the embedded overlay.

## 5. Cardinality & edge states
- **Empty (`0` lineage links / missing wording):** Omits the lineage list when empty and falls back to title or explicit `"No requirement text recorded."` copy.
- **Typical load:** 1–3 wrapped regions visible in a host viewport, 1–3 lineage links, 2–5 lines of SRQ wording; verdict controls remain visible above the fold inside the popover.
- **Dense (`5+` lineage links / long SRQ / `375px` viewport):** Lineage and quote scroll inside `.reqflect-pop-body` without crowding out primary verdict actions; long unbroken paths wrap (`overflow-wrap: anywhere`); popover clamps inside `12px` viewport edges on open, `resize`, and `scroll` with a single-row header and `>= 44×44px` narrow touch targets.
- **Offline / error / read-only:** When `reqcoon` lookup fails (`502` / offline / unknown ID), show the explicit `REFUSED` `lc-explain-box` (`cause` + `way out`) with a `Retry` trigger and **hide or disable the `Requirement` / `Alignment` / `Propose` submission forms** so no blind review is submitted against unreadable wording.

## 6. Anti-goals & flavor overrides
- **Explicit anti-goals:**
  - Never disturb host Flex/Grid flow (`display: contents` invariant) or inject a top bar, theme switcher, or separate `i` info dialog into the host.
  - Never allow blind review or proposal submission while SRQ lookup is refused/unavailable.
  - Never bundle raw hex colors or visual component CSS inside `OVERLAY_STYLE` (keep layout-only; inherit all look rules from host `tokens.css`, `core.css`, and `components.css`).
- **Flavor / visual overrides:** None (pure Ligne Claire core inherited from the host surface, plus the `14px`/`18px` `reqflect` mirror SVG icon).
