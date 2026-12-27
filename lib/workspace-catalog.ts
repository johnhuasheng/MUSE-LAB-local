import { MAKEUP_STYLES, styleGroup, type MakeupStyle, type StyleGroup } from './makeup-catalog.ts';
import { groupCatalogFamilies } from './catalog-families.ts';
import { filterCatalogComplexion, type CatalogComplexion } from './catalog-complexion.ts';
import { HAIR_PRESETS, STYLE_HAIR_PRESETS, type HairPresetId } from './look-details.ts';

// The new workspace reads one existing catalog. No copied recipes, placeholder
// faces or invented personal measurements are needed to browse without a photo.
export const WORKSPACE_CATALOG = MAKEUP_STYLES;
export type BrowseCategory = 'all' | 'eastasia' | StyleGroup;
export type BrowseFilters = {
  query: string;
  category: BrowseCategory;
  depth: Exclude<CatalogComplexion, 'near'>;
  intensity: 'all' | '1' | '2' | '3';
  palette: 'all' | MakeupStyle['palette'];
  hair: 'all' | HairPresetId;
};
export const EMPTY_BROWSE_FILTERS: BrowseFilters = { query: '', category: 'all', depth: 'all', intensity: 'all', palette: 'all', hair: 'all' };
export const BROWSE_HAIRSTYLES = Object.entries(HAIR_PRESETS).map(([id, preset]) => ({ id: id as HairPresetId, label: preset.label }));
export const BROWSE_CATEGORIES: Array<{ id: BrowseCategory; label: string }> = [
  { id: 'all', label: '全部妆发' }, { id: 'eastasia', label: '东亚风格' },
  { id: 'natural', label: '日常通勤' }, { id: 'soft', label: '柔甜气色' },
  { id: 'defined', label: '轮廓晚宴' }, { id: 'creative', label: '色彩创意' },
];
export const INTENSITY_LABELS = { 1: '轻透妆感', 2: '适中妆感', 3: '鲜明妆感' } as const;
export const PALETTE_LABELS = { warm: '暖调', cool: '冷调', neutral: '中性调' } as const;

export function styleHair(style: MakeupStyle) {
  const key = (style.hairPreset || STYLE_HAIR_PRESETS[style.id] || 'natural-layers') as HairPresetId;
  return HAIR_PRESETS[key] || HAIR_PRESETS['natural-layers'];
}

export function browseLooks(filters: BrowseFilters, savedIds?: readonly string[]) {
  const words = filters.query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const candidates = filterCatalogComplexion(WORKSPACE_CATALOG.filter(style => {
    if (savedIds && !savedIds.includes(style.id)) return false;
    if (filters.category === 'eastasia' && style.collection !== 'eastasia') return false;
    if (!['all', 'eastasia'].includes(filters.category) && styleGroup(style) !== filters.category) return false;
    if (filters.intensity !== 'all' && style.intensity !== Number(filters.intensity)) return false;
    if (filters.palette !== 'all' && style.palette !== filters.palette) return false;
    if (filters.hair !== 'all' && styleHair(style) !== HAIR_PRESETS[filters.hair]) return false;
    const text = [style.name, style.english, style.description, ...style.tags, styleHair(style).label, ...styleHair(style).details].join(' ').toLocaleLowerCase();
    return words.every(word => text.includes(word));
  }), filters.depth);
  // A small editorial order, not a suitability or popularity claim.
  const priority = ['tea-puppy-wing', 'rosy-clean', 'lilac-liner', 'bronze-terra', 'soft-brown-open-gradient', 'vintage-red'];
  candidates.sort((a, b) => {
    const order = (id: string) => priority.includes(id) ? priority.indexOf(id) : priority.length;
    return order(a.id) - order(b.id);
  });
  // Saved items remain exact selections; grouping must not conceal a saved variant.
  return { total: candidates.length, groups: savedIds ? candidates.map(primary => ({ primary, variants: [primary] })) : groupCatalogFamilies(candidates) };
}

export function readSavedLooks(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw || '[]');
    return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string' && WORKSPACE_CATALOG.some(style => style.id === id)))] : [];
  } catch { return []; }
}
