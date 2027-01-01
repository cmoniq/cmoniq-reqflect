import assert from "node:assert/strict"
import { srqDefinitionHash } from "../src/hash.js"
import { feedbackSink } from "../src/sink.js"
import { fakeWorkspace, FAKE_PRQ_ID, FAKE_SRQ_HASH, FAKE_SRQ_ID } from "./fixture/workspace.js"
import { reqflectTest } from "./tst-id.js"

/**
 * The sink: the one way out of reqflect.
 *
 * A review of the developer needs the login of the developer (SRQ-RFL-006) and a
 * proposal carries the target, the new text, the facts, the proposer and the reason
 * (SRQ-RFL-009). While the service of Reqcoon is away the record waits in the outbox of
 * Reqcoon (SRQ-RFL-012).
 */

reqflectTest("TST-RFL-003", ["SRQ-RFL-005", "SRQ-RFL-007", "SRQ-RFL-012"], "queues a review in the outbox of Reqcoon while the service is away (WF-RFL-01)", async () => {
  const workspace = fakeWorkspace({ clients: ["developer"] })
  try {
    const sink = feedbackSink({ ...workspace.options, env: workspace.env })
    const result = await sink.submit({ kind: "human-requirement-review", target: FAKE_SRQ_ID, status: "accepted" })
    assert.equal(result.outcome, "queued")
    const queued = workspace.outbox()
    assert.equal(queued.length, 1)
    const record = queued[0].record
    assert.equal(record.kind, "human-requirement-review")
    assert.equal(record.system, "reqcoon")
    assert.equal(record.srq, FAKE_SRQ_ID)
    assert.equal(record.status, "accepted")
    assert.equal(record.reviewer, "developer")
    assert.equal(record.srqHash, FAKE_SRQ_HASH)
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-003", ["SRQ-RFL-006"], "records no review without the login of the developer", async () => {
  const workspace = fakeWorkspace()
  try {
    const sink = feedbackSink({ ...workspace.options, env: workspace.env })
    const result = await sink.submit({ kind: "human-requirement-review", target: FAKE_SRQ_ID, status: "accepted" })
    assert.equal(result.outcome, "refused")
    assert.match(String(result.reason), /login of the developer/)
    assert.equal(workspace.outbox().length, 0)
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-003", ["SRQ-RFL-005", "SRQ-RFL-007"], "carries the hashes of the requirement and of its files into an alignment review", async () => {
  const workspace = fakeWorkspace({ clients: ["developer"] })
  try {
    const sink = feedbackSink({ ...workspace.options, env: workspace.env })
    const result = await sink.submit({ kind: "human-alignment-review", target: FAKE_SRQ_ID, status: "fulfilled" })
    assert.equal(result.outcome, "queued")
    const record = workspace.outbox()[0].record
    assert.equal(record.kind, "human-alignment-review")
    assert.equal(record.status, "fulfilled")
    assert.equal(record.srqHash, FAKE_SRQ_HASH)
    assert.equal(record.implHash, "impl-hash-001")
    assert.equal(record.testHash, "test-hash-001")
    assert.equal(record.docHash, "doc-hash-001")
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-003", ["SRQ-RFL-008", "SRQ-RFL-009", "SRQ-RFL-011"], "hands a proposal over with the facts and the new hash (WF-RFL-02)", async () => {
  const workspace = fakeWorkspace({ clients: ["agents"] })
  try {
    const sink = feedbackSink({ ...workspace.options, env: workspace.env })
    const newText = "The tool shall show the requirement behind every command."
    const result = await sink.submit({
      kind: "proposal",
      target: FAKE_SRQ_ID,
      newText,
      reason: "the wording of the requirement is not exact",
    })
    assert.equal(result.outcome, "queued")
    const record = workspace.outbox()[0].record
    assert.equal(record.kind, "proposal")
    assert.equal(record.target, FAKE_SRQ_ID)
    assert.equal(record.targetKind, "SRQ")
    assert.equal(record.newText, newText)
    assert.equal(record.facts, FAKE_SRQ_HASH)
    assert.equal(record.proposer, "agents")
    assert.match(String(record.reason), /not exact/)
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-003", ["SRQ-RFL-005"], "refuses a dispute without a reason", async () => {
  const workspace = fakeWorkspace({ clients: ["developer"] })
  try {
    const sink = feedbackSink({ ...workspace.options, env: workspace.env })
    const result = await sink.submit({ kind: "human-requirement-review", target: FAKE_SRQ_ID, status: "disputed" })
    assert.equal(result.outcome, "refused")
    assert.match(String(result.reason), /reason/)
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-003", ["SRQ-RFL-005"], "records no review of anything but a system requirement", async () => {
  const workspace = fakeWorkspace({ clients: ["developer"] })
  try {
    const sink = feedbackSink({ ...workspace.options, env: workspace.env })
    const result = await sink.submit({ kind: "human-requirement-review", target: FAKE_PRQ_ID, status: "accepted" })
    assert.equal(result.outcome, "refused")
    assert.match(String(result.reason), /system requirement/)
    assert.equal(workspace.outbox().length, 0)
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-003", ["SRQ-RFL-005", "SRQ-RFL-007"], "hands the record to the service of Reqcoon while it is there", async () => {
  const workspace = fakeWorkspace({ clients: ["developer"] })
  try {
    const asked: { url?: string; body?: unknown } = {}
    const fetchImpl = (async (url: string, init: { body?: string }) => {
      asked.url = String(url)
      asked.body = JSON.parse(String(init.body))
      return new Response(
        JSON.stringify({ ok: true, value: { outcome: "stored", record: { id: "human-requirement-review:abc" } } }),
        { status: 200, headers: { "content-type": "application/json" } },
      )
    }) as unknown as typeof fetch
    const sink = feedbackSink({
      ...workspace.options,
      env: { ...workspace.env, REQCOON_RECORDS_URL: "http://records.invalid" },
      fetchImpl,
    })
    const result = await sink.submit({ kind: "human-requirement-review", target: FAKE_SRQ_ID, status: "accepted" })
    assert.equal(result.outcome, "stored")
    assert.equal(result.recordId, "human-requirement-review:abc")
    assert.match(String(asked.url), /\/records\/putRecord$/)
    assert.equal((asked.body as Record<string, unknown>).srqHash, FAKE_SRQ_HASH)
    assert.equal(workspace.outbox().length, 0)
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-003", ["SRQ-RFL-002"], "hashes the wording of a requirement as Reqcoon does", () => {
  const hash = srqDefinitionHash({
    id: "SRQ-TEST-001",
    requirement: "The tool shall show the requirement behind a command.",
    verification: "Test — TST-RFL-001",
    serves: ["UC-TEST-001"],
    docState: "open",
  })
  assert.equal(hash, "e19275fc8ed268c5")
})
