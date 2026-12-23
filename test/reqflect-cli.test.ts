import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, rmSync, symlinkSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { runCliProgram } from "./fixture/cli-runner.js"

/**
 * The levels of the command line of reqflect — the tests of the rows SRQ-HRN-093 and
 * SRQ-HRN-094.
 *
 * The tests walk every level of the command line with `--help` and with `-h`, and they
 * offer the command line a word that it does not know. The command line runs as the
 * program it is, so the test reads the exit code and the two outputs as a person reads
 * them.
 */

/** The levels of the command line of reqflect, with the words that lead to them. */
const LEVELS: readonly (readonly string[])[] = [
  [],
  ["init"],
  ["update"],
  ["doctor"],
  ["uninstall"],
  ["lookup"],
  ["annotate"],
  ["feedback"],
  ["overlay"],
  ["version"],
  ["help"],
]

/** The commands of the level of reqflect that the refusal has to name. */
const COMMANDS: readonly string[] = [
  "init",
  "update",
  "doctor",
  "uninstall",
  "lookup",
  "annotate",
  "feedback",
  "overlay",
  "version",
  "help",
]

test("reqflect prints the package version on --version and -V and exits 0", () => {
  const expected = runCliProgram(["version"]).stdout.trim()
  for (const flag of ["--version", "-V"]) {
    const answer = runCliProgram([flag])
    assert.equal(answer.code, 0, `${flag} failed: ${answer.stderr}`)
    assert.equal(answer.stdout.trim(), expected)
    assert.equal(answer.stderr, "")
  }
})

test("TST-HRN-093: every level of the command line prints its own usage and does nothing else", () => {
  for (const level of LEVELS) {
    for (const option of ["--help", "-h"]) {
      const answer = runCliProgram([...level, option])
      const name = level.length > 0 ? `reqflect ${level.join(" ")}` : "reqflect"
      assert.equal(answer.code, 0, `${name} ${option} answered with the code ${answer.code}: ${answer.stderr}`)
      assert.ok(answer.stdout.includes(name), `${name} ${option} printed no usage of its level: ${answer.stdout}`)
      assert.equal(answer.stderr, "", `${name} ${option} wrote to the error output: ${answer.stderr}`)
    }
  }
})

test("TST-HRN-094: an unknown command is refused, named, and answered with the words of the level", () => {
  const answer = runCliProgram(["bogus"])
  assert.equal(answer.code, 2, `the unknown command answered with the code ${answer.code}: ${answer.stderr}`)
  assert.match(answer.stderr, /unknown command: bogus/)
  assert.match(answer.stderr, /commands of this level:/)
  for (const word of COMMANDS) {
    assert.ok(answer.stderr.includes(word), `the refusal did not list the word ${word}: ${answer.stderr}`)
  }
  assert.equal(answer.stdout, "", `the unknown command printed something: ${answer.stdout}`)
})

test("TST-HRN-094: an unknown flag is refused, named, and answered with the flags of the level", () => {
  const atRoot = runCliProgram(["--bogus"])
  assert.equal(atRoot.code, 2, `the unknown flag answered with the code ${atRoot.code}: ${atRoot.stderr}`)
  assert.match(atRoot.stderr, /unknown flag: --bogus/)
  assert.match(atRoot.stderr, /flags of this level:/)

  const atFeedback = runCliProgram(["feedback", "--bogus"])
  assert.equal(atFeedback.code, 2, `the unknown flag answered with the code ${atFeedback.code}: ${atFeedback.stderr}`)
  assert.match(atFeedback.stderr, /unknown flag: --bogus/)
  assert.match(atFeedback.stderr, /flags of this level:/)
  assert.match(atFeedback.stderr, /--kind/)
})

test("runs when invoked through an npm-style bin symlink not ending in cli.js", () => {
  const cliTarget = resolve(dirname(fileURLToPath(import.meta.url)), "../src/cli.js")
  const dir = mkdtempSync(join(tmpdir(), "reqflect-bin-symlink-"))
  try {
    const linkPath = join(dir, "reqflect")
    symlinkSync(cliTarget, linkPath)
    const run = spawnSync(process.execPath, [linkPath, "version"], { encoding: "utf8" })
    assert.equal(run.status, 0, `symlink invocation exited ${run.status}: ${run.stderr}`)
    assert.match(run.stdout.trim(), /^\d+\.\d+\.\d+$/, `expected semver on stdout, got: ${JSON.stringify(run.stdout)}`)
    assert.equal(run.stderr, "", `unexpected stderr: ${run.stderr}`)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
