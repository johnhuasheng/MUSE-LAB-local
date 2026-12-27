import type { MakeupStyle } from './makeup-catalog.ts';
import { getMakeupVisualTargets } from './makeup-visual-targets.ts';
import { INTENSITY_LABELS, PALETTE_LABELS, styleHair } from './workspace-catalog.ts';

export const MAX_COMPARISON_LOOKS = 3;

export function toggleComparisonId(currentIds: readonly string[], id: string): {
  ids: string[];
  status: 'added' | 'removed' | 'full';
} {
  const ids = [...new Set(currentIds)].slice(0, MAX_COMPARISON_LOOKS);
  if (ids.includes(id)) return { ids: ids.filter(candidate => candidate !== id), status: 'removed' };
  if (ids.length >= MAX_COMPARISON_LOOKS) return { ids, status: 'full' };
  return { ids: [...ids, id], status: 'added' };
}

// Preserve exact reference variants and the user's selection order. Comparing
// two pictures from one recipe is useful; do not silently merge their IDs.
export function resolveComparedLooks(ids: readonly string[], catalog: readonly MakeupStyle[]): MakeupStyle[] {
  const byId = new Map(catalog.map(style => [style.id, style]));
  return [...new Set(ids)].flatMap(id => {
    const style = byId.get(id);
    return style ? [style] : [];
  }).slice(0, MAX_COMPARISON_LOOKS);
}

export function lookComparisonFacts(style: MakeupStyle) {
  const targets = getMakeupVisualTargets(style);
  const hair = styleHair(style);
  return {
    intensity: INTENSITY_LABELS[style.intensity],
    palette: PALETTE_LABELS[style.palette],
    eyes: targets.find(item => item.region === '眼妆')?.target || '',
    lips: targets.find(item => item.region === '唇妆')?.target || '',
    hair: hair.label,
    hairDetails: hair.details,
    targets,
  };
}
