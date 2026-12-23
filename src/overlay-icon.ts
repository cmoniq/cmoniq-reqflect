/**
 * The mirror mark of reqflect: the icon that the chip of the overlay carries.
 *
 * The mark is a transparent faceted mirror, taken from the brand mark of reqflect in
 * 05_documentation/00_site/static/img/brand-marks/reqflect.svg and drawn with strokes
 * and translucent fills of `currentColor` and with no opaque plate behind it, so that it
 * blends into a transparent chip and into the head of the popover in the Dark theme and
 * in the Light theme.
 */

/**
 * The markup of the mirror mark of reqflect — the icon of the chip of the overlay.
 *
 * The caller names the size of the mark: the chip of the overlay draws it small, and the
 * head of the popover draws it larger.
 */
export function reqflectIconMarkup(size: number): string {
  return (
    `<svg class="reqflect-ico" viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">` +
    `<polygon fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" points="11.5,25 20.5,25 22.5,29 9.5,29" />` +
    `<polygon fill="currentColor" fill-opacity="0.10" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" points="9.5,2.5 22.5,2.5 27.5,7.5 27.5,20 22.5,25 9.5,25 4.5,20 4.5,7.5" />` +
    `<polygon fill="currentColor" fill-opacity="0.48" points="11.4,21.5 13,17.2 19,17.2 20.6,21.5" />` +
    `<g transform="translate(10.3, 8.2) scale(0.355)">` +
    `<polygon fill="currentColor" fill-opacity="0.48" points="5,13 8,4 14,9" />` +
    `<polygon fill="currentColor" fill-opacity="0.48" points="27,13 24,4 18,9" />` +
    `<polygon fill="currentColor" fill-opacity="0.48" points="5,14 9,9 23,9 27,14 25,23 16,28 7,23" />` +
    `</g>` +
    `<line x1="9.6" y1="12.6" x2="15.4" y2="6.8" stroke="currentColor" stroke-opacity="0.58" stroke-width="1.6" stroke-linecap="round" />` +
    `</svg>`
  )
}
