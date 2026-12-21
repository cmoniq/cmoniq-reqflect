/**
 * The messages that stop something, in the shape of write-good-error-messages.
 *
 * Every message carries the verdict on its first line, the cause with the values that were
 * given, the nearest match when the program can compute one, and the way out as a command
 * that works as printed.
 */

/** The parts of a message that stops something. */
export interface RefusalMessage {
  /** What did not happen, with its verdict. */
  readonly verdict: string
  /** The values that were given and the place that was looked up. */
  readonly cause: string
  /** The value that was probably meant, when the program can compute one. */
  readonly nearest?: string
  /** The command that gets back onto the normal path. */
  readonly wayOut?: string
  /** The rule the refusal enforces. */
  readonly rule?: string
}

/** Builds the message from its parts, one part per line. */
export function refusalMessage(message: RefusalMessage): string {
  const parts = [message.verdict, message.cause, message.nearest, message.wayOut, message.rule]
  return parts.filter((part): part is string => typeof part === "string" && part.length > 0).join("\n")
}

/**
 * The refusal of a word of the command line that the level does not know.
 *
 * The verdict names the word and what it was not, the cause names the level that was asked
 * and the words that level knows, and the way out is the usage of that level.
 */
export function unknownWordRefusalMessage(
  level: string,
  word: string,
  kind: "command" | "flag",
  known: readonly string[],
): RefusalMessage {
  const what = kind === "command" ? "command" : "flag"
  const list = kind === "command" ? "commands of this level" : "flags of this level"
  return {
    verdict: `REFUSED: unknown ${what}: ${word}`,
    cause: [
      `The word "${word}" was given where a ${what} of the level "${level}" was expected.`,
      `${list}: ${known.join(", ")}`,
    ].join("\n"),
    wayOut: `Run: ${level} --help`,
  }
}

/** The refusal of a command that was not given the arguments it needs. */
export function usageRefusal(subject: string, cause: string, usage: string): RefusalMessage {
  return {
    verdict: `REFUSED: ${subject} was not given the arguments it needs.`,
    cause,
    wayOut: `Run: ${usage}`,
  }
}

/** The refusal of a requirement that is not there. */
export function notFoundRefusal(
  subject: string,
  id: string,
  where: string,
  nearest?: string,
  wayOut?: string,
): RefusalMessage {
  return {
    verdict: `REFUSED: no ${subject} with the id ${id} was found.`,
    cause: `Looked in ${where}.`,
    nearest,
    wayOut,
  }
}

/** The refusal of a step that broke. */
export function failedRefusal(action: string, cause: string, wayOut?: string): RefusalMessage {
  return { verdict: `ERROR: ${action} did not happen.`, cause, wayOut }
}

/** The refusal of a feedback that the sink of reqflect did not accept. */
export function feedbackRefusal(reason: string, wayOut?: string): string {
  return refusalMessage({
    verdict: "REFUSED: the feedback was not recorded by Reqcoon.",
    cause: reason,
    wayOut,
  })
}
