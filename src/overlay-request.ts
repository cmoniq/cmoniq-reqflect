/**
 * The calls of the overlay to the server of reqflect.
 *
 * The part is a fragment of the script of the overlay: it is joined with the DOM of the
 * overlay and with the component into one script of the browser, where every part is in
 * the scope of the others.
 */

/**
 * The source of the calls of the overlay — the two routes of reqflect that it uses.
 *
 * The browser holds no archive of `cmon-logging`, so the browser records nothing of its own
 * and writes nothing to the console of the host: the server that answers a call writes the
 * outcome line and the refusal of it (`src/lookup.ts`, `src/records.ts`, `src/http.ts`), and
 * the browser hands the message of the server to the reader as it is. A failure that the
 * browser itself made has no server to write it down, and the reader gets it as a message.
 */
export function overlayRequestSource(): string {
  return `
  /** The prefix of the routes of reqflect — the server mounts its routes under it. */
  const REQFLECT_PREFIX = "/reqflect";

  /** The route of the requirement behind an id. */
  const SRQ_ROUTE = "/srq/";

  /** The route of the feedback of the overlay. */
  const FEEDBACK_ROUTE = "/feedback";

  /** The share of the body of a broken answer that its message quotes. */
  const MAX_QUOTED_BODY = 200;

  /** The verdict of a failure of the overlay. */
  const VERDICT_ERROR = "ERROR:";

  /** The verdict of a refusal of the server. */
  const VERDICT_REFUSED = "REFUSED:";

  /**
   * The failure of the overlay that carries a message for the reader.
   *
   * The message has the shape of the messages of reqflect — the verdict, the cause with
   * the values and the way out — so that the reader of the overlay always learns what
   * happened and what to do about it.
   */
  class OverlayFailure extends Error {}

  /**
   * Reads the requirement behind an id from the route of reqflect.
   *
   * The answer of the server is the answer of reqcoon: the lineage, the wording and the
   * metadata of the requirement.
   */
  async function readRequirement(id) {
    return await callRoute(
      REQFLECT_PREFIX + SRQ_ROUTE + encodeURIComponent(id),
      { headers: { accept: "application/json" } },
      "the requirement " + id,
      id
    );
  }

  /**
   * Hands a piece of feedback over to the route of reqflect.
   *
   * The server refuses what it cannot record, and the refusal carries the reason and the
   * way out of its own.
   */
  async function sendFeedback(payload) {
    const target = payload && typeof payload.target === "string" ? payload.target : "";
    return await callRoute(
      REQFLECT_PREFIX + FEEDBACK_ROUTE,
      {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(payload),
      },
      "the feedback of the overlay",
      target
    );
  }

  /**
   * Calls a route of reqflect and reads the JSON of its answer.
   *
   * The failure is written once, where it happens: the server writes the refusal of its
   * own route, and the browser hands the message of the server to the reader as it is.
   */
  async function callRoute(route, options, what, target) {
    let answer;
    try {
      answer = await fetch(route, options);
    } catch (error) {
      throw new OverlayFailure([
        VERDICT_ERROR + " " + what + " could not be loaded.",
        "The cause: the route " + route + " did not answer: " + causeOf(error) + ".",
        "The way out: " + wayOutOf(target),
      ].join("\\n"));
    }
    const body = await readJson(answer, route, what, target);
    if (!answer.ok) {
      throw new OverlayFailure(refusalOf(body, what, route, answer.status, target));
    }
    return body;
  }

  /**
   * Reads the JSON of an answer of the server.
   *
   * A body that is no JSON is a broken route, not an empty answer: the message names the
   * route and what it answered, so that the way out points at the route that is broken.
   */
  async function readJson(answer, route, what, target) {
    const text = await answer.text();
    try {
      return JSON.parse(text);
    } catch (error) {
      throw new OverlayFailure([
        VERDICT_ERROR + " " + what + " could not be read.",
        "The cause: the route " + route + " answered with a body that is no JSON: " + causeOf(error) + ".",
        "The body was: " + quoteOf(text),
        "The way out: " + wayOutOf(target),
      ].join("\\n"));
    }
  }

  /**
   * The message of a refusal of the server, or the message of the browser when the server
   * refused without naming a reason.
   */
  function refusalOf(body, what, route, status, target) {
    if (body && typeof body.reason === "string" && body.reason.trim() !== "") return body.reason;
    return [
      VERDICT_REFUSED + " " + what + " was refused.",
      "The cause: the route " + route + " answered with the status " + status + " and named no reason.",
      "The way out: " + wayOutOf(target),
    ].join("\\n");
  }

  /**
   * The text of a failure, for the reader of the overlay.
   *
   * A failure of the overlay carries the verdict, the cause and the way out already, and
   * the reader sees it as it is. A failure of the browser itself carries none of them, so
   * the shape is given here — every failure of the overlay reads the same.
   */
  function failureText(error, what) {
    if (error instanceof OverlayFailure) return error.message;
    return [
      VERDICT_ERROR + " " + what + " could not be shown.",
      "The cause: " + causeOf(error) + ".",
      "The way out: " + wayOutOf(""),
    ].join("\\n");
  }

  /**
   * The cause of a failure: the message of the error, or the value itself when the failure
   * is no error.
   */
  function causeOf(error) {
    if (error && typeof error.message === "string" && error.message !== "") return error.message;
    return String(error);
  }

  /**
   * The way out of a failure: the command that shows the same thing outside the browser.
   */
  function wayOutOf(target) {
    if (typeof target !== "string" || target === "") return "Run: reqflect --help";
    return "Run: reqflect lookup " + target;
  }

  /**
   * The body of a broken answer, as far as the message needs it.
   */
  function quoteOf(text) {
    return text.length > MAX_QUOTED_BODY ? text.slice(0, MAX_QUOTED_BODY) + "…" : text;
  }
  `
}
