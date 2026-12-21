import { overlayComponentSource } from "./overlay-component.js"
import { overlayDomSource } from "./overlay-dom.js"
import { overlayFormsSource } from "./overlay-forms.js"
import { overlayRequestSource } from "./overlay-request.js"

/**
 * The overlay: a web component that shows the requirements of a place of a screen.
 *
 * The component is the whole of the overlay — a plain element, no framework, no build.
 * While reqflect is not there the element stays empty and the page looks as it always
 * looked (SRQ-RFL-003); the host gives the element `display: contents`, so an empty
 * element disturbs nothing of the layout. While reqflect is there the element shows a
 * flat chip bearing the transparent reqflect mirror icon and the requirement id, and
 * clicking it opens the requirement's lineage, full wording, metadata, and tabbed
 * review / proposal actions.
 *
 * The script of the overlay is one script of the browser, and one script of that size does
 * not fit into one file: the parts live in their own modules — the nodes the overlay
 * builds, the calls it makes to the server, the forms it offers and the component itself
 * — and are joined here. The browser reads one script, and every part is in the scope of
 * the others.
 */

/** The name of the element of the overlay. */
export const OVERLAY_ELEMENT_NAME = "reqflect-srq"

/**
 * The script of the overlay — the component, as the browser reads it.
 *
 * The parts are joined into one script, because the browser reads one script: the
 * component calls the nodes and the calls of the overlay by name, and the order of the
 * parts is the order in which the script needs them.
 */
export function overlayScript(): string {
  return [
    "(() => {",
    overlayDomSource(),
    overlayRequestSource(),
    overlayFormsSource(),
    overlayComponentSource(),
    "  installStyle();",
    `  customElements.define("${OVERLAY_ELEMENT_NAME}", ReqflectSrq);`,
    "})();",
  ].join("\n")
}
