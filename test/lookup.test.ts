import assert from "node:assert/strict"
import { lookupRequirement, lookupRequirements } from "../src/lookup.js"
import { RefusalError } from "../src/logging/refusal-error.js"
import { fakeWorkspace, FAKE_PRQ_ID, FAKE_SRQ_ID, FAKE_UC_ID } from "./fixture/workspace.js"
import { reqflectTest } from "./tst-id.js"

/**
 * The lookup: what reqflect shows where a requirement is used.
 *
 * The requirements come from Reqcoon and from nowhere else (SRQ-RFL-002), and every
 * requirement comes with its chain of product requirement, epic and use case
 * (SRQ-RFL-001).
 */

reqflectTest("TST-RFL-001", ["SRQ-RFL-001", "SRQ-RFL-002"], "shows a requirement with its chain", async () => {
  const workspace = fakeWorkspace()
  try {
    const infos = lookupRequirements([FAKE_SRQ_ID], workspace.options)
    assert.equal(infos.length, 1)
    const info = infos[0]
    assert.equal(info.id, FAKE_SRQ_ID)
    assert.equal(info.project, "reqcoon")
    assert.equal(info.kind, "SRQ")
    assert.equal(info.requirement, "The tool shall show the requirement behind a command.")
    assert.equal(info.verification, "Test — TST-RFL-001")
    assert.deepEqual(info.serves, [FAKE_UC_ID])
    assert.equal(info.chain.prqs[0]?.id, "PRQ-TEST-001")
    assert.equal(info.chain.prqs[0]?.title, "The requirements are visible")
    assert.equal(info.chain.epics[0]?.id, "EPI-TEST-001")
    assert.equal(info.chain.ucs[0]?.id, FAKE_UC_ID)
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-001", ["SRQ-RFL-001", "SRQ-RFL-002"], "looks one requirement up", async () => {
  const workspace = fakeWorkspace()
  try {
    const info = lookupRequirement(FAKE_SRQ_ID, workspace.options)
    assert.equal(info.id, FAKE_SRQ_ID)
    assert.equal(info.chain.srqs[0]?.id, FAKE_SRQ_ID)
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-016", ["SRQ-RFL-002"], "refuses a lookup of a requirement that the answer of Reqcoon does not hold", () => {
  const workspace = fakeWorkspace()
  try {
    const options = {
      ...workspace.options,
      run: () => ({
        status: 0,
        stdout: JSON.stringify({ items: [{ id: FAKE_PRQ_ID, kind: "PRQ", project: "reqcoon" }] }),
        stderr: "",
      }),
    }
    assert.throws(
      () => lookupRequirement(FAKE_SRQ_ID, options),
      (error: unknown) => {
        assert.ok(error instanceof RefusalError, `the lookup answered instead of refusing: ${String(error)}`)
        assert.match(error.message, /REFUSED: no requirement with the id SRQ-TEST-001 was found\./)
        assert.match(error.message, /Looked in the requirements of Reqcoon\./)
        assert.match(error.message, /Found instead: PRQ-TEST-001\./)
        assert.match(error.message, /Run: reqcoon search SRQ-TEST-001/)
        return true
      },
    )
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-017", ["SRQ-RFL-002"], "refuses an answer of Reqcoon that reqflect cannot read", () => {
  const workspace = fakeWorkspace()
  try {
    const answers: readonly { readonly item: unknown; readonly text: RegExp }[] = [
      {
        item: { id: FAKE_SRQ_ID, kind: "UNKNOWN", project: "reqcoon" },
        text: /Reqcoon answered with the requirement SRQ-TEST-001 of the kind "UNKNOWN", which is not one of PRQ, EPI, UC, SRQ/,
      },
      {
        item: { kind: "SRQ", project: "reqcoon" },
        text: /Reqcoon answered with an item that names no requirement/,
      },
      {
        item: "not a record",
        text: /Reqcoon answered with an item that names no requirement/,
      },
    ]
    for (const answer of answers) {
      const options = {
        ...workspace.options,
        run: () => ({ status: 0, stdout: JSON.stringify({ items: [answer.item] }), stderr: "" }),
      }
      assert.throws(
        () => lookupRequirement(FAKE_SRQ_ID, options),
        (error: unknown) => {
          assert.ok(error instanceof RefusalError, `the lookup answered instead of refusing: ${String(error)}`)
          assert.match(error.message, /ERROR: the lookup of the requirements did not happen\./)
          assert.match(error.message, answer.text)
          assert.match(error.message, /Run: reqcoon show SRQ-TEST-001 --chain --json/)
          return true
        },
      )
    }
  } finally {
    workspace.cleanup()
  }
})
