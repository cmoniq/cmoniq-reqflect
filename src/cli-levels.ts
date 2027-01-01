/**
 * The words of the command line of reqflect.
 *
 * A level is a word of the path of the command line: the tool itself, a command. Every
 * level knows its own words and its own flags, so that the usage of a level can be printed
 * and an unknown word can be refused with the words of that level. The parser of the
 * command line lives here as well: the words of the command line are read once, in one
 * place, so that a refusal and a command agree on what was given.
 */

import { unknownWordRefusalMessage, type RefusalMessage } from "./logging/refusal-message.js"
import type { ReqflectFeedbackKind } from "./types.js"

/** One level of the command line. */
export interface LevelNode {
  /** The word that names the level. */
  readonly name: string
  /** What the level does, in one line. */
  readonly summary: string
  /** The synopsis of the level, without the path that leads to it. */
  readonly usage: string
  /** The flags of the level, with their dashes. */
  readonly flags: readonly string[]
  /** The levels below this one. */
  readonly children: readonly LevelNode[]
}

/** One word of the command line. */
export interface CliToken {
  /** The word as it was written. */
  readonly text: string
  /** What the word is in the command line. */
  readonly kind: "flag" | "value" | "word"
}

/** The usage of the command line. */
export const USAGE = `reqflect — the requirements behind a command, a route or a part of a screen

Usage:
  reqflect init [--yes] [--force] [--json]
  reqflect update [--json]
  reqflect doctor [--json]
  reqflect uninstall [--purge] [--json]
  reqflect telemetry [status|preview|enable|mute|disable|reset-id] [--json]
  reqflect telemetry feedback [--rating 1-5] [--category <cat>] [--summary <text>] [--origin human|agent_assisted] [--dry-run|--send] [--json]
  reqflect lookup <ID...> [--json] [--root <dir>]
  reqflect annotate <ID...> [--root <dir>]
  reqflect feedback <target> --kind <requirement|alignment|proposal> [options]
  reqflect overlay
  reqflect version | --version | -V
  reqflect help

Options:
  --root <dir>           the root of the workspace
  --reqcoon-bin <path>   the program of Reqcoon to call
  --records-url <url>    the service of the records of Reqcoon
  --records-access-dir <dir>  the directory of the accesses of the clients
  --status <status>      accepted | disputed | fulfilled | violated
  --reason <text>        the reason of the verdict, or of the proposal
  --note <text>          the note of an alignment review
  --text <text>          the exact new text of a proposal
  --proposer <name>      who proposes the change (a proposal needs it)
  --json                 the answer as JSON`

/** The kinds of feedback that the command line names. */
export const FEEDBACK_KINDS: Readonly<Record<string, ReqflectFeedbackKind>> = {
  requirement: "human-requirement-review",
  alignment: "human-alignment-review",
  proposal: "proposal",
}

/** The flags of every command, with their dashes. */
const COMMON_FLAGS = ["--root", "--reqcoon-bin", "--records-url", "--records-access-dir", "--json"]

/** The flags that belong to one command only, with their dashes. */
const COMMAND_FLAGS: Readonly<Record<string, readonly string[]>> = {
  init: ["--yes", "--force"],
  update: [],
  doctor: [],
  uninstall: ["--purge"],
  telemetry: ["--rating", "--category", "--summary", "--origin", "--ide", "--event-code", "--dry-run", "--send"],
  lookup: [],
  annotate: [],
  feedback: ["--kind", "--status", "--reason", "--note", "--text", "--proposer"],
  overlay: [],
  version: [],
  help: [],
}

/** The flags that take a value — the word after them is the value, never a command. */
export const VALUE_FLAGS = [
  "--root",
  "--reqcoon-bin",
  "--records-url",
  "--records-access-dir",
  "--kind",
  "--status",
  "--reason",
  "--note",
  "--text",
  "--proposer",
  "--rating",
  "--category",
  "--summary",
  "--origin",
  "--ide",
  "--event-code",
]

/** The flags that stand on their own — they never take the word after them. */
const BOOLEAN_OPTIONS = ["json", "yes", "force", "purge", "dry-run", "send"]

/** The flags of a command: the common ones and the ones of the command. */
function flagsOf(command: string): string[] {
  return [...COMMON_FLAGS, ...(COMMAND_FLAGS[command] ?? [])]
}

/** The levels of the command line of reqflect. */
export const LEVELS: LevelNode = {
  name: "reqflect",
  summary: "the requirements behind a command, a route or a part of a screen",
  usage: USAGE,
  flags: COMMON_FLAGS,
  children: [
    {
      name: "init",
      summary: "write starter config, register reqflect, and install bundled skills",
      usage: "[--yes] [--force] [--json]",
      flags: flagsOf("init"),
      children: [],
    },
    {
      name: "update",
      summary: "refresh reqflect registry entry, bundled skills, and verify config",
      usage: "[--json]",
      flags: flagsOf("update"),
      children: [],
    },
    {
      name: "doctor",
      summary: "check reqflect config, tools registry entry, reqcoon binary, and bundled skills",
      usage: "[--json]",
      flags: flagsOf("doctor"),
      children: [],
    },
    {
      name: "uninstall",
      summary: "remove bundled skills and unregister reqflect from the Cmoniq tools registry",
      usage: "[--purge] [--json]",
      flags: flagsOf("uninstall"),
      children: [],
    },
    {
      name: "telemetry",
      summary: "inspect or toggle opt-in telemetry, or submit voluntary product feedback (`telemetry feedback`)",
      usage: "[status|preview|enable|mute|disable|reset-id|feedback] [options]",
      flags: flagsOf("telemetry"),
      children: [],
    },
    {
      name: "lookup",
      summary: "show the requirements behind the given ids",
      usage: "<ID...> [--json]",
      flags: flagsOf("lookup"),
      children: [],
    },
    {
      name: "annotate",
      summary: "write the requirements behind the given ids into the notes of the work",
      usage: "<ID...>",
      flags: flagsOf("annotate"),
      children: [],
    },
    {
      name: "feedback",
      summary: "hand a review or a proposal of the developer back to Reqcoon",
      usage: "<target> --kind <requirement|alignment|proposal> [options]",
      flags: flagsOf("feedback"),
      children: [],
    },
    {
      name: "overlay",
      summary: "print the script that shows the requirements in the tool",
      usage: "",
      flags: flagsOf("overlay"),
      children: [],
    },
    {
      name: "version",
      summary: "print the version",
      usage: "",
      flags: flagsOf("version"),
      children: [],
    },
    {
      name: "help",
      summary: "print the usage of the tool",
      usage: "",
      flags: flagsOf("help"),
      children: [],
    },
  ],
}

/**
 * The words of a command line, read in order.
 *
 * A word that starts with a dash is a flag. A flag that takes a value swallows the word
 * after it, so a value never names a command; every other word is a word of the command
 * line: the first one names the command, the ones after it are the values of the command.
 */
export function tokenize(argv: readonly string[], valueFlags: readonly string[]): CliToken[] {
  const tokens: CliToken[] = []
  for (let index = 0; index < argv.length; index += 1) {
    const word = argv[index]
    if (word === undefined) continue
    if (word.startsWith("-") && word.length > 1) {
      tokens.push({ kind: "flag", text: word })
      const next = argv[index + 1]
      if (valueFlags.includes(word) && next !== undefined && !next.startsWith("-")) {
        tokens.push({ kind: "value", text: next })
        index += 1
      }
      continue
    }
    tokens.push({ kind: "word", text: word })
  }
  return tokens
}

/**
 * The word that names the command.
 *
 * The words of a command line are the words that are neither flags nor the values of
 * flags: the first of them names the command.
 */
export function commandWordOf(tokens: readonly CliToken[]): string | undefined {
  return tokens.find((token) => token.kind === "word")?.text
}

/**
 * The usage of a level.
 *
 * The usage of the tool is the text it ships; the usage of a level below it names the
 * path, the words below it and the flags it takes.
 */
export function levelUsage(tool: string, path: readonly string[], level: LevelNode): string {
  if (path.length === 0) return level.usage
  const lines = ["Usage:", `  ${tool} ${path.join(" ")} ${level.usage}`.trimEnd()]
  if (level.children.length > 0) {
    lines.push("", "Commands:")
    for (const child of level.children) {
      lines.push(`  ${child.name} — ${child.summary}`)
    }
  }
  if (level.flags.length > 0) {
    lines.push("", "Flags:")
    for (const flag of level.flags) {
      lines.push(`  ${flag}`)
    }
  }
  return lines.join("\n")
}

/**
 * The refusal of a word that the level does not know.
 *
 * The refusal names the word, the level that was asked and the words that level knows, so
 * that the reader sees the nearest match without guessing it.
 */
export function unknownWordRefusal(
  tool: string,
  path: readonly string[],
  level: LevelNode,
  word: string,
  kind: "command" | "flag",
): RefusalMessage {
  const name = path.length > 0 ? `${tool} ${path.join(" ")}` : tool
  const known = kind === "command" ? level.children.map((child) => child.name) : level.flags
  return unknownWordRefusalMessage(name, word, kind, known)
}

/**
 * The first flag of the command line that the level does not know.
 *
 * The options `--help` and `-h` are known at every level: they ask for the usage
 * instead of being an unknown word.
 */
export function unknownFlagOf(level: LevelNode, tokens: readonly CliToken[]): string | undefined {
  for (const token of tokens) {
    if (token.kind !== "flag") continue
    if (token.text === "--help" || token.text === "-h") continue
    if (!level.flags.includes(token.text)) return token.text
  }
  return undefined
}

/**
 * Tells whether the command line asks for the usage of the level.
 *
 * The options `--help` and `-h` ask for it at every level.
 */
export function asksForUsage(tokens: readonly CliToken[]): boolean {
  return tokens.some((token) => token.kind === "flag" && (token.text === "--help" || token.text === "-h"))
}

/** Tells whether the command line asks for the version of the tool (`--version` or `-V`). */
export function asksForVersion(tokens: readonly CliToken[]): boolean {
  return tokens.some((token) => token.kind === "flag" && (token.text === "--version" || token.text === "-V"))
}

/** The arguments of the command line. */
interface ParsedArgs {
  /** The word that named the command. */
  readonly command: string
  /** The words that follow the command. */
  readonly positional: string[]
  /** The options, with the dashes stripped. */
  readonly options: Record<string, string | boolean>
}

/** Read the arguments: the command, the words and the options. */
export function parseArgs(argv: readonly string[]): ParsedArgs {
  const positional: string[] = []
  const options: Record<string, string | boolean> = {}
  let command = ""
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (!arg.startsWith("--")) {
      if (command === "") command = arg
      else positional.push(arg)
      continue
    }
    const name = arg.slice(2)
    const next = argv[index + 1]
    if (next !== undefined && !next.startsWith("--") && !BOOLEAN_OPTIONS.includes(name)) {
      options[name] = next
      index += 1
      continue
    }
    options[name] = true
  }
  return { command, positional, options }
}
