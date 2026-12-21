import assert from "node:assert/strict"
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { runCliProgram } from "./fixture/cli-runner.js"
import { fakeWorkspace, failingReqcoonProgram, FAKE_SRQ_ID } from "./fixture/workspace.js"
import { reqflectTest } from "./tst-id.js"

/**
 * The archives of the runs of reqflect.
 *
 * The archive of a failed run is what a person reads when the program did not do what it
 * was asked: the line that names the failure, with its event and its cause. The archive of
 * a run that worked tells what happened: the start, the boundaries and the end with the
 * exit code of the run.
 */

/**
 * Runs the command line and reads the archive of the run.
 *
 * Every run writes into a folder of its own, so the archive of this run is the only file
 * of the folder and the test reads it without guessing.
 */
function archiveOfRun(args: readonly string[], env: NodeJS.ProcessEnv): string {
  const folder = mkdtempSync(join(tmpdir(), "reqflect-archive-"))
  try {
    runCliProgram(args, { ...env, CMON_LOG_DIR: folder })
    const archives = readdirSync(folder).filter(
      (name) => name.endsWith(".log") && !name.endsWith("_csummary.log"),
    )
    assert.equal(archives.length, 1, `the run wrote ${archives.length} archives: ${archives.join(", ")}`)
    return readFileSync(join(folder, archives[0]), "utf8")
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}

reqflectTest("TST-RFL-013", ["SRQ-RFL-013"], "the archive of a failed run names the failure with its event and its cause", () => {
  const workspace = fakeWorkspace()
  try {
    const archive = archiveOfRun(
      ["lookup", FAKE_SRQ_ID, "--root", workspace.root, "--reqcoon-bin", failingReqcoonProgram()],
      workspace.env,
    )
    const failure = archive.split("\n").find((line) => line.includes("event=reqflect.lookup.refused"))
    assert.ok(failure, `the archive of the failed run holds no line of the refusal:\n${archive}`)
    assert.match(failure, /\| ERROR/)
    assert.match(failure, /the fake Reqcoon of the failure answers with an error/)
    assert.match(failure, /REQCOON|reqcoon show/)
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-013", ["SRQ-RFL-013"], "the archive of a run that worked tells the start, the boundaries and the end", () => {
  const workspace = fakeWorkspace()
  try {
    const archive = archiveOfRun(
      ["lookup", FAKE_SRQ_ID, "--root", workspace.root, "--reqcoon-bin", workspace.reqcoonBin],
      workspace.env,
    )
    assert.match(archive, /event=reqflect\.run\.started/)
    assert.match(archive, /event=reqflect\.reqcoon_show\.answered/)
    assert.match(archive, /event=reqflect\.run\.finished/)
    assert.match(archive, /exit_code=0/)
    assert.doesNotMatch(archive, /=missing/, `a field of the run was never given:\n${archive}`)
  } finally {
    workspace.cleanup()
  }
})
