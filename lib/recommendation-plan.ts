import type { MakeupStyle, RankedMakeupStyle, StylePreferences } from "./makeup-catalog.ts";
import { diverseRecommendations, styleEmphasis, type MatchContext, type MakeupFocus } from "./makeup-match.ts";
import { orderComparableReferences } from "./reference-complexion.ts";

export function supportsMakeupFocus(style: MakeupStyle, focus: MakeupFocus = "auto") {
  const emphasis = styleEmphasis(style);
  return focus === "auto" || (focus === "eyes" ? emphasis.eyeFocus : focus === "lips" ? emphasis.lipFocus : focus === "cheeks" ? emphasis.cheekFocus : !emphasis.eyeFocus && !emphasis.lipFocus && style.intensity <= 2);
}

// Explicit user choices are eligibility constraints for the small shortlist,
// not extra weights that a generic face-shape bonus can outweigh. The full
// catalog remains selectable. Photo depth only orders comparable references,
// never excludes a look or infers ethnicity.
export function matchesRecommendationPreferences(style: MakeupStyle, preferences: StylePreferences, context: MatchContext = {}) {
  return style.occasions.includes(preferences.occasion)
    && style.intensity === ({ light: 1, balanced: 2, bold: 3 } as const)[preferences.intensity]
    && (preferences.palette === "any" || style.palette === preferences.palette)
    && supportsMakeupFocus(style, context.focus);
}

export function createRecommendationPlan(ranked: RankedMakeupStyle[], preferences: StylePreferences, context: MatchContext = {}, count = 3) {
  const eligible = ranked.filter(style => matchesRecommendationPreferences(style, preferences, context));
  const comparable = orderComparableReferences(eligible, context.complexion);
  return { eligibleCount: eligible.length, styles: count > 0 ? diverseRecommendations(comparable, count) : [], empty: eligible.length === 0 };
}
