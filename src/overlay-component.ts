import { reqflectIconMarkup } from "./overlay-icon.js"

/**
 * The component of the overlay: the chip and the popover of the requirement.
 *
 * The part is a fragment of the script of the overlay: it is joined with the DOM of the
 * overlay, with the calls and with the forms into one script of the browser, where every
 * part is in the scope of the others.
 */

/** The size of the icon of the chip. */
const CHIP_ICON_SIZE = 14

/** The size of the icon of the head of the popover. */
const HEADER_ICON_SIZE = 18

/** The source of the component of the overlay — the chip and the popover. */
export function overlayComponentSource(): string {
  return `
  /** The attribute of the element that names the requirement behind it. */
  const REF_ATTRIBUTE = "ref";

  /** The class of the answer of a form of the overlay. */
  const ANSWER_CLASS = "reqflect-answer";

  /** The icon of the chip — the transparent mirror mark of reqflect. */
  const CHIP_ICON = ${JSON.stringify(reqflectIconMarkup(CHIP_ICON_SIZE))};

  /** The icon of the head of the popover. */
  const HEADER_ICON = ${JSON.stringify(reqflectIconMarkup(HEADER_ICON_SIZE))};

  /**
   * The element of the overlay: a chip that opens the requirement behind it.
   *
   * The element shows the chip of the requirement it names and, while the reader looks at
   * it, the popover with the lineage, the wording and the forms of the feedback.
   */
  class ReqflectSrq extends HTMLElement {
    /** The attribute that names the requirement behind the element — the element watches it. */
    static get observedAttributes() { return [REF_ATTRIBUTE]; }

    /** Starts the element empty: the chip and the popover come with the render. */
    constructor() {
      super();
      this._chipEl = null;
      this._popupEl = null;
      this._hostObserver = null;
      this._hostEl = null;
      this._onOutside = null;
      this._onKey = null;
      this._loadedInfo = null;
    }

    /** Puts the chip of the element on the page, when the element comes into the document. */
    connectedCallback() { this.render(); }

    /** Puts the chip of the element on the page again, when the requirement behind it changes. */
    attributeChangedCallback() { this.render(); }

    /** Takes the chip and the popover of the element off the page, when it leaves the document. */
    disconnectedCallback() { this.teardown(); }

    /** Closes the popover and gives the page its click and its key back. */
    closePopover() {
      if (this._onOutside) { document.removeEventListener("mousedown", this._onOutside, true); this._onOutside = null; }
      if (this._onKey) { document.removeEventListener("keydown", this._onKey, true); this._onKey = null; }
      if (this._popupEl) { this._popupEl.remove(); this._popupEl = null; }
      if (this._chipEl) this._chipEl.setAttribute("aria-expanded", "false");
    }

    /** Takes everything the element put on the page off it again. */
    teardown() {
      this.closePopover();
      if (this._hostObserver) { this._hostObserver.disconnect(); this._hostObserver = null; }
      if (this._chipEl) { this._chipEl.remove(); this._chipEl = null; }
      this._hostEl = null;
    }

    /**
     * The part of the page the element marks.
     *
     * It is the first child that is neither the chip of the overlay nor its popover.
     */
    targetHost() {
      for (const child of this.children) {
        if (child !== this._chipEl && child !== this._popupEl) return child;
      }
      return null;
    }

    /**
     * Puts the chip of the element on the page.
     *
     * A chip inside a part of the page is pinned to it, so that the reader sees which
     * part of the screen the requirement governs.
     */
    render() {
      this.teardown();
      const ref = this.getAttribute(REF_ATTRIBUTE);
      if (ref === null || ref === "") return;
      if (!isActive()) return;
      const host = this.targetHost();
      const chip = element("button", host ? CHIP_CLASS + " reqflect-pinned" : CHIP_CLASS);
      chip.type = "button";
      chip.setAttribute("aria-expanded", "false");
      chip.setAttribute("aria-haspopup", "dialog");
      chip.title = "reqflect: inspect " + ref + " — requirement behind this UI region";
      chip.innerHTML = CHIP_ICON;
      chip.append(element("span", "reqflect-chip-id", ref));
      chip.addEventListener("click", (event) => { event.stopPropagation(); this.toggle(ref); });
      this._chipEl = chip;
      this._hostEl = host;
      if (host) {
        if (typeof getComputedStyle === "function" && getComputedStyle(host).position === "static") {
          host.style.position = "relative";
        }
        host.prepend(chip);
        if (typeof MutationObserver === "function") {
          this._hostObserver = new MutationObserver(() => {
            if (this._chipEl && this._hostEl && !this._hostEl.contains(this._chipEl)) {
              this._hostEl.prepend(this._chipEl);
            }
          });
          this._hostObserver.observe(host, { childList: true });
        }
      } else {
        this.append(chip);
      }
    }

    /**
     * Opens the popover of the requirement, or closes it when it stands open.
     *
     * The popover asks the server for the requirement while it is already on the page, so
     * that the reader sees the lineage as soon as it is there.
     */
    toggle(ref) {
      if (this._popupEl) { this.closePopover(); return; }
      document.querySelectorAll("." + POPOVER_CLASS).forEach((el) => el.remove());
      this._loadedInfo = null;

      const popupEl = element("div", POPOVER_CLASS);
      popupEl.setAttribute("role", "dialog");
      popupEl.setAttribute("aria-label", "reqflect " + ref);
      popupEl.addEventListener("click", (event) => event.stopPropagation());
      popupEl.addEventListener("mousedown", (event) => event.stopPropagation());

      const head = element("div", "reqflect-pop-head");
      const titleGroup = element("div", "reqflect-pop-title-group");
      titleGroup.innerHTML = HEADER_ICON;
      titleGroup.append(element("span", "reqflect-pop-id", ref));
      const projectSlot = element("span", "reqflect-pop-project");
      projectSlot.hidden = true;
      titleGroup.append(projectSlot, element("span", "reqflect-pop-tag", "reqflect"));

      const closeBtn = element("button", "reqflect-pop-close", "×");
      closeBtn.type = "button";
      closeBtn.setAttribute("aria-label", "Close reqflect popover");
      closeBtn.addEventListener("click", () => this.closePopover());
      head.append(titleGroup, closeBtn);
      popupEl.append(head);

      const body = element("div", "reqflect-pop-body");
      const chainHost = element("div", "reqflect-chain");
      chainHost.append(element("p", "reqflect-loading", "Loading requirement lineage..."));
      body.append(chainHost);
      const submit = (payload, form, button) => this.submitFeedback(payload, form, button);
      const currentWording = () => {
        const loaded = this._loadedInfo;
        return loaded && typeof loaded.requirement === "string" ? loaded.requirement : "";
      };
      const reposition = () => {
        if (this._popupEl) positionPopover(this._chipEl, this._popupEl);
      };
      body.append(buildActionTabs(ref, submit, currentWording, reposition));
      popupEl.append(body);

      this._popupEl = popupEl;
      if (this._chipEl) this._chipEl.setAttribute("aria-expanded", "true");
      document.body.append(popupEl);
      positionPopover(this._chipEl, popupEl);

      this._onOutside = (ev) => {
        if (!this._popupEl) return;
        if (this._popupEl.contains(ev.target) || (this._chipEl && this._chipEl.contains(ev.target))) return;
        this.closePopover();
      };
      this._onKey = (ev) => {
        if (ev.key === "Escape") { ev.stopPropagation(); this.closePopover(); }
      };
      document.addEventListener("mousedown", this._onOutside, true);
      document.addEventListener("keydown", this._onKey, true);

      readRequirement(ref)
        .then((info) => {
          this._loadedInfo = info;
          if (info && typeof info.project === "string" && info.project !== "") {
            projectSlot.textContent = info.project;
            projectSlot.hidden = false;
          }
          chainHost.replaceChildren(renderRequirementOverview(info));
          positionPopover(this._chipEl, popupEl);
        })
        .catch((error) => {
          chainHost.replaceChildren(element("p", "reqflect-error-box", failureText(error, "the requirement " + ref)));
        });
    }

    /**
     * Hands a piece of feedback over to the server and shows what it answered.
     *
     * The answer stands in the form itself: the reader sees whether the feedback was
     * recorded, and the button comes back when the server answered, so that a second
     * attempt is possible.
     */
    async submitFeedback(payload, form, submitBtn) {
      form.querySelectorAll("." + ANSWER_CLASS).forEach((el) => el.remove());
      const answer = element("p", ANSWER_CLASS, "Saving feedback...");
      form.append(answer);
      if (submitBtn) submitBtn.disabled = true;
      try {
        const result = await sendFeedback(payload);
        answer.className = ANSWER_CLASS + " is-ok";
        answer.textContent = "Saved (" + result.outcome + ").";
      } catch (error) {
        answer.className = ANSWER_CLASS + " is-err";
        answer.textContent = failureText(error, "the feedback of the overlay");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    }
  }
  `
}
