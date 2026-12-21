import { existsSync } from "node:fs"
import { join } from "node:path"
import {
  cmoniqToolsPath,
  expandTilde,
  readCmoniqToolEntry,
  readJsonConfig,
  xdgConfigHome,
} from "@cmoniq/cmoniq-config"

/**
 * The configuration of reqflect: the paths and the addresses that the machine names.
 *
 * Every setting is resolved in one place, with the precedence of the ecosystem (SRQ-RFL-014,
 * SRQ-HRN-121): the flag of the command line wins over the environment variable, the
 * environment variable wins over the config file of reqflect, and the config file wins over
 * the default. The config file and the registry of the tools of the machine are read through
 * `@cmoniq/cmoniq-config`, so that reqflect finds them where every other tool of the
 * ecosystem finds them.
 */

/** The name of reqflect in the registry of the tools of the machine. */
export const REQFLECT_TOOL_NAME = "reqflect"

/** The environment variable that names the program of Reqcoon. */
export const REQCOON_BIN_ENV = "REQFLECT_REQCOON_BIN"

/** The environment variable that names the service of the records of Reqcoon. */
export const RECORDS_SERVICE_URL_ENV = "REQCOON_RECORDS_URL"

/** The environment variable that names the directory of the accesses of the clients. */
export const RECORDS_ACCESS_DIR_ENV = "REQCOON_RECORDS_ACCESS_DIR"

/** The folder of the config of reqflect, under the config root of the user. */
const CONFIG_FOLDER = "reqflect"

/** The file of the config of reqflect, under the config root of the user. */
const CONFIG_FILE = "config.json"

/** The folder of the accesses of the clients, under the config root of the user. */
const ACCESS_FOLDER = join("reqcoon", "records", "access")

/** The config of reqflect, as the file of the machine holds it. */
export interface ReqflectConfig {
  /** The program of Reqcoon to call. */
  readonly reqcoonBin?: string
  /** The address of the service of the records of Reqcoon. */
  readonly recordsServiceUrl?: string
  /** The directory of the accesses of the clients of the service of the records. */
  readonly recordsAccessDir?: string
}

/** The settings of reqflect, as they are resolved for one run. */
export interface ReqflectSettings {
  /** The program of Reqcoon to call — nothing when the search may find it. */
  readonly reqcoonBin?: string
  /** The address of the service of the records of Reqcoon — nothing when there is no service. */
  readonly recordsServiceUrl?: string
  /** The directory of the accesses of the clients of the service of the records. */
  readonly recordsAccessDir: string
}

/** The settings that the caller names itself — the flags of the command line. */
export interface ReqflectSettingsInput {
  /** The environment of the machine. */
  readonly env?: NodeJS.ProcessEnv
  /** The program of Reqcoon, from the flag of the command line. */
  readonly reqcoonBin?: string
  /** The address of the service of the records, from the flag of the command line. */
  readonly recordsServiceUrl?: string
  /** The directory of the accesses, from the flag of the command line. */
  readonly recordsAccessDir?: string
}

/**
 * The config of reqflect cannot be used.
 *
 * The message of the cause is kept as it is: the refusal of `@cmoniq/cmoniq-config` names the
 * file, the cause and the way out, and a second wording would say the same thing twice.
 */
export class ReqflectConfigError extends Error {
  constructor(
    readonly path: string,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options)
    this.name = "ReqflectConfigError"
  }
}

/** The path of the config file of reqflect, under the config root of the user. */
export function reqflectConfigPath(env: NodeJS.ProcessEnv = process.env): string {
  return join(xdgConfigHome(env), CONFIG_FOLDER, CONFIG_FILE)
}

/**
 * Read the config file of reqflect.
 *
 * A file that is not there means that the machine named nothing; a file that is there and
 * cannot be read is a refusal — a config that reqflect does not understand would send the
 * feedback to the wrong place.
 */
export function readReqflectConfig(env: NodeJS.ProcessEnv = process.env): ReqflectConfig {
  const path = reqflectConfigPath(env)
  if (!existsSync(path)) return {}
  let raw: Record<string, unknown>
  try {
    raw = readJsonConfig(path)
  } catch (cause) {
    throw new ReqflectConfigError(path, cause instanceof Error ? cause.message : String(cause), { cause })
  }
  return {
    reqcoonBin: readField(raw, "reqcoonBin", path),
    recordsServiceUrl: readField(raw, "recordsServiceUrl", path),
    recordsAccessDir: readField(raw, "recordsAccessDir", path),
  }
}

/**
 * Resolve the settings of reqflect for one run.
 *
 * The precedence is the one of the ecosystem: the flag of the command line wins over the
 * environment variable, the environment variable wins over the config file of reqflect, and
 * the config file wins over the default.
 */
export function resolveReqflectSettings(input: ReqflectSettingsInput = {}): ReqflectSettings {
  const env = input.env ?? process.env
  const file = readReqflectConfig(env)
  return {
    reqcoonBin: asPath(firstNamed(input.reqcoonBin, env[REQCOON_BIN_ENV], file.reqcoonBin)),
    recordsServiceUrl: firstNamed(input.recordsServiceUrl, env[RECORDS_SERVICE_URL_ENV], file.recordsServiceUrl),
    recordsAccessDir:
      asPath(firstNamed(input.recordsAccessDir, env[RECORDS_ACCESS_DIR_ENV], file.recordsAccessDir)) ??
      defaultRecordsAccessDir(env),
  }
}

/** The directory of the accesses, when nothing names it: under the config root of the user. */
export function defaultRecordsAccessDir(env: NodeJS.ProcessEnv = process.env): string {
  return join(xdgConfigHome(env), ACCESS_FOLDER)
}

/**
 * Whether reqflect takes part in the session.
 *
 * The entry of reqflect in the registry of the tools of the machine holds the switch: an
 * entry with `enabled` set to `false` turns reqflect off. No entry means that reqflect is
 * on — a machine that never registered reqflect still gets its requirements.
 */
export function reqflectEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  const entry = readCmoniqToolEntry(cmoniqToolsPath(env), REQFLECT_TOOL_NAME)
  return entry?.enabled !== false
}

/** Why reqflect does not work. */
export function disabledReason(env: NodeJS.ProcessEnv = process.env): string {
  const registry = cmoniqToolsPath(env)
  return `reqflect is turned off in the registry of the tools of the machine: the entry "${REQFLECT_TOOL_NAME}" of ${registry} sets "enabled" to false.`
}

/** How to turn reqflect back on. */
export function disabledWayOut(env: NodeJS.ProcessEnv = process.env): string {
  const registry = cmoniqToolsPath(env)
  return `Set "enabled" to true in ${registry}, or remove the entry, to let reqflect work again.`
}

/**
 * Read one field of the config, when the file holds it.
 *
 * A field of the wrong kind is a refusal: a path that is not a text would send the feedback
 * to a place that does not exist.
 */
function readField(raw: Record<string, unknown>, field: string, path: string): string | undefined {
  const value = raw[field]
  if (value === undefined) return undefined
  if (typeof value !== "string" || value.trim() === "") {
    throw new ReqflectConfigError(
      path,
      [
        `ERROR: the config file ${path} holds ${JSON.stringify(value)} instead of a text for "${field}".`,
        `  Fix the field "${field}" in ${path}, or remove it so that the default applies.`,
      ].join("\n"),
    )
  }
  return value.trim()
}

/** The first of the values that is named — an empty text names nothing. */
function firstNamed(...values: readonly (string | undefined)[]): string | undefined {
  for (const value of values) {
    const named = value?.trim()
    if (named !== undefined && named !== "") return named
  }
  return undefined
}

/** A path of the machine, with the leading `~` of the home of the user. */
function asPath(value: string | undefined): string | undefined {
  return value === undefined ? undefined : expandTilde(value)
}
