# reqflect — Workflows

The jobs of a developer and an agent where a screen shows its requirement: review it, or propose a better wording ([DESIGN.md](./DESIGN.md)).

---

## `WF-RFL-01` — Review a requirement on the screen

- **Kind:** `ui`
- **Traces to:** `SRQ-RFL-001`, `SRQ-RFL-005`, `SRQ-RFL-006`, `SRQ-RFL-012`
- **Actor & surfaces:** Developer · overlay in the UI of a tool
- **Trigger:** A part of a screen looks wrong, or its requirement is unclear
- **Interaction budget:** `<= 4` clicks
- **Success criterion:** The review of the developer is recorded with its note, or the form says that it still waits
- **Proof:** `test/overlay-browser.test.ts` (`WF-RFL-01`), `test/sink.test.ts` (`WF-RFL-01`)

| Step | Place | Affordance (Mouse / Keyboard) | UI State & Feedback | Moment | Next Place |
|---|---|---|---|---|---|
| 1 | Host UI | Click the chip with the id of the requirement | The popover shows the wording and its chain | 1. Look closer (popover) | Popover |
| 2 | Popover | Stay on `Requirement` for the wording, or click `Alignment` for what the screen shows | The form of that review | 2. Judge or propose (forms) | Popover |
| 3 | Popover | Click `Accept` or `Dispute`, or `Fulfilled` or `Violated` | The chosen button is pressed | 2. Judge or propose (forms) | Popover |
| 4 | Popover | Write a note and save | `Saved.` | 2. Judge or propose (forms) | Done |

- **Recovery & edge branches:**
  - **The requirement cannot be read:** the forms stay hidden → repair the cause, click `Retry`, rejoin Step 2.
  - **A dispute has no reason:** the server refuses it → write the reason, rejoin Step 4.
  - **No login of the developer:** the refusal names the file to write → rejoin Step 4.
  - **The records service is away:** `Not sent yet` → the review waits in the outbox of reqcoon and is sent later; clean end.

---

## `WF-RFL-02` — Propose a new wording

- **Kind:** `ui`
- **Traces to:** `SRQ-RFL-008`, `SRQ-RFL-010`, `SRQ-RFL-012`
- **Actor & surfaces:** Developer · overlay in the UI of a tool; agent · `reqflect` CLI
- **Trigger:** The wording of a requirement should change
- **Interaction budget:** `<= 4` clicks, or `1` command
- **Success criterion:** The proposal waits for the decision in reqcoon, with the name of who proposed it
- **Proof:** `test/config.test.ts` (`WF-RFL-02`), `test/sink.test.ts` (`WF-RFL-02`)

| Step | Place | Affordance (Mouse / Keyboard) | UI State & Feedback | Moment | Next Place |
|---|---|---|---|---|---|
| 1 | Host UI | Click the chip, then `Propose` | The form of the proposal | 1. Look closer (popover) | Popover |
| 2 | Popover | Click `Use current wording` and edit it | The field holds the exact new text | 2. Judge or propose (forms) | Popover |
| 3 | Popover | Write the reason and click `Submit proposal` | `Saved.` | 2. Judge or propose (forms) | Done |

- **Recovery & edge branches:**
  - **An agent proposes:** `reqflect feedback <id> --kind proposal --text "<text>" --reason "<why>" --proposer "<own name>"` replaces Steps 1–3 → clean end.
  - **The command line names no proposer:** it is refused with exit `2` → add `--proposer` and repeat.
  - **The records service is away:** the proposal waits in the outbox of reqcoon and is sent later; clean end.
