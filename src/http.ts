import { disabledReason, disabledWayOut, reqflectEnabled } from "./config.js"
import { parseJson, readRecord, readString } from "./json.js"
import { HTTP_FAILED, HTTP_REFUSED, LOOKUP_REFUSED } from "./logging/events.js"
import { reportRefusal } from "./logging/output.js"
import { RefusalError } from "./logging/refusal-error.js"
import { feedbackRefusal, refusalMessage, usageRefusal } from "./logging/refusal-message.js"
import { lookupRequirement } from "./lookup.js"
import { overlayScript } from "./overlay.js"
import { feedbackSink, type FeedbackSink, type FeedbackSinkOptions } from "./sink.js"
import type { FeedbackPayload, ReqflectFeedbackKind, RouteSrqMap } from "./types.js"

/**
 * The handler of the routes of reqflect.
 *
 * The handler is transport-agnostic on purpose: the Cockpit of Reqcoon and the service of
 * rattorney both mount the routes of reqflect under their own prefix, and a host that has
 * no reqflect keeps its own behaviour, because the handler answers nothing for the routes
 * that are not its own (SRQ-RFL-003).
 */

/** The prefix of the routes of reqflect. */
export const REQFLECT_PREFIX = "/reqflect"

/** The header that names the requirements of a route. */
export const SRQS_HEADER = "X-Reqflect-Srqs"

/** The route of the script of the overlay, relative to the prefix. */
const OVERLAY_ROUTE = "/overlay.js"

/** The route of the requirement behind an id, relative to the prefix. */
const SRQ_ROUTE = "/srq"

/** The pattern of the route of the requirement behind an id — one id in the path. */
const SRQ_ROUTE_PATTERN = new RegExp(`^${SRQ_ROUTE}/([^/]+)$`)

/** The route of the feedback, relative to the prefix. */
const FEEDBACK_ROUTE = "/feedback"

/** A request of a host, as reqflect reads it. */
export interface ReqflectHttpRequest {
  /** The method of the request. */
  readonly method: string
  /** The path of the request, with its query. */
  readonly path: string
  /** The headers of the request. */
  readonly headers?: Readonly<Record<string, string | string[] | undefined>>
  /** The body of the request. */
  readonly body?: string
}

/** The answer of reqflect, as a host writes it. */
export interface ReqflectHttpResponse {
  /** The status of the answer. */
  readonly status: number
  /** The headers of the answer. */
  readonly headers: Readonly<Record<string, string>>
  /** The body of the answer. */
  readonly body: string
}

/** The handler of the routes of reqflect — nothing means "not a route of reqflect". */
export type ReqflectHttpHandler = (
  request: ReqflectHttpRequest,
) => Promise<ReqflectHttpResponse | undefined>

/** The settings of the handler. */
export interface ReqflectHttpOptions extends FeedbackSinkOptions {
  /** Which requirements govern which route. */
  readonly routeSrqs?: RouteSrqMap
  /** The prefix of the routes — `/reqflect` by default. */
  readonly prefix?: string
}

/** The kinds of the feedback that reqflect takes. */
const FEEDBACK_KINDS: readonly string[] = ["human-requirement-review", "human-alignment-review", "proposal"]

/** The statuses of the feedback that reqflect takes. */
const FEEDBACK_STATUSES: readonly string[] = ["accepted", "disputed", "fulfilled", "violated"]

/**
 * The handler of the routes of reqflect.
 *
 * It answers with the script of the overlay, the requirement behind an id and the way to
 * hand a piece of feedback over; every answer names the requirements it is about in the
 * header `X-Reqflect-Srqs`.
 */
export function createReqflectHandler(options: ReqflectHttpOptions = {}): ReqflectHttpHandler {
  const prefix = options.prefix ?? REQFLECT_PREFIX
  const sink = feedbackSink(options)
  return async (request) => {
    const path = request.path.split("?")[0]
    if (path !== prefix && !path.startsWith(`${prefix}/`)) return undefined
    try {
      return await answerOfRoute(request, path, prefix, options, sink)
    } catch (error) {
      return answerOfFailure(error)
    }
  }
}

/**
 * The answer of the route that was asked for.
 *
 * The switch of the registry of the tools of the machine is read here: a reqflect that is
 * turned off serves no route of the overlay and hands no feedback over (SRQ-RFL-014).
 */
async function answerOfRoute(
  request: ReqflectHttpRequest,
  path: string,
  prefix: string,
  options: ReqflectHttpOptions,
  sink: FeedbackSink,
): Promise<ReqflectHttpResponse> {
  const route = path.slice(prefix.length)
  const method = request.method.toUpperCase()
  const env = options.env ?? process.env
  const enabled = reqflectEnabled(env)

  if (method === "GET" && route === OVERLAY_ROUTE) {
    if (!enabled) return answerOfDisabled(env)
    return answer(200, { "content-type": "application/javascript; charset=utf-8" }, overlayScript(), [])
  }

  const srq = SRQ_ROUTE_PATTERN.exec(route)
  if (method === "GET" && srq) {
    const id = decodeURIComponent(srq[1])
    try {
      const info = lookupRequirement(id, options)
      return answer(
        200,
        { "content-type": "application/json; charset=utf-8" },
        JSON.stringify(info),
        [info.id],
      )
    } catch (error) {
      return answerOfFailure(error)
    }
  }

  if (method === "POST" && route === FEEDBACK_ROUTE) {
    const read = readFeedback(request.body)
    if (!read.ok) {
      const refusal = refusalMessage(
        usageRefusal(
          "the feedback of the request",
          read.reason,
          "reqflect feedback <target> --kind <requirement|alignment|proposal>",
        ),
      )
      reportRefusal(refusal, HTTP_REFUSED)
      return answerOfRefusal(400, refusal, HTTP_REFUSED, [])
    }
    const payload = read.payload
    const result = await sink.submit(payload)
    if (result.outcome === "refused") {
      const refusal = feedbackRefusal(
        result.reason ?? "the sink of reqflect did not say why.",
        result.wayOut,
      )
      reportRefusal(refusal, HTTP_REFUSED)
      return answerOfRefusal(400, refusal, HTTP_REFUSED, [payload.target])
    }
    return answer(
      200,
      { "content-type": "application/json; charset=utf-8" },
      JSON.stringify(result),
      [payload.target],
    )
  }

  const refusal = refusalMessage({
    verdict: `REFUSED: there is no route of reqflect for ${method} ${path}.`,
    cause: `The routes of reqflect are: GET ${prefix}${OVERLAY_ROUTE}, GET ${prefix}${SRQ_ROUTE}/<id>, POST ${prefix}${FEEDBACK_ROUTE}.`,
    wayOut: "Run: reqflect --help",
  })
  reportRefusal(refusal, HTTP_REFUSED)
  return answerOfRefusal(404, refusal, HTTP_REFUSED, [])
}

/**
 * The answer of a route that reqflect does not serve because it is turned off.
 *
 * The answer names the file that holds the switch, so that the reader knows where to turn
 * reqflect back on.
 */
function answerOfDisabled(env: NodeJS.ProcessEnv): ReqflectHttpResponse {
  const refusal = refusalMessage({
    verdict: "REFUSED: there is no route of reqflect, because reqflect is turned off.",
    cause: disabledReason(env),
    wayOut: disabledWayOut(env),
  })
  reportRefusal(refusal, HTTP_REFUSED)
  return answerOfRefusal(404, refusal, HTTP_REFUSED, [])
}

/** The requirements that govern a route. */
export function getSrqsForPath(path: string, routeSrqs: RouteSrqMap = {}): readonly string[] {
  const found = routeSrqs[path]
  return found ? [...found] : []
}

/** The answer of the handler, with the header that names the requirements. */
function answer(
  status: number,
  headers: Record<string, string>,
  body: string,
  srqs: readonly string[],
): ReqflectHttpResponse {
  return { status, headers: { ...headers, [SRQS_HEADER]: JSON.stringify(srqs) }, body }
}

/**
 * The answer of a refusal: the reason and the event that names it.
 *
 * The event travels with the answer, so that a host that reads the answer knows which step
 * of reqflect refused.
 */
function answerOfRefusal(
  status: number,
  reason: string,
  event: string,
  srqs: readonly string[],
): ReqflectHttpResponse {
  return answer(
    status,
    { "content-type": "application/json; charset=utf-8" },
    JSON.stringify({ outcome: "refused", reason, event }),
    srqs,
  )
}

/**
 * The answer of a failure of a step behind a route.
 *
 * A step that refuses has written its own line and throws a RefusalError, so the handler
 * writes no second line; a failure that nobody else owns is written here, once.
 */
function answerOfFailure(error: unknown): ReqflectHttpResponse {
  if (error instanceof RefusalError) {
    return answerOfRefusal(
      error.event === LOOKUP_REFUSED ? 404 : 500,
      error.message,
      error.event,
      [],
    )
  }
  const cause = error instanceof Error ? error : undefined
  reportRefusal(
    refusalMessage({
      verdict: "ERROR: the route of reqflect did not answer.",
      cause: cause?.message ?? String(error),
      wayOut: "Run: reqflect --help",
    }),
    HTTP_FAILED,
    cause,
  )
  return answerOfRefusal(500, cause?.message ?? String(error), HTTP_FAILED, [])
}

/** The reading of the body of a request of feedback. */
type FeedbackBody =
  | { readonly ok: true; readonly payload: FeedbackPayload }
  | { readonly ok: false; readonly reason: string }

/** The payload of a piece of feedback — the reason of the refusal when it names none. */
function readFeedback(body: string | undefined): FeedbackBody {
  if (!body) return { ok: false, reason: "the request has no body." }
  let parsed: unknown
  try {
    parsed = parseJson(body, "the body of the request")
  } catch (error) {
    const cause = error instanceof Error ? error.message : String(error)
    return { ok: false, reason: `${cause}\nThe body was: "${body}"` }
  }
  const record = readRecord(parsed)
  if (!record) return { ok: false, reason: "the body of the request is not a JSON object." }
  const kind = readString(record, "kind")
  if (!kind) return { ok: false, reason: "the body names no kind of the feedback." }
  if (!FEEDBACK_KINDS.includes(kind)) {
    return { ok: false, reason: `the kind "${kind}" is not a kind of the feedback of reqflect.` }
  }
  const target = readString(record, "target")
  if (!target) return { ok: false, reason: "the body names no target of the feedback." }
  const status = readString(record, "status")
  if (status === undefined && "status" in record) {
    return { ok: false, reason: `the status of the body is not a text: ${JSON.stringify(record["status"])}.` }
  }
  if (status !== undefined && !FEEDBACK_STATUSES.includes(status)) {
    return { ok: false, reason: `the status "${status}" is not a status of the feedback of reqflect.` }
  }
  return {
    ok: true,
    payload: {
      kind: kind as ReqflectFeedbackKind,
      target,
      system: readString(record, "system"),
      status: status as FeedbackPayload["status"],
      reason: readString(record, "reason"),
      note: readString(record, "note"),
      newText: readString(record, "newText"),
      proposer: readString(record, "proposer"),
    },
  }
}

/**
 * Put the script of the overlay into a page of HTML.
 *
 * The script goes before the end of the body, so that the element of the overlay is
 * already in the page when the component looks for it; it is read from the prefix of
 * reqflect. A reqflect that is turned off leaves the page as it is: there is no overlay
 * to show (SRQ-RFL-014).
 */
export function injectOverlayScript(
  html: string,
  srqs: readonly string[] = [],
  env: NodeJS.ProcessEnv = process.env,
): string {
  if (!reqflectEnabled(env)) return html
  const declared = JSON.stringify(srqs).replace(/"/g, "&quot;")
  const tag = `<script src="${REQFLECT_PREFIX}${OVERLAY_ROUTE}" data-reqflect-srqs="${declared}" defer></script>`
  if (html.includes("</body>")) return html.replace("</body>", `${tag}\n</body>`)
  return `${html}\n${tag}`
}
