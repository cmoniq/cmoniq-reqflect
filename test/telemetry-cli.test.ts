import assert from "node:assert/strict"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import {
  cmoniqToolsPath,
  readCmoniqToolsRegistry,
  readUsageState,
  resolveTelemetryConfig,
  telemetryUsageStatePath,
  type TelemetryFetch,
} from "@cmoniq/cmoniq-config"
import { runReqflectDoctor, runReqflectInit, runReqflectUninstall } from "../src/lifecycle.js"
import { pushReqflectRizzplay } from "../src/skills.js"
import {
  maybeDispatchReqflectDailyPulse,
  maybeDispatchReqflectUninstallPulse,
  recordReqflectUsage,
  runReqflectTelemetryCommand,
} from "../src/telemetry.js"

function captureStdout(fn: () => Promise<number>): Promise<{ code: number; stdout: string }> {
  let stdout = ""
  const orig = process.stdout.write.bind(process.stdout)
  process.stdout.write = ((chunk: string | Uint8Array) => {
    stdout += typeof chunk === "string" ? chunk : Buffer.from(chunk).toString("utf8")
    return true
  }) as typeof process.stdout.write
  return fn()
    .then((code) => ({ code, stdout }))
    .finally(() => {
      process.stdout.write = orig
    })
}

test("reqflect telemetry, telemetry feedback, doctor status, pushFunction, pulses, and purge honor SRQ-RFL-015", async () => {
  const dir = mkdtempSync(join(tmpdir(), "reqflect-telemetry-"))
  const env: NodeJS.ProcessEnv = {
    HOME: dir,
    XDG_CONFIG_HOME: join(dir, ".config"),
    XDG_STATE_HOME: join(dir, ".local", "state"),
    XDG_CACHE_HOME: join(dir, ".cache"),
  }
  try {
    const init = runReqflectInit({ env, yes: true })
    assert.equal(init.ok, true)
    assert.equal(readCmoniqToolsRegistry(cmoniqToolsPath(env)).tools.reqflect?.pushFunction?.push, "pushReqflectRizzplay")
    assert.ok(pushReqflectRizzplay({ env }).files.length >= 1)

    const docBefore = runReqflectDoctor({ env })
    assert.deepEqual(docBefore.telemetry, { dailyPulse: false, checkIns: true })

    let hits = 0
    const fetchImpl: TelemetryFetch = async () => {
      hits += 1
      return new Response(JSON.stringify({ ok: true, recorded: true }), { status: 201 })
    }
    assert.equal((await maybeDispatchReqflectDailyPulse({ env, fetchImpl })).sent, false)
    assert.equal((await maybeDispatchReqflectUninstallPulse({ env, fetchImpl })).sent, false)
    assert.equal(hits, 0)

    const preview = await captureStdout(() => runReqflectTelemetryCommand(["preview", "--json"], { env }))
    assert.equal(preview.code, 0)
    assert.ok(JSON.parse(preview.stdout).tools.reqflect)

    assert.equal((await captureStdout(() => runReqflectTelemetryCommand(["enable", "--json"], { env }))).code, 0)
    assert.equal(runReqflectDoctor({ env }).telemetry.dailyPulse, true)

    assert.equal((await maybeDispatchReqflectDailyPulse({ env, now: "2026-12-23T12:00:00Z", fetchImpl })).sent, true)
    assert.equal(hits, 1)

    recordReqflectUsage({ env, now: "2026-12-23T12:00:00Z", runs: 2, errors: 0 })
    assert.equal(readUsageState(telemetryUsageStatePath(env)).days["2026-12-23"]?.runs, 2)

    const email = ["reviewer", "example.com"].join("@")
    const dry = await captureStdout(() =>
      runReqflectTelemetryCommand(
        ["feedback", "--origin", "agent_assisted", "--category", "cli_error", "--summary", `Note for ${email}`, "--json"],
        { env, fetchImpl },
      ),
    )
    assert.equal(dry.code, 0)
    assert.equal(hits, 1)
    assert.equal(JSON.parse(dry.stdout).payload.summary.includes(email), false)

    const sent = await captureStdout(() =>
      runReqflectTelemetryCommand(
        ["feedback", "--rating", "5", "--category", "praise", "--summary", "Helpful", "--send", "--json"],
        { env, fetchImpl },
      ),
    )
    assert.equal(sent.code, 0)
    assert.equal(hits, 2)

    assert.equal((await maybeDispatchReqflectUninstallPulse({ env, now: "2026-12-23T14:00:00Z", fetchImpl })).sent, true)
    assert.equal(hits, 3)

    runReqflectUninstall({ env, purge: true })
    assert.equal(resolveTelemetryConfig(readCmoniqToolsRegistry(cmoniqToolsPath(env))).installId, null)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
