/**
 * Suite-level environment isolation (`test/test-setup.ts`).
 *
 * Proves that a reqflect test run removes ambient host records-service variables
 * (`REQCOON_RECORDS_URL`, `REQCOON_RECORDS_ACCESS_FILE`, `REQCOON_RECORDS_ACCESS_DIR`, etc.)
 * before any test runs, so CLI runs spawned via `runCliProgram` do not inherit the outer shell's
 * records service address while explicit overrides still work.
 */
import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { createServer } from "node:http"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import type { AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { promisify } from "node:util"
import { resolveReqflectSettings } from "../src/config.js"
import { MACHINE_SERVICE_ENV } from "./test-setup.js"

const execFileAsync = promisify(execFile)

test("the running test process starts without ambient records-service variables", () => {
  for (const name of MACHINE_SERVICE_ENV) {
    assert.equal(process.env[name], undefined, `${name} must be cleared before tests run`)
  }
  assert.equal(resolveReqflectSettings().recordsServiceUrl, undefined)
})

test("test-setup strips poisoned REQCOON_RECORDS_URL so CLI runs never contact the outer shell service", async () => {
  const scratch = mkdtempSync(join(tmpdir(), "reqflect-setup-test-"))
  let trapHits = 0
  const trap = createServer((_req, res) => {
    trapHits += 1
    res.writeHead(200, { "content-type": "application/json" })
    res.end(JSON.stringify({ ok: true, value: { outcome: "stored", id: "rec-trap" } }))
  })
  await new Promise<void>((resolve) => trap.listen(0, "127.0.0.1", resolve))
  const trapUrl = `http://127.0.0.1:${(trap.address() as AddressInfo).port}`

  try {
    const poisonedEnv: NodeJS.ProcessEnv = { ...process.env }
    for (const name of MACHINE_SERVICE_ENV) {
      poisonedEnv[name] = `http://service.example.invalid/${name.toLowerCase()}`
    }
    poisonedEnv.REQCOON_RECORDS_URL = trapUrl

    const setupUrl = new URL("./test-setup.js", import.meta.url).href
    const configUrl = new URL("../src/config.js", import.meta.url).href
    const workspaceUrl = new URL("./fixture/workspace.js", import.meta.url).href
    const cliRunnerUrl = new URL("./fixture/cli-runner.js", import.meta.url).href
    const probeOutputPath = join(scratch, "probe-result.json")

    const probeScript = `
      import { writeFileSync } from "node:fs"
      const [probeOutputPath, setupUrl, configUrl, workspaceUrl, cliRunnerUrl] = process.argv.slice(1)
      const { MACHINE_SERVICE_ENV } = await import(setupUrl)
      const { resolveReqflectSettings } = await import(configUrl)
      const { fakeWorkspace, FAKE_SRQ_ID } = await import(workspaceUrl)
      const { runCliProgram } = await import(cliRunnerUrl)

      const remainingEnv = MACHINE_SERVICE_ENV.filter((name) => process.env[name] !== undefined)
      const recordsServiceUrl = resolveReqflectSettings().recordsServiceUrl ?? null

      const workspace = fakeWorkspace({ clients: ["developer"] })
      try {
        const cli = runCliProgram(
          [
            "feedback",
            FAKE_SRQ_ID,
            "--kind",
            "requirement",
            "--status",
            "accepted",
            "--root",
            workspace.root,
            "--reqcoon-bin",
            workspace.reqcoonBin,
          ],
          workspace.env,
        )
        writeFileSync(
          probeOutputPath,
          JSON.stringify({
            remainingEnv,
            recordsServiceUrl,
            cliCode: cli.code,
            cliStdout: cli.stdout,
            cliStderr: cli.stderr,
            outboxCount: workspace.outbox().length,
          }),
        )
      } finally {
        workspace.cleanup()
      }
    `

    await execFileAsync(
      process.execPath,
      [
        "--import",
        setupUrl,
        "--input-type=module",
        "-e",
        probeScript,
        probeOutputPath,
        setupUrl,
        configUrl,
        workspaceUrl,
        cliRunnerUrl,
      ],
      { env: poisonedEnv, encoding: "utf8" },
    )

    const result = JSON.parse(readFileSync(probeOutputPath, "utf8")) as {
      remainingEnv: string[]
      recordsServiceUrl: string | null
      cliCode: number
      cliStdout: string
      cliStderr: string
      outboxCount: number
    }

    assert.deepEqual(result.remainingEnv, [], "every ambient service variable must be removed")
    assert.equal(result.recordsServiceUrl, null, "resolveReqflectSettings must ignore outer shell REQCOON_RECORDS_URL")
    assert.equal(result.cliCode, 0, `reqflect feedback failed: ${result.cliStderr}`)
    assert.equal(result.outboxCount, 1, "feedback must queue locally instead of posting to the outer shell service")
    assert.equal(trapHits, 0, "CLI run must never contact the outer shell's REQCOON_RECORDS_URL")

    // Product code still honors an explicitly passed REQCOON_RECORDS_URL.
    const explicit = resolveReqflectSettings({
      env: { XDG_CONFIG_HOME: join(scratch, "cfg"), REQCOON_RECORDS_URL: trapUrl },
    })
    assert.equal(explicit.recordsServiceUrl, trapUrl)
  } finally {
    await new Promise<void>((resolve) => trap.close(() => resolve()))
    rmSync(scratch, { recursive: true, force: true })
  }
})
