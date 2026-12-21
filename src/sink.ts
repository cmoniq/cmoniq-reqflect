import { readFileSync } from "node:fs"
import { join } from "node:path"
import { disabledReason, disabledWayOut, reqflectEnabled } from "./config.js"
import { sha256Content, srqDefinitionHash } from "./hash.js"
import { lookupRequirement } from "./lookup.js"
import { readReport, type ReqflectReport } from "./report.js"
import {
  deliverRecord,
  queueRecordInReqcoon,
  recordsAccess,
  recordsAccessDirectory,
  recordsConnection,
  RecordsRefusedError,
  type ReqflectClientId,
} from "./records.js"
import type { ReqcoonOptions } from "./reqcoon.js"
import type { FeedbackPayload, FeedbackResult, ReqflectSrqInfo } from "./types.js"

/**
 * The sink of the feedback: the one way out of reqflect.
 *
 * Two kinds of review and one kind of proposal leave reqflect — a human requirement
 * review, a human alignment review and a proposal of a new wording (SRQ-RFL-005,
 * SRQ-RFL-007, SRQ-RFL-008, SRQ-RFL-011). No action and no task: reqflect hands the
 * proposal over, Reqcoon decides about it (UC-REQ-003).
 *
 * The way out is one: the service of the records of Reqcoon, or — while that service is
 * away — the durable outbox of Reqcoon (SRQ-RFL-012).
 */

/** The clients of the service of the records that may record a human review. */
const REVIEW_CLIENT: ReqflectClientId = "developer"

/** The clients of the service of the records that may propose a change. */
const PROPOSAL_CLIENTS: readonly ReqflectClientId[] = ["developer", "agents", "cli"]

/** The settings of the sink. */
export interface FeedbackSinkOptions extends ReqcoonOptions {
  /** The environment of the machine — the logins of the clients live there. */
  readonly env?: NodeJS.ProcessEnv
  /** The address of the service of the records, from the flag of the command line. */
  readonly recordsServiceUrl?: string
  /** The directory of the accesses, from the flag of the command line. */
  readonly recordsAccessDir?: string
  /** The call to the service of the records — the test gives its own. */
  readonly fetchImpl?: typeof fetch
  /** The moment of the record. */
  readonly now?: () => Date
}

/** The sink that hands the feedback of reqflect to Reqcoon. */
export interface FeedbackSink {
  /** Hand one piece of feedback over. */
  submit(payload: FeedbackPayload): Promise<FeedbackResult>
}

/** The sink of the feedback. */
export function feedbackSink(options: FeedbackSinkOptions = {}): FeedbackSink {
  return {
    submit: async (payload) => {
      const env = options.env ?? process.env
      // A tool that is turned off takes nothing over: the switch of the registry of the
      // tools of the machine is the only thing that may stop the feedback (SRQ-RFL-014).
      if (!reqflectEnabled(env)) {
        return refused(payload, disabledReason(env), disabledWayOut(env))
      }
      if (payload.kind === "proposal") return await submitProposal(payload, options)
      return await submitReview(payload, options)
    },
  }
}

/** The answer that says that the feedback was not handed over. */
function refused(payload: FeedbackPayload, reason: string, wayOut?: string): FeedbackResult {
  return { outcome: "refused", kind: payload.kind, target: payload.target, reason, wayOut }
}

/**
 * The way back onto the normal path: the file that holds the access of a client.
 *
 * No command of Reqcoon writes that file, so the way out names the file and its shape.
 */
function loginWayOut(clients: readonly ReqflectClientId[], accessDir: string): string {
  const names = clients.join("|")
  return `Write the access of one client into ${accessDir}/<${names}>.json: {"clientId":"<the client>","token":"<the token of the client>"}`
}

/**
 * Record a review of the developer.
 *
 * A human review is a verdict of a human, so it needs the login of the developer
 * (SRQ-RFL-006). Without that login the review is not recorded at all — not in the
 * service and not in the outbox.
 */
async function submitReview(payload: FeedbackPayload, options: FeedbackSinkOptions): Promise<FeedbackResult> {
  const kind = payload.kind === "human-alignment-review" ? "human-alignment-review" : "human-requirement-review"
  const statuses = kind === "human-alignment-review" ? ["fulfilled", "violated"] : ["accepted", "disputed"]
  const status = payload.status
  if (!status || !statuses.includes(status)) {
    return refused(payload, `a ${kind} needs the status ${statuses.join(" or ")}.`)
  }
  // A dispute without a reason leaves the author of the requirement without a way to
  // improve it (SRQ-REQ-068).
  if (status === "disputed" && !(payload.reason ?? "").trim()) {
    return refused(payload, "a disputed requirement needs the reason of the dispute.")
  }
  const env = options.env ?? process.env
  const accessDir = recordsAccessDirectory(env, options.recordsAccessDir)
  if (!recordsAccess(REVIEW_CLIENT, env, options.recordsAccessDir)) {
    return refused(
      payload,
      `a ${kind} needs the login of the developer: there is no access of the developer.`,
      loginWayOut([REVIEW_CLIENT], accessDir),
    )
  }
  const info = lookupRequirement(payload.target, options)
  // The record of a review names a system requirement; a review of a product requirement,
  // an epic or a use case has no place in it — those are changed by a proposal.
  if (info.kind !== "SRQ") {
    return refused(payload, `a ${kind} needs a system requirement: ${info.id} is a ${info.kind}.`)
  }
  const report = readReport(options)
  const system = payload.system ?? info.project
  const reviewedAt = (options.now ?? (() => new Date()))().toISOString()
  const base = { schemaVersion: 1, kind, system, srq: info.id, status, reviewedAt, reviewer: REVIEW_CLIENT }
  const record =
    kind === "human-alignment-review"
      ? {
          ...base,
          note: payload.note,
          srqHash: report.hashes.get(info.id)?.srqHash ?? "",
          implHash: report.hashes.get(info.id)?.implHash ?? "",
          testHash: report.hashes.get(info.id)?.testHash ?? "",
          docHash: report.hashes.get(info.id)?.docHash ?? "",
        }
      : { ...base, reason: payload.reason, srqHash: factsOf(info, report) }
  return await deliver(record, payload, options, recordsConnection(REVIEW_CLIENT, env, {
    serviceUrl: options.recordsServiceUrl,
    accessDir: options.recordsAccessDir,
  }))
}

/**
 * Hand a proposal of a new wording over.
 *
 * The proposal carries the target, the exact new text, the facts — the hash of the text it
 * was made on — the proposer and the reason (SRQ-RFL-009). It proposes nothing else: no
 * action, no task.
 */
async function submitProposal(payload: FeedbackPayload, options: FeedbackSinkOptions): Promise<FeedbackResult> {
  const newText = payload.newText ?? ""
  if (newText.trim() === "") return refused(payload, "a proposal needs the exact new text of the requirement.")
  const reason = payload.reason ?? ""
  if (reason.trim() === "") return refused(payload, "a proposal needs the reason of the change.")
  const env = options.env ?? process.env
  const accessDir = recordsAccessDirectory(env, options.recordsAccessDir)
  const clientId = PROPOSAL_CLIENTS.find((client) => recordsAccess(client, env, options.recordsAccessDir) !== undefined)
  if (!clientId) {
    return refused(
      payload,
      "a proposal needs a login of the workspace: there is no access of the developer, the agents or the cli.",
      loginWayOut(PROPOSAL_CLIENTS, accessDir),
    )
  }
  const info = lookupRequirement(payload.target, options)
  const report = readReport(options)
  const system = payload.system ?? info.project
  const record = {
    schemaVersion: 1,
    kind: "proposal",
    system,
    target: info.id,
    targetKind: info.kind,
    newText,
    facts: factsOf(info, report),
    newHash: newHashOf(info, newText),
    proposer: payload.proposer ?? clientId,
    reason,
    proposedAt: (options.now ?? (() => new Date()))().toISOString(),
  }
  return await deliver(record, payload, options, recordsConnection(clientId, env, {
    serviceUrl: options.recordsServiceUrl,
    accessDir: options.recordsAccessDir,
  }))
}

/**
 * The hash of the text a proposal or a review was made on.
 *
 * For a system requirement it is the hash of its wording, as the report of Reqcoon knows
 * it (SRQ-REQ-045). For a document it is the hash of the bytes of the file.
 */
function factsOf(info: ReqflectSrqInfo, report: ReqflectReport): string {
  if (info.kind === "SRQ") return report.hashes.get(info.id)?.srqHash ?? ""
  const root = report.roots.get(info.project)
  if (!root || !info.file) return ""
  try {
    return sha256Content(readFileSync(join(root, info.file)))
  } catch {
    return ""
  }
}

/** The hash the new text of a proposal will have. */
function newHashOf(info: ReqflectSrqInfo, newText: string): string {
  if (info.kind !== "SRQ") return sha256Content(newText)
  return srqDefinitionHash({
    id: info.id,
    requirement: newText,
    verification: info.verification ?? "",
    serves: info.serves,
    docState: info.docState ?? "",
  })
}

/**
 * Hand a record over — to the service of the records, or to the outbox of Reqcoon.
 *
 * A record that the service refuses is not queued: a refusal says that the record itself
 * is wrong, and a queue would keep the wrong record until the service returns.
 */
async function deliver(
  record: Record<string, unknown>,
  payload: FeedbackPayload,
  options: FeedbackSinkOptions,
  connection: ReturnType<typeof recordsConnection>,
): Promise<FeedbackResult> {
  if (connection) {
    try {
      const delivery = await deliverRecord(connection, record, { fetchImpl: options.fetchImpl })
      return {
        outcome: delivery.outcome,
        kind: payload.kind,
        target: payload.target,
        recordId: delivery.recordId,
      }
    } catch (error) {
      if (error instanceof RecordsRefusedError) {
        return refused(payload, error.message)
      }
    }
  }
  const queued = queueRecordInReqcoon(record, {
    system: String(record.system ?? payload.system ?? ""),
    root: options.root,
    reqcoonBin: options.reqcoonBin,
    env: options.env,
  })
  if (!queued.queued) {
    return refused(payload, queued.reason ?? "the record did not get into the outbox of Reqcoon.")
  }
  return { outcome: "queued", kind: payload.kind, target: payload.target }
}
