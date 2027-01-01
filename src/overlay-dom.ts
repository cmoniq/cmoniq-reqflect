import { OVERLAY_STYLE } from "./overlay-styles.js"

/**
 * The DOM of the overlay: the nodes it builds, the style it installs and the place its
 * popover takes on the screen.
 *
 * The part is a fragment of the script of the overlay: it is joined with the calls of the
 * overlay and with the component into one script of the browser, where every part is in
 * the scope of the others.
 */

/**
 * The source of the DOM of the overlay — the nodes, the style and the place of the popover.
 */
export function overlayDomSource(): string {
  return `
  /**
   * The attribute of the overlay.
   *
   * The style of the overlay carries it, so that the style is installed once, and the root
   * of the document carries the state of the overlay: the state that turns it off.
   */
  const OVERLAY_ATTRIBUTE = "data-reqflect";

  /** The state of the overlay that turns it off. */
  const OVERLAY_OFF = "off";

  /** The class of the chip of the overlay. */
  const CHIP_CLASS = "lc-overlay-chip";

  /** The class of the popover of the overlay. */
  const POPOVER_CLASS = "lc-popover reqflect-popover-layout";

  /** The width the overlay assumes when the browser names no width of the viewport. */
  const VIEWPORT_WIDTH_FALLBACK = 1280;

  /** The height the overlay assumes when the browser names no height of the viewport. */
  const VIEWPORT_HEIGHT_FALLBACK = 800;

  /** The width the popover wants — it never grows wider than the screen of the host. */
  const POPOVER_WIDTH = 448;

  /** The margin the popover keeps on both sides of the viewport when it fits. */
  const POPOVER_SIDE_MARGIN = 24;

  /** The distance the popover keeps from the edge of the viewport. */
  const POPOVER_EDGE_MARGIN = 12;

  /** The distance between the chip and the popover. */
  const POPOVER_ANCHOR_GAP = 8;

  /** The height the popover takes when the browser cannot measure it. */
  const POPOVER_FALLBACK_HEIGHT = 420;

  /** The share of the height of the viewport the popover may take. */
  const POPOVER_MAX_HEIGHT_SHARE = 0.80;

  /**
   * Builds one node of the overlay.
   *
   * The overlay is a web component without a framework: a node of it is a plain element
   * with a class and, when the caller has one, a text.
   */
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (typeof className === "string" && className !== "") node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  /**
   * Whether the overlay is on on this page.
   *
   * The host turns the overlay off with the attribute on the root of the document; while
   * the attribute does not name the state that turns it off, the overlay is on.
   */
  function isActive() {
    return document.documentElement.getAttribute(OVERLAY_ATTRIBUTE) !== OVERLAY_OFF;
  }

  /**
   * Installs the style of the overlay into the page of the host.
   *
   * The style goes in once: the attribute of the overlay marks it, and a second call finds
   * the style and leaves the page as it is.
   */
  function installStyle() {
    if (document.querySelector("style[" + OVERLAY_ATTRIBUTE + "]")) return;
    const style = document.createElement("style");
    style.setAttribute(OVERLAY_ATTRIBUTE, "overlay");
    style.textContent = ${JSON.stringify(OVERLAY_STYLE)};
    document.head.append(style);
  }

  /**
   * The wording of a requirement, or its title when it has no wording.
   *
   * A requirement of Reqcoon carries a wording; the title stands in for the rare
   * requirement without one, and the sentence below tells the reader that there is no
   * wording at all.
   */
  function requirementText(info) {
    if (typeof info.requirement === "string" && info.requirement.trim() !== "") return info.requirement;
    if (typeof info.title === "string" && info.title.trim() !== "") return info.title;
    return "No requirement text recorded.";
  }

  /**
   * The links of one group of the lineage of a requirement.
   *
   * The answer of the server is read as it is: a group that is no list is a broken answer,
   * and the reader of the overlay is told so instead of being shown an empty lineage.
   */
  function chainLinks(info, key) {
    const chain = info.chain;
    if (chain === undefined || chain === null) return [];
    const group = chain[key];
    if (group === undefined) return [];
    if (!Array.isArray(group)) {
      throw new Error("the answer of reqflect carries no list of " + key + ": " + JSON.stringify(group));
    }
    return group;
  }

  /** Builds the canonical Ligne Claire loading indicator while an async lookup is in flight. */
  function renderLoadingState(label) {
    const wrap = element("div", "lc-loading");
    wrap.setAttribute("role", "status");
    wrap.setAttribute("aria-live", "polite");
    wrap.setAttribute("aria-busy", "true");
    const icon = element("span", "lc-loading-icon");
    icon.setAttribute("aria-hidden", "true");
    wrap.append(icon, element("span", "lc-loading-label", label));
    return wrap;
  }

  /**
   * Builds the overview of a requirement: its lineage, its wording and its metadata.
   *
   * The lineage comes first: the reader of the overlay wants to know where the requirement
   * comes from before he reads what it says.
   */
  function renderRequirementOverview(info) {
    const wrap = element("div", "reqflect-chain-list");
    const lineage = element("ol", "lc-lineage");
    const groups = [
      { key: "prqs", kind: "prq" },
      { key: "epics", kind: "epi" },
      { key: "ucs", kind: "uc" },
    ];
    let depth = 0;
    for (const g of groups) {
      const links = chainLinks(info, g.key);
      if (links.length === 0) continue;
      for (const link of links) {
        const row = element("li", "");
        row.setAttribute("data-depth", String(Math.min(depth, 3)));
        const pill = element("span", "lc-kind-badge is-quiet", link.id);
        pill.setAttribute("data-kind", g.kind);
        row.append(pill, element("span", "", link.title));
        lineage.append(row);
      }
      depth += 1;
    }
    if (lineage.childElementCount > 0) wrap.append(lineage);

    const statement = element("blockquote", "lc-quote");
    statement.setAttribute("data-kind", "srq");
    statement.append(element("p", "lc-quote-text", requirementText(info)));
    wrap.append(statement);
    return wrap;
  }

  /**
   * Builds Tier-3 provenance metadata (Spec, Check, File) in a compact folded disclosure
   * so secondary paths never crowd verdict controls above the popover fold.
   */
  function renderRequirementProvenance(info, reposition) {
    const facts = [["Spec", info.docState, false], ["Check", info.verification, false], ["File", info.file, true]];
    const meta = element("div", "lc-disclosure-body reqflect-meta");
    for (const [label, val, asTitle] of facts) {
      if (typeof val !== "string" || val === "") continue;
      const chip = element("span", "lc-meta-chip");
      if (asTitle) chip.title = val;
      chip.append(element("strong", "", label), element("span", "", val));
      meta.append(chip);
    }
    if (meta.childElementCount === 0) return null;
    const details = element("details", "lc-disclosure reqflect-provenance");
    details.append(element("summary", "", "Provenance & status"), meta);
    if (typeof reposition === "function") details.addEventListener("toggle", reposition);
    return details;
  }

  /** Selector for keyboard-focusable elements inside the popover dialog. */
  const FOCUSABLE_SELECTOR = [
    "a[href]",
    "button:not(:disabled)",
    "input:not(:disabled):not([type=\\"hidden\\"])",
    "select:not(:disabled)",
    "textarea:not(:disabled)",
    "summary",
    "[tabindex]:not([tabindex=\\"-1\\"])",
  ].join(", ");

  /** Lists visible keyboard-focusable descendants inside a dialog root. */
  function focusableElements(root) {
    if (!root || typeof root.querySelectorAll !== "function") return [];
    return [...root.querySelectorAll(FOCUSABLE_SELECTOR)].filter((node) => {
      if (node.hidden || (typeof node.closest === "function" && node.closest("[hidden]"))) return false;
      const closedDetails = typeof node.closest === "function" ? node.closest("details:not([open])") : null;
      if (closedDetails && node.tagName !== "SUMMARY" && !node.closest("summary")) return false;
      return typeof node.getClientRects === "function" ? node.getClientRects().length > 0 : true;
    });
  }

  /**
   * The width of the viewport, or the width the overlay assumes when the browser names none.
   */
  function viewportWidth() {
    const width = window.innerWidth;
    return typeof width === "number" && width > 0 ? width : VIEWPORT_WIDTH_FALLBACK;
  }

  /**
   * The height of the viewport, or the height the overlay assumes when the browser names none.
   */
  function viewportHeight() {
    const height = window.innerHeight;
    return typeof height === "number" && height > 0 ? height : VIEWPORT_HEIGHT_FALLBACK;
  }

  /**
   * Puts the popover next to its chip, inside the screen of the host.
   *
   * The popover prefers the place under the chip and moves above it when it does not fit
   * there; it keeps the margin of the screen on every side, so that it never hangs over
   * the edge of the viewport.
   */
  function positionPopover(chipEl, popupEl) {
    if (!chipEl || typeof chipEl.getBoundingClientRect !== "function") return;
    const rect = chipEl.getBoundingClientRect();
    const vw = viewportWidth();
    const vh = viewportHeight();
    const measuredW = popupEl.offsetWidth;
    const popW = measuredW > 0 ? Math.min(measuredW, vw - POPOVER_SIDE_MARGIN) : Math.min(POPOVER_WIDTH, vw - POPOVER_SIDE_MARGIN);
    const measuredH = popupEl.offsetHeight;
    const height = measuredH > 0 ? measuredH : POPOVER_FALLBACK_HEIGHT;
    const popH = Math.min(height, Math.max(120, vh - POPOVER_SIDE_MARGIN));
    const maxLeft = Math.max(POPOVER_EDGE_MARGIN, vw - popW - POPOVER_EDGE_MARGIN);
    const maxTop = Math.max(POPOVER_EDGE_MARGIN, vh - popH - POPOVER_EDGE_MARGIN);
    const left = Math.max(POPOVER_EDGE_MARGIN, Math.min(maxLeft, Math.round(rect.left)));
    let top = Math.round(rect.bottom + POPOVER_ANCHOR_GAP);
    if (top + popH > vh - POPOVER_EDGE_MARGIN) {
      top = Math.round(rect.top - popH - POPOVER_ANCHOR_GAP);
    }
    top = Math.max(POPOVER_EDGE_MARGIN, Math.min(maxTop, top));
    popupEl.style.left = left + "px";
    popupEl.style.top = top + "px";
  }
  `
}
