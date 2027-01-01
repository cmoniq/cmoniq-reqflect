#!/usr/bin/env node
import { readFileSync, realpathSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { annotate } from "./annotate.js"
import {
  asksForUsage,
  asksForVersion,
  commandWordOf,
  FEEDBACK_KINDS,
  LEVELS,
  levelUsage,
  parseArgs,
  tokenize,
  unknownFlagOf,
  unknownWordRefusal,
  USAGE,
  VALUE_FLAGS,
} from "./cli-levels.js"
import { disabledReason, disabledWayOut, reqflectEnabled } from "./config.js"
import {
  renderReqflectDoctor,
  runReqflectDoctor,
  runReqflectInit,
  runReqflectUninstall,
  runReqflectUpdate,
} from "./lifecycle.js"
import { lookupRequirements } from "./lookup.js"
import { CLI_FAILED, CLI_REFUSED, FEEDBACK_REFUSED, RUN_STARTED } from "./logging/events.js"
import { closeLogger, getLogger } from "./logging/logger.js"
import { printResult, reportRefusal } from "./logging/output.js"
import { RefusalError } from "./logging/refusal-error.js"
import {
  failedRefusal,
  feedbackRefusal,
  refusalMessage,
  usageRefusal,
  type RefusalMessage,
} from "./logging/refusal-message.js"
import { overlayScript } from "./overlay.js"
import { feedbackSink } from "./sink.js"
import {
  finalizeReqflectCliTelemetry,
  maybeDispatchReqflectUninstallPulse,
  runReqflectTelemetryCommand,
} from "./telemetry.js"
import type { FeedbackPayload, ReqflectSrqInfo } from "./types.js"

/**
 * The command line of reqflect.
 *
 * The commands show the requirements of Reqcoon where a tool is used, and hand the reviews and
 * the proposals of the developer back to Reqcoon. The notes of a command go to the error output
 * only (SRQ-RFL-004) — the normal output belongs to the command.
 *
 * The run logs through cmon-logging: the result of a command goes to the normal output, the
 * refusals and the notes go to the error output, and the archive of the run holds the start, the
 * boundaries and the end.
 */

/** The exit code of a command line that was used wrongly. */
const EXIT_USAGE = 2

/** The exit code of a command that could not do what it was asked to do. */
const EXIT_FAILED = 1

/** Optional dependency overrides for in-process CLI tests. */
export interface RunCliDependencies {
  readonly env?: NodeJS.ProcessEnv
  readonly feedbackSink?: typeof feedbackSink
}

/**
 * The command line of reqflect — the number is the exit code.
 *
 * The step that refuses writes its own line and hands the refusal here; this function only
 * answers with the exit code that agrees with the verdict of that line.
 */
export async function runCli(argv: readonly string[], deps: RunCliDependencies = {}): Promise<number> {
  const tokens = tokenize(argv, VALUE_FLAGS)
  const commandWord = commandWordOf(tokens)
  getLogger().debug("the command line of reqflect was called.", {
    event: RUN_STARTED,
    command: commandWord ?? "",
    args: argv.join(" "),
  })
  try {
    return await runCommand(argv, tokens, commandWord, deps)
  } catch (error) {
    if (error instanceof RefusalError) return exitCodeOf(error)
    const message = refusalMessage(
      failedRefusal(
        `the command ${commandWord ?? "of reqflect"}`,
        error instanceof Error ? error.message : String(error),
      ),
    )
    reportRefusal(message, CLI_FAILED, error instanceof Error ? error : undefined)
    return EXIT_FAILED
  }
}

/** The command of the command line — the words are read once, here. */
async function runCommand(
  argv: readonly string[],
  tokens: ReturnType<typeof tokenize>,
  commandWord: string | undefined,
  deps: RunCliDependencies,
): Promise<number> {
  const env = deps.env ?? process.env
  if (commandWord === undefined) {
    if (asksForUsage(tokens)) {
      printResult(USAGE)
      return 0
    }
    if (asksForVersion(tokens)) {
      printResult(toolVersion())
      return 0
    }
    const unknownRootFlag = unknownFlagOf(LEVELS, tokens)
    if (unknownRootFlag !== undefined) {
      return refuse(unknownWordRefusal("reqflect", [], LEVELS, unknownRootFlag, "flag"))
    }
    return refuse(usageRefusal("the command line of reqflect", "no command was given.", "reqflect --help"))
  }

  const level = LEVELS.children.find((child) => child.name === commandWord)
  if (level === undefined) {
    return refuse(unknownWordRefusal("reqflect", [], LEVELS, commandWord, "command"))
  }
  const path = [level.name]
  if (asksForUsage(tokens)) {
    printResult(levelUsage("reqflect", path, level))
    return 0
  }
  const unknownFlag = unknownFlagOf(level, tokens)
  if (unknownFlag !== undefined) {
    return refuse(unknownWordRefusal("reqflect", path, level, unknownFlag, "flag"))
  }

  const { command, positional, options } = parseArgs(argv)
  const root = typeof options.root === "string" ? options.root : undefined
  const reqcoonBin = typeof options["reqcoon-bin"] === "string" ? options["reqcoon-bin"] : undefined
  const recordsServiceUrl = typeof options["records-url"] === "string" ? options["records-url"] : undefined
  const recordsAccessDir =
    typeof options["records-access-dir"] === "string" ? options["records-access-dir"] : undefined

  switch (command) {
    case "init": {
      const outcome = runReqflectInit({
        env: process.env,
        yes: options.yes === true,
        force: options.force === true,
      })
      if (!outcome.ok) {
        reportRefusal(
          refusalMessage({
            verdict: "REFUSED: reqflect init requires --yes to modify the machine.",
            cause: outcome.message,
            wayOut: outcome.wayOut,
          }),
          CLI_REFUSED,
        )
        if (options.json === true) {
          printResult(JSON.stringify({ command: "init", ok: false, message: outcome.message, wayOut: outcome.wayOut }, null, 2))
        }
        return EXIT_FAILED
      }
      const r = outcome.result
      printResult(
        options.json === true
          ? JSON.stringify(r, null, 2)
          : `reqflect initialized.\n  config: ${r.configPath} (${r.configWritten ? "written" : "kept"})\n  registry: ${r.registryPath}\n  skills: ${r.skillsWritten.length} written`,
      )
      return 0
    }
    case "update": {
      const r = runReqflectUpdate({ env: process.env })
      printResult(
        options.json === true
          ? JSON.stringify(r, null, 2)
          : `reqflect installation is up to date.\n  config: ${r.configPath}\n  registry: ${r.registryPath}\n  skills: ${r.skillsWritten.length} written`,
      )
      return 0
    }
    case "doctor": {
      const r = runReqflectDoctor({ env: process.env, reqcoonBin })
      printResult(options.json === true ? JSON.stringify(r, null, 2) : renderReqflectDoctor(r))
      return r.ok ? 0 : EXIT_FAILED
    }
    case "uninstall": {
      await maybeDispatchReqflectUninstallPulse({ env: process.env })
      const r = runReqflectUninstall({ env: process.env, purge: options.purge === true })
      printResult(
        options.json === true
          ? JSON.stringify(r, null, 2)
          : [
              "reqflect was uninstalled from the machine.",
              r.registryRemoved
                ? `  registry: removed reqflect from ${r.registryPath}`
                : `  registry: reqflect was not registered in ${r.registryPath}`,
              `  skills: ${r.skillsRemoved.length} removed`,
              ...r.purged.map((p) => `  purged: ${p}`),
              ...r.kept.map((p) => `  kept: ${p} (pass --purge to remove it)`),
            ].join("\n"),
      )
      return 0
    }
    case "telemetry": {
      const idx = argv.indexOf("telemetry")
      const rest = idx >= 0 ? argv.slice(idx + 1) : []
      return await runReqflectTelemetryCommand(rest, { env: process.env })
    }
    case "lookup": {
      if (positional.length === 0) {
        return refuse(usageRefusal("the command lookup", "no id of a requirement was given.", "reqflect lookup --help"))
      }
      const infos = lookupRequirements(positional, { root, reqcoonBin })
      printResult(options.json === true ? JSON.stringify(infos, null, 2) : infos.map(formatInfo).join("\n"))
      return 0
    }
    case "annotate": {
      if (positional.length === 0) {
        return refuse(usageRefusal("the command annotate", "no id of a requirement was given.", "reqflect annotate --help"))
      }
      // A reqflect that is turned off writes no note and asks Reqcoon nothing: the note is
      // optional, and a host that runs reqflect next to its own command must not fail (SRQ-RFL-014).
      if (!reqflectEnabled(env)) return 0
      const infos = lookupRequirements(positional, { root, reqcoonBin })
      annotate(infos.map((info) => info.id))
      return 0
    }
    case "feedback": {
      const target = positional[0]
      const kind = typeof options.kind === "string" ? FEEDBACK_KINDS[options.kind] : undefined
      if (!target) {
        return refuse(usageRefusal("the command feedback", "no target of the feedback was given.", "reqflect feedback --help"))
      }
      if (!kind) {
        return refuse(
          usageRefusal(
            "the command feedback",
            `no kind of feedback was given. The kinds are ${Object.keys(FEEDBACK_KINDS).join(", ")}.`,
            "reqflect feedback --help",
          ),
        )
      }
      // A reqflect that is turned off refuses feedback before touching the sink or Reqcoon (SRQ-RFL-014).
      if (!reqflectEnabled(env)) {
        const reason = disabledReason(env)
        const wayOut = disabledWayOut(env)
        reportRefusal(
          refusalMessage({
            verdict: "REFUSED: the feedback was not handed over, because reqflect is turned off.",
            cause: reason,
            wayOut,
          }),
          CLI_REFUSED,
        )
        if (options.json === true) {
          printResult(JSON.stringify({ outcome: "refused", kind, target, reason, wayOut }, null, 2))
        }
        return EXIT_FAILED
      }
      // Without a name, the sink would record the owner of the login, although an agent may
      // have written the proposal (SRQ-RFL-008).
      if (kind === "proposal" && (typeof options.proposer !== "string" || options.proposer.trim() === "")) {
        return refuse(
          usageRefusal(
            "the command feedback",
            "a proposal on the command line has to say who proposes the change.",
            `reqflect feedback ${target} --kind proposal --text <text> --reason <text> --proposer <name>`,
          ),
        )
      }
      const payload: FeedbackPayload = {
        kind,
        target,
        status: typeof options.status === "string" ? (options.status as FeedbackPayload["status"]) : undefined,
        reason: typeof options.reason === "string" ? options.reason : undefined,
        note: typeof options.note === "string" ? options.note : undefined,
        newText: typeof options.text === "string" ? options.text : undefined,
        proposer: typeof options.proposer === "string" ? options.proposer : undefined,
      }
      const sinkFactory = deps.feedbackSink ?? feedbackSink
      const result = await sinkFactory({ env, root, reqcoonBin, recordsServiceUrl, recordsAccessDir }).submit(payload)
      if (result.outcome === "refused") {
        reportRefusal(feedbackRefusal(result.reason ?? "the sink of reqflect did not say why.", result.wayOut), FEEDBACK_REFUSED)
        printResult(options.json === true ? JSON.stringify(result, null, 2) : `refused: ${result.target}`)
        return EXIT_FAILED
      }
      printResult(options.json === true ? JSON.stringify(result, null, 2) : `${result.outcome}: ${result.target}`)
      return 0
    }
    case "overlay": {
      // The script of the overlay is an artefact that the caller puts into a page: a
      // reqflect that is turned off refuses instead of writing an empty script (SRQ-RFL-014).
      if (!reqflectEnabled(env)) {
        reportRefusal(
          refusalMessage({
            verdict: "REFUSED: the script of the overlay was not printed, because reqflect is turned off.",
            cause: disabledReason(env),
            wayOut: disabledWayOut(env),
          }),
          CLI_REFUSED,
        )
        return EXIT_FAILED
      }
      printResult(overlayScript())
      return 0
    }
    case "version": {
      printResult(toolVersion())
      return 0
    }
    case "help": {
      printResult(USAGE)
      return 0
    }
    default:
      return refuse(usageRefusal(`the command ${command}`, "the command line does not know this command.", "reqflect --help"))
  }
}

/**
 * Refuse the use of the command line: the line goes to the error output and the run ends with
 * the exit code of a refusal.
 */
function refuse(message: RefusalMessage): number {
  reportRefusal(refusalMessage(message), CLI_REFUSED)
  return EXIT_USAGE
}

/**
 * The exit code of a refusal of a step.
 *
 * A word that the command line does not know is a wrong use of the command line; every other
 * refusal is a command that could not do what it was asked to do.
 */
function exitCodeOf(error: RefusalError): number {
  return error.event === CLI_REFUSED ? EXIT_USAGE : EXIT_FAILED
}

/** One requirement as the command line shows it. */
function formatInfo(info: ReqflectSrqInfo): string {
  const lines = [`${info.id}  (${info.project})`]
  if (info.requirement) lines.push(`  ${info.requirement}`)
  if (info.title) lines.push(`  ${info.title}`)
  if (info.verification) lines.push(`  verification: ${info.verification}`)
  const chain = [...info.chain.prqs, ...info.chain.epics, ...info.chain.ucs].map((link) => link.id)
  if (chain.length > 0) lines.push(`  chain: ${chain.join(" > ")}`)
  return lines.join("\n")
}

/** The version of reqflect — out of the package it belongs to. */
export function toolVersion(): string {
  try {
    const path = resolve(dirname(fileURLToPath(import.meta.url)), "../../package.json")
    const parsed = JSON.parse(readFileSync(path, "utf8")) as { version?: unknown }
    return typeof parsed.version === "string" ? parsed.version : "0.0.0"
  } catch {
    return "0.0.0"
  }
}

/** Whether this module is the program that was called (resolving npm bin symlinks). */
function isMain(): boolean {
  const entry = process.argv[1]
  if (typeof entry !== "string" || entry.length === 0) return false
  try {
    return import.meta.url === pathToFileURL(realpathSync(entry)).href
  } catch {
    return false
  }
}

if (isMain()) {
  const argv = process.argv.slice(2)
  runCli(argv)
    .then((code) => {
      finalizeReqflectCliTelemetry(argv, code)
      closeLogger(code)
      process.exitCode = code
    })
    .catch((error: unknown) => {
      closeLogger(EXIT_FAILED)
      process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
      process.exitCode = EXIT_FAILED
    })
}
