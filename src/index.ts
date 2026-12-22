/**
 * reqflect — the requirements behind a command, a route or a part of a screen.
 *
 * The package holds the core of reqflect: the lookup of a requirement, the sink that
 * hands the reviews and the proposals back to Reqcoon, the overlay that shows the
 * requirements in a page, the handler of the routes and the command line.
 */

export { annotate, annotateFooter } from "./annotate.js"
export {
  asksForUsage,
  commandWordOf,
  levelUsage,
  tokenize,
  unknownFlagOf,
  unknownWordRefusal,
  USAGE,
  type CliToken,
  type LevelNode,
} from "./cli-levels.js"
export { runCli, toolVersion } from "./cli.js"
export {
  REQFLECT_PACKAGE,
  renderReqflectDoctor,
  runReqflectDoctor,
  runReqflectInit,
  runReqflectUninstall,
  runReqflectUpdate,
  type ReqflectDoctorCheck,
  type ReqflectDoctorResult,
  type ReqflectInitOutcome,
  type ReqflectInitResult,
  type ReqflectUninstallResult,
  type ReqflectUpdateResult,
} from "./lifecycle.js"
export {
  defaultRecordsAccessDir,
  disabledReason,
  disabledWayOut,
  readReqflectConfig,
  RECORDS_ACCESS_DIR_ENV,
  RECORDS_SERVICE_URL_ENV,
  REQCOON_BIN_ENV,
  REQFLECT_TOOL_NAME,
  reqflectConfigPath,
  reqflectEnabled,
  ReqflectConfigError,
  resolveReqflectSettings,
  type ReqflectConfig,
  type ReqflectSettings,
  type ReqflectSettingsInput,
} from "./config.js"
export {
  closeLogger,
  createReqflectLogger,
  getLogger,
  optionalLogger,
  PROGRAM_NAME,
  setLogger,
} from "./logging/logger.js"
export { RefusalError } from "./logging/refusal-error.js"
export { sha256Content, sha256Text, srqDefinitionHash, type RequirementDefinition } from "./hash.js"
export {
  createReqflectHandler,
  getSrqsForPath,
  injectOverlayScript,
  REQFLECT_PREFIX,
  SRQS_HEADER,
  type ReqflectHttpHandler,
  type ReqflectHttpOptions,
  type ReqflectHttpRequest,
  type ReqflectHttpResponse,
} from "./http.js"
export { lookupRequirement, lookupRequirements } from "./lookup.js"
export { OVERLAY_ELEMENT_NAME, overlayScript } from "./overlay.js"
export {
  deliverRecord,
  queueRecordInReqcoon,
  recordsAccess,
  recordsAccessDirectory,
  recordsConnection,
  RECORDS_PROTOCOL_VERSION,
  RecordsRefusedError,
  RecordsUnavailableError,
  type OutboxAnswer,
  type RecordsConnection,
  type RecordsDelivery,
  type ReqflectClientId,
} from "./records.js"
export { readReport, type ReqflectReport } from "./report.js"
export {
  reqcoonInvocation,
  reqcoonRunner,
  ReqcoonNotFoundError,
  resolveReqcoonBinary,
  runReqcoon,
  type ReqcoonInvocation,
  type ReqcoonOptions,
  type ReqcoonRun,
  type ReqcoonRunner,
} from "./reqcoon.js"
export { feedbackSink, type FeedbackSink, type FeedbackSinkOptions } from "./sink.js"
export type {
  FeedbackPayload,
  FeedbackResult,
  ReqflectChain,
  ReqflectChainLink,
  ReqflectFeedbackKind,
  ReqflectHashes,
  ReqflectSrqInfo,
  ReqflectTargetKind,
  RouteSrqMap,
} from "./types.js"
