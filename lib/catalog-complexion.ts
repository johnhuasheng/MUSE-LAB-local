import { COMPLEXION_DEPTHS, depthFromLightness, type ComplexionDepth, type ComplexionTarget } from "./photo-complexion.ts";
import referenceData from "./reference-complexions.json" with { type: "json" };
import { REFERENCE_DEPTH_REVIEWS } from './reference-depth-reviews.ts';

export type CatalogComplexion = "all" | "near" | "unknown" | ComplexionDepth;
type ReferenceSample = { usable: boolean; lightness: number | null };
type Samples = Record<string, ReferenceSample>;
const samples: Samples = referenceData;
export const CATALOG_COMPLEXIONS = [
  { id: "all", label: "全部参考肤色" }, { id: "near", label: "接近本次照片 / 校正值" },
  ...COMPLEXION_DEPTHS.map(item => ({ id: item.id, label: item.label })),
  { id: "unknown", label: "采样受限 / 未知" },
] satisfies Array<{ id: CatalogComplexion; label: string }>;

// Display the PHOTO's apparent lightness, not identity, true undertone, product
// shade or cosmetic suitability. Never assign an unknown image by its prompt.
export function referenceDepth(id: string, data: Samples = samples): ComplexionDepth | "unknown" {
  if (data === samples && Object.hasOwn(REFERENCE_DEPTH_REVIEWS, id)) return REFERENCE_DEPTH_REVIEWS[id];
  const sample = data[id];
  return sample?.usable && sample.lightness !== null && Number.isFinite(sample.lightness) && sample.lightness >= 0 && sample.lightness <= 100
    ? depthFromLightness(sample.lightness) : "unknown";
}
export function referenceDepthLabel(id: string) {
  const depth = referenceDepth(id);
  return depth === "unknown" ? "深浅未确定" : `${COMPLEXION_DEPTHS.find(item => item.id === depth)?.label} · ${Object.hasOwn(REFERENCE_DEPTH_REVIEWS, id) ? '人工复核' : '照片估计'}`;
}
export function filterCatalogComplexion<T extends { id: string }>(styles: T[], choice: CatalogComplexion, target?: ComplexionTarget | null, data: Samples = samples): T[] {
  if (choice === "all") return styles;
  return styles.filter(style => {
    const depth = referenceDepth(style.id, data);
    if (choice !== "near") return depth === choice;
    return Boolean(target && Number.isFinite(target.lightness) && depth !== "unknown" && depth === target.depth);
  });
}
export function catalogComplexionCounts<T extends { id: string }>(styles: T[], target?: ComplexionTarget | null, data: Samples = samples) {
  return Object.fromEntries(CATALOG_COMPLEXIONS.map(item => [item.id, filterCatalogComplexion(styles, item.id, target, data).length])) as Record<CatalogComplexion, number>;
}
