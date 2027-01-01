import { accessSync, constants, existsSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { spawnSyncCommand } from "@cmoniq/cmoniq-config"
import { connectTo } from "@cmoniq/cmoniq-logging"
import { REQCOON_BIN_ENV, resolveReqflectSettings } from "./config.js"

/**
 * The door to Reqcoon: the program that holds the requirements.
 *
 * reqflect reads every requirement from Reqcoon and hands every review and every proposal
 * back to it (SRQ-RFL-002). It holds no requirement of its own, so the program of Reqcoon
 * is the only way in — the same program that the Cockpit reads.
 */

/** How long a call of Reqcoon may take. */
const DEFAULT_TIMEOUT_MS = 60_000

/** The program of Reqcoon was not found. */
export class ReqcoonNotFoundError extends Error {
  constructor(readonly searched: readonly string[]) {
    super(
      `The Reqcoon program was not found. Looked at: ${searched.join(", ")}. ` +
        `Set ${REQCOON_BIN_ENV} or pass --reqcoon-bin to name it.`,
    )
    this.name = "ReqcoonNotFoundError"
  }
}

/** The answer of a call of the program of Reqcoon. */
export interface ReqcoonRun {
  /** The exit code of the program. */
  readonly status: number
  /** What it wrote to stdout. */
  readonly stdout: string
  /** What it wrote to stderr. */
  readonly stderr: string
}

/** A call of the program of Reqcoon. */
export type ReqcoonRunner = (args: readonly string[]) => ReqcoonRun

/** The settings of the calls of Reqcoon. */
export interface ReqcoonOptions {
  /** The root of the workspace — the directory that holds the requirements. */
  readonly root?: string
  /** The program to call; the one on the PATH is used when it is not named. */
  readonly reqcoonBin?: string
  /** The environment of the call — the program of Reqcoon inherits it. */
  readonly env?: NodeJS.ProcessEnv
  /** The call itself — the test gives its own. */
  readonly run?: ReqcoonRunner
}

/** The directory of this module — the anchor of the search for the sibling package. */
function moduleDir(): string {
  return dirname(fileURLToPath(import.meta.url))
}

/**
 * The places the program of Reqcoon may live.
 *
 * The sibling package of the workspace is the first candidate: a workspace that develops
 * both tools has the build of Reqcoon right next to the source of reqflect.
 */
function reqcoonCandidates(explicit?: string, env: NodeJS.ProcessEnv = process.env): readonly string[] {
  const candidates: string[] = []
  const named = resolveReqflectSettings({ env, reqcoonBin: explicit }).reqcoonBin
  if (named) candidates.push(resolve(named))
  const dir = moduleDir()
  // The compiled module sits in `dist/src` (three levels up), the source module in `src`
  // (two levels up) — the sibling package lives next to the package of reqflect.
  candidates.push(resolve(dir, "../../../reqcoon/dist/src/cli.js"))
  candidates.push(resolve(dir, "../../reqcoon/dist/src/cli.js"))
  candidates.push("reqcoon")
  return candidates
}

/** Find the program of Reqcoon — the one that exists and answers. */
export function resolveReqcoonBinary(explicit?: string, env: NodeJS.ProcessEnv = process.env): string {
  const candidates = reqcoonCandidates(explicit, env)
  for (const candidate of candidates) {
    if (candidate === "reqcoon") {
      try {
        const found = spawnSyncCommand("reqcoon", ["version"], {
          encoding: "utf8",
          timeout: DEFAULT_TIMEOUT_MS,
          env,
        })
        if (!found.error && found.status === 0) {
          connectTo("reqcoon", "cli")
          return "reqcoon"
        }
      } catch {
        // Treat refused command resolution as absent and keep searching.
      }
      continue
    }
    if (existsSync(candidate)) return candidate
  }
  throw new ReqcoonNotFoundError(candidates)
}

/** The call that runs the program of Reqcoon with the given arguments. */
export interface ReqcoonInvocation {
  /** The program to run. */
  readonly command: string
  /** The arguments of the call — the script comes first when node runs it. */
  readonly args: readonly string[]
}

/**
 * The call that runs the program of Reqcoon.
 *
 * A build that nobody installed is a node program without the executable bit: `tsc`
 * writes the file, not the mode. Running such a file directly fails with EACCES, so node
 * runs it — the program is the same either way.
 */
export function reqcoonInvocation(bin: string, args: readonly string[]): ReqcoonInvocation {
  if (bin.endsWith(".js") && (process.platform === "win32" || !isExecutable(bin))) {
    return { command: process.execPath, args: [bin, ...args] }
  }
  return { command: bin, args: [...args] }
}

/** Whether the file may be run directly. */
function isExecutable(path: string): boolean {
  try {
    accessSync(path, constants.X_OK)
    return true
  } catch {
    return false
  }
}

/** Run the program of Reqcoon and hand back its answer. */
export function runReqcoon(args: readonly string[], options: ReqcoonOptions = {}): ReqcoonRun {
  const bin = resolveReqcoonBinary(options.reqcoonBin, options.env)
  const call = reqcoonInvocation(bin, args)
  connectTo("reqcoon", "cli")
  const result = spawnSyncCommand(call.command, [...call.args], {
    encoding: "utf8",
    timeout: DEFAULT_TIMEOUT_MS,
    cwd: options.root,
    env: options.env ? { ...process.env, ...options.env } : undefined,
    windowsHide: true,
  })
  if (result.error) throw result.error
  return { status: result.status ?? 1, stdout: result.stdout ?? "", stderr: result.stderr ?? "" }
}

/**
 * The runner of the calls — the one that spawns the program, or the one of the test.
 *
 * The runner is resolved once and reused, so that a lookup that needs two calls does not
 * search for the program twice.
 */
export function reqcoonRunner(options: ReqcoonOptions = {}): ReqcoonRunner {
  if (options.run) return options.run
  return (args) => runReqcoon(args, options)
}
