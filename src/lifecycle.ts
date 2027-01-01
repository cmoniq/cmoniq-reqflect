/**
 * Lifecycle commands for reqflect: `init`, `update`, `doctor`, and `uninstall`.
 */
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import {
  cmoniqToolsPath,
  readCmoniqToolsRegistry,
  readConnectionData,
  readMapExtension,
  removeCmoniqToolEntry,
  upsertCmoniqToolEntry,
} from "@cmoniq/cmoniq-config"
import {
  formatDoctorConnectionLines,
  inspectDoctorConnections,
  type DoctorConnectionsReport,
} from "@cmoniq/cmoniq-map"
import {
  REQFLECT_TOOL_NAME,
  readReqflectConfig,
  reqflectConfigPath,
} from "./config.js"
import { resolveReqcoonBinary } from "./reqcoon.js"
import {
  checkReqflectSkills,
  deliverReqflectSkills,
  removeReqflectSkills,
  reqflectDeckFolder,
  reqflectPushFunction,
} from "./skills.js"
import { clearReqflectInstallIdIfLastPurged, readReqflectTelemetryStatus } from "./telemetry.js"

/** The npm package name of reqflect. */
export const REQFLECT_PACKAGE = "@cmoniq/cmoniq-reqflect"

/** Structured result of `reqflect init`. */
export interface ReqflectInitResult {
  readonly command: "init"
  readonly ok: true
  readonly tool: typeof REQFLECT_TOOL_NAME
  readonly configPath: string
  readonly configWritten: boolean
  readonly registryPath: string
  readonly skillsWritten: readonly string[]
}

/** Outcome of `runReqflectInit`. */
export type ReqflectInitOutcome =
  | { readonly ok: true; readonly result: ReqflectInitResult }
  | { readonly ok: false; readonly message: string; readonly wayOut: string }

/** Structured result of `reqflect update`. */
export interface ReqflectUpdateResult {
  readonly command: "update"
  readonly ok: true
  readonly tool: typeof REQFLECT_TOOL_NAME
  readonly configPath: string
  readonly registryPath: string
  readonly skillsWritten: readonly string[]
}

/** One diagnostic check reported by `reqflect doctor`. */
export interface ReqflectDoctorCheck {
  readonly name: string
  readonly ok: boolean
  readonly detail: string
  readonly remediation?: string
}

/** Structured result of `reqflect doctor`. */
export interface ReqflectDoctorResult {
  readonly command: "doctor"
  readonly ok: boolean
  readonly tool: typeof REQFLECT_TOOL_NAME
  readonly configPath: string
  readonly registryPath: string
  readonly telemetry: { readonly dailyPulse: boolean; readonly checkIns: boolean }
  readonly checks: readonly ReqflectDoctorCheck[]
  readonly connections: DoctorConnectionsReport
}

/** Structured result of `reqflect uninstall`. */
export interface ReqflectUninstallResult {
  readonly command: "uninstall"
  readonly ok: true
  readonly tool: typeof REQFLECT_TOOL_NAME
  readonly registryPath: string
  readonly registryRemoved: boolean
  readonly skillsRemoved: readonly string[]
  readonly kept: readonly string[]
  readonly purged: readonly string[]
}

function upsertReqflectRegistry(configPath: string, env: NodeJS.ProcessEnv): string {
  const registryPath = cmoniqToolsPath(env)
  const existing = readCmoniqToolsRegistry(registryPath).tools[REQFLECT_TOOL_NAME]
  const deckDir = reqflectDeckFolder()
  upsertCmoniqToolEntry(registryPath, REQFLECT_TOOL_NAME, {
    ...existing,
    package: REQFLECT_PACKAGE,
    enabled: existing?.enabled ?? true,
    configFiles: [configPath],
    ...(deckDir === undefined ? {} : { rizzdeck: deckDir, pushFunction: reqflectPushFunction(deckDir) }),
  })
  return registryPath
}

/** Initialize reqflect on the machine, refusing safely when `--yes` is not passed. */
export function runReqflectInit(options: {
  readonly env?: NodeJS.ProcessEnv
  readonly yes?: boolean
  readonly force?: boolean
} = {}): ReqflectInitOutcome {
  const env = options.env ?? process.env
  const configPath = reqflectConfigPath(env)
  const registryPath = cmoniqToolsPath(env)
  if (options.yes !== true) {
    return {
      ok: false,
      message: `init would write ${configPath} (if absent), register ${REQFLECT_TOOL_NAME} in ${registryPath}, and install bundled skills.`,
      wayOut: options.force ? "reqflect init --yes --force" : "reqflect init --yes",
    }
  }
  let configWritten = false
  if (!existsSync(configPath) || options.force === true) {
    mkdirSync(dirname(configPath), { recursive: true })
    writeFileSync(configPath, "{}\n", "utf8")
    configWritten = true
  }
  upsertReqflectRegistry(configPath, env)
  const skillsWritten = deliverReqflectSkills({ configPath, env })
  return {
    ok: true,
    result: { command: "init", ok: true, tool: REQFLECT_TOOL_NAME, configPath, configWritten, registryPath, skillsWritten },
  }
}

/** Validate any existing config, refresh `tools.reqflect`, and sync bundled skills. */
export function runReqflectUpdate(options: { readonly env?: NodeJS.ProcessEnv } = {}): ReqflectUpdateResult {
  const env = options.env ?? process.env
  const configPath = reqflectConfigPath(env)
  readReqflectConfig(env)
  const registryPath = upsertReqflectRegistry(configPath, env)
  const skillsWritten = deliverReqflectSkills({ configPath, env })
  return { command: "update", ok: true, tool: REQFLECT_TOOL_NAME, configPath, registryPath, skillsWritten }
}

/** Inspect reqflect config validity, tools-registry registration, and reqcoon binary availability. */
export function runReqflectDoctor(options: {
  readonly env?: NodeJS.ProcessEnv
  readonly reqcoonBin?: string
} = {}): ReqflectDoctorResult {
  const env = options.env ?? process.env
  const configPath = reqflectConfigPath(env)
  const registryPath = cmoniqToolsPath(env)
  const checks: ReqflectDoctorCheck[] = []

  try {
    readReqflectConfig(env)
    checks.push({
      name: "config",
      ok: true,
      detail: existsSync(configPath)
        ? `configuration valid at ${configPath}`
        : `no config file at ${configPath} (defaults active)`,
    })
  } catch (error) {
    checks.push({
      name: "config",
      ok: false,
      detail: error instanceof Error ? error.message : String(error),
      remediation: `fix JSON in ${configPath} or run reqflect init --yes --force`,
    })
  }

  try {
    const entry = readCmoniqToolsRegistry(registryPath).tools[REQFLECT_TOOL_NAME]
    if (entry === undefined) {
      checks.push({
        name: "registry",
        ok: false,
        detail: `reqflect is not registered in ${registryPath}`,
        remediation: "reqflect init --yes",
      })
    } else if (entry.enabled === false) {
      checks.push({
        name: "registry",
        ok: true,
        detail: `reqflect registered in ${registryPath} (currently disabled)`,
      })
    } else {
      checks.push({ name: "registry", ok: true, detail: `reqflect registered in ${registryPath}` })
    }
  } catch (error) {
    checks.push({
      name: "registry",
      ok: false,
      detail: `registry unreadable at ${registryPath}: ${error instanceof Error ? error.message : String(error)}`,
      remediation: `repair ${registryPath} and run reqflect init --yes`,
    })
  }

  try {
    const bin = resolveReqcoonBinary(options.reqcoonBin, env)
    checks.push({ name: "reqcoon", ok: true, detail: `reqcoon binary resolved at ${bin}` })
  } catch (error) {
    checks.push({
      name: "reqcoon",
      ok: false,
      detail: error instanceof Error ? error.message : String(error),
      remediation: "npm install -g @cmoniq/cmoniq-reqcoon",
    })
  }

  checks.push(checkSkillsDoctor(configPath, env))

  return {
    command: "doctor",
    ok: checks.every((check) => check.ok),
    tool: REQFLECT_TOOL_NAME,
    configPath,
    registryPath,
    telemetry: readReqflectTelemetryStatus(env),
    checks,
    connections: inspectDoctorConnections(
      REQFLECT_TOOL_NAME,
      () => readConnectionData(env),
      () => readMapExtension(env),
    ),
  }
}

/** Unregister reqflect from the Cmoniq tools registry and optionally purge its config file. */
export function runReqflectUninstall(options: {
  readonly env?: NodeJS.ProcessEnv
  readonly purge?: boolean
} = {}): ReqflectUninstallResult {
  const env = options.env ?? process.env
  const configPath = reqflectConfigPath(env)
  const registryPath = cmoniqToolsPath(env)
  const skillsRemoved = removeReqflectSkills({ env }).removed
  const registryRemoved = removeCmoniqToolEntry(registryPath, REQFLECT_TOOL_NAME)
  const kept: string[] = []
  const purged: string[] = []
  if (existsSync(configPath)) {
    if (options.purge === true) {
      rmSync(configPath, { force: true })
      purged.push(configPath)
    } else {
      kept.push(configPath)
    }
  }
  if (options.purge === true) {
    clearReqflectInstallIdIfLastPurged(env)
  }
  return { command: "uninstall", ok: true, tool: REQFLECT_TOOL_NAME, registryPath, registryRemoved, skillsRemoved, kept, purged }
}

function checkSkillsDoctor(configPath: string, env: NodeJS.ProcessEnv): ReqflectDoctorCheck {
  try {
    const report = checkReqflectSkills({ configPath, env })
    if (report.upToDate) {
      return { name: "skills", ok: true, detail: "installed reqflect skills are up to date" }
    }
    const parts: string[] = []
    if (report.missing.length > 0) parts.push(`${report.missing.length} missing`)
    if (report.outdated.length > 0) parts.push(`${report.outdated.length} outdated`)
    if (report.stale.length > 0) parts.push(`${report.stale.length} stale`)
    if (report.leftOver.length > 0) parts.push(`${report.leftOver.length} leftover`)
    if (report.rizzplays.length > 0) parts.push(`${report.rizzplays.length} rizzplay drift`)
    if (report.recordedMissing.length > 0) parts.push(`${report.recordedMissing.length} recorded missing`)
    return {
      name: "skills",
      ok: false,
      detail: `installed reqflect skills need refresh (${parts.join(", ")})`,
      remediation: "reqflect update",
    }
  } catch (error) {
    return {
      name: "skills",
      ok: false,
      detail: `reqflect skills check failed: ${error instanceof Error ? error.message : String(error)}`,
      remediation: "reqflect update",
    }
  }
}

/** Render human-readable output for `reqflect doctor`. */
export function renderReqflectDoctor(result: ReqflectDoctorResult): string {
  const lines = result.checks.map(
    (check) => `${check.ok ? "ok  " : "FAIL"} ${check.name}: ${check.detail}${check.remediation ? ` -> ${check.remediation}` : ""}`,
  )
  for (const line of formatDoctorConnectionLines(result.connections)) lines.push(`map  ${line}`)
  return lines.join("\n")
}
