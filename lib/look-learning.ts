import type { FaceMetrics } from './beauty-advice.ts';
import { VIDEO_PLATFORMS, videoSearchUrl } from './beauty-advice.ts';
import type { MakeupStyle } from './makeup-catalog.ts';
import { canonicalReferenceId } from './eastasia-reference-variants.ts';
import { createTutorialSearchPlans } from './tutorial-plan.ts';
import { createDetailedPractice } from './makeup-tutorial-depth.ts';
import { createPersonalizedMakeup } from './personalized-makeup.ts';
export function createLookLearning(style: MakeupStyle) {
  const canonical = { ...style, id: canonicalReferenceId(style.id) };
  const plans = createTutorialSearchPlans(canonical, null);
  // Browsing has no uploaded measurements. Never invent a personalised face.
  const unknown: FaceMetrics = { faceRatio: NaN, lowerFace: NaN, eyeSpacing: NaN, eyeSpan: NaN, noseWidth: NaN, mouthWidth: NaN, lipFullness: NaN, jawRatio: NaN };
  const practice = createDetailedPractice(canonical, createPersonalizedMakeup(canonical, unknown, null, 'unspecified', { geometryReliable: false, contourReliable: false }));
  return { plans, scopes: plans.flatMap(plan => plan.scopes).filter(scope => ['whole', 'eyes', 'lips', 'hair-technique', 'contour-technique'].includes(scope.id)), practice };
}
export function learningSearchLinks(query: string, english = query) {
  return VIDEO_PLATFORMS.filter(platform => ['bilibili', 'douyin', 'xiaohongshu', 'youtube'].includes(platform.id))
    .map(platform => ({ label: platform.name, url: videoSearchUrl(platform.id, query, english) }));
}
