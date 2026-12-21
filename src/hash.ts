import { createHash } from "node:crypto"

/**
 * The hashes of the wording of a requirement and of the files.
 *
 * The rules are the rules of Reqcoon (`src/core/hash.ts` of the Cockpit): a review that
 * carries no hash cannot be invalidated by a later change of the wording, so reqflect
 * computes the hashes exactly as Reqcoon does.
 */

/** The definition of a requirement — the fields that make up its hash. */
export interface RequirementDefinition {
  readonly id: string
  readonly requirement: string
  readonly verification: string
  readonly serves: readonly string[]
  readonly docState: string
}

/** The hash of a text — the first 16 characters of its sha256. */
export function sha256Text(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex").slice(0, 16)
}

/** The hash of the bytes of a file — the whole sha256. */
export function sha256Content(content: Uint8Array | string): string {
  return createHash("sha256").update(content).digest("hex")
}

/**
 * The hash of the wording of a requirement.
 *
 * The rule of Reqcoon: the id, the wording, the verification, the served use cases and
 * the state of the document, joined by newlines, hashed and cut to 16 characters.
 */
export function srqDefinitionHash(definition: RequirementDefinition): string {
  return sha256Text(
    [
      definition.id,
      definition.requirement,
      definition.verification,
      definition.serves.join(","),
      definition.docState,
    ].join("\n"),
  )
}
