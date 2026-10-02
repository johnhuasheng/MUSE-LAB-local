import referenceData from "./reference-complexions.json" with { type: "json" };
import type { ComplexionTarget } from "./photo-complexion.ts";
import { COMPLEXION_DEPTHS, depthFromLightness } from './photo-complexion.ts';
import { REFERENCE_DEPTH_REVIEWS } from './reference-depth-reviews.ts';
type ReferenceSample = { usable: boolean; lightness: number | null; patches: number; spread: number };
const samples: Record<string, ReferenceSample> = referenceData;
export function referenceComplexionDistance(id: string, target?: ComplexionTarget | null, data = samples) {
  const sample = data[id];
  if (!target || !Number.isFinite(target.lightness)) return null;
  const review = data === samples ? REFERENCE_DEPTH_REVIEWS[id] : undefined;
  const depth = review ?? (sample?.usable && sample.lightness !== null && Number.isFinite(sample.lightness) && sample.lightness >= 0 && sample.lightness <= 100 ? depthFromLightness(sample.lightness) : 'unknown');
  if (depth === 'unknown') return null;
  const index = (value: string) => COMPLEXION_DEPTHS.findIndex(item => item.id === value);
  if (index(target.depth) < 0) return null;
  return Math.abs(index(depth) - index(target.depth)) * 10;
}
// Preference constraints have already passed. Prefer comparable photo depth,
// not a presumed ethnicity or a claim that the cosmetics only suit that depth.
// Compare browsing groups, not raw brightness after exposure. Multiply by 10
// only to preserve the existing ordering interface; this is not a physical delta.
export function orderComparableReferences<T extends { id: string; ruleScore: number }>(styles: T[], target?: ComplexionTarget | null, data = samples): T[] {
  if (!target) return styles;
  return styles.map((style, index) => ({ style, index, delta: referenceComplexionDistance(style.id, target, data) })).sort((a, b) => {
    const band = (delta: number | null) => delta === null ? 100 : Math.floor(delta / 10);
    return band(a.delta) - band(b.delta) || b.style.ruleScore - a.style.ruleScore || a.index - b.index;
  }).map(item => item.style);
}
export function referenceComplexionNote(id: string, target?: ComplexionTarget | null) {
  const distance = referenceComplexionDistance(id, target);
  if (!target) return "未按肤色深浅排序，仍可自由比较本款妆效。";
  if (distance === null) return "本款参考图采样受限，未声称肤色相近；保留你的原肤色。";
  return distance < 10 ? "与当前深浅选择在同一浏览档位，可对照妆色；曝光与妆色仍可能有差异，不是同族裔或最佳适配证明。" : distance < 20 ? "参考图与当前选择相差一个浏览档位；按本人原肤色调整显色，不照搬参考底妆。" : "本款与当前深浅选择存在明显档位差异；可自由选妆，不能照搬参考肤色。";
}
