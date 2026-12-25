/** Scroll-reveal configuration (homepage). Pure logic, unit-tested. */
export type RevealType = "left" | "right" | "rise" | "pop" | "preview" | "fade";

export const REVEAL_DURATIONS: Record<RevealType, number> = {
  left: 550, right: 550, rise: 500, pop: 420, preview: 550, fade: 400,
};
export const REVEAL_THRESHOLD = 0.15;
export const REVEAL_ROOT_MARGIN = "0px 0px -10% 0px";
export const STAGGER_MS = 100;        // desktop; CSS scales to 60ms on mobile
export const STAGGER_MOBILE_MS = 60;

/** Stagger delay for the i-th item in a group (desktop ms; CSS applies
 *  the mobile factor). Capped so long groups never feel delayed. */
export function staggerDelay(index: number): number {
  return Math.min(Math.max(index, 0), 8) * STAGGER_MS;
}
export function revealDuration(type: RevealType, override?: number): number {
  return override && override > 0 ? override : REVEAL_DURATIONS[type];
}
/** Alternating entrance direction for list items (FAQ, steps…). */
export function alternateType(index: number): RevealType {
  return index % 2 === 0 ? "left" : "right";
}
