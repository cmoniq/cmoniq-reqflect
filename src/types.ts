/**
 * The types of reqflect.
 *
 * reqflect holds no requirement of its own: it shows the requirements of Reqcoon where a
 * tool is used and hands the reviews and the proposals back to it. The types here are the
 * shape of that traffic — what a lookup answers and what a caller hands over.
 */

/** The kinds of artefact a requirement may be. */
export type ReqflectTargetKind = "PRQ" | "EPI" | "UC" | "SRQ"

/** One link of the chain above a requirement. */
export interface ReqflectChainLink {
  /** The id of the artefact — PRQ-RFL-001. */
  readonly id: string
  /** Its title. */
  readonly title: string
  /** The file it lives in, relative to the root of its project. */
  readonly file?: string
}

/** The chain of a requirement: the product requirement, the epic and the use case above it. */
export interface ReqflectChain {
  readonly prqs: readonly ReqflectChainLink[]
  readonly epics: readonly ReqflectChainLink[]
  readonly ucs: readonly ReqflectChainLink[]
  readonly srqs: readonly { readonly id: string; readonly requirement: string }[]
}

/** What reqflect knows about one requirement. */
export interface ReqflectSrqInfo {
  /** The id of the requirement — SRQ-REQ-045, PRQ-RFL-001. */
  readonly id: string
  /** The project the requirement belongs to. */
  readonly project: string
  /** The kind of the artefact. */
  readonly kind: ReqflectTargetKind
  /** The title — of a product requirement, an epic or a use case. */
  readonly title?: string
  /** The wording of a system requirement. */
  readonly requirement?: string
  /** How the requirement is verified. */
  readonly verification?: string
  /** The state of the document the requirement lives in. */
  readonly docState?: string
  /** The use cases the requirement serves. */
  readonly serves: readonly string[]
  /** The file of the requirement, relative to the root of its project. */
  readonly file?: string
  /** The chain above the requirement. */
  readonly chain: ReqflectChain
}

/** The hashes of a requirement and of the files that fulfil it. */
export interface ReqflectHashes {
  /** The hash of the wording of the requirement. */
  readonly srqHash: string
  /** The hash of the files that realise it. */
  readonly implHash: string
  /** The hash of the files that prove it. */
  readonly testHash: string
  /** The hash of the documents that describe it. */
  readonly docHash: string
}

/** The kinds of feedback reqflect hands to Reqcoon. */
export type ReqflectFeedbackKind =
  | "human-requirement-review"
  | "human-alignment-review"
  | "proposal"

/** What a caller hands to the sink. */
export interface FeedbackPayload {
  /** Which kind of feedback it is. */
  readonly kind: ReqflectFeedbackKind
  /** The requirement (or the artefact) it is about. */
  readonly target: string
  /** The project the requirement belongs to — the system of the record. */
  readonly system?: string
  /** The verdict of a review. */
  readonly status?: "accepted" | "disputed" | "fulfilled" | "violated"
  /** Why a requirement was disputed, or why a change was proposed. */
  readonly reason?: string
  /** The note of an alignment review. */
  readonly note?: string
  /** The exact new text of a proposal. */
  readonly newText?: string
  /** Who proposes the change. */
  readonly proposer?: string
}

/** What the sink did with the feedback. */
export interface FeedbackResult {
  /** What happened with it. */
  readonly outcome: "stored" | "unchanged" | "queued" | "refused"
  /** Which kind of feedback it was. */
  readonly kind: ReqflectFeedbackKind
  /** The requirement it was about. */
  readonly target: string
  /** The id of the record — the hash of its content. */
  readonly recordId?: string
  /** Why it was refused. */
  readonly reason?: string
  /** The way back onto the normal path. */
  readonly wayOut?: string
}

/** Which requirements govern which route. */
export type RouteSrqMap = Readonly<Record<string, readonly string[]>>
