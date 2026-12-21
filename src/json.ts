/**
 * The small readers of JSON that reqflect needs.
 *
 * Reqcoon answers with JSON whose shape may change with its version; reqflect reads the
 * fields it needs and ignores the rest. A field that is missing or of another type is
 * simply absent — a requirement that Reqcoon does not describe is not an error, the tool
 * shows what is there. A field that is there and cannot be read is an error: the answer
 * names the value that it holds instead of losing a part of itself in silence.
 */

import { refusalMessage } from "./logging/refusal-message.js"

/**
 * The most characters of a value that a refusal shows.
 *
 * A longer value is bound, so that a refusal stays readable and a line of a log does not
 * carry a whole answer.
 */
const MAX_SHOWN_CHARACTERS = 200

/** The object of a JSON value — nothing when the value is not an object. */
export function readRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined
}

/** One field of an object as text — nothing when the field is missing or of another type. */
export function readString(source: Record<string, unknown>, field: string): string | undefined {
  const value = source[field]
  return typeof value === "string" ? value : undefined
}

/** One field of an object as a number — nothing when the field is missing or of another type. */
export function readNumber(source: Record<string, unknown>, field: string): number | undefined {
  const value = source[field]
  return typeof value === "number" && Number.isFinite(value) ? value : undefined
}

/**
 * One field of an object as a list of texts — a member that is not a text stops the reading.
 *
 * A field that is missing or of another type is absent; a list that holds a member of
 * another type is an answer that reqflect cannot read, and the member is named instead of
 * being dropped without a word.
 */
export function readStringArray(source: Record<string, unknown>, field: string): string[] {
  const value = source[field]
  if (!Array.isArray(value)) return []
  return value.map((entry, index) => {
    if (typeof entry === "string") return entry
    throw new Error(
      refusalMessage({
        verdict: `ERROR: the list of the field "${field}" was not read.`,
        cause: `The member on the index ${index} of the field "${field}" is: ${JSON.stringify(entry)}.`,
        wayOut: `Give a list of texts in the field "${field}".`,
      }),
    )
  })
}

/**
 * Parse JSON — the error names the place, the value that was given and the way out.
 *
 * The error of the parser stays the cause of the refusal, so that the line of the log
 * names the cause of the cause and the stack of the parser stays in the archive.
 */
export function parseJson(text: string, where: string): unknown {
  try {
    return JSON.parse(text)
  } catch (error) {
    const shown =
      text.length <= MAX_SHOWN_CHARACTERS
        ? `"${text}"`
        : `"${text.slice(0, MAX_SHOWN_CHARACTERS)}…" (${text.length} characters)`
    throw new Error(
      refusalMessage({
        verdict: `ERROR: ${where} did not answer with JSON.`,
        cause: [
          `The value that was given at ${where} is: ${shown}`,
          `The parser of node says: ${error instanceof Error ? error.message : String(error)}`,
        ].join("\n"),
        wayOut: `Give JSON at ${where}.`,
      }),
      { cause: error },
    )
  }
}
