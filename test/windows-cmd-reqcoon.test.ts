import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, it } from "node:test"
import { queueRecordInReqcoon } from "../src/records.js"
import { reqcoonInvocation, runReqcoon } from "../src/reqcoon.js"

const tempDirs: string[] = []

function makeTempDir(prefix = "reqflect-win-cmd-"): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  while (tempDirs.length > 0) rmSync(tempDirs.pop()!, { recursive: true, force: true })
})

describe("Windows .cmd and .js invocation in reqflect", { skip: process.platform !== "win32" }, () => {
  it("runs .js scripts via process.execPath on win32 even when X_OK succeeds on NTFS", () => {
    const root = makeTempDir()
    const jsPath = join(root, "cli.js")
    writeFileSync(jsPath, "process.exit(0);\n")

    const call = reqcoonInvocation(jsPath, ["version"])
    assert.equal(call.command, process.execPath)
    assert.deepEqual(call.args, [jsPath, "version"])
  })

  it("executes reqcoon.cmd in runReqcoon and queueRecordInReqcoon", () => {
    const root = makeTempDir()
    const binDir = join(root, "dir with spaces (1)")
    mkdirSync(binDir, { recursive: true })

    writeFileSync(join(binDir, "reqcoon"), "#!/bin/sh\nexit 99\n")
    writeFileSync(
      join(binDir, "fake-reqcoon.js"),
      [
        "const args = process.argv.slice(2);",
        "if (args[0] === 'version') { process.stdout.write('0.10.0\\n'); process.exit(0); }",
        "if (args[0] === 'record-audit') { process.stdout.write(JSON.stringify({ recordsRecorded: 1, pendingOutbox: 1 }) + '\\n'); process.exit(0); }",
        "process.stdout.write(JSON.stringify({ args }) + '\\n');",
      ].join("\n"),
    )
    const cmdPath = join(binDir, "reqcoon.cmd")
    writeFileSync(cmdPath, `@ECHO OFF\r\n"${process.execPath}" "%~dp0\\fake-reqcoon.js" %*\r\n`)

    const env: NodeJS.ProcessEnv = {
      ...process.env,
      PATH: `${binDir};${process.env.SystemRoot ?? "C:\\Windows"}\\System32`,
      PATHEXT: ".COM;.EXE;.BAT;.CMD",
    }

    const ver = runReqcoon(["version"], { reqcoonBin: cmdPath, env, root })
    assert.equal(ver.status, 0)
    assert.equal(ver.stdout.trim(), "0.10.0")

    const queued = queueRecordInReqcoon({ kind: "test-review" }, { system: "demo", reqcoonBin: cmdPath, env, root })
    assert.equal(queued.queued, true, queued.reason)
    assert.equal(queued.pending, 1)
  })
})
