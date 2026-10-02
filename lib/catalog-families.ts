import type { MakeupStyle } from './makeup-catalog.ts';
import { makeupTutorialTargets } from './makeup-tutorial-targets.ts';

// Similar colour families share a BROWSING ENTRY, not an identical recipe.
// The actual eye/lip colour and hairstyle remain in each selectable variant.
// Never merge different zones, textures, two-tone targets or intensity/palette.
function colourFamily(english: string) {
  if (/brown|taupe|beige|cinnamon/.test(english)) return 'earth';
  if (/bronze|copper|champagne|gold/.test(english)) return 'warm-metal';
  if (/lilac|lavender|plum|purple/.test(english)) return 'violet';
  if (/pink|rose|mauve/.test(english)) return 'rosy';
  if (/peach|apricot|coral/.test(english)) return 'peach-coral';
  return english; // Strong reds, greens, blues and unspecified hues stay distinct.
}
export function makeupFamilyKey(style: MakeupStyle) {
  const target = makeupTutorialTargets(style.id);
  return target ? [colourFamily(target.eyeColor.english), target.eyeTechniqueId, colourFamily(target.lipColor.english),
    target.lipFinishId, target.secondaryEyeColor?.query || '', target.secondaryLipColor?.query || '',
    style.palette, style.intensity].join('|') : `unique:${style.id}`;
}
export function groupCatalogFamilies<T extends MakeupStyle>(styles: T[]) {
  const groups = new Map<string, T[]>();
  for (const style of styles) {
    const key = makeupFamilyKey(style);
    groups.set(key, [...(groups.get(key) || []), style]);
  }
  return [...groups.values()].map(variants => ({ primary: variants[0], variants }));
}
