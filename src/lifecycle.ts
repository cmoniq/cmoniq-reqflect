/**
 * Lifecycle commands for reqflect: `init`, `update`, `doctor`, and `uninstall`.
 */
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import {
  cmoniqToolsPath,
  readCmoniqToolsRegistry,
  removeCmoniqToolEntry,
  upsertCmoniqToolEntry,
} from "@cmoniq/cmoniq-config"
import {
  REQFLECT_TOOL_NAME,
  readReqflectConfig,
  reqflectConfigPath,
} from "./config.js"
import { resolveReqcoonBinary } from "./reqcoon.js"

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
  readonly checks: readonly ReqflectDoctorCheck[]
}

/** Structured result of `reqflect uninstall`. */
export interface ReqflectUninstallResult {
  readonly command: "uninstall"
  readonly ok: true
  readonly tool: typeof REQFLECT_TOOL_NAME
  readonly registryPath: string
  readonly registryRemoved: boolean
  readonly kept: readonly string[]
  readonly purged: readonly string[]
}

function upsertReqflectRegistry(configPath: string, env: NodeJS.ProcessEnv): string {
  const registryPath = cmoniqToolsPath(env)
  const existing = readCmoniqToolsRegistry(registryPath).tools[REQFLECT_TOOL_NAME]
  upsertCmoniqToolEntry(registryPath, REQFLECT_TOOL_NAME, {
    ...existing,
    package: REQFLECT_PACKAGE,
    enabled: existing?.enabled ?? true,
    configFiles: [configPath],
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
      message: `init would write ${configPath} (if absent) and register ${REQFLECT_TOOL_NAME} in ${registryPath}.`,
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
  return {
    ok: true,
    result: { command: "init", ok: true, tool: REQFLECT_TOOL_NAME, configPath, configWritten, registryPath },
  }
}

/** Validate any existing config and refresh `tools.reqflect` in the Cmoniq tools registry. */
export function runReqflectUpdate(options: { readonly env?: NodeJS.ProcessEnv } = {}): ReqflectUpdateResult {
  const env = options.env ?? process.env
  const configPath = reqflectConfigPath(env)
  readReqflectConfig(env)
  const registryPath = upsertReqflectRegistry(configPath, env)
  return { command: "update", ok: true, tool: REQFLECT_TOOL_NAME, configPath, registryPath }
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

  return {
    command: "doctor",
    ok: checks.every((check) => check.ok),
    tool: REQFLECT_TOOL_NAME,
    configPath,
    registryPath,
    checks,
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
  return { command: "uninstall", ok: true, tool: REQFLECT_TOOL_NAME, registryPath, registryRemoved, kept, purged }
}

/** Render human-readable output for `reqflect doctor`. */
export function renderReqflectDoctor(result: ReqflectDoctorResult): string {
  return result.checks
    .map((check) => `${check.ok ? "ok  " : "FAIL"} ${check.name}: ${check.detail}${check.remediation ? ` -> ${check.remediation}` : ""}`)
    .join("\n")
}
