import assert from "node:assert/strict"
import { fakeWorkspace, FAKE_SRQ_ID } from "./fixture/workspace.js"
import { runCliProgram } from "./fixture/cli-runner.js"
import { reqflectTest } from "./tst-id.js"

/**
 * The notes of a command.
 *
 * They go to the error output and to nowhere else: the normal output of a command
 * belongs to the command, and a tool that pipes it into another tool must not receive
 * requirements in the middle of its data (SRQ-RFL-004).
 */

reqflectTest("TST-RFL-002", ["SRQ-RFL-004"], "writes the requirements of a command to the error output only", () => {
  const workspace = fakeWorkspace()
  try {
    const answer = runCliProgram(
      ["annotate", FAKE_SRQ_ID, "--root", workspace.root, "--reqcoon-bin", workspace.reqcoonBin],
      workspace.env,
    )
    assert.equal(answer.code, 0, answer.stderr)
    assert.equal(answer.stdout, "", "the normal output of the command must stay empty")
    assert.match(answer.stderr, new RegExp(FAKE_SRQ_ID))
    assert.match(answer.stderr, /reqflect feedback/)
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-002", ["SRQ-RFL-004"], "keeps the normal output of a lookup free of notes", () => {
  const workspace = fakeWorkspace()
  try {
    const answer = runCliProgram(
      ["lookup", FAKE_SRQ_ID, "--root", workspace.root, "--reqcoon-bin", workspace.reqcoonBin],
      workspace.env,
    )
    assert.equal(answer.code, 0, answer.stderr)
    assert.match(answer.stdout, /The tool shall show the requirement behind a command\./)
    assert.doesNotMatch(answer.stdout, /Governing requirements/)
    // The error output of a lookup holds the line of its boundary and no note (SRQ-RFL-004).
    assert.doesNotMatch(answer.stderr, /Governing requirements/)
    assert.equal(
      answer.stderr.trim().split("\n").length,
      1,
      `the lookup wrote more than the line of its boundary: ${answer.stderr}`,
    )
  } finally {
    workspace.cleanup()
  }
})
