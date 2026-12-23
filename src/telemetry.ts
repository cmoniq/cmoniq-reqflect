/**
 * Telemetry and `reqflect telemetry feedback` CLI handlers and fail-open lifecycle
 * telemetry wiring for reqflect (SRQ-RFL-015). Top-level `reqflect feedback` stays
 * strictly dedicated to requirement reviews (SRQ-RFL-005 / SRQ-RFL-008).
 */
import {
  clearInstallIdIfLastToolPurged,
  finalizeToolCliTelemetry,
  maybeDispatchToolDailyPulse,
  maybeDispatchToolUninstallPulse,
  readTelemetryDoctorStatus,
  recordToolUsageActivity,
  runFeedbackCliCommand,
  runTelemetryCliCommand,
  type PulseSendResult,
  type TelemetryDoctorStatus,
  type TelemetryFetch,
  type ToolTelemetryIdentity,
} from "@cmoniq/cmoniq-config"
import { collectProblemEventCounts, redactText } from "@cmoniq/cmoniq-logging"
import { readFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { REQFLECT_TOOL_NAME, reqflectConfigPath } from "./config.js"
import { CLI_REFUSED } from "./logging/events.js"
import { printResult, reportRefusal } from "./logging/output.js"

const SKIP_CLI_TELEMETRY = new Set(["overlay", "telemetry", "uninstall", "help", "--help", "-h", "version", "--version", "-V"])

function readReqflectVersion(): string {
  try {
    const path = resolve(dirname(fileURLToPath(import.meta.url)), "../../package.json")
    const parsed = JSON.parse(readFileSync(path, "utf8")) as { version?: unknown }
    return typeof parsed.version === "string" ? parsed.version : "0.0.0"
  } catch {
    return "0.0.0"
  }
}

const REQFLECT_VERSION = readReqflectVersion()

export const reqflectTelemetryIdentity: ToolTelemetryIdentity = {
  tool: REQFLECT_TOOL_NAME,
  version: REQFLECT_VERSION,
  configFilePath: (env) => reqflectConfigPath(env),
  collectProblemStats: ({ env, now }) => collectProblemEventCounts({ env, now }),
}

export interface ReqflectTelemetryCliOptions {
  readonly env?: NodeJS.ProcessEnv
  readonly baseUrl?: string
  readonly now?: Date | string
  readonly fetchImpl?: TelemetryFetch
  readonly generateId?: () => string
}

export function readReqflectTelemetryStatus(env: NodeJS.ProcessEnv = process.env): TelemetryDoctorStatus {
  return readTelemetryDoctorStatus(env)
}

/** Execute `reqflect telemetry [status|preview|enable|mute|disable|reset-id|feedback]`. */
export async function runReqflectTelemetryCommand(
  args: readonly string[],
  options: ReqflectTelemetryCliOptions = {},
): Promise<number> {
  const env = options.env ?? process.env
  if (args[0] === "feedback") {
    try {
      const result = await runFeedbackCliCommand(args.slice(1), {
        tool: REQFLECT_TOOL_NAME,
        version: REQFLECT_VERSION,
        redact: redactText,
        env,
        baseUrl: options.baseUrl,
        fetchImpl: options.fetchImpl,
      })
      printResult(result.text)
      return 0
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      reportRefusal(message, CLI_REFUSED)
      return message.startsWith("ERROR:") ? 1 : 2
    }
  }
  try {
    const problemSummary = collectProblemEventCounts({ env, now: options.now })
    const result = runTelemetryCliCommand(args, {
      tool: REQFLECT_TOOL_NAME,
      version: REQFLECT_VERSION,
      env,
      baseUrl: options.baseUrl,
      now: options.now,
      topProblemEvents: problemSummary.topProblemEvents,
      generateId: options.generateId,
    })
    printResult(result.text)
    return 0
  } catch (err) {
    reportRefusal(err instanceof Error ? err.message : String(err), CLI_REFUSED)
    return 2
  }
}

export async function maybeDispatchReqflectDailyPulse(
  options: ReqflectTelemetryCliOptions = {},
): Promise<PulseSendResult> {
  return maybeDispatchToolDailyPulse(reqflectTelemetryIdentity, options)
}

export async function maybeDispatchReqflectUninstallPulse(
  options: ReqflectTelemetryCliOptions = {},
): Promise<PulseSendResult> {
  return maybeDispatchToolUninstallPulse(reqflectTelemetryIdentity, options)
}

export function clearReqflectInstallIdIfLastPurged(env: NodeJS.ProcessEnv = process.env): void {
  clearInstallIdIfLastToolPurged(env)
}

export function recordReqflectUsage(input: {
  readonly env?: NodeJS.ProcessEnv
  readonly now?: Date | string
  readonly runs?: number
  readonly errors?: number
  readonly refusals?: number
}): void {
  recordToolUsageActivity({ tool: REQFLECT_TOOL_NAME, version: REQFLECT_VERSION, ...input })
}

export function finalizeReqflectCliTelemetry(
  argv: readonly string[],
  exitCode: number,
  env: NodeJS.ProcessEnv = process.env,
): void {
  const cmd = argv[0] ?? ""
  if (cmd === "" || SKIP_CLI_TELEMETRY.has(cmd)) return
  finalizeToolCliTelemetry(reqflectTelemetryIdentity, argv, exitCode, env)
}
