import { parseJson, readRecord, readString } from "./json.js"
import { openBoundary } from "./logging/boundary.js"
import { REPORT_REFUSED } from "./logging/events.js"
import { reportRefusal } from "./logging/output.js"
import { RefusalError } from "./logging/refusal-error.js"
import {
  failedRefusal,
  refusalMessage,
  type RefusalMessage,
} from "./logging/refusal-message.js"
import { reqcoonRunner, type ReqcoonOptions } from "./reqcoon.js"
import type { ReqflectHashes } from "./types.js"

/**
 * The report of the workspace: the hashes of the requirements and the roots of the projects.
 *
 * The report is the one place that knows the hash of a requirement and the hash of the
 * files that fulfil it (SRQ-REQ-045). A review that carries no hash survives a change of
 * the wording unnoticed, so the sink reads the hashes from here.
 */

/** What the report of the workspace holds for reqflect. */
export interface ReqflectReport {
  /** The root of every project of the workspace. */
  readonly roots: ReadonlyMap<string, string>
  /** The hashes of every system requirement. */
  readonly hashes: ReadonlyMap<string, ReqflectHashes>
}

/** Read the report of the workspace. */
export function readReport(options: ReqcoonOptions = {}): ReqflectReport {
  const boundary = openBoundary("reqcoon_report", ["systems", "hashes"])
  const runner = reqcoonRunner(options)
  const args = ["report", "--json"]
  if (options.root) args.push("--root", options.root)
  const run = runner(args)
  if (run.status !== 0) {
    const reason = run.stderr.trim() || `exit ${run.status}`
    boundary?.set({ systems: null, hashes: null })
    boundary?.end("failed", {
      level: "WARN",
      message: `Reqcoon did not answer with the report: ${reason}`,
    })
    return refuseReport(
      failedRefusal(
        "the read of the report of the workspace",
        `Reqcoon answered with ${reason}.`,
        "Run: reqcoon report --json",
      ),
    )
  }
  const answer = readRecord(parseJson(run.stdout, "Reqcoon"))
  const systems = Array.isArray(answer?.systems) ? answer.systems : []
  const roots = new Map<string, string>()
  const hashes = new Map<string, ReqflectHashes>()
  for (const system of systems) {
    const record = readRecord(system)
    const id = record ? readString(record, "id") : undefined
    if (!record || !id) continue
    const rootDir = readString(record, "rootDir")
    if (rootDir) roots.set(id, rootDir)
    const srqs = Array.isArray(record.srqs) ? record.srqs : []
    for (const entry of srqs) {
      const srq = readRecord(entry)
      const srqId = srq ? readString(srq, "id") : undefined
      if (!srq || !srqId) continue
      hashes.set(srqId, {
        srqHash: readString(srq, "srqHash") ?? "",
        implHash: readString(srq, "implHash") ?? "",
        testHash: readString(srq, "testHash") ?? "",
        docHash: readString(srq, "docHash") ?? "",
      })
    }
  }
  boundary?.set({ systems: roots.size, hashes: hashes.size })
  boundary?.end("answered", { level: "DEBUG" })
  return { roots, hashes }
}

/**
 * Writes the refusal of the report and throws it.
 *
 * The report owns the failure: it writes the one line that names it, and the caller of the
 * report answers with its exit code or its status and writes no second line.
 */
function refuseReport(refusal: RefusalMessage): never {
  const text = refusalMessage(refusal)
  reportRefusal(text, REPORT_REFUSED)
  throw new RefusalError(text, REPORT_REFUSED)
}
