import assert from "node:assert/strict"
import { writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import {
  defaultRecordsAccessDir,
  reqflectConfigPath,
  reqflectEnabled,
  resolveReqflectSettings,
  ReqflectConfigError,
} from "../src/config.js"
import { createReqflectHandler, injectOverlayScript } from "../src/http.js"
import { feedbackSink } from "../src/sink.js"
import { fakeWorkspace, FAKE_SRQ_ID } from "./fixture/workspace.js"
import { reqflectTest } from "./tst-id.js"

/**
 * The configuration of reqflect: the config file of reqflect, the config root of the user
 * and the registry of the tools of the machine.
 *
 * Every setting is resolved with the precedence of the ecosystem — the flag of the command
 * line wins over the environment variable, the environment variable wins over the config
 * file, and the config file wins over the default — and a file that cannot be read is a
 * refusal that names the file, the cause and the way out (SRQ-RFL-014).
 */

reqflectTest("TST-RFL-019", ["SRQ-RFL-014"], "reads the config file of reqflect under the config root of the user", () => {
  const workspace = fakeWorkspace()
  try {
    const configHome = workspace.env["XDG_CONFIG_HOME"] ?? ""
    assert.equal(reqflectConfigPath(workspace.env), join(configHome, "reqflect", "config.json"))

    const withoutFile = resolveReqflectSettings({ env: workspace.env })
    assert.equal(withoutFile.reqcoonBin, undefined, "nothing names the program of Reqcoon")
    assert.equal(withoutFile.recordsServiceUrl, undefined, "nothing names the service of the records")
    assert.equal(withoutFile.recordsAccessDir, defaultRecordsAccessDir(workspace.env))
    assert.equal(withoutFile.recordsAccessDir, join(configHome, "reqcoon", "records", "access"))

    workspace.writeConfig({
      reqcoonBin: "/opt/reqcoon",
      recordsServiceUrl: "http://records.test",
      recordsAccessDir: "~/records",
    })
    const withFile = resolveReqflectSettings({ env: workspace.env })
    assert.equal(withFile.reqcoonBin, "/opt/reqcoon")
    assert.equal(withFile.recordsServiceUrl, "http://records.test")
    assert.equal(withFile.recordsAccessDir, join(homedir(), "records"), "the tilde of the config file is the home of the user")
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-020", ["SRQ-RFL-014"], "resolves every setting with the precedence of the ecosystem", () => {
  const workspace = fakeWorkspace()
  try {
    workspace.writeConfig({
      reqcoonBin: "/from/config",
      recordsServiceUrl: "http://from.config",
      recordsAccessDir: "/from/config",
    })

    const fromConfig = resolveReqflectSettings({ env: workspace.env })
    assert.equal(fromConfig.reqcoonBin, "/from/config")
    assert.equal(fromConfig.recordsServiceUrl, "http://from.config")
    assert.equal(fromConfig.recordsAccessDir, "/from/config")

    const fromEnv = resolveReqflectSettings({
      env: {
        ...workspace.env,
        REQFLECT_REQCOON_BIN: "/from/env",
        REQCOON_RECORDS_URL: "http://from.env",
        REQCOON_RECORDS_ACCESS_DIR: "/from/env",
      },
    })
    assert.equal(fromEnv.reqcoonBin, "/from/env", "the environment variable wins over the config file")
    assert.equal(fromEnv.recordsServiceUrl, "http://from.env")
    assert.equal(fromEnv.recordsAccessDir, "/from/env")

    const fromFlag = resolveReqflectSettings({
      env: {
        ...workspace.env,
        REQFLECT_REQCOON_BIN: "/from/env",
        REQCOON_RECORDS_URL: "http://from.env",
        REQCOON_RECORDS_ACCESS_DIR: "/from/env",
      },
      reqcoonBin: "/from/flag",
      recordsServiceUrl: "http://from.flag",
      recordsAccessDir: "/from/flag",
    })
    assert.equal(fromFlag.reqcoonBin, "/from/flag", "the flag of the command line wins over the environment variable")
    assert.equal(fromFlag.recordsServiceUrl, "http://from.flag")
    assert.equal(fromFlag.recordsAccessDir, "/from/flag")
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-021", ["SRQ-RFL-014"], "refuses a config file that cannot be read", () => {
  const workspace = fakeWorkspace()
  try {
    workspace.writeConfig("{ not json")
    assert.throws(
      () => resolveReqflectSettings({ env: workspace.env }),
      (error: unknown) => {
        assert.ok(error instanceof ReqflectConfigError, `the refusal was no ReqflectConfigError: ${String(error)}`)
        assert.match(error.message, /config\.json/, "the refusal names the file")
        assert.match(error.message, /not readable JSON/, "the refusal names the cause")
        assert.match(error.message, /Fix the JSON/, "the refusal names the way out")
        return true
      },
    )
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-021", ["SRQ-RFL-014"], "refuses a field of the config that is not a text", () => {
  const workspace = fakeWorkspace()
  try {
    workspace.writeConfig({ reqcoonBin: 42 })
    assert.throws(
      () => resolveReqflectSettings({ env: workspace.env }),
      (error: unknown) => {
        assert.ok(error instanceof ReqflectConfigError, `the refusal was no ReqflectConfigError: ${String(error)}`)
        assert.match(error.message, /holds 42 instead of a text for "reqcoonBin"/)
        assert.match(error.message, /Fix the field "reqcoonBin"/)
        return true
      },
    )
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-021", ["SRQ-RFL-014"], "refuses a registry of the tools that cannot be read", () => {
  const workspace = fakeWorkspace()
  try {
    workspace.writeRegistry({ reqflect: { enabled: false } })
    assert.equal(reqflectEnabled(workspace.env), false, "the entry of reqflect turns it off")

    writeFileSync(workspace.registryPath, "{ not json")
    assert.throws(
      () => reqflectEnabled(workspace.env),
      (error: unknown) => {
        const message = error instanceof Error ? error.message : String(error)
        assert.match(message, /cmoniq-tools\.json/, "the refusal names the file")
        assert.match(message, /not readable JSON/, "the refusal names the cause")
        assert.match(message, /Fix the JSON/, "the refusal names the way out")
        return true
      },
    )
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-022", ["SRQ-RFL-014"], "a reqflect that is turned off serves no overlay and hands no feedback over", async () => {
  const workspace = fakeWorkspace({ clients: ["developer"] })
  try {
    workspace.writeRegistry({ reqflect: { enabled: false } })

    const page = "<html><body><main>the page</main></body></html>"
    assert.equal(injectOverlayScript(page, [FAKE_SRQ_ID], workspace.env), page, "the page keeps the script out")

    const handler = createReqflectHandler({ ...workspace.options, env: workspace.env })
    const overlay = await handler({ method: "GET", path: "/reqflect/overlay.js" })
    assert.ok(overlay)
    assert.equal(overlay.status, 404, "there is no route of the overlay")

    const feedback = await handler({
      method: "POST",
      path: "/reqflect/feedback",
      body: JSON.stringify({ kind: "human-requirement-review", target: FAKE_SRQ_ID, status: "accepted" }),
    })
    assert.ok(feedback)
    assert.equal(feedback.status, 400)
    const result = JSON.parse(feedback.body) as { outcome: string; reason: string }
    assert.equal(result.outcome, "refused")
    assert.match(result.reason, /turned off/)

    assert.equal(await handler({ method: "GET", path: "/api/report" }), undefined, "a route that is not its own stays unanswered")
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-022", ["SRQ-RFL-014"], "the sink of a reqflect that is turned off refuses every piece of feedback", async () => {
  const workspace = fakeWorkspace({ clients: ["developer"] })
  try {
    workspace.writeRegistry({ reqflect: { enabled: false } })
    const sink = feedbackSink({ ...workspace.options, env: workspace.env })
    const result = await sink.submit({
      kind: "human-requirement-review",
      target: FAKE_SRQ_ID,
      status: "accepted",
      reason: "the wording names the wrong thing",
    })
    assert.equal(result.outcome, "refused")
    assert.match(result.reason ?? "", /turned off/)
    assert.match(result.wayOut ?? "", /Set "enabled" to true/, "the refusal names the way out")
    assert.equal(workspace.outbox().length, 0, "nothing waits in the outbox of Reqcoon")
  } finally {
    workspace.cleanup()
  }
})

reqflectTest("TST-RFL-023", ["SRQ-RFL-014"], "the command line of a reqflect that is turned off writes no note and refuses the overlay", async () => {
  const workspace = fakeWorkspace()
  try {
    workspace.writeRegistry({ reqflect: { enabled: false } })
    const { runCliProgram } = await import("./fixture/cli-runner.js")

    const annotation = runCliProgram(["annotate", FAKE_SRQ_ID], workspace.env)
    assert.equal(annotation.code, 0, `the annotation answered with the code ${annotation.code}: ${annotation.stderr}`)
    assert.equal(annotation.stdout, "", `the annotation printed something: ${annotation.stdout}`)
    assert.equal(annotation.stderr, "", `the annotation wrote to the error output: ${annotation.stderr}`)

    const overlay = runCliProgram(["overlay"], workspace.env)
    assert.equal(overlay.code, 1, `the overlay answered with the code ${overlay.code}: ${overlay.stderr}`)
    assert.equal(overlay.stdout, "", `the overlay printed the script: ${overlay.stdout}`)
    assert.match(overlay.stderr, /turned off/)
  } finally {
    workspace.cleanup()
  }
})
