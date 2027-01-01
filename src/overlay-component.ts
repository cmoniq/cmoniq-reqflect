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
  const ANSWER_CLASS = "lc-explain-box";

  /** The icon of the chip — the transparent mirror mark of reqflect. */
  const CHIP_ICON = ${JSON.stringify(reqflectIconMarkup(CHIP_ICON_SIZE))};

  /** The icon of the head of the popover. */
  const HEADER_ICON = ${JSON.stringify(reqflectIconMarkup(HEADER_ICON_SIZE))};

  /** The query parameter that auto-opens a matching requirement popover on page load. */
  const REQFLECT_QUERY_PARAM = "reqflect";

  /** The currently open <reqflect-srq> instance so opening a second chip cleanly tears down the first. */
  let activeOverlay = null;

  /** The requirement ref already auto-opened from ?reqflect=<SRQ-ID> on this page load. */
  let autoOpenedRef = null;

  /** Reads the optional ?reqflect=<SRQ-ID> deep-link query parameter from window.location. */
  function requestedRefFromLocation() {
    try {
      const search = typeof window !== "undefined" && window.location ? window.location.search : "";
      const value = new URLSearchParams(search || "").get(REQFLECT_QUERY_PARAM);
      const trimmed = value ? value.trim() : "";
      return trimmed || null;
    } catch {
      return null;
    }
  }

  /** Enables or disables every interactive control inside the review/proposal container. */
  function setActionsEnabled(container, enabled) {
    if (!container || typeof container.querySelectorAll !== "function") return;
    for (const control of container.querySelectorAll("button, input, select, textarea")) {
      control.disabled = !enabled;
    }
  }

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
      this._onReposition = null;
      this._loadGeneration = 0;
      this._loadedInfo = null;
    }

    /** Puts the chip of the element on the page, when the element comes into the document. */
    connectedCallback() { this.render(); }

    /** Puts the chip of the element on the page again, when the requirement behind it changes. */
    attributeChangedCallback() { this.render(); }

    /** Takes the chip and the popover of the element off the page, when it leaves the document. */
    disconnectedCallback() { this.teardown(); }

    /** Closes the popover, tears down all listeners, and optionally restores focus to the chip. */
    closePopover(restoreFocus = false) {
      this._loadGeneration += 1;
      if (this._onOutside) { document.removeEventListener("click", this._onOutside, true); this._onOutside = null; }
      if (this._onKey) { document.removeEventListener("keydown", this._onKey, true); this._onKey = null; }
      if (this._onReposition) {
        window.removeEventListener("resize", this._onReposition);
        window.removeEventListener("scroll", this._onReposition, true);
        if (window.visualViewport) window.visualViewport.removeEventListener("resize", this._onReposition);
        this._onReposition = null;
      }
      if (this._popupEl) { this._popupEl.remove(); this._popupEl = null; }
      if (activeOverlay === this) activeOverlay = null;
      if (this._chipEl) this._chipEl.setAttribute("aria-expanded", "false");
      if (restoreFocus && this._chipEl && this._chipEl.isConnected && typeof this._chipEl.focus === "function") {
        this._chipEl.focus();
      }
    }

    /** Takes everything the element put on the page off it again. */
    teardown() {
      this.closePopover(false);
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
      const requested = requestedRefFromLocation();
      if (requested && requested === ref && autoOpenedRef !== ref && !activeOverlay) {
        autoOpenedRef = ref;
        queueMicrotask(() => {
          if (this.isConnected && this.getAttribute(REF_ATTRIBUTE) === ref && !this._popupEl && !activeOverlay) {
            this.toggle(ref);
          }
        });
      }
    }

    /**
     * Opens the popover of the requirement, or closes it when it stands open.
     *
     * The popover asks the server for the requirement while it is already on the page, so
     * that the reader sees the lineage as soon as it is there.
     */
    toggle(ref) {
      if (this._popupEl) { this.closePopover(true); return; }
      if (activeOverlay && activeOverlay !== this) activeOverlay.closePopover(false);
      this._loadedInfo = null;

      const popupEl = element("div", POPOVER_CLASS);
      popupEl.setAttribute("role", "dialog");
      popupEl.setAttribute("aria-modal", "true");
      popupEl.setAttribute("aria-label", "reqflect " + ref);
      popupEl.tabIndex = -1;
      popupEl.addEventListener("click", (event) => event.stopPropagation());
      popupEl.addEventListener("mousedown", (event) => event.stopPropagation());

      const head = element("div", "lc-panel-head");
      const titleGroup = element("div", "reqflect-title-row");
      titleGroup.innerHTML = HEADER_ICON;
      titleGroup.append(element("span", "lc-mono", ref));
      const brandChip = element("span", "lc-meta-chip reqflect-brand-chip", "reqflect");
      titleGroup.append(brandChip);

      const closeBtn = element("button", "lc-icon-button is-quiet", "×");
      closeBtn.type = "button";
      closeBtn.setAttribute("aria-label", "Close reqflect popover");
      closeBtn.addEventListener("click", () => this.closePopover(true));
      head.append(titleGroup, closeBtn);
      popupEl.append(head);

      const body = element("div", "lc-panel-body reqflect-pop-body");
      const chainHost = element("div", "reqflect-chain");
      body.append(chainHost);
      const submit = (payload, form, button) => this.submitFeedback(payload, form, button);
      const currentWording = () => {
        const loaded = this._loadedInfo;
        return loaded && typeof loaded.requirement === "string" ? loaded.requirement : "";
      };
      const reposition = () => {
        if (this._popupEl) positionPopover(this._chipEl, this._popupEl);
      };
      const actionsWrap = buildActionTabs(ref, submit, currentWording, reposition);
      setActionsEnabled(actionsWrap, false);
      actionsWrap.hidden = true;
      body.append(actionsWrap);
      const provenanceHost = element("div", "reqflect-provenance-host");
      provenanceHost.hidden = true;
      body.append(provenanceHost);
      popupEl.append(body);

      this._popupEl = popupEl;
      activeOverlay = this;
      if (this._chipEl) this._chipEl.setAttribute("aria-expanded", "true");
      document.body.append(popupEl);
      positionPopover(this._chipEl, popupEl);

      const initialFocus = focusableElements(popupEl)[0] || popupEl;
      if (typeof initialFocus.focus === "function") initialFocus.focus();

      this._onReposition = reposition;
      window.addEventListener("resize", this._onReposition, { passive: true });
      window.addEventListener("scroll", this._onReposition, { capture: true, passive: true });
      if (window.visualViewport) window.visualViewport.addEventListener("resize", this._onReposition, { passive: true });

      this._onOutside = (ev) => {
        if (!this._popupEl) return;
        if (this._popupEl.contains(ev.target) || (this._chipEl && this._chipEl.contains(ev.target))) return;
        const clickedAnotherChip = ev.target && typeof ev.target.closest === "function" && ev.target.closest("." + CHIP_CLASS);
        this.closePopover(!clickedAnotherChip);
      };
      this._onKey = (ev) => {
        if (!this._popupEl) return;
        if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          this.closePopover(true);
          return;
        }
        if (ev.key === "Tab") {
          const items = focusableElements(this._popupEl);
          if (items.length === 0) {
            ev.preventDefault();
            this._popupEl.focus();
            return;
          }
          const first = items[0];
          const last = items[items.length - 1];
          const active = document.activeElement;
          if (ev.shiftKey) {
            if (active === first || !this._popupEl.contains(active)) {
              ev.preventDefault();
              last.focus();
            }
          } else if (active === last || !this._popupEl.contains(active)) {
            ev.preventDefault();
            first.focus();
          }
        }
      };
      document.addEventListener("click", this._onOutside, true);
      document.addEventListener("keydown", this._onKey, true);

      const loadRequirement = () => {
        const generation = ++this._loadGeneration;
        this._loadedInfo = null;
        titleGroup.querySelectorAll(".reqflect-project-chip").forEach((el) => el.remove());
        setActionsEnabled(actionsWrap, false);
        actionsWrap.hidden = true;
        provenanceHost.replaceChildren();
        provenanceHost.hidden = true;
        chainHost.replaceChildren(renderLoadingState("Loading requirement lineage…"));
        reposition();

        readRequirement(ref)
          .then((info) => {
            if (generation !== this._loadGeneration || !this._popupEl) return;
            this._loadedInfo = info;
            const project = info && typeof info.project === "string" ? info.project.trim() : "";
            if (project !== "" && project !== "reqflect") {
              const projectChip = element("span", "lc-meta-chip reqflect-project-chip", project);
              projectChip.title = project;
              brandChip.before(projectChip);
            }
            chainHost.replaceChildren(renderRequirementOverview(info));
            setActionsEnabled(actionsWrap, true);
            actionsWrap.hidden = false;
            const provenance = renderRequirementProvenance(info, reposition);
            if (provenance) {
              provenanceHost.replaceChildren(provenance);
              provenanceHost.hidden = false;
            }
            reposition();
          })
          .catch((error) => {
            if (generation !== this._loadGeneration || !this._popupEl) return;
            setActionsEnabled(actionsWrap, false);
            actionsWrap.hidden = true;
            provenanceHost.replaceChildren();
            provenanceHost.hidden = true;
            const errorWrap = element("div", "reqflect-error-wrap");
            const box = element("p", "lc-explain-box", failureText(error, "the requirement " + ref));
            box.setAttribute("data-tone", "bad");
            const retryBtn = element("button", "lc-button", "Retry");
            retryBtn.type = "button";
            retryBtn.addEventListener("click", () => loadRequirement());
            errorWrap.append(box, retryBtn);
            chainHost.replaceChildren(errorWrap);
            reposition();
          });
      };

      loadRequirement();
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
        const waits = result.outcome === "queued";
        answer.textContent = waits
          ? "Not sent yet: it waits in the outbox of reqcoon and is sent when the service is back."
          : "Saved.";
        answer.setAttribute("data-tone", waits ? "warn" : "good");
      } catch (error) {
        answer.setAttribute("data-tone", "bad");
        answer.textContent = failureText(error, "the feedback of the overlay");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    }
  }
  `
}
