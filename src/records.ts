import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { spawnSyncCommand } from "@cmoniq/cmoniq-config"
import { connectTo } from "@cmoniq/cmoniq-logging"
import { resolveReqflectSettings } from "./config.js"
import { parseJson, readNumber, readRecord, readString } from "./json.js"
import { openBoundary } from "./logging/boundary.js"
import { reqcoonInvocation, resolveReqcoonBinary, type ReqcoonOptions } from "./reqcoon.js"

/**
 * The way to the service of the records of Reqcoon.
 *
 * reqflect hands its reviews and its proposals to the service of the records of Reqcoon
 * (SRQ-RFL-007, SRQ-RFL-011). While that service is away the record waits in the durable
 * outbox of Reqcoon (SRQ-RFL-012) — the same outbox that the Cockpit writes into, so the
 * workspace has one queue and not two.
 */

/** The version of the protocol of the records that reqflect speaks. */
export const RECORDS_PROTOCOL_VERSION = 1

/** How long the service of the records may take to answer. */
const DEFAULT_TIMEOUT_MS = 15_000

/** The clients of the service of the records that reqflect may act as. */
export type ReqflectClientId = "developer" | "agents" | "cli"

/** The way to the service of the records, as one client. */
export interface RecordsConnection {
  /** The address of the service, without a trailing slash. */
  readonly endpoint: string
  /** The access of the client. */
  readonly access: string
  /** Which client the access belongs to. */
  readonly clientId: ReqflectClientId
}

/** The service refused the record — the record is wrong, queuing it would not help. */
export class RecordsRefusedError extends Error {
  constructor(readonly kind: string, message: string) {
    super(message)
    this.name = "RecordsRefusedError"
  }
}

/** The service of the records could not be reached. */
export class RecordsUnavailableError extends Error {
  constructor(message = "the service of the records could not be reached") {
    super(message)
    this.name = "RecordsUnavailableError"
  }
}

/**
 * The directory of the accesses of the clients of the service of the records.
 *
 * The name comes from the flag of the caller, then from the environment variable, then from
 * the config file of reqflect, and the default is the folder of the accesses under the
 * config root of the user.
 */
export function recordsAccessDirectory(env: NodeJS.ProcessEnv = process.env, explicit?: string): string {
  return resolveReqflectSettings({ env, recordsAccessDir: explicit }).recordsAccessDir
}

/** The access of a client — the token out of the file of the client. */
export function recordsAccess(
  clientId: ReqflectClientId,
  env: NodeJS.ProcessEnv = process.env,
  explicit?: string,
): string | undefined {
  return accessIn(recordsAccessDirectory(env, explicit), clientId)
}

/**
 * The way to the service of the records as one client.
 *
 * Nothing when the service is not named or when the login of the client is not there: a
 * review without the login of the developer is not recorded at all (SRQ-RFL-006).
 */
export function recordsConnection(
  clientId: ReqflectClientId,
  env: NodeJS.ProcessEnv = process.env,
  explicit?: { readonly serviceUrl?: string; readonly accessDir?: string },
): RecordsConnection | undefined {
  const settings = resolveReqflectSettings({
    env,
    recordsServiceUrl: explicit?.serviceUrl,
    recordsAccessDir: explicit?.accessDir,
  })
  if (!settings.recordsServiceUrl) return undefined
  const access = accessIn(settings.recordsAccessDir, clientId)
  if (!access) return undefined
  return { endpoint: settings.recordsServiceUrl.replace(/\/+$/, ""), access, clientId }
}

/** The access of a client in the directory of the accesses. */
function accessIn(directory: string, clientId: ReqflectClientId): string | undefined {
  let raw: string
  try {
    raw = readFileSync(join(directory, `${clientId}.json`), "utf8")
  } catch {
    return undefined
  }
  try {
    const parsed = readRecord(parseJson(raw, "the access of the client"))
    const accessValue = parsed ? readString(parsed, "token") : undefined
    return accessValue && accessValue.trim() !== "" ? accessValue.trim() : undefined
  } catch {
    return undefined
  }
}

/** What the service of the records did with a record. */
export interface RecordsDelivery {
  /** Whether the record was stored, or was already there unchanged. */
  readonly outcome: "stored" | "unchanged"
  /** The id of the record — the hash of its content. */
  readonly recordId?: string
}

/**
 * Hand a record to the service of the records.
 *
 * The record goes without an id: the service derives the id from the content, so the
 * record that the service stores and the record that the outbox keeps are the same.
 */
export async function deliverRecord(
  connection: RecordsConnection,
  record: unknown,
  options: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<RecordsDelivery> {
  const fetchImpl = options.fetchImpl ?? fetch
  const boundary = openBoundary("records_put", ["endpoint", "record_id"] as const)
  let response: Response
  try {
    connectTo("reqcoon", "http")
    response = await fetchImpl(`${connection.endpoint}/records/putRecord`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${connection.access}`,
        "content-type": "application/json",
        accept: "application/json",
        "x-records-protocol-version": String(RECORDS_PROTOCOL_VERSION),
      },
      body: JSON.stringify(record),
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    })
  } catch (error) {
    boundary?.set({ endpoint: connection.endpoint, record_id: null })
    boundary?.end("unreachable", {
      level: "WARN",
      message: `the service of the records could not be reached: ${error instanceof Error ? error.message : String(error)}`,
    })
    throw new RecordsUnavailableError()
  }
  const answer = readRecord(await response.json().catch(() => undefined))
  if (answer?.ok === true) {
    const value = readRecord(answer.value)
    const outcome = value ? readString(value, "outcome") : undefined
    if (outcome === "stored" || outcome === "unchanged") {
      const stored = value ? readRecord(value.record) : undefined
      const recordId = stored ? readString(stored, "id") : undefined
      boundary?.set({ endpoint: connection.endpoint, record_id: recordId ?? null })
      boundary?.end("answered", { level: "DEBUG" })
      return { outcome, recordId }
    }
  }
  const error = answer ? readRecord(answer.error) : undefined
  const kind = error ? readString(error, "kind") : undefined
  const message = error ? readString(error, "message") : undefined
  if (kind) {
    boundary?.set({ endpoint: connection.endpoint, record_id: null })
    boundary?.end("refused", {
      level: "WARN",
      message: `the service of the records refused the record: ${message ?? kind}`,
    })
    throw new RecordsRefusedError(kind, message ?? `the service refused the record: ${kind}`)
  }
  boundary?.set({ endpoint: connection.endpoint, record_id: null })
  boundary?.end("unanswered", {
    level: "WARN",
    message: `the service of the records answered with ${response.status}`,
  })
  throw new RecordsUnavailableError(`the service of the records answered with ${response.status}`)
}

/** The answer of the outbox of Reqcoon. */
export interface OutboxAnswer {
  /** Whether the record is in the outbox. */
  readonly queued: boolean
  /** How many records wait in the outbox. */
  readonly pending?: number
  /** Why the record did not get in. */
  readonly reason?: string
}

/**
 * Hand a record to the durable outbox of Reqcoon.
 *
 * The outbox belongs to Reqcoon and to the workspace: the Cockpit writes into it too.
 * reqflect keeps no queue of its own (SRQ-RFL-012) — it hands the record over, and
 * Reqcoon keeps it until the service of the records returns.
 */
export function queueRecordInReqcoon(
  record: unknown,
  options: ReqcoonOptions & { system: string },
): OutboxAnswer {
  const directory = mkdtempSync(join(tmpdir(), "reqflect-outbox-"))
  const file = join(directory, "records.json")
  const boundary = openBoundary("outbox_queue", ["system", "pending"] as const)
  try {
    writeFileSync(file, JSON.stringify({ records: [record] }), "utf8")
    const args = ["record-audit", "--system", options.system, "--records-file", file, "--json"]
    if (options.root) args.push("--root", options.root)
    const call = reqcoonInvocation(resolveReqcoonBinary(options.reqcoonBin, options.env), args)
    connectTo("reqcoon", "cli")
    const result = spawnSyncCommand(call.command, [...call.args], {
      encoding: "utf8",
      cwd: options.root,
      env: options.env ? { ...process.env, ...options.env } : undefined,
      timeout: 60_000,
    })
    if (result.error || result.status !== 0) {
      const reason = (result.stderr || result.error?.message || "the outbox of Reqcoon did not take the record").trim()
      boundary?.set({ system: options.system, pending: null })
      boundary?.end("failed", {
        level: "WARN",
        message: `the outbox of Reqcoon did not take the record: ${reason}`,
      })
      return { queued: false, reason }
    }
    const answer = readRecord(parseJson(result.stdout || "{}", "the outbox of Reqcoon"))
    const recorded = answer ? readNumber(answer, "recordsRecorded") : undefined
    const pending = answer ? readNumber(answer, "pendingOutbox") : undefined
    if ((recorded ?? 0) < 1) {
      boundary?.set({ system: options.system, pending: pending ?? null })
      boundary?.end("failed", {
        level: "WARN",
        message: "the outbox of Reqcoon did not take the record",
      })
      return { queued: false, pending, reason: "the outbox of Reqcoon did not take the record" }
    }
    boundary?.set({ system: options.system, pending: pending ?? null })
    boundary?.end("queued", { level: "DEBUG" })
    return { queued: true, pending }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    boundary?.set({ system: options.system, pending: null })
    boundary?.end("failed", {
      level: "WARN",
      message: `the outbox of Reqcoon did not take the record: ${reason}`,
    })
    return { queued: false, reason }
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}
