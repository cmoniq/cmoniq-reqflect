import { parseJson, readRecord, readString, readStringArray } from "./json.js"
import { openBoundary } from "./logging/boundary.js"
import { LOOKUP_REFUSED } from "./logging/events.js"
import { reportRefusal } from "./logging/output.js"
import { RefusalError } from "./logging/refusal-error.js"
import {
  failedRefusal,
  notFoundRefusal,
  refusalMessage,
  type RefusalMessage,
} from "./logging/refusal-message.js"
import { reqcoonRunner, type ReqcoonOptions } from "./reqcoon.js"
import type { ReqflectChain, ReqflectChainLink, ReqflectSrqInfo, ReqflectTargetKind } from "./types.js"

/**
 * The lookup of a requirement: what reqflect shows where a requirement is used.
 *
 * Reqcoon holds the requirements and their chains, and reqflect only reads them (SRQ-RFL-002).
 */

/** The kinds of artefact a requirement may be. */
const TARGET_KINDS: readonly ReqflectTargetKind[] = ["PRQ", "EPI", "UC", "SRQ"]

/** Whether a kind is one of the kinds of artefact a requirement may be. */
function isTargetKind(kind: string): kind is ReqflectTargetKind {
  return (TARGET_KINDS as readonly string[]).includes(kind)
}

/** The links of the chain above a requirement. */
function readLinks(value: unknown): ReqflectChainLink[] {
  if (!Array.isArray(value)) return []
  const links: ReqflectChainLink[] = []
  for (const entry of value) {
    const record = readRecord(entry)
    const id = record ? readString(record, "id") : undefined
    if (!record || !id) continue
    const title = readString(record, "title")
    links.push({ id, title: title ?? id, file: readString(record, "file") })
  }
  return links
}

/** The chain of a requirement: the product requirement, the epic and the use case above it. */
function readChain(value: unknown): ReqflectChain {
  const chain = readRecord(value) ?? {}
  const srqs = Array.isArray(chain.srqs)
    ? chain.srqs.flatMap((entry) => {
        const record = readRecord(entry)
        const id = record ? readString(record, "id") : undefined
        if (!record || !id) return []
        return [{ id, requirement: readString(record, "requirement") ?? "" }]
      })
    : []
  return {
    prqs: readLinks(chain.prqs),
    epics: readLinks(chain.epics),
    ucs: readLinks(chain.ucs),
    srqs,
  }
}

/**
 * One item of the answer of Reqcoon as the information of a requirement.
 *
 * An item that reqflect cannot read stops the lookup: the answer of Reqcoon is the only
 * source of a requirement (SRQ-RFL-002).
 */
function readSrqInfo(value: unknown): ReqflectSrqInfo {
  const record = readRecord(value)
  const id = record ? readString(record, "id") : undefined
  if (!record || id === undefined) {
    throw new Error(`Reqcoon answered with an item that names no requirement: ${JSON.stringify(value)}`)
  }
  const kind = readString(record, "kind")
  if (kind === undefined) {
    throw new Error(
      `Reqcoon answered with the requirement ${id} without a kind, which is not one of ${TARGET_KINDS.join(", ")}`,
    )
  }
  if (!isTargetKind(kind)) {
    throw new Error(
      `Reqcoon answered with the requirement ${id} of the kind ${JSON.stringify(kind)}, which is not one of ${TARGET_KINDS.join(", ")}`,
    )
  }
  return {
    id,
    project: readString(record, "project") ?? "",
    kind,
    title: readString(record, "title"),
    requirement: readString(record, "requirement"),
    verification: readString(record, "verification"),
    docState: readString(record, "docState"),
    serves: readStringArray(record, "serves"),
    file: readString(record, "file"),
    chain: readChain(record.chain),
  }
}

/**
 * Look the requirements up and hand back what Reqcoon knows about them.
 *
 * One call asks for all of them: the answer of Reqcoon holds the chain of every
 * requirement that was asked for.
 */
export function lookupRequirements(ids: readonly string[], options: ReqcoonOptions = {}): ReqflectSrqInfo[] {
  if (ids.length === 0) return []
  using boundary = openBoundary("reqcoon_show", ["ids", "answered"] as const)
  const args = ["show", ...ids, "--chain", "--json"]
  if (options.root !== undefined) args.push("--root", options.root)
  const command = `reqcoon ${args.join(" ")}`
  const runner = reqcoonRunner(options)
  boundary?.set({ ids: ids.join(" "), answered: 0 })
  const run = runner(args)
  if (run.status !== 0) {
    const stderr = run.stderr.trim()
    const reason = stderr !== "" ? stderr : `exit ${run.status}`
    boundary?.end("failed", {
      level: "ERROR",
      message: `ERROR: Reqcoon did not answer with the requirements: ${reason}`,
    })
    return refuseLookup(
      failedRefusal(
        "the lookup of the requirements",
        `The call "${command}" answered with an error: ${reason}.`,
        `Run: ${command}`,
      ),
    )
  }
  const answer = readRecord(parseJson(run.stdout, "Reqcoon"))
  const items = Array.isArray(answer?.items) ? answer.items : []
  let found: ReqflectSrqInfo[]
  try {
    found = items.map((item) => readSrqInfo(item))
  } catch (error) {
    const cause = error instanceof Error ? error.message : String(error)
    boundary?.end("failed", { level: "ERROR", message: `ERROR: ${cause}` })
    return refuseLookup(failedRefusal("the lookup of the requirements", cause, `Run: ${command}`))
  }
  boundary?.set({ answered: found.length })
  boundary?.end("answered", { level: "INFO" })
  return found
}

/** Look one requirement up — the one that is named. */
export function lookupRequirement(id: string, options: ReqcoonOptions = {}): ReqflectSrqInfo {
  const found = lookupRequirements([id], options)
  const info = found.find((entry) => entry.id === id)
  if (!info) {
    const nearest = found.length > 0 ? `Found instead: ${found.map((entry) => entry.id).join(", ")}.` : undefined
    return refuseLookup(
      notFoundRefusal("requirement", id, "the requirements of Reqcoon", nearest, `Run: reqcoon search ${id}`),
    )
  }
  return info
}

/**
 * Writes the refusal of the lookup and throws it.
 *
 * The lookup owns the failure: it writes the one line that names it, and the caller of the
 * lookup answers with its exit code or its status and writes no second line.
 */
function refuseLookup(refusal: RefusalMessage): never {
  const text = refusalMessage(refusal)
  reportRefusal(text, LOOKUP_REFUSED)
  throw new RefusalError(text, LOOKUP_REFUSED)
}
